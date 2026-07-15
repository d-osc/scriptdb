# ScriptDB Docker Management API

The Docker management API controls images, containers, and saved run configs on
the same machine that is running ScriptDB. It runs separately from user APIs:

- Host development: `http://localhost:9246`
- Docker cloud image: `http://localhost:9346`
- Default published port: `19346:9346`
- Cloudflare hostname: the value of `APPS_DOCKER_DOMAIN`

## Authentication

Every `/v1/*` route uses the OAuth session from the ScriptDB GUI:

```http
Authorization: Bearer <ScriptDB OAuth token>
```

`GET /health` is public and does not expose Docker inventory.

## Routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service health |
| `GET` | `/v1/inventory` | Images and containers |
| `POST` | `/v1/images/build` | Build an image and save its initial env-backed runtime config |
| `DELETE` | `/v1/images` | Remove an image |
| `GET` | `/v1/containers?imageRef=...` | List containers for an image |
| `POST` | `/v1/containers` | Create/run a container |
| `POST` | `/v1/containers/:id/stop` | Stop a container |
| `DELETE` | `/v1/containers/:id?force=true` | Remove a container |
| `GET` | `/v1/configs?imageRef=...` | Read saved runtime config |
| `GET` | `/v1/configs/default` | Read new-container defaults from the server environment |
| `PUT` | `/v1/configs` | Create or update runtime config |
| `DELETE` | `/v1/configs` | Delete runtime config |

The default config reads `CLOUDFLARE_TUNNEL_TOKEN`,
`CLOUDFLARE_TUNNEL_ID`, `CLOUDFLARE_TUNNEL_SECRET`,
`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_ZONE_ID`,
`CLOUDFLARE_ZONE_NAME`, `APPS_BASE_DOMAIN`, `APPS_DB_DOMAIN`,
`APPS_DB_WS_DOMAIN`, `APPS_DB_API_DOMAIN`, `APPS_DB_AUTH_DOMAIN`,
and `APPS_DOCKER_DOMAIN`
from the ScriptDB server environment. These values are copied into the run
configuration for a new image and are not added to Docker build layers.

Example runtime config update:

```json
{
  "imageRef": "scriptdb-server-ab12cd34:cloud",
  "config": {
    "containerName": "scriptdb-cloud",
    "ports": ["19343:9343", "19344:9344", "19345:9345", "19346:9346", "19347:9347"],
    "envVars": ["APPS_DOCKER_DOMAIN=docker.example.com"],
    "volumes": ["/var/run/docker.sock:/var/run/docker.sock"]
  }
}
```

## Cloud Docker access

The cloud image includes the Docker CLI. To manage the host daemon, run it with:

```text
/var/run/docker.sock:/var/run/docker.sock
```

This mount grants host-level Docker control. The service is intended for the
ScriptDB GUI running against that machine and uses the existing OAuth login.
Keep port `9346` private or behind Cloudflare Access.
