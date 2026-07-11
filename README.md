# ScriptDB

A powerful script database management system with a monorepo architecture. ScriptDB provides a comprehensive solution for storing, managing, and executing TypeScript/JavaScript code snippets in a secure sandboxed environment.

[![Version](https://img.shields.io/badge/version-1.1.4-blue)](https://github.com/your-username/scriptdb)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

## Overview

ScriptDB is a modular system that allows you to create, store, update, and execute code snippets in a secure environment. It features:

- **Secure Code Execution**: TypeScript/JavaScript code execution in a sandboxed VM
- **Version Control**: Git-based storage with full version control capabilities
- **Module System**: Dynamic module loading and resolution
- **WebSocket Server**: Real-time communication with bidirectional messaging
- **GUI Application**: Browser-based code editor with Monaco Editor
- **CLI Tools**: Command-line interface for server management
- **Type Safety**: Full TypeScript support with type definitions

## Architecture

```
scriptdb/
├── apps/                    # Applications
│   ├── gui/                 # Browser-based GUI application
│   ├── server/              # WebSocket server application
│   └── cli/                 # Command-line interface
├── packages/                # Shared packages
│   ├── browser-client/      # WebSocket client for browser
│   ├── client/              # Node.js client library
│   ├── server/              # Server protocol implementation
│   ├── storage/             # Git-based storage module
│   ├── system-modules/      # Built-in system modules
│   └── vm/                  # Virtual Machine for code execution
├── .github/                 # GitHub configuration
├── package.json             # Root package.json with workspace configuration
├── tsconfig.json            # TypeScript configuration
└── README.md                # This file
```

## Features

### Core Features
- **Secure VM**: Sandboxed execution environment for TypeScript/JavaScript
- **Git Storage**: Version-controlled database storage
- **Module Resolution**: Dynamic module loading with `@db/` imports
- **Type Definitions**: Auto-generated TypeScript definitions for databases

### Server Features
- **WebSocket Protocol**: Real-time bidirectional communication
- **Authentication**: Secure username/password authentication
- **IP Lockout**: Configurable failed login attempt protection
- **Database Management**: Create, read, update, delete, rename operations
- **Code Execution**: Run code with context injection

### GUI Features
- **Monaco Editor**: Full-featured TypeScript editor with IntelliSense
- **Tab Management**: Multiple editor tabs with dirty state tracking
- **Database Browser**: Sidebar with database list and content loading
- **Output Panel**: Console output with expandable objects
- **Context Menu**: Right-click menu for common operations
- **Custom Dialogs**: Beautiful animated dialogs for confirmations and input

## Installation

### From NPM

```bash
npm install -g @scriptdb/cli
```

### From Source

```bash
# Clone the repository
git clone https://github.com/your-username/scriptdb.git
cd scriptdb

# Install dependencies
bun install

# Build all packages
bun run build

# Link CLI globally
bun link
```

## Quick Start

### Using the CLI

```bash
# Start the server
scriptdb start

# View server status
scriptdb status

# View logs
scriptdb logs

# Stop the server
scriptdb stop

# Restart the server
scriptdb restart
```

### Using the GUI

```bash
# Start the GUI development server
cd apps/gui
bun run dev

# Open http://localhost:5173
```

### Using the Browser Client

```typescript
import BrowserClient from '@scriptdb/browser-client';

// Initialize the client
const client = new BrowserClient({
  host: 'localhost',
  port: 9243,
  username: 'admin',
  password: 'admin123'
});

// Connect to the server
await client.connect();

// List databases
const result = await client.listDatabases();
console.log(result.databases);

// Run code
const output = await client.run('console.log("Hello, World!")', 'my-db');
```

### Using the Node.js Client

```typescript
import { ScriptDBClient } from '@scriptdb/client';

// Initialize the client
const client = new ScriptDBClient({
  host: 'localhost',
  port: 9243,
  username: 'admin',
  password: 'admin123'
});

// Connect to the server
await client.connect();

// Create a database
await client.createDatabase('my-scripts');

// Run code
const result = await client.run('return 1 + 1', 'my-scripts');
```

## Database URI Format

ScriptDB uses a URI format for connections:

```
scriptdb://[username:password@]host:port/
scriptdb+ws://[username:password@]host[:port][/path]   # WebSocket (reverse proxy / Cloudflare Tunnel)
scriptdb+wss://[username:password@]host[:port][/path]  # WebSocket over TLS
```

Examples:
- `scriptdb://localhost:9243/` - Anonymous connection (raw TCP)
- `scriptdb://admin:admin123@localhost:9243/` - Authenticated connection (raw TCP)
- `scriptdb+ws://localhost:9244/` - Direct to server WS proxy (TCP server port + 1)
- `scriptdb+wss://admin:admin123@db.example.com/` - Through Cloudflare Tunnel / reverse proxy

## Configuration

Configuration is stored in `~/.scriptdb/config.json`:

```json
{
  "port": 9243,
  "host": "0.0.0.0",
  "storage": "~/.scriptdb/storage",
  "enableIpLockout": true,
  "ipFailWindowMs": 900000,
  "maxLoginAttempts": 5,
  "lockDurationMs": 900000
}
```

## System Modules

ScriptDB provides built-in system modules:

- `create(name, code)` - Create a new database
- `update(name, code)` - Update an existing database
- `remove(name)` - Delete a database
- `save(name, code)` - Alias for update
- `read(name)` - Read database content

Example:
```typescript
// Using system modules in your code
const db = create('my-db', `
  export const greet = (name: string) => `Hello, ${name}!`;
`);

// Update the database
update('my-db', `
  export const greet = (name: string) => `Hi, ${name}!`;
  export const farewell = (name: string) => `Goodbye, ${name}!`;
`);

// Read content
const content = read('my-db');

// Delete
remove('my-db');
```

## Development

### Available Scripts

```bash
# Development
bun dev                  # Start development servers

# Building
bun build                # Build all packages
bun run build:cli        # Build CLI
bun run build:gui        # Build GUI
bun run build:server     # Build server

# Testing
bun test                 # Run all tests
bun run test:vm          # Test VM package

# Type Checking
bun typecheck            # Run type checking

# Linting
bun lint                 # Run ESLint
```

### GUI Development

```bash
cd apps/gui
bun run dev              # Start dev server
bun run build            # Build for production
bun run preview          # Preview production build
```

### Server Development

```bash
cd apps/server
bun run dev              # Start dev server with hot reload
bun run start            # Start production server
```

## Version History

See [CHANGELOG.md](CHANGELOG.md) for detailed version history.

### Recent Versions
- **1.1.4** - Added WebSocket transport (`scriptdb+ws://` / `scriptdb+wss://`) to Node client
- **1.1.3** - Added `execute()` method to browser-client
- **1.1.1** - Added database content loading (`get-db`)
- **1.1.0** - Added IP lockout configuration
- **1.0.10** - Added custom dialog system
- **1.0.9** - Reverted split editor feature
- **1.0.8** - Added native scriptdb commands

## License

MIT License - see LICENSE file for details
