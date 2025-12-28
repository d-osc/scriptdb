#!/usr/bin/env node

/**
 * Build script using Docker for cross-platform compilation
 * This ensures consistent builds across different host platforms
 */

const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const platforms = [
  { name: 'linux-x64', target: 'bun-linux-x64', output: 'scriptdb-linux-x64' },
  { name: 'linux-arm64', target: 'bun-linux-arm64', output: 'scriptdb-linux-arm64' },
  { name: 'windows-x64', target: 'bun-windows-x64', output: 'scriptdb-windows-x64.exe' },
  { name: 'darwin-x64', target: 'bun-darwin-x64', output: 'scriptdb-darwin-x64' },
  { name: 'darwin-arm64', target: 'bun-darwin-arm64', output: 'scriptdb-darwin-arm64' },
  { name: 'linux-x64-musl', target: 'bun-linux-x64-musl', output: 'scriptdb-linux-x64-musl' },
  { name: 'linux-arm64-musl', target: 'bun-linux-arm64-musl', output: 'scriptdb-linux-arm64-musl' }
]

const rootDir = path.join(__dirname, '..', '..', '..')
const serverDir = path.join(__dirname, '..')
const distDir = path.join(serverDir, 'dist')

// Create dist directory if it doesn't exist
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true })
}

console.log('Building ScriptDB Server using Docker...\n')

// Build Docker image
console.log('Step 1: Building Docker image...')
try {
  execSync('docker build -t scriptdb-server-builder -f apps/server/Dockerfile .', {
    cwd: rootDir,
    stdio: 'inherit'
  })
  console.log('✓ Docker image built successfully\n')
} catch (error) {
  console.error('✗ Failed to build Docker image')
  console.error(error.message)
  process.exit(1)
}

// Step 2: Start a container to build in
console.log('Step 2: Starting build container...\n')

const containerName = `scriptdb-builder-${Date.now()}`

try {
  execSync(`docker run -d --name ${containerName} scriptdb-server-builder sleep infinity`, {
    stdio: 'pipe'
  })
  console.log(`✓ Container started: ${containerName}\n`)
} catch (error) {
  console.error('✗ Failed to start container')
  console.error(error.message)
  process.exit(1)
}

// Step 3: Compile for each platform
console.log('Step 3: Compiling binaries for all platforms...\n')

let successCount = 0
let failCount = 0

for (const platform of platforms) {
  try {
    console.log(`Building ${platform.name}...`)

    // Build inside the container
    const buildCmd = `docker exec ${containerName} bun build /app/apps/server/src/index.ts --compile --target=${platform.target} --outfile /output/${platform.output}`

    execSync(buildCmd, {
      stdio: 'inherit'
    })

    // Copy file out of container
    const copyCmd = `docker cp ${containerName}:/output/${platform.output} "${path.join(distDir, platform.output)}"`

    execSync(copyCmd, {
      stdio: 'pipe'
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

// Step 4: Clean up container
console.log('\nStep 4: Cleaning up...')
try {
  execSync(`docker rm -f ${containerName}`, {
    stdio: 'pipe'
  })
  console.log(`✓ Container removed\n`)
} catch (error) {
  console.warn(`⚠ Warning: Could not remove container ${containerName}`)
}

console.log('='.repeat(50))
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
