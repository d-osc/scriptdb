import { a, button, code, div, h1, h2, h3, p, pre, span } from '@elitjs/el'
import { computed, createState, reactive } from '@elitjs/state'
import { BookIcon } from '../icons'

type PackageId = 'browser-client' | 'client' | 'server'

interface PackageTab {
  id: PackageId
  label: string
  description: string
}

const PACKAGE_TABS: PackageTab[] = [
  {
    id: 'browser-client',
    label: '@scriptdb/browser-client',
    description: 'Browser WebSocket client — use in web apps, frameworks, browser extensions.'
  },
  {
    id: 'client',
    label: '@scriptdb/client',
    description: 'Node TCP client — use in servers, scripts, CLIs that run on Node.'
  },
  {
    id: 'server',
    label: '@scriptdb/server',
    description: 'Self-host the database server — exposes 3 ports: TCP, WebSocket, HTTP API.'
  }
]

function codeBlock(lines: string | string[]) {
  const source = Array.isArray(lines) ? lines.join('\n') : lines
  return pre({ class: 'docs-code' }, code({}, source))
}

function sectionTitle(text: string) {
  return h2({ class: 'docs-section-title' }, text)
}

function subsectionTitle(text: string) {
  return h3({ class: 'docs-subsection-title' }, text)
}

function installLine(pkg: string) {
  return codeBlock(`bun add ${pkg}`)
}

function renderBrowserClient() {
  return div({ class: 'docs-package' },
    sectionTitle('@scriptdb/browser-client'),
    p({ class: 'docs-lead' },
      'Browser-compatible WebSocket client. Use this in any code that runs in the browser — web apps, browser extensions, embedded iframes.'
    ),

    subsectionTitle('Install'),
    installLine('@scriptdb/browser-client'),

    subsectionTitle('Quick start'),
    codeBlock([
      "import { BrowserClient } from '@scriptdb/browser-client';",
      '',
      "const client = new BrowserClient('scriptdb://localhost:9243', {",
      "  username: 'admin',",
      "  password: 'password',",
      "  secure: false,         // ws:// vs wss://",
      "  requestTimeout: 30000,",
      "});",
      '',
      'await client.connect();',
      '',
      "const { databases } = await client.listDatabases();",
      "console.log('Databases:', databases);"
    ]),

    subsectionTitle('URI schemes'),
    p({ class: 'docs-text' },
      'Three protocols target the server\'s WS proxy port (default 9244):'
    ),
    div({ class: 'docs-list' },
      div({ class: 'docs-list-item' },
        code({}, 'scriptdb://'),
        ' — auto-resolves to WS at ',
        code({}, 'host:(port+1)'),
        '. Use when the browser reaches the server directly.'
      ),
      div({ class: 'docs-list-item' },
        code({}, 'scriptdb+ws://'),
        ' — plaintext WebSocket (port 80 by default). For reverse proxies without TLS.'
      ),
      div({ class: 'docs-list-item' },
        code({}, 'scriptdb+wss://'),
        ' — WebSocket over TLS (port 443 by default). For Cloudflare Tunnel / nginx / Caddy.'
      )
    ),

    subsectionTitle('OAuth token'),
    p({ class: 'docs-text' },
      'After signing in via GitHub/Google, pass the JWT to skip username/password login:'
    ),
    codeBlock([
      "const client = new BrowserClient('scriptdb+wss://db.example.com', {",
      "  oauthToken: jwt,",
      "  authSecure: true,",
      "  secure: true,",
      "});",
      'await client.connect();'
    ]),

    subsectionTitle('Common methods'),
    div({ class: 'docs-method-grid' },
      methodCard('listDatabases()', 'List all databases'),
      methodCard('createDatabase(name)', 'Create a new database'),
      methodCard('run(code, db)', 'Execute TypeScript in a database sandbox'),
      methodCard('saveDatabase(db)', 'Flush to disk'),
      methodCard('listApis()', 'List user-defined APIs'),
      methodCard('saveApi(name, def)', 'Upsert an API definition'),
      methodCard('runApi(name, input)', 'Invoke an API handler'),
      methodCard('listMiddleware()', 'List middleware definitions'),
      methodCard('listPlugins()', 'List plugin modules'),
      methodCard('installPackage(name)', 'Install an npm package on the server'),
      methodCard('removePackage(name)', 'Remove a package'),
      methodCard('executeShell(cmd)', 'Run a shell command on the server'),
      methodCard('getInfo()', 'Server build, version, uptime'),
      methodCard('close()', 'Close the connection')
    ),

    p({ class: 'docs-footer' },
      'Full reference: ',
      a({ href: 'https://www.npmjs.com/package/@scriptdb/browser-client', target: '_blank', rel: 'noreferrer' },
        'npmjs.com/package/@scriptdb/browser-client'
      )
    )
  )
}

