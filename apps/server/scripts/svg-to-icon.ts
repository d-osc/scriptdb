#!/usr/bin/env bun

/**
 * Convert SVG to ICO and ICNS for binary builds
 * This script uses Bun's capabilities to handle the conversion
 */

import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const assetsDir = join(import.meta.dir, '..', 'assets')
const svgPath = join(assetsDir, 'scriptdb.svg')

console.log('🎨 Converting SVG to icon formats...\n')

const svg = readFileSync(svgPath, 'utf-8')

console.log('✓ Loaded SVG file')

// For Bun builds, we can use the SVG directly or embed it as a resource
// Create a bundled icon resource file

const iconResource = `
// Auto-generated icon resources
export const iconSVG = ${JSON.stringify(svg)};

export const iconDataURI = \`data:image/svg+xml;base64,\${btoa(iconSVG)}\`;

// For embedding in binaries
export const iconBase64 = btoa(iconSVG);
`

writeFileSync(join(assetsDir, 'icon-resource.ts'), iconResource)

console.log('✓ Created icon-resource.ts')
console.log('\n📦 Icon files ready!')
console.log('\nFor Windows .ico and macOS .icns:')
console.log('  Use online converters or install tools')
console.log('\n  Recommended:')
console.log('  - Windows ICO: https://convertio.co/svg-ico/')
console.log('  - macOS ICNS: https://cloudconvert.com/svg-to-icns/')
console.log('\n  Or use: bun run build:icons (after adding proper tools)')
