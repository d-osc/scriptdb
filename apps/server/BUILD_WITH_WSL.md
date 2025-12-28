# Build Windows Executable with Proper Icon and Metadata using WSL

Bun's `--windows-icon` flag and metadata embedding only work when building on Linux/macOS.
This guide shows how to use WSL (Windows Subsystem for Linux) to build Windows executables with proper icons.

## Prerequisites

1. **Install WSL** (if not installed)
   ```powershell
   # Run in PowerShell as Administrator
   wsl --install
   # Restart computer
   ```

2. **Install Bun in WSL**
   ```bash
   # In WSL terminal
   curl -fsSL https://bun.sh/install | bash
   source ~/.bashrc
   ```

## Build Steps

1. **Open WSL Terminal**
   - Open Windows Terminal
   - Select "Ubuntu" or your WSL distribution

2. **Navigate to Project**
   ```bash
   cd /mnt/c/Users/ondev/Projects/script-db
   ```

3. **Install Dependencies** (first time only)
   ```bash
   bun install
   ```

4. **Build Windows Executable**
   ```bash
   cd apps/server
   bun run build:windows-x64
   ```

5. **Verify the Build**
   ```bash
   ls -lh dist/scriptdb-windows-x64.exe
   ```

The executable will be in:
- WSL path: `/mnt/c/Users/ondev/Projects/script-db/apps/server/dist/`
- Windows path: `C:\Users\ondev\Projects\script-db\apps\server\dist\`

## Result

When built from WSL, the Windows executable will have:
- ✅ Custom icon (purple gradient database icon)
- ✅ Product Name: ScriptDB
- ✅ File Description: ScriptDB Server
- ✅ All other metadata

## Build All Platforms

To build for all platforms from WSL:

```bash
cd apps/server
bun run build:binary
```

This will create binaries for:
- Linux (x64, ARM64, musl)
- Windows (x64) - with proper icon!
- macOS (x64, ARM64)

## Troubleshooting

### Bun not found in WSL
```bash
curl -fsSL https://bun.sh/install | bash
source ~/.bashrc
```

### Permission denied
```bash
chmod +x dist/scriptdb-windows-x64.exe
```

### Can't see changes in Windows
- Refresh File Explorer (F5)
- Or close and reopen the folder

## Alternative: GitHub Actions

The GitHub Actions workflow builds on Ubuntu, so all binaries will have proper icons:

```bash
git add .
git commit -m "Update build scripts"
git tag v1.0.0
git push origin main --tags
```

The workflow will automatically build and create a release with all binaries including proper icons.
