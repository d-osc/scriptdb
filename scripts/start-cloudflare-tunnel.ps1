[CmdletBinding()]
param(
    [string]$EnvFile,
    [string]$WebHostname,
    [string]$DatabaseHostname,
    [string]$WebSocketHostname,
    [string]$ApiHostname,
    [string]$AuthHostname,
    [string]$DockerHostname,
    [switch]$ConfigureOnly,
    [switch]$ConnectorOnly,
    [switch]$SkipPortCheck
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
if (-not $EnvFile) { $EnvFile = Join-Path $repoRoot 'apps\server\.env' }

function Import-DotEnv {
    param([string]$Path)

    if (-not (Test-Path -LiteralPath $Path)) { throw "Environment file not found: $Path" }
    foreach ($line in Get-Content -LiteralPath $Path) {
        if ($line -notmatch '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$') { continue }
        $name = $matches[1]
        $value = $matches[2].Trim()
        if (
            ($value.StartsWith('"') -and $value.EndsWith('"')) -or
            ($value.StartsWith("'") -and $value.EndsWith("'"))
        ) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, 'Process'))) {
            [Environment]::SetEnvironmentVariable($name, $value, 'Process')
        }
    }
}

function Get-EnvValue {
    param([string]$Name, [string]$Fallback = '')

    $value = [Environment]::GetEnvironmentVariable($Name, 'Process')
    if ([string]::IsNullOrWhiteSpace($value)) { return $Fallback }
    return $value.Trim()
}

function Set-DotEnvValue {
    param(
        [string]$Path,
        [string]$Name,
        [string]$Value
    )

    if ($Value -match '[\r\n]') { throw "Environment value for $Name contains a newline." }
    $resolvedPath = [IO.Path]::GetFullPath($Path)
    $lines = [Collections.Generic.List[string]]::new()
    $lines.AddRange([string[]](Get-Content -LiteralPath $resolvedPath))
    $keyPattern = '^\s*' + [regex]::Escape($Name) + '\s*='
    $updated = $false
    for ($index = 0; $index -lt $lines.Count; $index++) {
        if ($lines[$index] -match $keyPattern) {
            $lines[$index] = "$Name=$Value"
            $updated = $true
            break
        }
    }
    if (-not $updated) { $lines.Add("$Name=$Value") }

    $tempPath = "$resolvedPath.tmp-$PID"
    $utf8 = New-Object Text.UTF8Encoding($false)
    try {
        [IO.File]::WriteAllLines($tempPath, $lines, $utf8)
        Move-Item -LiteralPath $tempPath -Destination $resolvedPath -Force
    } finally {
        if (Test-Path -LiteralPath $tempPath) { Remove-Item -LiteralPath $tempPath -Force }
    }
    [Environment]::SetEnvironmentVariable($Name, $Value, 'Process')
}

function New-TunnelSecret {
    $bytes = New-Object byte[] 32
    $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($bytes) } finally { $generator.Dispose() }
    return [Convert]::ToBase64String($bytes)
}

