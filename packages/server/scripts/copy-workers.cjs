#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const sourceDir = path.resolve(__dirname, '../src/workers');
const targetDir = path.resolve(__dirname, '../dist/workers');

if (!fs.existsSync(sourceDir)) {
  console.warn(`copy-workers: source not found, skipping (${sourceDir})`);
  process.exit(0);
}

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

const files = fs.readdirSync(sourceDir);
const workerFiles = files.filter(f => f.endsWith('.js'));

workerFiles.forEach(file => {
  const sourcePath = path.join(sourceDir, file);
  const targetPath = path.join(targetDir, file);
  fs.copyFileSync(sourcePath, targetPath);
  console.log(`Copied ${file} to dist/workers/`);
});

console.log(`Copied ${workerFiles.length} worker file(s)`);
