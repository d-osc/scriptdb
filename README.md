# ScriptDB Monorepo

A powerful script database management system with a monorepo architecture using Bun as the package manager. ScriptDB provides a comprehensive solution for storing, managing, and executing TypeScript/JavaScript code snippets in a secure sandboxed environment.

## Overview

ScriptDB is a modular system that allows you to create, store, update, and execute code snippets in a secure environment. It features:

- **Secure Code Execution**: TypeScript/JavaScript code execution in a sandboxed VM
- **Version Control**: Git-based storage with full version control capabilities
- **Module System**: Dynamic module loading and resolution
- **API Server**: RESTful API for managing scripts and databases
- **Type Safety**: Full TypeScript support with type definitions

## Architecture

```
script-db/
├── apps/                    # Applications
│   └── api/                 # API server application
├── packages/                # Shared packages
│   ├── client/              # Client library for ScriptDB API
│   ├── dmr/                 # Database Module Resolver
│   ├── pmr/                 # Plugin Module Resolver
│   ├── server/              # API server implementation
│   ├── storage/             # Git-based storage module
│   ├── system-modules/      # Built-in system modules
│   └── vm/                  # Virtual Machine for code execution
├── .github/                 # GitHub configuration
├── package.json             # Root package.json with workspace configuration
├── tsconfig.json            # TypeScript configuration
└── README.md                # This file
```

## Packages

### @scriptdb/client

Client library for interacting with the ScriptDB API. Provides a simple interface for managing scripts and databases.

### @scriptdb/server

Implementation of the ScriptDB API server. Provides RESTful endpoints for managing scripts and databases.

### @scriptdb/vm

Virtual Machine for executing TypeScript/JavaScript code in a secure sandboxed environment.

### @scriptdb/storage

Git-based storage module that provides version control for scripts and databases.

### @scriptdb/dmr

Database Module Resolver that enables dynamic loading of modules from directories.

### @scriptdb/pmr

Plugin Module Resolver that enables dynamic loading of plugins from directories.

### @scriptdb/system-modules

Built-in system modules for creating, updating, removing, and saving code snippets.

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) installed on your machine
- [Git](https://git-scm.com/) for version control

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/script-db.git
cd script-db

# Install dependencies
bun install

# Build all packages
bun run build
```

### Available Scripts

```bash
# Development
bun dev                  # Start development servers for all packages/apps

# Building
bun build                # Build all packages/apps
bun run build:client     # Build only the client package
bun run build:server     # Build only the server package
bun run build:storage    # Build only the storage package
bun run build:vm         # Build only the VM package

# Testing
bun test                 # Run tests for all packages/apps
bun run test:client      # Test only the client package
bun run test:server      # Test only the server package

# Linting
bun lint                 # Run linting for all packages/apps
bun run lint:fix         # Fix linting issues

# Type Checking
bun typecheck            # Run type checking for all packages/apps

# Cleaning
bun clean                # Clean build outputs for all packages/apps
```

### Working with Workspaces

To run commands in a specific package:

```bash
bun run --filter <package-name> <command>
```

Example:
```bash
bun run --filter @scriptdb/client dev
bun run --filter @scriptdb/server test
```

## Quick Start

### 1. Start the API Server

```bash
# Start the server in development mode
bun run --filter @scriptdb/server dev

# Or build and start in production mode
bun run build:server
bun run --filter @scriptdb/server start
```

### 2. Use the Client Library

```typescript
import { ScriptDBClient } from '@scriptdb/client';

// Initialize the client
const client = new ScriptDBClient({
  baseUrl: 'http://localhost:3000',
  apiKey: 'your-api-key'
});

// Create a new database
const database = await client.createDatabase('my-scripts');

// Add a script
const script = await database.addScript('greeting', `
  function greet(name: string) {
    return \`Hello, \${name}!\`;
  }
`);

// Execute the script
const result = await client.executeScript(script.id, { name: 'World' });
console.log(result); // "Hello, World!"
```

### 3. Use the VM Directly

```typescript
import { VM } from '@scriptdb/vm';

// Create a VM instance
const vm = new VM();

// Register a module
vm.register({
  greet: (name: string) => `Hello, ${name}!`
});

// Execute code
const result = await vm.run('greet("World")');
console.log(result); // "Hello, World!"
```

## Examples

### Creating a Simple Script Database

```typescript
import { Storage } from '@scriptdb/storage';
import { VM } from '@scriptdb/vm';

// Initialize storage
const storage = new Storage('./my-scripts');
await storage.initialize();

// Add a script
await storage.addFile('math.ts', `
  export const add = (a: number, b: number) => a + b;
  export const subtract = (a: number, b: number) => a - b;
`);

// Commit changes
await storage.commit('Add math functions');

// Create a VM and load the module
const vm = new VM();
const math = await import('./my-scripts/math.ts');

// Register the module
vm.register(math);

// Execute code
const result = await vm.run('add(5, 3)');
console.log(result); // 8
```

### Using System Modules

```typescript
import { SystemModuleResolver } from '@scriptdb/system-modules';

// Get system modules
const context = await SystemModuleResolver();

// Create a new module
context.create('utils', `
  export const formatDate = (date: Date): string => {
    return date.toISOString().split('T')[0];
  }
  
  export const capitalize = (str: string): string => {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
`);

// Update an existing module
context.update('utils', 'formatDate', (date: Date) => {
  return date.toLocaleDateString();
});
```

## Development

### Adding New Packages

1. Create a new directory in `packages/` or `apps/`
2. Add a `package.json` with the package name
3. Run `bun install` to update the workspace

### Testing

```bash
# Run all tests
bun test

# Run tests for a specific package
bun run --filter @scriptdb/client test

# Run tests in watch mode
bun run test:client --watch
```

### Building

```bash
# Build all packages
bun build

# Build a specific package
bun run --filter @scriptdb/client build
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for your changes
5. Ensure all tests pass
6. Submit a pull request

## License

MIT