function Start-CloudflaredConnector {
    param(
        [string]$Token,
        [switch]$SkipLocalPortCheck
    )

    if (-not $SkipLocalPortCheck) {
        foreach ($port in 3000, 9243, 9244, 9245, 9246, 9247) {
            if (-not (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)) {
                throw "Local port $port is not listening. Start the GUI and ScriptDB server first, or use -SkipPortCheck."
            }
        }
    }

    $cloudflared = Get-Command cloudflared.exe -ErrorAction SilentlyContinue
    if (-not $cloudflared) { $cloudflared = Get-Command cloudflared -ErrorAction SilentlyContinue }
    if (-not $cloudflared) { throw 'cloudflared is not installed or is not available in PATH.' }

    Write-Host 'Starting Cloudflare Tunnel connector...'
    # The token is passed as a redacted CLI setting. Remove tunnel secrets from
    # the child environment so cloudflared cannot include them in startup logs.
    $environmentBackup = @{}
    foreach ($name in 'CLOUDFLARE_TUNNEL_TOKEN', 'CLOUDFLARE_TUNNEL_SECRET', 'CLOUDFLARE_TUNNEL_ID') {
        $environmentBackup[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
        [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
    try {
        & $cloudflared.Source tunnel --no-autoupdate run --token $Token
        $exitCode = $LASTEXITCODE
    } finally {
        foreach ($name in $environmentBackup.Keys) {
            [Environment]::SetEnvironmentVariable($name, $environmentBackup[$name], 'Process')
        }
    }
    exit $exitCode
}

function Get-TunnelTokenMetadata {
    param([string]$Token)

    if ([string]::IsNullOrWhiteSpace($Token)) { return $null }
    try {
        $encoded = $Token.Replace('-', '+').Replace('_', '/')
        $encoded += '=' * ((4 - ($encoded.Length % 4)) % 4)
        $json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($encoded))
        return $json | ConvertFrom-Json
    } catch {
        return $null
    }
}

function Invoke-CloudflareApi {
    param(
        [ValidateSet('GET', 'POST', 'PUT')]
        [string]$Method,
        [string]$Path,
        [string]$ApiToken,
        [object]$Body
    )

    $params = @{
        Uri = "https://api.cloudflare.com/client/v4$Path"
        Method = $Method
        Headers = @{ Authorization = "Bearer $ApiToken" }
        ContentType = 'application/json'
    }
    if ($null -ne $Body) { $params.Body = $Body | ConvertTo-Json -Depth 20 -Compress }

    $response = Invoke-RestMethod @params
    if (-not $response.success) {
        $message = ($response.errors | ForEach-Object { $_.message }) -join '; '
        throw "Cloudflare API request failed: $message"
    }
    return $response.result
}

function Set-CloudflareDnsRecord {
    param(
        [string]$ZoneId,
        [string]$Hostname,
        [string]$TunnelId,
        [string]$ApiToken
    )

    $encodedName = [Uri]::EscapeDataString($Hostname)
    $records = @(Invoke-CloudflareApi -Method GET -Path "/zones/$ZoneId/dns_records?type=CNAME&name=$encodedName" -ApiToken $ApiToken -Body $null)
    $body = @{
        type = 'CNAME'
        name = $Hostname
        content = "$TunnelId.cfargotunnel.com"
        proxied = $true
        ttl = 1
    }

    if ($records.Count -gt 0) {
        Invoke-CloudflareApi -Method PUT -Path "/zones/$ZoneId/dns_records/$($records[0].id)" -ApiToken $ApiToken -Body $body | Out-Null
        Write-Host "Updated DNS: $Hostname"
    } else {
        Invoke-CloudflareApi -Method POST -Path "/zones/$ZoneId/dns_records" -ApiToken $ApiToken -Body $body | Out-Null
        Write-Host "Created DNS: $Hostname"
    }
}

Import-DotEnv -Path $EnvFile

$zoneName = Get-EnvValue -Name 'CLOUDFLARE_ZONE_NAME' -Fallback 'd-osc.com'
$tunnelToken = Get-EnvValue -Name 'CLOUDFLARE_TUNNEL_TOKEN'
$tokenMetadata = Get-TunnelTokenMetadata -Token $tunnelToken
$configuredTunnelId = Get-EnvValue -Name 'CLOUDFLARE_TUNNEL_ID'
$tunnelId = $configuredTunnelId
$tunnelSecret = Get-EnvValue -Name 'CLOUDFLARE_TUNNEL_SECRET'
$accountId = Get-EnvValue -Name 'CLOUDFLARE_ACCOUNT_ID'
$zoneId = Get-EnvValue -Name 'CLOUDFLARE_ZONE_ID'
$apiToken = Get-EnvValue -Name 'CLOUDFLARE_API_TOKEN'

if (-not $tunnelId -and $null -ne $tokenMetadata -and $tokenMetadata.PSObject.Properties.Name -contains 't') {
    $tunnelId = [string]$tokenMetadata.t
}
if (-not $accountId -and $null -ne $tokenMetadata -and $tokenMetadata.PSObject.Properties.Name -contains 'a') {
    $accountId = [string]$tokenMetadata.a
}

if ($ConnectorOnly) {
    if (-not $tunnelToken -or $null -eq $tokenMetadata) {
        throw 'A valid CLOUDFLARE_TUNNEL_TOKEN is required for -ConnectorOnly.'
    }
    foreach ($property in 'a', 't', 's') {
        if (-not ($tokenMetadata.PSObject.Properties.Name -contains $property)) {
            throw "The connector token does not contain '$property' metadata."
        }
    }
    if ($configuredTunnelId -and $configuredTunnelId -ne [string]$tokenMetadata.t) {
        throw 'CLOUDFLARE_TUNNEL_ID does not match the connector token.'
    }

    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_ACCOUNT_ID' -Value ([string]$tokenMetadata.a)
    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_TUNNEL_ID' -Value ([string]$tokenMetadata.t)
    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_TUNNEL_SECRET' -Value ([string]$tokenMetadata.s)
    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_TUNNEL_TOKEN' -Value $tunnelToken
    Write-Host 'Imported tunnel account, ID, secret, and connector token into .env.'
    Start-CloudflaredConnector -Token $tunnelToken -SkipLocalPortCheck:$SkipPortCheck
}

if (-not $WebHostname) { $WebHostname = Get-EnvValue -Name 'APPS_SCRIPTDB_DOMAIN' -Fallback "scriptdb.$zoneName" }
if (-not $DatabaseHostname) { $DatabaseHostname = Get-EnvValue -Name 'APPS_DB_DOMAIN' -Fallback "db-scriptdb.$zoneName" }
if (-not $WebSocketHostname) { $WebSocketHostname = Get-EnvValue -Name 'APPS_DB_WS_DOMAIN' -Fallback "dbws-scriptdb.$zoneName" }
if (-not $ApiHostname) { $ApiHostname = Get-EnvValue -Name 'APPS_DB_API_DOMAIN' -Fallback "api-scriptdb.$zoneName" }
if (-not $AuthHostname) { $AuthHostname = Get-EnvValue -Name 'APPS_DB_AUTH_DOMAIN' -Fallback "auth-scriptdb.$zoneName" }
if (-not $DockerHostname) { $DockerHostname = Get-EnvValue -Name 'APPS_DOCKER_DOMAIN' -Fallback "docker-scriptdb.$zoneName" }

if (-not $apiToken) {
    throw 'CLOUDFLARE_API_TOKEN is required (Cloudflare Tunnel Edit, Zone Read, and DNS Edit permissions).'
}
if (-not $accountId) { throw 'CLOUDFLARE_ACCOUNT_ID is required or must be present in CLOUDFLARE_TUNNEL_TOKEN.' }

if (-not (Get-EnvValue -Name 'CLOUDFLARE_ACCOUNT_ID')) {
    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_ACCOUNT_ID' -Value $accountId
}

$createdNewTunnel = $false
if (-not $configuredTunnelId -or -not $tunnelSecret) {
    $suffix = [Guid]::NewGuid().ToString('N').Substring(0, 8)
    $tunnelNameBase = Get-EnvValue -Name 'CLOUDFLARE_TUNNEL_NAME' -Fallback "scriptdb-$($zoneName.Replace('.', '-'))"
    $tunnelName = "$tunnelNameBase-$suffix"
    $tunnelSecret = New-TunnelSecret

    Write-Host "Creating Cloudflare Tunnel '$tunnelName' because its ID or secret is missing..."
    $createdTunnel = Invoke-CloudflareApi -Method POST -Path "/accounts/$accountId/cfd_tunnel" -ApiToken $apiToken -Body @{
        name = $tunnelName
        config_src = 'cloudflare'
        tunnel_secret = $tunnelSecret
    }
    $tunnelId = [string]$createdTunnel.id
    if (-not $tunnelId) { throw 'Cloudflare created the tunnel but did not return its ID.' }

    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_TUNNEL_NAME' -Value $tunnelName
    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_TUNNEL_ID' -Value $tunnelId
    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_TUNNEL_SECRET' -Value $tunnelSecret
    $createdNewTunnel = $true
    Write-Host "Created Cloudflare Tunnel '$tunnelName' ($tunnelId) and saved its ID and secret to .env."
}

$tokenTunnelId = ''
if ($null -ne $tokenMetadata -and $tokenMetadata.PSObject.Properties.Name -contains 't') {
    $tokenTunnelId = [string]$tokenMetadata.t
}
if ($createdNewTunnel -or -not $tunnelToken -or $tokenTunnelId -ne $tunnelId) {
    Write-Host 'Getting connector token for the selected tunnel...'
    $tunnelToken = [string](Invoke-CloudflareApi -Method GET -Path "/accounts/$accountId/cfd_tunnel/$tunnelId/token" -ApiToken $apiToken -Body $null)
    if (-not $tunnelToken) { throw 'Cloudflare did not return a connector token.' }
    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_TUNNEL_TOKEN' -Value $tunnelToken
    Write-Host 'Saved the connector token to .env.'
}

if (-not $zoneId) {
    $encodedZone = [Uri]::EscapeDataString($zoneName)
    $zones = @(Invoke-CloudflareApi -Method GET -Path "/zones?name=$encodedZone&status=active" -ApiToken $apiToken -Body $null)
    if ($zones.Count -ne 1) {
        throw "Unable to resolve one active Cloudflare zone named '$zoneName'. Set CLOUDFLARE_ZONE_ID explicitly."
    }
    $zoneId = [string]$zones[0].id
    Set-DotEnvValue -Path $EnvFile -Name 'CLOUDFLARE_ZONE_ID' -Value $zoneId
}

$ingress = @(
    @{ hostname = $WebHostname; service = 'http://localhost:3000' },
    @{ hostname = $DatabaseHostname; service = 'tcp://localhost:9243' },
    @{ hostname = $WebSocketHostname; service = 'http://localhost:9244' },
    @{ hostname = $ApiHostname; service = 'http://localhost:9245' },
    @{ hostname = $AuthHostname; service = 'http://localhost:9247' },
    @{ hostname = $DockerHostname; service = 'http://localhost:9246' },
    @{ service = 'http_status:404' }
)

Write-Host "Updating remote ingress for tunnel $tunnelId..."
Invoke-CloudflareApi -Method PUT -Path "/accounts/$accountId/cfd_tunnel/$tunnelId/configurations" -ApiToken $apiToken -Body @{
    config = @{ ingress = $ingress }
} | Out-Null

foreach ($hostname in @($WebHostname, $DatabaseHostname, $WebSocketHostname, $ApiHostname, $AuthHostname, $DockerHostname)) {
    Set-CloudflareDnsRecord -ZoneId $zoneId -Hostname $hostname -TunnelId $tunnelId -ApiToken $apiToken
}

Write-Host 'Cloudflare Tunnel routes configured:'
Write-Host "  https://$WebHostname -> http://localhost:3000"
Write-Host "  $DatabaseHostname -> tcp://localhost:9243"
Write-Host "  wss://$WebSocketHostname -> http://localhost:9244"
Write-Host "  https://$ApiHostname -> http://localhost:9245"
Write-Host "  https://$AuthHostname -> http://localhost:9247"
Write-Host "  https://$DockerHostname -> http://localhost:9246"

if ($ConfigureOnly) { return }
if (-not $tunnelToken) { throw 'CLOUDFLARE_TUNNEL_TOKEN is required to start cloudflared.' }
Start-CloudflaredConnector -Token $tunnelToken -SkipLocalPortCheck:$SkipPortCheck
