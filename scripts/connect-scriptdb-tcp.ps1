[CmdletBinding()]
param(
    [string]$Hostname = 'db-scriptdb.d-osc.com',
    [int]$LocalPort = 9243
)

$ErrorActionPreference = 'Stop'
$cloudflared = Get-Command cloudflared.exe -ErrorAction SilentlyContinue
if (-not $cloudflared) { $cloudflared = Get-Command cloudflared -ErrorAction SilentlyContinue }
if (-not $cloudflared) { throw 'cloudflared is not installed or is not available in PATH.' }

Write-Host "Opening TCP proxy: localhost:$LocalPort -> $Hostname"
Write-Host "Connect ScriptDB to: scriptdb://localhost:$LocalPort"
& $cloudflared.Source access tcp --hostname $Hostname --url "localhost:$LocalPort"
exit $LASTEXITCODE
