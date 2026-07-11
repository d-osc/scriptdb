import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  target: 'es2020',
  outDir: 'dist',
  external: [
    '@scriptdb/*',
    'bcryptjs',
    'bottleneck',
    'jsonwebtoken',
    'lru-cache',
    'ws',
    '@types/ws'
  ],
  onSuccess: 'node scripts/copy-workers.cjs',
})
