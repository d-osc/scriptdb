# ScriptDB Server

Server module for hosting and running ScriptDB instances with authentication, sandboxing, and command execution.

A single `server()` call starts **three** listening ports from one process:

| Port (relative) | Default | Purpose |
|---|---|---|
| `port` | 9243 | TCP database protocol — used by `@scriptdb/client` (Node) |
| `port + 1` | 9244 | WebSocket proxy — used by `@scriptdb/browser-client` (browsers) |
| `port + 2` | 9245 | HTTP server — exposes user-defined APIs created via the GUI |

This means one server can serve Node clients, browser clients, and external HTTP consumers at the same time.

## Installation

```bash
npm install @scriptdb/server
# or
yarn add @scriptdb/server
# or
bun add @scriptdb/server
```

## Quick Start

```typescript
import { server } from '@scriptdb/server';

// Reads config from ~/.scriptdb/config.json (created on first run)
await server();
```

## Configuration

The server merges three layered sources (later wins):

1. **`~/.scriptdb/config.json`** — the on-disk config file
2. **Environment variables** — useful for containers / 12-factor deployments
3. **`SCRIPTDB_AUTH_MODE`** — switches between open and user-authenticated modes

### Configuration File

```json
{
  "host": "0.0.0.0",
  "port": 9243,
  "users": [
    { "username": "admin", "password": "password123" }
  ],
  "folder": "databases",
  "secure": false
}
```

### Options

| Key | Type | Default | Description |
|---|---|---|---|
| `host` | `string` | `0.0.0.0` | Bind address (use `0.0.0.0` for Docker) |
| `port` | `number` | `9243` | TCP database protocol port |
| `wsPort` | `number` | `port + 1` | WebSocket proxy port (auto-derived if not set) |
| `apiPort` | `number` | `port + 2` | HTTP API server port (auto-derived if not set) |
| `users` | `User[]` | anonymous | User list (see below) |
| `folder` | `string` | `databases` | Database storage folder (relative to `~/.scriptdb/`) |
| `secure` | `boolean` | `false` | Require authentication + TLS for the WS proxy |
| `serverSecret` | `string` | env | JWT signing secret (defaults to `SCRIPTDB_JWT_SECRET`) |

### Users

Each user object can contain:

```json
{
  "username": "string",
  "password": "string",        // plain text (server hashes it on first run)
  "hash": false,                // set true if `password` is already a bcrypt hash
  "algorithm": "bcrypt"         // "bcrypt" | "sha256" | "sha512"
}
```

A `users` value of `["alice", "bob"]` (array of strings) is accepted and treated as usernames with empty passwords.

### Environment Variables

| Variable | Description |
|---|---|
| `SCRIPTDB_HOST` | Override `host` |
| `SCRIPTDB_PORT` | Override `port` |
| `SCRIPTDB_WS_PORT` | Override `wsPort` |
| `SCRIPTDB_API_PORT` | Override `apiPort` |
| `SCRIPTDB_JWT_SECRET` | JWT signing secret (≥ 32 chars recommended) |
| `SCRIPTDB_SECURE` | `1`/`true`/`yes` → enable `secure` mode |
| `SCRIPTDB_AUTH_MODE` | `none` (open) or `users` (requires `SCRIPTDB_USERS_JSON`) |
| `SCRIPTDB_USERS_JSON` | JSON array of `{username,password}` when `AUTH_MODE=users` |
| `SCRIPTDB_AUTH_PUBLIC_URL` | Public URL of the OAuth API server |
| `SCRIPTDB_AUTH_ALLOWED_ORIGINS` | Comma-separated list of allowed `return_origin` values |
| `SCRIPTDB_AUTH_ALLOWLIST` | Comma-separated emails/usernames/`provider:value`/`@domain`/`*` |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth app credentials |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth app credentials |

### `SCRIPTDB_AUTH_MODE`

Two presets for containerized deployments that don't want to ship a `config.json`:

```bash
# Open mode — anonymous access (suitable for local dev or trusted networks)
SCRIPTDB_AUTH_MODE=none

# Users mode — pre-seed users from env
SCRIPTDB_AUTH_MODE=users
SCRIPTDB_USERS_JSON='[{"username":"admin","password":"s3cret"}]'
```

