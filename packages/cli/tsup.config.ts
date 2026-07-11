import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  target: 'es2020',
  outDir: 'dist',
  external: ['@scriptdb/*', 'bun', 'ws'],
  esbuildOptions(options) {
    options.banner = {
      js: '#!/usr/bin/env node',
    }
  },
  onSuccess: 'node scripts/copy-workers.cjs && node scripts/fix-shebang.cjs',
})
