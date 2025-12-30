export default {
  dev: {
    port: 5173,
    host: 'localhost',
    root: '.',
    index: './index.html',
    open: false // Don't auto-open browser when using Electron
  },
  build: {
    entry: './src/main.ts',
    outDir: './dist',
    minify: true,
    sourcemap: true,
    target: 'es2020',
    platform: 'browser',
    external: ['module', 'monaco-editor', 'electron']
  }
}
