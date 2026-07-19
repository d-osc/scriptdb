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
- `3000` standalone GUI + OAuth + Cloudflare + Server management HTTP API (`apps/app`)

Cluster, Harbor, ingress-nginx, and Cloudflare configuration now lives under
`../../infra`.
