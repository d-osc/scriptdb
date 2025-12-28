#!/usr/bin/env node

/**
 * Build script for all platforms
 */

const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const platforms = [
  { name: 'linux-x64', script: 'build:linux-x64' },
  { name: 'linux-arm64', script: 'build:linux-arm64' },
  { name: 'windows-x64', script: 'build:windows-x64' },
  { name: 'darwin-x64', script: 'build:darwin-x64' },
  { name: 'darwin-arm64', script: 'build:darwin-arm64' },
  { name: 'linux-x64-musl', script: 'build:linux-x64-musl' },
  { name: 'linux-arm64-musl', script: 'build:linux-arm64-musl' }
]

const distDir = path.join(__dirname, '..', 'dist')

// Create dist directory if it doesn't exist
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true })
}

console.log('Building ScriptDB Server binaries for all platforms...\n')

let successCount = 0
let failCount = 0

for (const platform of platforms) {
  try {
    console.log(`Building ${platform.name}...`)
    execSync(`bun run ${platform.script}`, {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit'
    })
    console.log(`✓ ${platform.name} built successfully\n`)
    successCount++
  } catch (error) {
    console.error(`✗ Failed to build ${platform.name}`)
    console.error(error.message)
    console.log()
    failCount++
  }
}

console.log('\n' + '='.repeat(50))
console.log(`Build Summary:`)
console.log(`  Success: ${successCount}`)
console.log(`  Failed: ${failCount}`)
console.log(`  Output: ${distDir}`)
console.log('='.repeat(50))

// List built files
console.log('\nBuilt files:')
try {
  const files = fs.readdirSync(distDir)
  files.forEach(file => {
    const stats = fs.statSync(path.join(distDir, file))
    const sizeMB = (stats.size / 1024 / 1024).toFixed(2)
    console.log(`  ${file} (${sizeMB} MB)`)
  })
} catch (error) {
  console.error('Could not list files:', error.message)
}

if (failCount > 0) {
  process.exit(1)
}
