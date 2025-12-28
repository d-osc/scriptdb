#!/bin/bash

# Script to publish all packages to npm
# Usage: ./scripts/publish-all.sh [version]

set -e

VERSION=${1:-1.0.0}

echo "Publishing ScriptDB packages v${VERSION}"
echo "=========================================="
echo ""

# Prepare packages
echo "Preparing packages..."
PUBLISH_VERSION=$VERSION node scripts/prepare-publish.cjs

echo ""
echo "Ready to publish. Review changes:"
git diff packages/*/package.json

echo ""
read -p "Continue with publishing? (y/N) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]
then
    echo "Aborted. Reverting changes..."
    git checkout packages/*/package.json
    exit 1
fi

# Publish packages in correct order (dependencies first)
PACKAGES=(
  "dmr"
  "pmr"
  "vm"
  "storage"
  "system-modules"
  "client"
  "server"
  "cli"
)

for pkg in "${PACKAGES[@]}"; do
  echo ""
  echo "Publishing @scriptdb/${pkg}..."
  cd "packages/${pkg}"
  npm publish --access public || echo "Failed to publish ${pkg}"
  cd ../..
done

echo ""
echo "Reverting package.json changes..."
git checkout packages/*/package.json

echo ""
echo "✓ Publishing complete!"
echo ""
echo "Don't forget to:"
echo "  1. git tag v${VERSION}"
echo "  2. git push origin v${VERSION}"
