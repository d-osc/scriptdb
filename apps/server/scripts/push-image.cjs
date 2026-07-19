#!/usr/bin/env node

/**
 * Push a locally-built scriptdb image to Harbor.
 *
 * Why crane instead of `docker push`:
 *   Docker daemon in WSL2 cannot reach a port-forwarded registry on the host's
 *   127.0.0.1 (Docker tries HTTPS by default and there's no way to mark a
 *   host port as "insecure" without editing daemon.json + restarting Docker).
 *   crane runs in a container with --network reaching host.docker.internal,
 *   so it can push to localhost:<port> over HTTP.
 *
 * Required env vars:
 *   HARBOR_PASS     Harbor password
 *
 * Optional env vars (with defaults):
 *   HARBOR_HOST     default "host.docker.internal:18080" (dev port-forward);
 *                   override for in-cluster push e.g.
 *                   "core.harbor-scriptdb.svc.cluster.local:80"
 *   HARBOR_USER     default "admin"
 *   HARBOR_PROJECT  default "scriptdb"
 *   HARBOR_INSECURE "true" to allow HTTP (default: true when host contains
 *                   "localhost", "127.0.0.1", or "host.docker.internal")
 *
 * Usage:
 *   HARBOR_PASS=<password> bun run push:image:base
 *   HARBOR_PASS=<password> bun run push:image:app
 *   HARBOR_PASS=<password> bun run push:image   # both
 *
 * Example:
 *   HARBOR_HOST=host.docker.internal:18080 \
 *   HARBOR_PASS=<admin-password> \
 *   bun run push:image
 */

const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const STATE = process.argv[2] // "engine" | "base" | "app"
if (STATE !== 'engine' && STATE !== 'base' && STATE !== 'app') {
  console.error('Usage: node push-image.cjs <engine|base|app>')
  process.exit(1)
}

const HARBOR_HOST = process.env.HARBOR_HOST || 'host.docker.internal:18080'
const HARBOR_USER = process.env.HARBOR_USER || 'admin'
const HARBOR_PASS = process.env.HARBOR_PASS
const HARBOR_PROJECT = process.env.HARBOR_PROJECT || 'scriptdb'

if (!HARBOR_PASS) {
  console.error('Missing required env var: HARBOR_PASS')
  console.error('Example:')
  console.error('  HARBOR_HOST=host.docker.internal:18080 \\')
  console.error('  HARBOR_PASS=<admin-password> \\')
  console.error('  bun run push:image:app')
  process.exit(1)
}

const insecureDefault = /localhost|127\.0\.0\.1|host\.docker\.internal/.test(HARBOR_HOST)
const insecure = process.env.HARBOR_INSECURE === 'true' || (process.env.HARBOR_INSECURE === undefined && insecureDefault)

const imageMap = {
  engine: { tag: 'scriptdb-engine:latest', name: 'scriptdb-engine' },
  base:   { tag: 'scriptdb-base:latest',   name: 'scriptdb-base' },
  app:    { tag: 'scriptdb:latest',        name: 'scriptdb' },
}
const { tag: localTag, name: imageName } = imageMap[STATE]
const remoteRef = `${HARBOR_HOST}/${HARBOR_PROJECT}/${imageName}:latest`

function run(cmd, args, opts = {}) {
  // No shell — spawn docker.exe directly. On Windows, shell:true routes through
  // cmd.exe which mis-parses the `&&` inside the crane container's `-c` argument
  // and tries to execute `crane` as a Windows binary. Passing args as an array
  // (no shell) keeps the `-c` argument intact so sh inside the container sees
  // the full script.
  const result = spawnSync(cmd, args, { stdio: 'inherit', ...opts })
  if (result.status !== 0) {
    console.error(`Command failed: ${cmd} ${args.join(' ')}`)
    process.exit(result.status || 1)
  }
}

// Save the local image to a tar (crane reads tars).
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scriptdb-push-'))
const tar = path.join(tmp, `${imageName}.tar`)

console.log(`Saving ${localTag} → ${tar}`)
run('docker', ['save', '-o', tar, localTag])

// Mount the temp dir into the crane container. Use Windows-style path on win32.
const mountSrc = process.platform === 'win32' ? tmp.replace(/\//g, '\\') : tmp
const mount = `${mountSrc}:/x`

const insecureFlag = insecure ? '--insecure' : ''

console.log(`Pushing to ${remoteRef} (insecure=${insecure})`)
const pushCmd = [
  'run', '--rm',
  '--entrypoint', 'sh',
  '-v', mount,
  // Pass credentials via env vars so special chars ($, !, etc.) don't need
  // shell escaping. BASIC_AUTH=user:pass; split with sh parameter expansion.
  '-e', `BASIC_AUTH=${HARBOR_USER}:${HARBOR_PASS}`,
  'gcr.io/go-containerregistry/crane:debug',
  '-c',
  [
    // --insecure on auth login too: otherwise creds get stored under the HTTPS
    // key in ~/.docker/config.json and the subsequent HTTP push can't find them
    // (manifest HEAD returns 401).
    'crane auth login ' + HARBOR_HOST + ' -u "${BASIC_AUTH%%:*}" -p "${BASIC_AUTH#*:}" ' + insecureFlag,
    'crane push /x/' + path.basename(tar) + ' ' + JSON.stringify(remoteRef) + ' ' + insecureFlag,
  ].join(' && '),
]

try {
  run('docker', pushCmd)
  console.log(`\n✓ Pushed ${remoteRef}`)
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
