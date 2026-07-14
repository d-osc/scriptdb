param(
    [string]$Container = 'nginx-server'
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$configPath = Join-Path $repoRoot 'deploy\nginx\scriptdb.conf'
$containerConfigPath = '/etc/nginx/conf.d/scriptdb.conf'

if (-not (Test-Path -LiteralPath $configPath)) {
    throw "ScriptDB proxy config not found: $configPath"
}

$running = docker inspect --format '{{.State.Running}}' $Container 2>$null
if ($LASTEXITCODE -ne 0 -or $running -ne 'true') {
    throw "Nginx container '$Container' is not running."
}

docker cp $configPath "${Container}:$containerConfigPath"
if ($LASTEXITCODE -ne 0) {
    throw 'Failed to copy ScriptDB proxy config into Nginx.'
}

docker exec $Container nginx -t
if ($LASTEXITCODE -ne 0) {
    docker exec $Container rm -f $containerConfigPath | Out-Null
    throw 'Nginx rejected the ScriptDB proxy config; the copied file was removed.'
}

docker exec $Container nginx -s reload
if ($LASTEXITCODE -ne 0) {
    throw 'Nginx config is valid, but reload failed.'
}

Write-Host 'ScriptDB local proxy routes applied:'
Write-Host '  scriptdb+ws://db.127.0.0.1.sslip.io:80'
Write-Host '  scriptdb+ws://dbws.127.0.0.1.sslip.io:80'
Write-Host '  http://apis.127.0.0.1.sslip.io:80'
Write-Host '  http://docker.127.0.0.1.sslip.io:80'
