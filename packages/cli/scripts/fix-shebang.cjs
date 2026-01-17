const { readFileSync, writeFileSync } = require('fs');
const { join } = require('path');

const distPath = join(process.cwd(), 'dist', 'index.js');
const content = readFileSync(distPath, 'utf-8');

// Remove duplicate shebang lines - keep only the first one
const lines = content.split('\n');
const result = [];

let shebangFound = false;
for (const line of lines) {
  if (line.startsWith('#!/usr/bin/env node')) {
    if (!shebangFound) {
      result.push(line);
      shebangFound = true;
    }
    // Skip duplicate shebangs
  } else {
    result.push(line);
  }
}

writeFileSync(distPath, result.join('\n'), 'utf-8');
console.log('Fixed duplicate shebang in dist/index.js');