## Programmatic Usage

### Basic Server

```typescript
import { server } from '@scriptdb/server';
await server();
```

### OAuth-Enabled Server (GitHub + Google)

```bash
# .env
SCRIPTDB_SECURE=true
SCRIPTDB_JWT_SECRET=change-me-to-a-32-char-random-string
SCRIPTDB_AUTH_PUBLIC_URL=https://db.example.com
SCRIPTDB_AUTH_ALLOWED_ORIGINS=https://app.example.com
SCRIPTDB_AUTH_ALLOWLIST=you@example.com,@your-domain.com
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

```typescript
import { server } from '@scriptdb/server';
await server();
```

OAuth callback paths (register these with your OAuth provider):

```
GET /_scriptdb/auth/github/callback
GET /_scriptdb/auth/google/callback
```

Allowlist entries can be exact emails/usernames, `github:value` / `google:value`, an email domain (`@example.com`), or `*`. An empty allowlist denies all OAuth identities.

## Storage Layout

The server creates `~/.scriptdb/` on first run:

```
~/.scriptdb/
├── config.json              # server config
├── databases/               # JSON files per collection
│   └── mydb/
│       ├── users.json
│       └── products.json
├── apis/                    # user-defined API definitions
│   └── hello.json
├── middleware/              # middleware definitions
│   └── logger.json
└── plugins/                 # plugin source files (TypeScript)
    └── my-plugin.ts
```

Each top-level folder is backed by a separate `Storage` instance with its own git history at `~/.scriptdb/.git/`.

## HTTP API Server

The HTTP server on `apiPort` (default `port + 2`) exposes user-defined APIs. Each `apis/<name>.json` file has the shape:

```json
{
  "name": "hello",
  "method": "GET",
  "path": "/hello",
  "handler": {
    "kind": "inline",
    "code": "export default (input) => ({ message: 'hello', input })"
  }
}
```

Once saved, the API is reachable at:

```
GET http://localhost:9245/hello
```

Request body is parsed as JSON and passed to the handler as `input`. The handler's return value is serialized as the response body. CORS is open (`*`).

Create APIs through the ScriptDB GUI, the browser client (`client.saveApi`), or by writing JSON files directly into `~/.scriptdb/apis/`.

## WebSocket Proxy

The WS proxy on `wsPort` (default `port + 1`) bridges browser clients (which can't speak raw TCP) to the database protocol. Browser clients use `scriptdb://`, `scriptdb+ws://`, or `scriptdb+wss://` URIs that target this port.

```
Browser  →  WS (port 9244)  →  Proxy  →  TCP (port 9243)  →  Database
```

If TLS is enabled, the proxy uses `wss://` and expects the same certificate as the TCP server.

## TLS / SSL

```json
{
  "host": "0.0.0.0",
  "port": 9243,
  "secure": true,
  "tlsOptions": {
    "key": "./server-key.pem",
    "cert": "./server-cert.pem",
    "ca": "./ca-cert.pem",
    "rejectUnauthorized": true
  }
}
```

When `secure: true`, both the TCP server and the WS proxy use TLS.

## Authentication

The server supports username/password authentication with bcrypt hashing:

```json
{
  "username": "user",
  "password": "plain-text-password"
}
```

```json
{
  "username": "user",
  "password": "$2b$10$N9qo8uLOickgx2ZMRZoMyeIcnmVoKSj.9iECkZXod4HPnywpQqWu",
  "hash": true,
  "algorithm": "bcrypt"
}
```

