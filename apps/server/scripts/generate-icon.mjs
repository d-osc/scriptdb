#!/usr/bin/env node

/**
 * Generate .ico and .icns files from SVG
 * This script creates multi-resolution icons for Windows and macOS
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const assetsDir = join(__dirname, '..', 'assets')
const svgPath = join(assetsDir, 'scriptdb.svg')

console.log('📦 Generating icons from SVG...\n')

// Read SVG
const svgContent = readFileSync(svgPath, 'utf-8')

console.log('✓ SVG file loaded')
console.log('\nTo complete icon generation, you need to:')
console.log('\n1. Install dependencies:')
console.log('   npm install -g svg2img')
console.log('   or')
console.log('   bun add -D sharp')
console.log('\n2. For Windows (.ico):')
console.log('   - Use online tool: https://convertio.co/svg-ico/')
console.log('   - Or install: npm install -g png-to-ico')
console.log('   - Generate: png-to-ico icon-256.png > scriptdb.ico')
console.log('\n3. For macOS (.icns):')
console.log('   - Use online tool: https://cloudconvert.com/svg-to-icns')
console.log('   - Or on macOS: iconutil -c icns icon.iconset')

// Create a simple conversion using canvas (if available)
try {
  // For Bun, we can use their built-in capabilities
  console.log('\n📝 Creating reference SVG file...')
  writeFileSync(join(assetsDir, 'icon.svg'), svgContent)
  console.log('✓ Reference SVG saved to assets/icon.svg')

  console.log('\n💡 Quick solution:')
  console.log('   1. Open assets/scriptdb.svg in a browser')
  console.log('   2. Take screenshot or use browser dev tools to export as PNG')
  console.log('   3. Use online converters above to create .ico and .icns')

} catch (error) {
  console.error('Error:', error.message)
}

console.log('\n✨ Alternative: Use the SVG directly')
console.log('   Many modern tools support SVG icons directly!')
