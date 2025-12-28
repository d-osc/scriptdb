#!/usr/bin/env node

/**
 * Prepare packages for npm publishing
 * Replace workspace:* with actual version numbers
 */

const fs = require('fs')
const path = require('path')

const rootPackageJson = require(path.join(__dirname, '..', 'package.json'))

// Get version from root or environment
const version = process.env.PUBLISH_VERSION || '1.0.0'

const packages = [
  { name: 'dmr', path: 'packages' },
  { name: 'pmr', path: 'packages' },
  { name: 'vm', path: 'packages' },
  { name: 'storage', path: 'packages' },
  { name: 'system-modules', path: 'packages' },
  { name: 'client', path: 'packages' },
  { name: 'server', path: 'packages' },
  { name: 'cli', path: 'packages' }
]

console.log(`Preparing packages for publish (version: ${version})...\n`)

packages.forEach(pkg => {
  const pkgPath = path.join(__dirname, '..', pkg.path, pkg.name, 'package.json')

  if (!fs.existsSync(pkgPath)) {
    console.warn(`⚠ Package not found: ${pkg.name}`)
    return
  }

  const packageJson = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'))

  // Update version
  packageJson.version = version

  // Replace workspace:* with actual version
  if (packageJson.dependencies) {
    Object.keys(packageJson.dependencies).forEach(dep => {
      if (packageJson.dependencies[dep] === 'workspace:*') {
        packageJson.dependencies[dep] = `^${version}`
        console.log(`  ${pkg.name}: ${dep} -> ^${version}`)
      }
    })
  }

  if (packageJson.devDependencies) {
    Object.keys(packageJson.devDependencies).forEach(dep => {
      if (packageJson.devDependencies[dep] === 'workspace:*') {
        packageJson.devDependencies[dep] = `^${version}`
        console.log(`  ${pkg.name}: ${dep} (dev) -> ^${version}`)
      }
    })
  }

  // Write back
  fs.writeFileSync(pkgPath, JSON.stringify(packageJson, null, 2) + '\n', 'utf-8')
  console.log(`✓ Updated ${pkg.name}`)
})

console.log('\n✓ All packages prepared for publishing')
console.log('\nNext steps:')
console.log('  1. Review changes: git diff')
console.log('  2. Publish: npm publish --access public (in each package)')
console.log('  3. Revert changes: git checkout packages/*/package.json')
