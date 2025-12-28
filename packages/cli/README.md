# ScriptDB CLI

Command-line interface for ScriptDB - Database management with TypeScript scripting.

## Installation

### From Binary (Info Only)

Pre-built binaries are available for download:

- **Linux x64**: `scriptdb-linux-x64`
- **Linux ARM64**: `scriptdb-linux-arm64`
- **Linux x64 (musl)**: `scriptdb-linux-x64-musl`
- **Linux ARM64 (musl)**: `scriptdb-linux-arm64-musl`
- **macOS x64 (Intel)**: `scriptdb-darwin-x64`
- **macOS ARM64 (Apple Silicon)**: `scriptdb-darwin-arm64`
- **Windows x64**: `scriptdb-windows-x64.exe`

**Note**: These binaries are standalone info-only builds. They show help/version but don't include server functionality. For full functionality, install from source.

Make it executable (Linux/macOS):
```bash
chmod +x scriptdb-*
sudo mv scriptdb-* /usr/local/bin/scriptdb
```

### From Source (Recommended for Full Functionality)

```bash
bun install
bun run build:all
```

## Usage

### Server Management

Start the server in daemon mode (background):
```bash
scriptdb start -d
```

Start the server in foreground:
```bash
scriptdb start
```

Stop the server:
```bash
scriptdb stop
```

Restart the server:
```bash
scriptdb restart -d
```

Check server status:
```bash
scriptdb status
```

View server logs:
```bash
scriptdb logs
```

### Interactive Shell

Start the interactive shell (requires server to be running):
```bash
scriptdb shell
```

Shell commands:
- `.exit`, `.quit` - Exit the shell
- `.help` - Show help
- `.dbs` - List all databases
- `.use <name>` - Switch to a database
- `.create <name>` - Create a new database

Execute TypeScript code:
```bash
> const x = 1 + 1
> x
2
> [1,2,3].map(n => n * 2)
[2, 4, 6]
```

### Configuration

Configuration file: `~/.scriptdb/config.json`

Example:
```json
{
  "host": "localhost",
  "port": 1234,
  "users": [
    {
      "username": "admin",
      "password": "your-password",
      "hash": false
    }
  ],
  "folder": "databases",
  "secure": false
}
```

## Building

### Build for all platforms (local)

```bash
bun run build:binary
```

### Build using Docker (recommended for cross-platform)

```bash
bun run build:docker
```

This will build binaries for all platforms inside a Docker container.

### Build for specific platform

```bash
bun run build:linux-x64
bun run build:linux-arm64
bun run build:windows-x64
bun run build:darwin-x64
bun run build:darwin-arm64
bun run build:linux-x64-musl
bun run build:linux-arm64-musl
```

## Development

```bash
bun run dev
```

## Files

- PID file: `~/.scriptdb/scriptdb.pid`
- Log file: `~/.scriptdb/scriptdb.log`
- Config file: `~/.scriptdb/config.json`
- Databases: `~/.scriptdb/databases/`

## License

MIT