function renderClient() {
  return div({ class: 'docs-package' },
    sectionTitle('@scriptdb/client'),
    p({ class: 'docs-lead' },
      'Node TCP client. Use this in Node scripts, servers, CLIs, scheduled jobs, anywhere you can use ',
      code({}, 'require()'),
      ' or ',
      code({}, 'import'),
      '.'
    ),

    subsectionTitle('Install'),
    installLine('@scriptdb/client'),

    subsectionTitle('Quick start'),
    codeBlock([
      "import { ScriptDBClient } from '@scriptdb/client';",
      '',
      "const client = new ScriptDBClient('scriptdb://localhost:9243/mydb', {",
      "  username: 'admin',",
      "  password: 'password123',",
      "});",
      '',
      'await client.connect();',
      '',
      '// Run TypeScript in the VM sandbox',
      "const result = await client.run(`",
      "  export const active = db.users.find({ status: 'active' });",
      "  export const count = active.length;",
      "`, 'mydb');",
      '',
      "console.log(result.namespace.count);",
      '',
      'client.close();'
    ]),

    subsectionTitle('URI schemes'),
    div({ class: 'docs-list' },
      div({ class: 'docs-list-item' },
        code({}, 'scriptdb://'),
        ' — raw TCP (or TLS with ',
        code({}, 'secure: true'),
        '). Default port 9243. Pathname is treated as the database name.'
      ),
      div({ class: 'docs-list-item' },
        code({}, 'scriptdb+ws://'),
        ' / ',
        code({}, 'scriptdb+wss://'),
        ' — also supports WebSocket transport for reverse-proxy / tunnel deployments.'
      )
    ),

    subsectionTitle('Key options'),
    div({ class: 'docs-options-table' },
      optionRow('secure', 'boolean', 'false', 'Use TLS for the TCP transport'),
      optionRow('requestTimeout', 'number', '0', 'Per-request timeout in ms (0 = disabled)'),
      optionRow('retries', 'number', '3', 'Reconnection attempts on transient failures'),
      optionRow('tlsOptions', 'tls.TlsOptions', '-', 'Node TLS options when secure=true'),
      optionRow('signing.secret', 'string', '-', 'HMAC-sign each frame (TCP only)'),
      optionRow('tokenRefresh', '() => Promise<Token>', '-', 'Async callback to refresh expired tokens')
    ),

    subsectionTitle('Common methods'),
    div({ class: 'docs-method-grid' },
      methodCard('connect()', 'Connect + authenticate'),
      methodCard('run(code, db)', 'Execute TypeScript'),
      methodCard('execute(payload)', 'Low-level protocol send'),
      methodCard('login(u, p)', 'Re-authenticate'),
      methodCard('executeShell(cmd)', 'Run shell command on server'),
      methodCard('saveDatabase(db)', 'Flush database to disk'),
      methodCard('getInfo()', 'Server info'),
      methodCard('destroy()', 'Tear down + stop reconnection')
    ),

    subsectionTitle('APIs / middleware / plugins / packages'),
    p({ class: 'docs-text' },
      'The TCP client does not ship typed wrappers for these yet, but the protocol supports them via ',
      code({}, 'execute'),
      ':'
    ),
    codeBlock([
      "// Same pattern: pass the action name and a data payload",
      "const { apis } = await client.execute({ action: 'list-apis' });",
      "await client.execute({ action: 'create-api', data: { name: 'hello' } });",
      "await client.execute({ action: 'install-package', data: { packageName: 'lodash' } });"
    ]),
    p({ class: 'docs-text' },
      'For typed wrappers, use ',
      code({}, '@scriptdb/browser-client'),
      ' which exposes them as first-class methods.'
    ),

    p({ class: 'docs-footer' },
      'Full reference: ',
      a({ href: 'https://www.npmjs.com/package/@scriptdb/client', target: '_blank', rel: 'noreferrer' },
        'npmjs.com/package/@scriptdb/client'
      )
    )
  )
}

