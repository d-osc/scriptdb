# @scriptdb/browser-client

Browser-compatible WebSocket client for ScriptDB. Provides the same API as `@scriptdb/client` but uses WebSocket instead of TCP, making it suitable for browser environments.

## Installation

```bash
npm install @scriptdb/browser-client
# or
bun add @scriptdb/browser-client
```

## Usage

```typescript
import { BrowserClient } from '@scriptdb/browser-client';

// Create client with URI (same format as @scriptdb/client)
const client = new BrowserClient('scriptdb://localhost:9243', {
  username: 'user',
  password: 'pass',
  secure: false,        // Use ws:// instead of wss://
  requestTimeout: 30000,
  retries: 3,
});

// Connect and authenticate
await client.connect();

// List databases
const { databases } = await client.listDatabases();
console.log('Databases:', databases);

// Create a database
await client.createDatabase('mydb');

// Execute code
const result = await client.run(`
  export const greeting = "Hello, World!";
`, 'mydb');
console.log(result);

// Close connection
client.close();
```

## Constructor

```typescript
// URI form (recommended)
new BrowserClient(uri: string, options?: ClientOptions)

// Options-only form (backward compatible)
new BrowserClient(options: ClientOptions)
```

### URI Format

Three protocol schemes are supported:

**`scriptdb://` — implicit WS proxy (default port 9243)**
Connects to WebSocket proxy at `host:(TCP port + 1)`. Use when the browser reaches the server directly on the same host.

```
scriptdb://[username:password@]host[:port]
```

- `scriptdb://localhost:9243` → `ws://localhost:9244`
- `scriptdb://admin:pw@localhost:9243` → `ws://localhost:9244` with credentials
- `scriptdb://localhost` → `ws://localhost:9244` (default port 9243, WS at +1)

**`scriptdb+ws://` — direct plaintext WebSocket (default port 80)**
For reverse proxies / tunnels without TLS. The port is the WS port directly.

```
scriptdb+ws://[username:password@]host[:port][/path]
```

- `scriptdb+ws://localhost:9244` → `ws://localhost:9244`
- `scriptdb+ws://localhost` → `ws://localhost:80`
- `scriptdb+ws://localhost/ws/path` → `ws://localhost:80/ws/path`

**`scriptdb+wss://` — direct WebSocket over TLS (default port 443)**
For Cloudflare Tunnel / nginx / Caddy with TLS termination.

```
scriptdb+wss://[username:password@]host[:port][/path]
```

- `scriptdb+wss://example.com` → `wss://example.com:443`
- `scriptdb+wss://admin:pw@example.com:8443/ws` → `wss://example.com:8443/ws` with credentials

> **Note**: `pathname` is the WS endpoint path (default `/`), not a database name.

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `host` | `string` | `localhost` | Server hostname (ignored if URI is provided) |
| `port` | `number` | `9243` | TCP port (WS port computed as `port + 1` in options-only mode) |
| `username` | `string` | - | Username (overrides URI credentials) |
| `password` | `string` | - | Password (overrides URI credentials) |
| `oauthToken` | `string` | - | Short-lived OAuth identity token issued by the ScriptDB API server |
| `secure` | `boolean` | `false` | Use `wss://` instead of `ws://` |
| `authSecure` | `boolean` | same as `secure` | Tell the proxy that authenticated server mode is required, independently of WebSocket TLS |
| `wsPath` | `string` | `/` | WS endpoint path (only for `scriptdb+ws://` / `scriptdb+wss://`) |
| `requestTimeout` | `number` | `120000` | Request timeout in ms (0 = disabled) |
| `logger` | `Logger` | - | Custom logger with `debug` / `info` / `warn` / `error` |

Explicit options override URI-derived values.

## API Methods

### Connection

```typescript
// Connect to server
await client.connect();

// Check connection status
client.connected; // boolean

// Close connection
client.close();

// Disconnect (alias for close)
await client.disconnect();

// Destroy client completely (stops reconnection)
client.destroy();
```

### Database Operations

```typescript
// List all databases
const { databases, count } = await client.listDatabases();

// Create a database
await client.createDatabase('mydb');

// Remove a database
await client.removeDatabase('mydb');

// Rename a database
await client.renameDatabase('oldname', 'newname');

// Save database to disk
await client.saveDatabase('mydb');

// Update database metadata
await client.updateDatabase('mydb', { /* metadata */ });
```

### Code Execution

```typescript
// Execute code in a database
const result = await client.run(`
  export const data = { message: "Hello" };
  console.log("Executed!");
`, 'mydb');

// Result contains:
// - namespace: exported values
// - logs: console output
```

### Authentication

```typescript
// Login with credentials
await client.login('username', 'password');

// Logout
await client.logout();
```

For a token returned by ScriptDB's GitHub/Google OAuth popup:

```typescript
const client = new BrowserClient({
  host: 'localhost',
  port: 9243,
  oauthToken,
  secure: false,   // WebSocket transport TLS
  authSecure: true // authenticated server mode
});
await client.connect();
```

### Server Info

```typescript
const info = await client.getInfo();
```

### Low-level Execute

```typescript
// Execute arbitrary command
const result = await client.execute({
  action: 'script-code',
  data: { code: '...', databaseName: 'mydb' }
});
```

## Features

- **URI Parsing**: Supports scriptdb://, ws://, http:// URIs
- **Auto-reconnect**: Automatic reconnection with exponential backoff
- **Token Management**: Automatic token handling and refresh support
- **Request Queue**: Handles concurrent requests with queue management
- **Logging**: Configurable logging with automatic credential masking
- **TypeScript**: Full TypeScript support

## WebSocket Proxy

This client connects to a WebSocket proxy server (typically running on TCP port + 1). The proxy handles communication with the ScriptDB TCP server.

```
Browser -> WebSocket (port 9244) -> Proxy -> TCP (port 9243) -> ScriptDB Server
```

## Compatibility with @scriptdb/client

The API is designed to be compatible with `@scriptdb/client`:

```typescript
// Node.js (TCP)
import { ScriptDBClient } from '@scriptdb/client';

// Browser (WebSocket)
import { ScriptDBClient } from '@scriptdb/browser-client';

// Same API
const client = new ScriptDBClient('scriptdb://localhost:9243', options);
await client.connect();
```

## CLI Tool

ScriptDB also provides a CLI tool for server management:

```bash
# Install CLI globally
npm install -g @scriptdb/cli

# Start server
scriptdb start

# Start server in background (daemon mode with PM2)
scriptdb start -d

# Check server status
scriptdb status

# View real-time logs
scriptdb logs

# Monitor performance
scriptdb monit

# Stop server
scriptdb stop

# Restart server
scriptdb restart -d

# Start interactive shell
scriptdb shell
```

## Changelog

### 1.1.2 (2025-01-16)

**Added**
- Native `scriptdb logs` command to view real-time logs
- Native `scriptdb monit` command to monitor performance
- Native `scriptdb restart` command to restart the server
- Native `scriptdb stop` command to stop the server
- ESLint configuration for TypeScript linting

**Fixed**
- Fixed TypeScript module resolution errors
- Improved error handling and Windows compatibility

## License

MIT
