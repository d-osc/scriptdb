# ScriptDB Installation Guide

## Quick Install

### Linux & macOS

```bash
curl -fsSL https://raw.githubusercontent.com/yourusername/scriptdb/main/apps/server/scripts/install.sh | bash
```

Or using wget:

```bash
wget -qO- https://raw.githubusercontent.com/yourusername/scriptdb/main/apps/server/scripts/install.sh | bash
```

### Windows

Using PowerShell:

```powershell
irm https://raw.githubusercontent.com/yourusername/scriptdb/main/apps/server/scripts/install.ps1 | iex
```

Or download and run:

```powershell
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/yourusername/scriptdb/main/apps/server/scripts/install.ps1" -OutFile "install.ps1"
.\install.ps1
```

## Manual Installation

### Download Pre-built Binaries

Download the appropriate binary for your platform from the [releases page](https://github.com/yourusername/scriptdb/releases):

- **Linux x64**: `scriptdb-linux-x64`
- **Linux ARM64**: `scriptdb-linux-arm64`
- **Linux x64 (musl/Alpine)**: `scriptdb-linux-x64-musl`
- **Linux ARM64 (musl/Alpine)**: `scriptdb-linux-arm64-musl`
- **macOS x64 (Intel)**: `scriptdb-darwin-x64`
- **macOS ARM64 (Apple Silicon)**: `scriptdb-darwin-arm64`
- **Windows x64**: `scriptdb-windows-x64.exe`

### Install Manually

#### Linux & macOS

```bash
# Download binary (replace with your platform)
curl -fsSL https://github.com/yourusername/scriptdb/releases/latest/download/scriptdb-linux-x64 -o scriptdb

# Make executable
chmod +x scriptdb

# Move to PATH
sudo mv scriptdb /usr/local/bin/

# Verify
scriptdb --help
```

#### Windows

1. Download `scriptdb-windows-x64.exe` from releases
2. Rename to `scriptdb.exe`
3. Move to a directory in your PATH (e.g., `C:\Program Files\ScriptDB\`)
4. Or add the directory to your PATH:

```powershell
# Add to user PATH
$path = [Environment]::GetEnvironmentVariable("Path", "User")
[Environment]::SetEnvironmentVariable("Path", "$path;C:\Path\To\ScriptDB", "User")
```

## Build from Source

### Prerequisites

- [Bun](https://bun.sh) v1.0 or higher
- [Docker](https://docker.com) (for cross-platform builds)

### Build All Platforms (with Docker)

```bash
# Clone repository
git clone https://github.com/yourusername/scriptdb.git
cd scriptdb/apps/server

# Install dependencies
bun install

# Build all platforms with proper icons
bun run build:binary:docker
```

Binaries will be in `dist/`:
- `scriptdb-linux-x64` (99.44 MB)
- `scriptdb-linux-arm64` (92.82 MB)
- `scriptdb-windows-x64.exe` (110.50 MB)
- `scriptdb-darwin-x64` (63.49 MB)
- `scriptdb-darwin-arm64` (57.65 MB)
- `scriptdb-linux-x64-musl` (92.47 MB)
- `scriptdb-linux-arm64-musl` (88.30 MB)

### Build Native (current platform only)

```bash
# Build for current platform
bun run build:binary

# Or build specific platform
bun run build:linux-x64
bun run build:darwin-arm64
bun run build:windows-x64
```

**Note**: Building Windows binaries on Windows won't properly embed the custom icon. Use Docker or GitHub Actions for proper icons.

## Environment Variables

- `SCRIPTDB_VERSION` - Specify version to install (default: `latest`)
- `SCRIPTDB_INSTALL` - Custom installation directory (default: `~/.scriptdb` on Unix, `%USERPROFILE%\.scriptdb` on Windows)

Example:

```bash
# Install specific version
SCRIPTDB_VERSION=v1.0.0 curl -fsSL https://raw.githubusercontent.com/yourusername/scriptdb/main/apps/server/scripts/install.sh | bash

# Install to custom directory
SCRIPTDB_INSTALL=/opt/scriptdb curl -fsSL https://raw.githubusercontent.com/yourusername/scriptdb/main/apps/server/scripts/install.sh | bash
```

## Uninstall

### Using uninstall script

#### Linux & macOS

```bash
curl -fsSL https://raw.githubusercontent.com/yourusername/scriptdb/main/apps/server/scripts/uninstall.sh | bash
```

Or using wget:

```bash
wget -qO- https://raw.githubusercontent.com/yourusername/scriptdb/main/apps/server/scripts/uninstall.sh | bash
```

#### Windows

Using PowerShell:

```powershell
irm https://raw.githubusercontent.com/yourusername/scriptdb/main/apps/server/scripts/uninstall.ps1 | iex
```

### Manual uninstall

```bash
# Linux/macOS - if installed via script
rm -rf ~/.scriptdb

# Linux/macOS - if installed manually
sudo rm /usr/local/bin/scriptdb

# Windows PowerShell - if installed via script
Remove-Item -Recurse -Force "$env:USERPROFILE\.scriptdb"

# Windows - if installed manually
# Remove scriptdb.exe from your installation directory
```

## Verify Installation

```bash
# Check version
scriptdb --version

# Show help
scriptdb --help

# Start server
scriptdb start

# Run in daemon mode
scriptdb start -d

# Check status
scriptdb status

# Stop server
scriptdb stop

# Interactive shell
scriptdb shell
```

## Troubleshooting

### Command not found

Make sure ScriptDB is in your PATH:

```bash
# Check if scriptdb is in PATH
which scriptdb

# Add to PATH manually (add to ~/.bashrc or ~/.zshrc)
export PATH="$PATH:$HOME/.scriptdb/bin"
```

### Permission denied (Linux/macOS)

```bash
# Make sure binary is executable
chmod +x ~/.scriptdb/bin/scriptdb

# Or use sudo for system-wide install
sudo bun run install:binary
```

### Windows icon not showing

If you built on Windows, the icon may not be embedded properly. Use Docker or GitHub Actions:

```bash
bun run build:binary:docker
```

## Getting Help

- Documentation: [https://scriptdb.dev/docs](https://scriptdb.dev/docs)
- Issues: [https://github.com/yourusername/scriptdb/issues](https://github.com/yourusername/scriptdb/issues)
- Discord: [https://discord.gg/scriptdb](https://discord.gg/scriptdb)
