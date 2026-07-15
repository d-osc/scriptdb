# ScriptDB Docker endpoints

Each container exposes ScriptDB through direct `sslip.io` loopback endpoints:

| Domain | Target | Client URI |
| --- | --- | --- |
| `[random]-db.127.0.0.1.sslip.io:19343` | Raw ScriptDB TCP on container port `9343` | `scriptdb://[random]-db.127.0.0.1.sslip.io:19343` |
| `[random]-db.127.0.0.1.sslip.io:19344` | WebSocket proxy on container port `9344` | `scriptdb+ws://[random]-db.127.0.0.1.sslip.io:19344` |
| `[random]-api.127.0.0.1.sslip.io:19345` | HTTP API server on container port `9345` | `http://[random]-api.127.0.0.1.sslip.io:19345` |
| `[random]-auth.127.0.0.1.sslip.io:19347` | OAuth login redirect API on container port `9347` | `http://[random]-auth.127.0.0.1.sslip.io:19347` |
| `[random]-docker.127.0.0.1.sslip.io:19346` | Docker management API on container port `9346` | `http://[random]-docker.127.0.0.1.sslip.io:19346` |

`[random]` is the first eight characters of the Docker container ID. These
endpoints resolve directly to `127.0.0.1`; they do not require the Nginx proxy.

The older shared-port aliases can still be applied to the local `nginx-server`
container when needed:

```powershell
npm run proxy:apply
```

Remove the routes:

```powershell
npm run proxy:remove
```

The running ScriptDB image must publish `19343:9343`, `19344:9344`,
`19345:9345`, `19346:9346`, and `19347:9347`. These are the defaults in the Docker Images page. Direct random
endpoints remain available whether or not the optional Nginx aliases are
installed.

## Cloudflare Tunnel

ScriptDB Docker images include `cloudflared`. The tunnel starts automatically when
`CLOUDFLARE_TUNNEL_TOKEN` is provided to the container. Keep all credentials at
runtime; do not put their values in a Dockerfile or commit them to the repository.

Configure these values in **Build configuration → Configure Cloudflare Tunnel**.
After a successful build, ScriptDB copies them into the new image's **Run
configuration** as runtime environment variables:

| Variable | Purpose |
| --- | --- |
| `CLOUDFLARE_TUNNEL_TOKEN` | Required remotely-managed tunnel token used to start `cloudflared`. |
| `CLOUDFLARE_TUNNEL_ID` | Tunnel UUID metadata available to ScriptDB and startup logs. |
| `CLOUDFLARE_TUNNEL_SECRET` | Tunnel secret available to applications; never logged by the startup script. |
| `CLOUDFLARE_ZONE_NAME` | Cloudflare zone, for example `example.com`. |
| `APPS_BASE_DOMAIN` | Shared base domain. Defaults to `example.com`. |
| `APPS_DB_DOMAIN` | Public hostname for raw ScriptDB access metadata. |
| `APPS_DB_WS_DOMAIN` | Public hostname for ScriptDB WebSocket access. |
| `APPS_DB_API_DOMAIN` | Public hostname for the HTTP API. |
| `APPS_DB_AUTH_DOMAIN` | Public hostname for the OAuth login redirect API on port `9347`. |
| `APPS_DOCKER_DOMAIN` | Public hostname for the authenticated Docker management API on port `9346`. |

Example `docker run` arguments:

```text
-e CLOUDFLARE_TUNNEL_TOKEN=<tunnel-token>
-e CLOUDFLARE_TUNNEL_ID=<tunnel-uuid>
-e CLOUDFLARE_TUNNEL_SECRET=<tunnel-secret>
-e CLOUDFLARE_ZONE_NAME=example.com
-e APPS_BASE_DOMAIN=example.com
-e APPS_DB_DOMAIN=db.example.com
-e APPS_DB_WS_DOMAIN=dbws.example.com
-e APPS_DB_API_DOMAIN=api.example.com
-e APPS_DB_AUTH_DOMAIN=auth.example.com
-e APPS_DOCKER_DOMAIN=docker.example.com
```

When an app hostname is already used by another image configuration, ScriptDB adds
the same random prefix to the conflicting hostname, for example
`a1b2c3d4-db.example.com`. `APPS_BASE_DOMAIN` remains shared and is not prefixed.

The token authenticates and starts a remotely-managed tunnel. Configure its public
hostnames and ingress services in the Cloudflare dashboard, such as WebSocket traffic
to `http://localhost:9344`, app API traffic to `http://localhost:9345`, OAuth
redirect traffic to `http://localhost:9347`, and
`APPS_DOCKER_DOMAIN` to `http://localhost:9346`. Raw TCP on
port `9343` requires a Cloudflare client-side TCP/Access flow; it is not a normal
public HTTP hostname.

Cloud images include Docker CLI support. Mount
`/var/run/docker.sock:/var/run/docker.sock` when starting the cloud container so
the management API can create, remove, and configure Docker workloads. See
`DOCKER_API.md` for routes and authentication.