function renderServer() {
  return div({ class: 'docs-package' },
    sectionTitle('@scriptdb/server'),
    p({ class: 'docs-lead' },
      'Self-host the ScriptDB server. One call opens ',
      strong('three'),
      ' listening ports so Node clients, browsers, and HTTP consumers can all reach the same instance.'
    ),

    subsectionTitle('Install'),
    installLine('@scriptdb/server'),

    subsectionTitle('Quick start'),
    codeBlock([
      "import { server } from '@scriptdb/server';",
      '',
      '// Reads ~/.scriptdb/config.json (created on first run)',
      'await server();'
    ]),
    p({ class: 'docs-text' },
      'On startup you\'ll see three lines in the log:'
    ),
    codeBlock([
      'ScriptDB server started on 0.0.0.0:9243',
      'WebSocket proxy started on port 9244',
      'API HTTP server started on 0.0.0.0:9245'
    ]),

    subsectionTitle('Ports'),
    div({ class: 'docs-options-table' },
      optionRow('port', '9243', 'TCP database protocol', 'Used by @scriptdb/client (Node)'),
      optionRow('port + 1', '9244', 'WebSocket proxy', 'Used by @scriptdb/browser-client (browsers)'),
      optionRow('port + 2', '9245', 'HTTP API server', 'Exposes user-defined APIs as HTTP endpoints')
    ),

    subsectionTitle('Config file'),
    p({ class: 'docs-text' },
      'Located at ',
      code({}, '~/.scriptdb/config.json'),
      ':'
    ),
    codeBlock([
      '{',
      '  "host": "0.0.0.0",',
      '  "port": 9243,',
      '  "users": [',
      '    { "username": "admin", "password": "password123" }',
      '  ],',
      '  "folder": "databases",',
      '  "secure": false',
      '}'
    ]),

    subsectionTitle('Environment variables'),
    p({ class: 'docs-text' }, 'Useful for containers — env vars override the config file:'),
    div({ class: 'docs-options-table' },
      optionRow('SCRIPTDB_HOST', '0.0.0.0', 'Bind address', 'Use 0.0.0.0 in Docker'),
      optionRow('SCRIPTDB_PORT', '9243', 'TCP port', '-'),
      optionRow('SCRIPTDB_AUTH_MODE', 'none|users', 'Open vs user-list mode', 'users requires SCRIPTDB_USERS_JSON'),
      optionRow('SCRIPTDB_JWT_SECRET', 'string', 'JWT signing secret', '≥ 32 chars recommended'),
      optionRow('SCRIPTDB_SECURE', '1|true|yes', 'Enable TLS + auth', '-'),
      optionRow('GITHUB_CLIENT_ID', 'string', 'GitHub OAuth', 'Pair with GITHUB_CLIENT_SECRET'),
      optionRow('GOOGLE_CLIENT_ID', 'string', 'Google OAuth', 'Pair with GOOGLE_CLIENT_SECRET')
    ),

    subsectionTitle('Storage layout'),
    p({ class: 'docs-text' }, 'Auto-created under ~/.scriptdb/:'),
    codeBlock([
      '~/.scriptdb/',
      '├── config.json              # server config',
      '├── databases/               # JSON files per collection',
      '├── apis/                    # user-defined API definitions',
      '├── middleware/              # middleware definitions',
      '└── plugins/                 # plugin TypeScript source files'
    ]),

    subsectionTitle('User-defined APIs'),
    p({ class: 'docs-text' },
      'Drop a JSON file under ',
      code({}, '~/.scriptdb/apis/hello.json'),
      ' and it becomes an HTTP endpoint on port 9245:'
    ),
    codeBlock([
      '{',
      '  "name": "hello",',
      '  "method": "GET",',
      '  "path": "/hello",',
      '  "handler": {',
      '    "kind": "inline",',
      '    "code": "export default (input) => ({ message: \'hi\', input })"',
      '  }',
      '}'
    ]),
    p({ class: 'docs-text' },
      'Then ',
      code({}, 'GET http://localhost:9245/hello'),
      ' returns ',
      code({}, '{ "message": "hi", "input": null }'),
      '.'
    ),

    subsectionTitle('Docker'),
    codeBlock([
      'docker run -p 9243-9245:9243-9245 \\',
      '  -e SCRIPTDB_HOST=0.0.0.0 \\',
      '  -e SCRIPTDB_AUTH_MODE=users \\',
      '  -e SCRIPTDB_USERS_JSON=\'[{"username":"admin","password":"s3cret"}]\' \\',
      '  -v scriptdb_data:/root/.scriptdb \\',
      '  scriptdb/server'
    ]),

    p({ class: 'docs-footer' },
      'Full reference: ',
      a({ href: 'https://www.npmjs.com/package/@scriptdb/server', target: '_blank', rel: 'noreferrer' },
        'npmjs.com/package/@scriptdb/server'
      )
    )
  )
}

