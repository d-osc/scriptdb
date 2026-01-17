import { client } from './src/index';

export default {
  resolve: {
    alias: {
      '@scriptdb/browser-client': '../../packages/browser-client/dist/index.mjs',
    },
  },
  dev: {
     port: 3000,
    host: 'localhost',
    open: false,
    logging: true,
    clients: [{
      root: '.',
      basePath: '',
      ssr: () => client
    }]
  },
  build: {
    entry: './src/main.ts',
    outDir: './dist',
    outFile: 'main.js',
    minify: true,
    sourcemap: true,
    target: 'es2020',
    platform: 'browser',
    external: ['module', 'monaco-editor', 'electron'],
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
      },
      {
        from: 'assets/icon.icns',
        to: 'assets/icon.icns'
      },
      {
        from: 'assets/icon.ico',
        to: 'assets/icon.ico'
      },
      {
        from: 'assets/icon.png',
        to: 'assets/icon.png'
      }
    ]
  }
}