For GitHub/Google OAuth, see the [OAuth section](#oauth-enabled-server-github--google) above.

## Worker Threads

The server uses worker threads for:

- **bcrypt operations** — password hashing and verification
- **VM execution** — running user code in isolation
- **Payload validation** — validating incoming requests

This keeps the main thread responsive; long-running scripts don't block authentication or other commands.

## Rate Limiting

```json
{
  "rateLimiting": {
    "ipFailWindowMs": 900000,
    "maxLoginAttempts": 5,
    "lockDurationMs": 1800000
  }
}
```

## API

### `server(): Promise<void>`

Starts the database server, WS proxy, and HTTP API server using the merged configuration.

```typescript
import { server } from '@scriptdb/server';
await server();
```

### Additional Exports

```typescript
import { server, getHomeDir, getHomePath } from '@scriptdb/server';
import type { SocketCommandSender, CriticalSocketCommandSender } from '@scriptdb/server';
```

- `getHomeDir()` — returns `~/.scriptdb`
- `getHomePath(relative)` — returns `path.join(getHomeDir(), relative)`

## Examples

### Production Server (Docker)

```typescript
import { server } from '@scriptdb/server';

// All config comes from env vars in containers — no config.json needed
// Host must be 0.0.0.0 for Docker port publishing to work
await server();
```

```bash
docker run -p 9243-9245:9243-9245 \
  -e SCRIPTDB_HOST=0.0.0.0 \
  -e SCRIPTDB_AUTH_MODE=users \
  -e SCRIPTDB_USERS_JSON='[{"username":"admin","password":"s3cret"}]' \
  -v scriptdb_data:/root/.scriptdb \
  scriptdb/server
```

### Development Setup

```typescript
import { server } from '@scriptdb/server';
await server();
// Listen on:
//   tcp://localhost:9243  (TCP — Node client)
//   ws://localhost:9244   (WS  — browser client)
//   http://localhost:9245 (HTTP — user APIs)
```

## Error Handling

The server validates configuration values and exits with a clear message if:

- Config file exists but is unparseable
- `port` / `apiPort` are out of range (falls back to defaults with a warning)
- Database folder exists but is not a directory
- VM or Storage initialization fails
- `SCRIPTDB_AUTH_MODE=users` is set with invalid `SCRIPTDB_USERS_JSON`

## Logging

The server logs:

- Startup (host, ports, folder paths)
- Authentication attempts and failures
- Command execution errors (success logs go to your custom logger if configured)
- WS proxy and API HTTP server status

## Development

```bash
# Install dependencies
bun install

# Run in development mode (watches vm, storage, system-modules too)
bun run dev

# Build
bun run build

# Test
bun test
```

## CLI Tool

ScriptDB provides a CLI for server management:

```bash
# Install CLI globally
npm install -g @scriptdb/cli

# Start in foreground
scriptdb start

# Start as daemon (PM2)
scriptdb start -d

# Status, logs, monitor, restart, stop
scriptdb status
scriptdb logs
scriptdb monit
scriptdb restart -d
scriptdb stop

# Interactive shell
scriptdb shell

# Package management (server-side workspace)
scriptdb add lodash
scriptdb add axios express
scriptdb remove lodash
scriptdb add --local lodash    # local to a single project
```

### CLI Configuration

The CLI reads from `~/.scriptdb/config.json` (same format as above).

### Process Management

Daemon mode uses PM2 — files are stored in `~/.scriptdb/`:
- `ecosystem.config.js` — PM2 config
- `pm2-*.log` — rotated log files

## Changelog

### 1.1.4

**Added**
- HTTP server on `apiPort` (default `port + 2`) for user-defined APIs
- WebSocket proxy auto-started on `port + 1` for browser clients
- API / middleware / plugin / package management protocol actions
- OAuth (GitHub/Google) with allowlist
- `SCRIPTDB_AUTH_MODE` env var (none/users presets)
- Four-folder storage layout (`databases/`, `apis/`, `middleware/`, `plugins/`)

### 1.1.2 (2025-01-16)

**Added**
- Native `scriptdb logs` command to view real-time logs
- Native `scriptdb monit` command to monitor performance
- Native `scriptdb restart` command to restart the server
- Native `scriptdb stop` command to stop the server
- ESLint configuration for TypeScript linting

**Fixed**
- Fixed TypeScript type mismatch in users config normalization
- Fixed TypeScript "used before assigned" error for storage variable
- Fixed TypeScript module resolution errors
- Improved error handling and Windows compatibility

## License

MIT