function methodCard(name: string, hint: string) {
  return div({ class: 'docs-method-card' },
    code({ class: 'docs-method-name' }, name),
    span({ class: 'docs-method-hint' }, hint)
  )
}

function optionRow(name: string, type: string, defaultValue: string, description: string) {
  return div({ class: 'docs-option-row' },
    code({ class: 'docs-option-name' }, name),
    span({ class: 'docs-option-type' }, type),
    span({ class: 'docs-option-default' }, defaultValue),
    span({ class: 'docs-option-desc' }, description)
  )
}

function strong(text: string) {
  return span({ class: 'docs-strong' }, text)
}

export interface DocumentsPageProps {
  initialPackage?: PackageId
}

export function DocumentsPage({ initialPackage = 'browser-client' }: DocumentsPageProps = {}) {
  const activePackage = createState<PackageId>(initialPackage)

  const tabButton = (tab: PackageTab) => reactive(activePackage, (active) => button({
    class: active === tab.id ? 'docs-tab active' : 'docs-tab',
    onclick: () => { activePackage.value = tab.id }
  },
    span({ class: 'docs-tab-label' }, tab.label),
    active === tab.id ? span({ class: 'docs-tab-active-dot' }) : null
  ))

  const activeDescription = computed([activePackage], (active) => {
    const tab = PACKAGE_TABS.find(t => t.id === active)
    return tab ? tab.description : ''
  })

  return div({ class: 'page page-documents' },
    div({ class: 'documents-header' },
      div({ class: 'documents-header-icon' }, BookIcon(24)),
      div(
        h1({ class: 'documents-title' }, 'Documents'),
        reactive(activeDescription, (desc) =>
          p({ class: 'documents-subtitle' }, desc)
        )
      )
    ),

    div({ class: 'docs-tabs' },
      ...PACKAGE_TABS.map(tabButton)
    ),

    div({ class: 'docs-content' },
      reactive(activePackage, (active) => {
        if (active === 'client') return renderClient()
        if (active === 'server') return renderServer()
        return renderBrowserClient()
      })
    )
  )
}
