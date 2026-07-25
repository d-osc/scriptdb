// touch
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@elitjs/config';
import { client } from './src/index';
import { createApiRouter } from './src/platform';

// Elit's dev server bundles this file with esbuild and runs it under node,
// which (unlike bun) does not auto-load .env. Load it explicitly so the
// platform handlers see OAuth/Cloudflare vars at request time.
// process.loadEnvFile is Node 20.12+ / 21.7+.
const loadEnvFile = (process as { loadEnvFile?: (file?: string) => void })
  .loadEnvFile;
if (typeof loadEnvFile === 'function') {
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  for (const candidate of [
    path.resolve(process.cwd(), '.env'),
    path.resolve(moduleDir, '.env'),
  ]) {
    try {
      loadEnvFile(candidate);
      break;
    } catch {
      // file missing or unreadable — try next candidate
    }
  }
}

export default defineConfig({
  dev: {
     port: 3000,
    host: process.env.SCRIPTDB_HOST || '0.0.0.0',
    open: false,
    logging: true,
    clients: [{
      root: '.',
      basePath: '',
      ssr: () => client
    }],
    api: createApiRouter()
  },
  build: [{
    entry: './src/main.ts',
    outDir: './dist',
    outFile: 'main.js',
    minify: true,
    sourcemap: true,
    target: 'es2020',
    platform: 'browser',
    external: ['module', 'monaco-editor'],
    copy: [
      {
        from: 'index.html',
        to: 'index.html',
        transform: (content: string, config: { basePath: any; }) => {
          // Replace script src
          let html = content.replace('src="/src/main.ts"', 'src="main.js"');

          // Inject base tag if basePath is configured
          if (config.basePath) {
            const baseTag = `<base href="${config.basePath}/">`;
            html = html.replace(
              '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
              `<meta name="viewport" content="width=device-width, initial-scale=1.0">\n  ${baseTag}`
            );
          }

          return html;
        }
      },
      {
        from: 'icon.svg',
        to: 'icon.svg'
      },
      {
        from: 'assets/icon.svg',
        to: 'assets/icon.svg'
      }
    ]
  }],
  preview: {
    port: 3000,
    host: process.env.SCRIPTDB_HOST || '0.0.0.0',
    open: false,
    logging: true,
    clients: [{
      root: '.',
      basePath: '',
      ssr: () => client
    }],
    api: createApiRouter()
  },
});
