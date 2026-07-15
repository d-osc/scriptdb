# ScriptDB Server Application

This is the main application for running the ScriptDB server.

## Installation

```bash
bun install
```

## Development

Run the server in development mode with auto-reload:

```bash
bun run dev
```

## Production

Start the server:

```bash
bun run start
```

Build the application:

```bash
bun run build
```

## Configuration

The server will create a `.scriptdb` directory in your home folder with the following structure:

- `databases/` - Database files
- `plugins/` - Custom plugins
- `services/` - Services
- `clients/` - Client configurations
- `config.json` - Server configuration

Edit `~/.scriptdb/config.json` to customize server settings.

Default ports:

- `9243` ScriptDB protocol
- `9244` browser WebSocket proxy
- `9245` user-defined HTTP APIs
- `9246` authenticated Docker management API (`9346` inside Docker images)
- `9247` OAuth login redirect HTTP API (`9347` inside Docker images)

The GUI authenticates the Docker API with the current ScriptDB OAuth session.
See `../../DOCKER_API.md`.

Cloudflare defaults for new Docker run configurations are read from
`apps/server/.env`:

- `CLOUDFLARE_TUNNEL_TOKEN`
- `CLOUDFLARE_TUNNEL_ID`
- `CLOUDFLARE_TUNNEL_SECRET`
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_ZONE_ID`
- `CLOUDFLARE_ZONE_NAME`
- `APPS_BASE_DOMAIN`
- `APPS_DB_DOMAIN`
- `APPS_DB_WS_DOMAIN`
- `APPS_DB_API_DOMAIN`
- `APPS_DB_AUTH_DOMAIN`
- `APPS_DOCKER_DOMAIN`

When only `APPS_BASE_DOMAIN` is set, the DB, WebSocket, API, auth, and Docker
domains default to `db.`, `dbws.`, `api.`, `auth.`, and `docker.` under that
base domain.
