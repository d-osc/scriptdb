# Publishing Guide

This guide explains how to publish ScriptDB packages to npm.

## Understanding Workspace Dependencies

Our monorepo uses `workspace:*` for internal dependencies:

```json
{
  "dependencies": {
    "@scriptdb/server": "workspace:*",
    "@scriptdb/client": "workspace:*"
  }
}
```

**Problem**: npm doesn't understand `workspace:*` protocol.

**Solution**: We convert them to version numbers before publishing.

## Automated Publishing (Recommended)

### Using GitHub Actions

1. Create a git tag:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

2. GitHub Actions will automatically:
   - Convert `workspace:*` to `^1.0.0`
   - Build all packages
   - Publish to npm
   - Create GitHub release with binaries

### Manual Trigger

1. Go to GitHub Actions
2. Select "Publish to npm" workflow
3. Click "Run workflow"
4. Enter version (e.g., `1.0.0`)
5. Click "Run workflow"

## Manual Publishing

### Using the Script

```bash
# Publish all packages with version 1.0.0
./scripts/publish-all.sh 1.0.0
```

The script will:
1. Convert `workspace:*` to `^1.0.0` in all package.json files
2. Show you the changes
3. Ask for confirmation
4. Publish packages in correct order
5. Revert changes to package.json

### Step by Step

```bash
# 1. Prepare packages (convert workspace:* to versions)
PUBLISH_VERSION=1.0.0 node scripts/prepare-publish.cjs

# 2. Review changes
git diff packages/*/package.json

# 3. Build packages
bun run build

# 4. Publish each package (in order)
cd packages/dmr && npm publish --access public && cd ../..
cd packages/pmr && npm publish --access public && cd ../..
cd packages/vm && npm publish --access public && cd ../..
cd packages/storage && npm publish --access public && cd ../..
cd packages/system-modules && npm publish --access public && cd ../..
cd packages/client && npm publish --access public && cd ../..
cd packages/server && npm publish --access public && cd ../..
cd packages/cli && npm publish --access public && cd ../..

# 5. Revert package.json changes
git checkout packages/*/package.json

# 6. Create git tag
git tag v1.0.0
git push origin v1.0.0
```

## Publishing Order

Dependencies must be published first:

1. `@scriptdb/dmr` (no dependencies)
2. `@scriptdb/pmr` (no dependencies)
3. `@scriptdb/vm` (no dependencies)
4. `@scriptdb/storage` (depends on nothing)
5. `@scriptdb/system-modules` (depends on dmr, pmr)
6. `@scriptdb/client` (depends on nothing external)
7. `@scriptdb/server` (depends on client, dmr, pmr, vm, storage, system-modules)
8. `@scriptdb/cli` (depends on server, client)

## What Gets Published

Each package publishes:
- Built JavaScript files (`dist/`)
- TypeScript declarations (`.d.ts`)
- Source maps
- README (if exists)

**Not published**:
- Source TypeScript files (`src/`)
- Tests
- Development files

## Version Management

All packages share the same version number from the git tag.

Example tag `v1.0.0` → all packages become `1.0.0`.

## First-Time Setup

### 1. npm Account

```bash
# Login to npm
npm login

# Verify
npm whoami
```

### 2. Create npm Organization

If `@scriptdb` doesn't exist:
```bash
npm org create scriptdb
```

Or publish under your username and change scope later.

### 3. Test Publishing

```bash
# Dry run (doesn't actually publish)
cd packages/dmr
npm publish --access public --dry-run
```

## Troubleshooting

### Error: "workspace:* is not a valid version"

This means the preparation script didn't run. Run:
```bash
PUBLISH_VERSION=1.0.0 node scripts/prepare-publish.cjs
```

### Error: "You do not have permission to publish"

You need to be added to the `@scriptdb` npm organization or change the package scope.

### Error: "Cannot publish over existing version"

The version already exists on npm. Increment the version number.

### Publishing Failed Midway

Some packages published, some didn't. That's okay!

1. Check which packages succeeded: `npm view @scriptdb/PACKAGE version`
2. Only re-publish the failed ones
3. All packages should eventually have the same version

## Verification

After publishing, verify:

```bash
# Check all packages
npm view @scriptdb/dmr version
npm view @scriptdb/pmr version
npm view @scriptdb/vm version
npm view @scriptdb/storage version
npm view @scriptdb/system-modules version
npm view @scriptdb/client version
npm view @scriptdb/server version
npm view @scriptdb/cli version

# Test installation
npm install @scriptdb/cli
```

## Rolling Back

If something goes wrong:

```bash
# Unpublish (only works within 72 hours)
npm unpublish @scriptdb/package@1.0.0

# Deprecate (preferred if > 72 hours)
npm deprecate @scriptdb/package@1.0.0 "Broken release, use 1.0.1 instead"
```

## Best Practices

1. **Always test locally first** with `--dry-run`
2. **Use the automated workflow** when possible
3. **Keep versions synchronized** across all packages
4. **Tag releases** in git for traceability
5. **Write changelogs** in git release notes
6. **Test installation** after publishing

## Resources

- [npm Publishing Documentation](https://docs.npmjs.com/packages-and-modules/contributing-packages-to-the-registry)
- [Semantic Versioning](https://semver.org/)
- [GitHub Actions Workflows](.github/workflows/README.md)
