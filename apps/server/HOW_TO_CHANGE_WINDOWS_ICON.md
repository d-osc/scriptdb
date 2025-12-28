# How to Change Windows Executable Icon

## Issue
Bun's `--icon` flag for Windows builds doesn't work properly on Windows hosts due to the special structure of Bun executables.

## Solutions

### Solution 1: Build on Linux/macOS (Recommended)
The `--icon` flag works correctly when building Windows executables on Linux or macOS:

```bash
# On Linux or macOS
cd apps/server
bun run build:windows-x64
```

The icon will be properly embedded.

### Solution 2: Use Docker (Works on Windows)
Build using Docker which runs Linux:

```bash
cd apps/server
bun run build:binary:docker
```

### Solution 3: Use Resource Hacker (Manual, Windows only)

1. **Download Resource Hacker**
   - Visit: http://www.angusj.com/resourcehacker/
   - Download and install

2. **Open the executable**
   - Open `apps/server/dist/scriptdb-windows-x64.exe` in Resource Hacker

3. **Replace the icon**
   - Go to Action → Replace Icon
   - Select `apps/server/assets/icon.ico`
   - Click Replace
   - Save the file (File → Save)

### Solution 4: Use GitHub Actions
The GitHub Actions workflow builds on Linux, so Windows binaries will have the correct icon:

```bash
git push
# Then create a release tag
git tag v1.0.0
git push --tags
```

The workflow will build all binaries with proper icons.

## Icon File Requirements

The `icon.ico` file should contain multiple resolutions:
- 16x16
- 32x32
- 48x48
- 64x64
- 128x128
- 256x256

You can create proper .ico files using:
- https://convertio.co/svg-ico/
- https://cloudconvert.com/svg-to-ico

## Current Status

- ✅ Linux builds: Icon works
- ✅ macOS builds: Icon works
- ⚠️  Windows builds on Windows: Icon doesn't work (Bun limitation)
- ✅ Windows builds on Linux/macOS: Icon works
- ✅ Windows builds via Docker: Icon works

## Future
This issue should be resolved in future Bun versions. Track: https://github.com/oven-sh/bun/issues
