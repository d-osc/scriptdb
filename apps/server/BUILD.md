# ScriptDB Server - Build Guide

This guide explains how to build ScriptDB Server binaries for multiple platforms.

## Build Process Overview

The build uses a two-step process to handle Bun's workspace dependency resolution:

1. **Bundle**: Creates a single `bundle.js` file containing all source code and dependencies
2. **Compile**: Compiles the bundle into platform-specific executable binaries

## Prerequisites

- [Bun](https://bun.sh) v1.3.2 or later
- For Docker builds: [Docker](https://www.docker.com/) installed and running

## Quick Start

### Build All Platforms

```bash
cd apps/server
bun run build:binary
```

This will create binaries for all supported platforms in `apps/server/dist/`:
- `scriptdb-linux-x64` - Linux x86_64
- `scriptdb-linux-arm64` - Linux ARM64
- `scriptdb-linux-x64-musl` - Linux x86_64 (musl libc)
- `scriptdb-linux-arm64-musl` - Linux ARM64 (musl libc)
- `scriptdb-windows-x64.exe` - Windows x86_64
- `scriptdb-darwin-x64` - macOS Intel
- `scriptdb-darwin-arm64` - macOS Apple Silicon

### Build Specific Platform

```bash
cd apps/server

# Linux x64
bun run build:linux-x64

# Windows x64
bun run build:windows-x64

# macOS ARM64 (Apple Silicon)
bun run build:darwin-arm64
```

## Docker Build

For consistent cross-platform builds:

```bash
cd apps/server
bun run build:binary:docker
```

This uses Docker to build all binaries in a consistent environment.

## Build Scripts

### Available Scripts

- `bun run bundle` - Create the bundled JavaScript file
- `bun run build:binary` - Build all platform binaries
- `bun run build:binary:docker` - Build using Docker
- `bun run build:linux-x64` - Build Linux x64 binary
- `bun run build:linux-arm64` - Build Linux ARM64 binary
- `bun run build:windows-x64` - Build Windows x64 binary
- `bun run build:darwin-x64` - Build macOS Intel binary
- `bun run build:darwin-arm64` - Build macOS ARM64 binary
- `bun run build:linux-x64-musl` - Build Linux x64 musl binary
- `bun run build:linux-arm64-musl` - Build Linux ARM64 musl binary

### Build Process Details

Each platform build:
1. Runs `prebuild:binary` - Builds all workspace packages
2. Runs `bundle` - Creates `dist/bundle.js`
3. Compiles the bundle with Bun's `--compile` flag for the target platform

## Troubleshooting

### Dependency Resolution Issues

If you encounter dependency resolution errors:

```bash
# From project root
rm -rf node_modules bun.lock
bun install
bun run build
```

### Missing Dependencies

The following dependencies are required at the root level:
- `simple-git` - Git operations in storage module
- `jsonwebtoken` - JWT authentication
- `ps-list` - Process management
- Workspace packages: `@scriptdb/client`, `@scriptdb/server`, `@scriptdb/cli`

These are already configured in the root `package.json`.

### Shell Command

Note: The `shell` command is currently disabled in compiled binaries due to workspace dependency resolution complexity. It will show an error message if attempted.

## Architecture

### Package Structure

```
scriptdb/
├── apps/
│   └── server/
│       ├── src/
│       │   └── index.ts          # Entry point for binary builds
│       ├── scripts/
│       │   ├── build-all.cjs     # Multi-platform build script
│       │   └── build-docker.cjs  # Docker build script
│       ├── Dockerfile            # Docker build environment
│       └── package.json
├── packages/
│   ├── server/                   # Core server logic
│   ├── client/                   # Client library
│   ├── cli/                      # CLI utilities
│   ├── vm/                       # VM module
│   ├── storage/                  # Storage with Git operations
│   └── system-modules/           # System modules
└── package.json                  # Root workspace config
```

### Bundling Strategy

The bundle process (`--packages=bundle`):
- Includes all source code from workspace packages
- Bundles external dependencies (except those marked as external)
- Resolves all imports at bundle time
- Creates a single self-contained JavaScript file

This approach avoids Bun's workspace resolution issues during compilation.

## Output Files

Successful builds produce:
- Binary executables for each platform
- `bundle.js` - The bundled JavaScript (intermediate file)
- `index.js` - Standard build output for development

Binary sizes (approximate):
- Linux: ~90-100 MB
- Windows: ~115 MB
- macOS: ~58-64 MB

## CI/CD Integration

The build process is designed to work in CI/CD environments:

```yaml
# Example GitHub Actions workflow
- name: Build binaries
  run: |
    bun install
    bun run build
    cd apps/server
    bun run build:binary
```

For Docker-based CI:

```yaml
- name: Build with Docker
  run: |
    cd apps/server
    bun run build:binary:docker
```

## Development

For development, use the standard Bun dev server:

```bash
cd apps/server
bun run dev
```

This watches for changes and automatically rebuilds without creating binaries.
