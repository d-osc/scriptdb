param(
    [string]$Container = 'nginx-server'
)

$ErrorActionPreference = 'Stop'
$containerConfigPath = '/etc/nginx/conf.d/scriptdb.conf'

$running = docker inspect --format '{{.State.Running}}' $Container 2>$null
if ($LASTEXITCODE -ne 0 -or $running -ne 'true') {
    throw "Nginx container '$Container' is not running."
}

docker exec $Container rm -f $containerConfigPath
if ($LASTEXITCODE -ne 0) {
    throw 'Failed to remove ScriptDB proxy config from Nginx.'
}

docker exec $Container nginx -t
if ($LASTEXITCODE -ne 0) {
    throw 'Nginx config is invalid after removing the ScriptDB routes.'
}

docker exec $Container nginx -s reload
if ($LASTEXITCODE -ne 0) {
    throw 'Nginx config is valid, but reload failed.'
}

Write-Host 'ScriptDB local proxy routes removed.'
