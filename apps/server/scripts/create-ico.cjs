#!/usr/bin/env node

/**
 * Create Windows .ico file from SVG
 * This creates a simple favicon.ico compatible file
 */

const fs = require('fs')
const path = require('path')

const assetsDir = path.join(__dirname, '..', 'assets')
const svgPath = path.join(assetsDir, 'scriptdb.svg')

console.log('Creating .ico file...\n')

// For a proper .ico with multiple sizes, we need specialized libraries
// For now, let's create a simplified version using the SVG

const svg = fs.readFileSync(svgPath, 'utf-8')

// Create a data URI
const svgBase64 = Buffer.from(svg).toString('base64')
const dataUri = `data:image/svg+xml;base64,${svgBase64}`

console.log('✓ SVG loaded')
console.log('\nRecommended approach for production:')
console.log('\n1. Install: bun add -D @resvg/resvg-js png-to-ico')
console.log('   OR')
console.log('   npm install -g png-to-ico')
console.log('\n2. Then use this command:')
console.log('   bun run scripts/convert-svg-to-ico.mjs')

// Write instructions file
const instructions = `# Icon Generation Instructions

## Quick Method (Online):
1. Go to: https://convertio.co/svg-ico/
2. Upload: apps/server/assets/scriptdb.svg
3. Download the .ico file
4. Save as: apps/server/assets/scriptdb.ico

## Alternative (Online):
1. Go to: https://cloudconvert.com/svg-to-ico
2. Upload scriptdb.svg
3. Set sizes: 16, 32, 48, 64, 128, 256
4. Download and save as scriptdb.ico

## For .icns (macOS):
1. Go to: https://cloudconvert.com/svg-to-icns
2. Upload scriptdb.svg
3. Download and save as scriptdb.icns

## Using Command Line (if tools installed):

### Method 1: Using resvg and png-to-ico
\`\`\`bash
# Install dependencies
bun add -D @resvg/resvg-js png-to-ico

# Generate PNG
node scripts/svg-to-png.mjs

# Create ICO
png-to-ico assets/icon-256.png --sizes 16,32,48,256 > assets/scriptdb.ico
\`\`\`

### Method 2: Using ImageMagick (if installed)
\`\`\`bash
convert scriptdb.svg -define icon:auto-resize=256,128,64,48,32,16 scriptdb.ico
\`\`\`

## Current Status:
- ✓ SVG file exists: assets/scriptdb.svg
- ⏳ Need to generate: assets/scriptdb.ico
- ⏳ Need to generate: assets/scriptdb.icns
`

fs.writeFileSync(path.join(assetsDir, 'ICON_INSTRUCTIONS.md'), instructions)
console.log('\n✓ Created ICON_INSTRUCTIONS.md in assets/')
console.log('\nPlease follow the instructions in:')
console.log('  apps/server/assets/ICON_INSTRUCTIONS.md')
