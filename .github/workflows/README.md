# GitHub Workflows

This directory contains automated workflows for ScriptDB project.

## Workflows

### 1. CI (`ci.yml`)
**Trigger**: Push to `main` or `develop`, Pull Requests

**Jobs**:
- Run type checking
- Run linting
- Build all packages
- Run tests
- Test Server binary build (Linux x64)

### 2. Publish to npm (`publish-npm.yml`)
**Trigger**:
- Push tags matching `v*.*.*` (e.g., `v1.0.0`)
- Manual workflow dispatch

**Jobs**:
- Build all packages
- Publish to npm registry:
  - `@scriptdb/dmr`
  - `@scriptdb/pmr`
  - `@scriptdb/vm`
  - `@scriptdb/storage`
  - `@scriptdb/system-modules`
  - `@scriptdb/client`
  - `@scriptdb/server`
  - `@scriptdb/cli`

**Requirements**:
- `NPM_TOKEN` secret must be set in repository settings
- npm account with publish access to `@scriptdb` scope

### 3. Build and Release Binaries (`release-binaries.yml`)
**Trigger**:
- Push tags matching `v*.*.*`
- Manual workflow dispatch

**Jobs**:
- Build Server binaries for all platforms:
  - Linux x64
  - Linux ARM64
  - Windows x64
  - macOS x64 (Intel)
  - macOS ARM64 (Apple Silicon)
  - Linux x64 (musl/Alpine)
  - Linux ARM64 (musl/Alpine)
- Create GitHub Release with binaries attached

## Setup

### npm Publishing

1. Create npm access token:
   - Go to https://www.npmjs.com/settings/YOUR_USERNAME/tokens
   - Click "Generate New Token" → "Classic Token"
   - Select "Automation" type
   - Copy the token

2. Add token to GitHub:
   - Go to repository Settings → Secrets and variables → Actions
   - Click "New repository secret"
   - Name: `NPM_TOKEN`
   - Value: Your npm token
   - Click "Add secret"

3. Ensure npm packages are scoped:
   - All package.json files should have `"name": "@scriptdb/package-name"`
   - You need publish access to the `@scriptdb` scope on npm

4. Workspace dependencies:
   - Packages use `workspace:*` for internal dependencies
   - The workflow automatically converts these to version numbers before publishing
   - Script: `scripts/prepare-publish.cjs`

### Creating a Release

To publish packages and create a release:

```bash
# Create and push a tag
git tag v1.0.0
git push origin v1.0.0
```

This will:
1. Trigger the `publish-npm.yml` workflow to publish packages to npm
2. Trigger the `release-binaries.yml` workflow to build binaries and create GitHub release

### Manual Publish

You can also trigger publishing manually:

1. Go to Actions tab in GitHub
2. Select "Publish to npm" workflow
3. Click "Run workflow"
4. Enter the version number
5. Click "Run workflow"

## Notes

- All workflows use Bun for building and testing
- Binary builds are standalone executables
- The `continue-on-error: true` on npm publish steps allows partial publishes to succeed
- Server binaries are built from `apps/server` and include the full CLI functionality
