import * as jwt from 'jsonwebtoken'
import { spawn, execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { access, cp, mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'
import type { SocketCommandSender } from '@scriptdb/server'

const execFileAsync = promisify(execFile)

const DOCKER_START_SCRIPT = `import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'

const scriptdbDir = path.join(os.homedir(), '.scriptdb')
const configPath = path.join(scriptdbDir, 'config.json')
fs.mkdirSync(scriptdbDir, { recursive: true })

let config = {}
try { config = JSON.parse(fs.readFileSync(configPath, 'utf8')) } catch { config = {} }

const parsePort = (value, fallback) => {
  const parsed = Number.parseInt(String(value || ''), 10)
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 ? parsed : fallback
}

config = {
  ...config,
  host: process.env.SCRIPTDB_HOST || '0.0.0.0',
  port: parsePort(process.env.SCRIPTDB_PORT, 9343),
  apiPort: parsePort(process.env.SCRIPTDB_API_PORT, 9345),
  dockerApiPort: parsePort(process.env.SCRIPTDB_DOCKER_API_PORT, 9346),
  oauthPort: parsePort(process.env.SCRIPTDB_OAUTH_PORT, 9347),
}

const authMode = String(process.env.SCRIPTDB_AUTH_MODE || '').trim().toLowerCase()
if (authMode === 'users') {
  let users
  try {
    users = JSON.parse(String(process.env.SCRIPTDB_USERS_JSON || '[]'))
  } catch {
    throw new Error('SCRIPTDB_USERS_JSON must be valid JSON')
  }
  if (!Array.isArray(users) || users.length === 0) {
    throw new Error('SCRIPTDB_USERS_JSON must contain at least one user')
  }
  config.secure = true
  config.users = users.map((user) => ({
    username: String(user?.username || '').trim(),
    password: String(user?.password || ''),
    hash: false,
  }))
} else if (authMode === 'none') {
  config.secure = false
  config.users = [{ username: '' }]
}
fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\\n', 'utf8')

const tunnelToken = String(process.env.CLOUDFLARE_TUNNEL_TOKEN || '').trim()
if (tunnelToken) {
  const tunnelId = String(process.env.CLOUDFLARE_TUNNEL_ID || '').trim()
  const zoneName = String(process.env.CLOUDFLARE_ZONE_NAME || '').trim()
  const appsBaseDomain = String(process.env.APPS_BASE_DOMAIN || '').trim()
  const metadata = [
    tunnelId ? \`tunnel=\${tunnelId}\` : '',
    zoneName ? \`zone=\${zoneName}\` : '',
    appsBaseDomain ? \`apps=\${appsBaseDomain}\` : '',
  ].filter(Boolean).join(' ')

  console.log(\`Starting Cloudflare Tunnel\${metadata ? \` (\${metadata})\` : ''}...\`)
  const cloudflared = spawn(
    '/usr/local/bin/cloudflared',
    ['tunnel', '--no-autoupdate', 'run'],
    {
      env: { ...process.env, TUNNEL_TOKEN: tunnelToken },
      stdio: 'inherit',
    }
  )
  cloudflared.on('error', (error) => {
    console.error(\`Cloudflare Tunnel failed to start: \${error.message}\`)
  })
  cloudflared.on('exit', (code, signal) => {
    console.warn(\`Cloudflare Tunnel stopped (\${signal ? \`signal \${signal}\` : \`code \${code}\`})\`)
  })
} else if (process.env.CLOUDFLARE_TUNNEL_ID || process.env.CLOUDFLARE_TUNNEL_SECRET) {
  console.warn('Cloudflare Tunnel is disabled: CLOUDFLARE_TUNNEL_TOKEN is required.')
}

const serverEntry = process.env.SCRIPTDB_SERVER_ENTRY || '@scriptdb/server'
const { server } = await import(serverEntry)
await server()
`

const DOCKER_PACKAGE_JSON = `{
  "name": "scriptdb-docker-runtime",
  "private": true,
  "workspaces": ["packages/*"],
  "dependencies": {
    "@scriptdb/server": "workspace:*"
  }
}
`

const DEFAULT_JWT_SECRET = 'default-dev-secret-change-in-production'

const escapeDockerfileEnv = (value: string) => String(value || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')

const sourceDockerfile = (mode: 'single' | 'cluster', jwtSecret: string) => `# ScriptDB runtime built from the current workspace
FROM cloudflare/cloudflared:latest AS cloudflared
FROM oven/bun:1.3-alpine
RUN apk add --no-cache git docker-cli
COPY --from=cloudflared /usr/local/bin/cloudflared /usr/local/bin/cloudflared
WORKDIR /app
COPY docker-package.json /app/package.json
COPY packages /app/packages
RUN bun install --production
COPY docker-start.mjs /app/docker-start.mjs
EXPOSE 9343 9344 9345 9346 9347
ENV SCRIPTDB_MODE=${mode} \\
    SCRIPTDB_HOST=0.0.0.0 \\
    SCRIPTDB_PORT=9343 \\
    SCRIPTDB_API_PORT=9345 \\
    SCRIPTDB_DOCKER_API_PORT=9346 \\
    SCRIPTDB_OAUTH_PORT=9347 \\
    SCRIPTDB_SERVER_ENTRY=/app/packages/server/src/index.ts \\
    SCRIPTDB_JWT_SECRET="${escapeDockerfileEnv(jwtSecret)}" \\
    CLOUDFLARE_TUNNEL_ID="" \\
    CLOUDFLARE_ZONE_NAME="" \\
    APPS_BASE_DOMAIN=example.com \\
    APPS_DB_DOMAIN=db.example.com \\
    APPS_DB_WS_DOMAIN=dbws.example.com \\
    APPS_DB_API_DOMAIN=api.example.com \\
    APPS_DB_AUTH_DOMAIN=auth.example.com \\
    APPS_DOCKER_DOMAIN=docker.example.com
CMD ["bun", "/app/docker-start.mjs"]
`

const DOCKERFILE_LOCAL = (jwtSecret: string) => `# Local single-node ScriptDB runtime
FROM cloudflare/cloudflared:latest AS cloudflared
FROM oven/bun:1.3-alpine
RUN apk add --no-cache git docker-cli
COPY --from=cloudflared /usr/local/bin/cloudflared /usr/local/bin/cloudflared
WORKDIR /app
RUN bun init -y && bun add @scriptdb/server
COPY docker-start.mjs /app/docker-start.mjs
EXPOSE 9343 9344 9345 9346 9347
ENV SCRIPTDB_MODE=single \\
    SCRIPTDB_HOST=0.0.0.0 \\
    SCRIPTDB_PORT=9343 \\
    SCRIPTDB_API_PORT=9345 \\
    SCRIPTDB_DOCKER_API_PORT=9346 \\
    SCRIPTDB_OAUTH_PORT=9347 \\
    SCRIPTDB_JWT_SECRET="${escapeDockerfileEnv(jwtSecret)}" \\
    CLOUDFLARE_TUNNEL_ID="" \\
    CLOUDFLARE_ZONE_NAME="" \\
    APPS_BASE_DOMAIN=example.com \\
    APPS_DB_DOMAIN=db.example.com \\
    APPS_DB_WS_DOMAIN=dbws.example.com \\
    APPS_DB_API_DOMAIN=api.example.com \\
    APPS_DB_AUTH_DOMAIN=auth.example.com \\
    APPS_DOCKER_DOMAIN=docker.example.com
CMD ["bun", "/app/docker-start.mjs"]
`

const DOCKERFILE_CLOUD = (jwtSecret: string) => `# Cloud clustered ScriptDB runtime
FROM cloudflare/cloudflared:latest AS cloudflared
FROM oven/bun:1.3-alpine
RUN apk add --no-cache git docker-cli
COPY --from=cloudflared /usr/local/bin/cloudflared /usr/local/bin/cloudflared
WORKDIR /app
RUN bun init -y && bun add @scriptdb/server
COPY docker-start.mjs /app/docker-start.mjs
EXPOSE 9343 9344 9345 9346 9347
ENV SCRIPTDB_MODE=cluster \\
    SCRIPTDB_HOST=0.0.0.0 \\
    SCRIPTDB_PORT=9343 \\
    SCRIPTDB_API_PORT=9345 \\
    SCRIPTDB_DOCKER_API_PORT=9346 \\
    SCRIPTDB_OAUTH_PORT=9347 \\
    SCRIPTDB_JWT_SECRET="${escapeDockerfileEnv(jwtSecret)}" \\
    CLOUDFLARE_TUNNEL_ID="" \\
    CLOUDFLARE_ZONE_NAME="" \\
    APPS_BASE_DOMAIN=example.com \\
    APPS_DB_DOMAIN=db.example.com \\
    APPS_DB_WS_DOMAIN=dbws.example.com \\
    APPS_DB_API_DOMAIN=api.example.com \\
    APPS_DB_AUTH_DOMAIN=auth.example.com \\
    APPS_DOCKER_DOMAIN=docker.example.com
CMD ["bun", "/app/docker-start.mjs"]
`

const SOURCE_PACKAGE_NAMES = ['server', 'client', 'storage', 'system-modules', 'vm']

const findWorkspaceRoot = async (): Promise<string | null> => {
  let current = path.resolve(process.cwd())
  while (true) {
    try {
      const packageJsonPath = path.join(current, 'package.json')
      const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'))
      await access(path.join(current, 'packages', 'server', 'src', 'index.ts'))
      if (Array.isArray(packageJson.workspaces)) return current
    } catch {
      // Keep walking until the filesystem root.
    }

    const parent = path.dirname(current)
    if (parent === current) return null
    current = parent
  }
}

const copySourcePackages = async (workspaceRoot: string, targetRoot: string) => {
  const sourceRoot = path.join(workspaceRoot, 'packages')
  const targetPackages = path.join(targetRoot, 'packages')
  await mkdir(targetPackages, { recursive: true })
  for (const packageName of SOURCE_PACKAGE_NAMES) {
    await cp(
      path.join(sourceRoot, packageName),
      path.join(targetPackages, packageName),
      {
        recursive: true,
        filter: (source) => {
          const relative = path.relative(sourceRoot, source)
          const parts = relative.split(path.sep)
          return !parts.includes('node_modules')
            && !parts.includes('dist')
            && !relative.endsWith('.tsbuildinfo')
        },
      }
    )
  }
}

type CommandObject = {
  id?: any
  token?: unknown
  data?: {
    token?: unknown
    flavor?: unknown
    imageName?: unknown
    imageTag?: unknown
  }
}

const getCommandToken = (object: CommandObject) => object.token || object.data?.token

const verifyCommandToken = (object: CommandObject, secret: string) => {
  const token = getCommandToken(object)
  if (!token || typeof token !== 'string') {
    throw new Error('Missing token')
  }
  const decoded = jwt.verify(token, secret) as any
  if (!decoded) {
    throw new Error('Invalid token')
  }
  return decoded
}

const resolveDockerExecutable = (): string => {
  // Docker is on PATH in normal installs. Override via env if needed.
  return process.env.DOCKER_EXECUTABLE || 'docker'
}

// Spawn a docker process, stream stdout+stderr line-by-line to sendLog.
// Resolves with exit code. Never throws — caller decides what to do with the code.
const streamDocker = (
  args: string[],
  sendLog: (line: string) => void,
  options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}
): Promise<number> => {
  return new Promise((resolve) => {
    const exe = resolveDockerExecutable()
    const child = spawn(exe, args, {
      cwd: options.cwd,
      env: { ...process.env, ...(options.env || {}) },
      windowsHide: true,
      shell: false,
    })

    const emitBuffer = (buf: { toString(): string }) => {
      const text = buf.toString()
      const lines = text.split(/\r?\n/)
      for (const line of lines) {
        if (line.length > 0) sendLog(line)
      }
    }

    child.stdout.on('data', emitBuffer)
    child.stderr.on('data', emitBuffer)
    child.on('error', (err) => {
      sendLog(`[spawn error] ${err.message}`)
      resolve(-1)
    })
    child.on('close', (code) => {
      resolve(typeof code === 'number' ? code : -1)
    })

  })
}

const sendBuildLog = (
  sendWithBackpressure: SocketCommandSender,
  objectId: any,
  line: string
) => {
  sendWithBackpressure({
    id: objectId,
    command: 'build-docker-image',
    message: 'BUILD_LOG',
    data: { log: line },
  })
}

export async function buildDockerImageCommand(params: {
  object: CommandObject
  secret: string
  sendWithBackpressure: SocketCommandSender
}) {
  const { object, secret, sendWithBackpressure } = params
  verifyCommandToken(object, secret)
  const data = object.data || {}

  return buildLocalDockerImage({
    flavor: data.flavor,
    imageName: data.imageName,
    imageTag: data.imageTag,
    onLog: (line) => sendBuildLog(sendWithBackpressure, object.id, line),
  })
}

export async function buildLocalDockerImage(params: {
  flavor: unknown
  imageName: unknown
  imageTag?: unknown
  jwtSecret?: unknown
  onLog?: (line: string) => void
}) {
  const { flavor } = params

  if (flavor !== 'local' && flavor !== 'cloud') {
    throw new Error(`Invalid flavor: ${String(flavor)}. Must be 'local' or 'cloud'.`)
  }

  const imageNameRaw = params.imageName
  if (typeof imageNameRaw !== 'string' || !imageNameRaw.trim()) {
    throw new Error('Missing imageName')
  }
  const imageName = imageNameRaw.trim()
  const imageTag = (typeof params.imageTag === 'string' && params.imageTag.trim()) || 'latest'

  const jwtSecretRaw = typeof params.jwtSecret === 'string' ? params.jwtSecret.trim() : ''
  const jwtSecret = jwtSecretRaw || process.env.SCRIPTDB_JWT_SECRET || DEFAULT_JWT_SECRET

  const sendLog = params.onLog || (() => {})
  const fullTag = `${imageName}:${imageTag}`
  if (!IMAGE_REF_PATTERN.test(fullTag)) {
    throw new Error(`Invalid Docker image reference: ${fullTag}`)
  }

  // Temp dir for Dockerfile
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), `scriptdb-docker-${flavor}-`))
  try {
    const workspaceRoot = await findWorkspaceRoot()
    const dockerfileContent = workspaceRoot
      ? sourceDockerfile(flavor === 'cloud' ? 'cluster' : 'single', jwtSecret)
      : (flavor === 'cloud' ? DOCKERFILE_CLOUD(jwtSecret) : DOCKERFILE_LOCAL(jwtSecret))
    await writeFile(path.join(tmpDir, 'Dockerfile'), dockerfileContent)
    await writeFile(path.join(tmpDir, 'docker-start.mjs'), DOCKER_START_SCRIPT)
    if (workspaceRoot) {
      sendLog(`Building from workspace source: ${workspaceRoot}`)
      await writeFile(path.join(tmpDir, 'docker-package.json'), DOCKER_PACKAGE_JSON)
      await copySourcePackages(workspaceRoot, tmpDir)
    } else {
      sendLog('Workspace source not found; using the published @scriptdb/server package')
    }

    // docker build
    sendLog(`$ docker build -t ${fullTag} ${tmpDir}`)
    const buildCode = await streamDocker(
      ['build', '-t', fullTag, '-f', 'Dockerfile', '.'],
      sendLog,
      { cwd: tmpDir }
    )
    if (buildCode !== 0) {
      throw new Error(`docker build failed (code ${buildCode})`)
    }

    return {
      success: true,
      flavor,
      imageName,
      tag: imageTag,
      fullTag,
    }
  } finally {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => {})
  }
}

// ===== Image listing / running / stopping / removing =====

const IMAGE_REF_PATTERN = /^[a-z0-9][a-z0-9._-]*:[a-z0-9][a-z0-9._-]*$/i
const CONTAINER_ID_PATTERN = /^[a-f0-9]{12,64}$/i
const PORT_PATTERN = /^\d+:\d+$/
const ENV_PATTERN = /^[A-Z_][A-Z0-9_]*=.*$/i
const VOLUME_PATTERN = /^[^:]+:[^:]+(:ro|:rw)?$/

export const isDockerImageRef = (value: unknown): value is string =>
  typeof value === 'string' && IMAGE_REF_PATTERN.test(value)

export interface RuntimeConfig {
  containerName: string
  ports: string[]
  envVars: string[]
  volumes: string[]
  authMode: 'none' | 'users'
  users: Array<{ username: string; password: string }>
}

const DEFAULT_DOCKER_PORTS = ['19343:9343', '19344:9344', '19345:9345', '19346:9346', '19347:9347']

const runtimeEnvValue = (
  env: NodeJS.ProcessEnv,
  key: string,
  fallback = ''
) => String(env[key] || fallback).trim()

export function createDefaultDockerRuntimeConfig(
  env: NodeJS.ProcessEnv = process.env
): RuntimeConfig {
  const appsBaseDomain = runtimeEnvValue(env, 'APPS_BASE_DOMAIN', 'example.com')
  const cloudflareZoneName = runtimeEnvValue(env, 'CLOUDFLARE_ZONE_NAME', appsBaseDomain)
  return {
    containerName: '',
    ports: [...DEFAULT_DOCKER_PORTS],
    envVars: [
      // This is the port inside a newly-started image, not the host API port.
      'SCRIPTDB_DOCKER_API_PORT=9346',
      'SCRIPTDB_OAUTH_PORT=9347',
      `CLOUDFLARE_TUNNEL_TOKEN=${runtimeEnvValue(env, 'CLOUDFLARE_TUNNEL_TOKEN')}`,
      `CLOUDFLARE_TUNNEL_ID=${runtimeEnvValue(env, 'CLOUDFLARE_TUNNEL_ID')}`,
      `CLOUDFLARE_TUNNEL_SECRET=${runtimeEnvValue(env, 'CLOUDFLARE_TUNNEL_SECRET')}`,
      `CLOUDFLARE_API_TOKEN=${runtimeEnvValue(env, 'CLOUDFLARE_API_TOKEN')}`,
      `CLOUDFLARE_ACCOUNT_ID=${runtimeEnvValue(env, 'CLOUDFLARE_ACCOUNT_ID')}`,
      `CLOUDFLARE_ZONE_ID=${runtimeEnvValue(env, 'CLOUDFLARE_ZONE_ID')}`,
      `CLOUDFLARE_ZONE_NAME=${cloudflareZoneName}`,
      `APPS_BASE_DOMAIN=${appsBaseDomain}`,
      `APPS_DB_DOMAIN=${runtimeEnvValue(env, 'APPS_DB_DOMAIN', `db.${appsBaseDomain}`)}`,
      `APPS_DB_WS_DOMAIN=${runtimeEnvValue(env, 'APPS_DB_WS_DOMAIN', `dbws.${appsBaseDomain}`)}`,
      `APPS_DB_API_DOMAIN=${runtimeEnvValue(env, 'APPS_DB_API_DOMAIN', `api.${appsBaseDomain}`)}`,
      `APPS_DB_AUTH_DOMAIN=${runtimeEnvValue(env, 'APPS_DB_AUTH_DOMAIN', `auth.${appsBaseDomain}`)}`,
      `APPS_DOCKER_DOMAIN=${runtimeEnvValue(env, 'APPS_DOCKER_DOMAIN', `docker.${appsBaseDomain}`)}`,
    ],
    volumes: [],
    authMode: 'none',
    users: [],
  }
}

interface ContainerEndpoints {
  raw?: string
  websocket?: string
  api?: string
  oauth?: string
  docker?: string
}

const createContainerEndpoints = (params: {
  containerId: string
  rawPort?: string
  websocketPort?: string
  apiPort?: string
  oauthPort?: string
  dockerApiPort?: string
}): ContainerEndpoints => {
  const prefix = params.containerId.slice(0, 8).toLowerCase()
  const dbHost = `${prefix}-db.127.0.0.1.sslip.io`
  const apiHost = `${prefix}-api.127.0.0.1.sslip.io`
  const authHost = `${prefix}-auth.127.0.0.1.sslip.io`
  const dockerHost = `${prefix}-docker.127.0.0.1.sslip.io`
  return {
    raw: params.rawPort ? `scriptdb://${dbHost}:${params.rawPort}` : undefined,
    websocket: params.websocketPort ? `scriptdb+ws://${dbHost}:${params.websocketPort}` : undefined,
    api: params.apiPort ? `http://${apiHost}:${params.apiPort}` : undefined,
    oauth: params.oauthPort ? `http://${authHost}:${params.oauthPort}` : undefined,
    docker: params.dockerApiPort ? `http://${dockerHost}:${params.dockerApiPort}` : undefined,
  }
}

const hostPortFromConfig = (mappings: string[], containerPort: number): string | undefined => {
  for (const mapping of mappings) {
    const match = mapping.match(/^(\d+):(\d+)$/)
    if (match && Number(match[2]) === containerPort) return match[1]
  }
  return undefined
}

const hostPortFromDockerList = (ports: string, containerPort: number): string | undefined => {
  const segment = ports.split(',').map((part) => part.trim())
    .find((part) => part.endsWith(`->${containerPort}/tcp`))
  if (!segment) return undefined
  return segment.match(/:(\d+)->/)?.[1] || segment.match(/^(\d+)->/)?.[1]
}

function formatDockerError(stderr: string, args: string[]): string {
  const trimmed = stderr.trim()
  if (!trimmed) return `docker ${args[0]} failed`

  // Port already allocated: "Bind for 0.0.0.0:19343 failed: port is already allocated"
  const portMatch = trimmed.match(/Bind for (?:\[?[\d.:]+]?):(\d+) failed: port is already allocated/)
  if (portMatch) {
    const port = portMatch[1]
    return `Port ${port} is already in use by another container. Stop the conflicting container (docker ps to find it) or change the host port in your runtime config.`
  }

  // Container name already in use
  const nameMatch = trimmed.match(/Conflict\. The container name "([^"]+)" is already in use by container "([a-f0-9]+)"/)
  if (nameMatch) {
    const [, name, id] = nameMatch
    return `Container name "${name}" is already in use (container ${id.slice(0, 12)}). Remove it (docker rm -f ${name}) or use a different name.`
  }

  // No such image
  const noImgMatch = trimmed.match(/No such image:\s+([^\s\n]+)/)
  if (noImgMatch) {
    return `Image ${noImgMatch[1]} not found. It may have been removed — refresh the image list.`
  }

  // No such container
  const noCtrMatch = trimmed.match(/No such container:\s+([^\s\n]+)/)
  if (noCtrMatch) {
    return `Container ${noCtrMatch[1]} not found. It may have already been removed — refresh the container list.`
  }

  // Image has dependent child images / in use by container
  if (/image (?:is being used|has dependent)/i.test(trimmed) || /image is being used by running container/i.test(trimmed)) {
    const ctrMatch = trimmed.match(/container ([a-f0-9]{12,})/i)
    const hint = ctrMatch ? ` (container ${ctrMatch[1].slice(0, 12)} is using it)` : ''
    return `Image is in use by a container${hint}. Stop and remove the container first, or use force remove.`
  }

  // Driver failed programming external connectivity (generic network)
  if (/failed to set up container networking/i.test(trimmed) || /driver failed programming external connectivity/i.test(trimmed)) {
    // Try to extract port if present
    const portFallback = trimmed.match(/:(\d{2,5}) failed/)
    return portFallback
      ? `Container networking failed — likely a port conflict on ${portFallback[1]}. Stop the conflicting container or change the port.`
      : 'Container networking failed. This usually means a port conflict — check if any configured host port is already in use.'
  }

  // Docker daemon not running
  if (/Cannot connect to the Docker daemon|docker daemon is not running|Is the docker daemon running/i.test(trimmed)) {
    return 'Cannot connect to Docker daemon. Make sure Docker Desktop / service is running.'
  }

  // Permission denied
  if (/permission denied|Got permission denied/i.test(trimmed)) {
    return 'Permission denied accessing Docker. Check that the user has docker group membership or that Docker Desktop is running with appropriate privileges.'
  }

  // Conflict on stop: container already stopped
  if (/Container .* is not running/i.test(trimmed)) {
    return 'Container is not running.'
  }

  // Generic: strip "docker: " prefix and "See 'docker X --help'." line
  const cleaned = trimmed
    .replace(/^docker:\s*/m, '')
    .replace(/Error response from daemon:\s*/g, '')
    .replace(/\nSee 'docker[^']*' for more information\.?$/i, '')
    .split(/\r?\n/)[0]
    .trim()
  return cleaned || trimmed
}

const runDockerOnce = async (args: string[]): Promise<{ stdout: string; stderr: string }> => {
  const exe = resolveDockerExecutable()
  try {
    const { stdout, stderr } = await execFileAsync(exe, args, {
      maxBuffer: 10 * 1024 * 1024,
      windowsHide: true,
      shell: false,
    })
    return { stdout: stdout.toString(), stderr: stderr.toString() }
  } catch (err: any) {
    const stderr = (err?.stderr?.toString() || err?.message || String(err)).trim()
    throw new Error(formatDockerError(stderr, args))
  }
}

export async function listLocalDockerImages() {
  const { stdout } = await runDockerOnce([
    'images',
    '--filter', 'reference=scriptdb-*',
    '--format', '{{json .}}',
  ])
  const images = stdout
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      try { return JSON.parse(line) } catch { return null }
    })
    .filter((x): x is { Repository: string; Tag: string; ID: string; CreatedSince: string; Size: string } => !!x)
    .map((x) => ({
      name: x.Repository,
      tag: x.Tag,
      id: x.ID,
      createdSince: x.CreatedSince,
      size: x.Size,
      ref: `${x.Repository}:${x.Tag}`,
    }))
  return { images, count: images.length }
}

export async function listDockerImagesCommand(params: { object: CommandObject; secret: string }) {
  verifyCommandToken(params.object, params.secret)
  return listLocalDockerImages()
}

export async function listLocalDockerContainers(imageRef: string) {
  if (!IMAGE_REF_PATTERN.test(imageRef)) {
    throw new Error(`Invalid imageRef: ${imageRef}`)
  }
  const { stdout } = await runDockerOnce([
    'ps', '-a',
    '--filter', `ancestor=${imageRef}`,
    '--format', '{{json .}}',
  ])
  const containers = stdout
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      try { return JSON.parse(line) } catch { return null }
    })
    .filter((x): x is { ID: string; Names: string; Status: string; Ports: string; Image: string } => !!x)
    .map((x) => ({
      id: x.ID,
      name: x.Names,
      status: x.Status,
      ports: x.Ports,
      imageRef,
      endpoints: createContainerEndpoints({
        containerId: x.ID,
        rawPort: hostPortFromDockerList(x.Ports, 9343),
        websocketPort: hostPortFromDockerList(x.Ports, 9344),
        apiPort: hostPortFromDockerList(x.Ports, 9345),
        oauthPort: hostPortFromDockerList(x.Ports, 9347),
        dockerApiPort: hostPortFromDockerList(x.Ports, 9346),
      }),
    }))
  return { containers, count: containers.length }
}

export async function getLocalDockerInventory() {
  const { images, count } = await listLocalDockerImages()
  const containerEntries = await Promise.all(
    images.map(async (image) => {
      const result = await listLocalDockerContainers(image.ref)
      return [image.ref, result.containers] as const
    })
  )
  return { images, count, containers: Object.fromEntries(containerEntries) }
}

export async function listDockerContainersCommand(params: {
  object: CommandObject
  secret: string
  imageRef: string
}) {
  verifyCommandToken(params.object, params.secret)
  return listLocalDockerContainers(params.imageRef)
}

export async function runDockerImageCommand(params: {
  object: CommandObject
  secret: string
  imageRef: string
  runtimeConfig: RuntimeConfig
}) {
  verifyCommandToken(params.object, params.secret)
  return runLocalDockerImage(params.imageRef, params.runtimeConfig)
}

export async function runLocalDockerImage(imageRef: string, runtimeConfig?: RuntimeConfig) {
  if (!IMAGE_REF_PATTERN.test(imageRef)) {
    throw new Error(`Invalid imageRef: ${imageRef}`)
  }
  const cfg = runtimeConfig || createDefaultDockerRuntimeConfig()

  // Validate port / env / volume formats
  for (const p of cfg.ports || []) {
    if (!PORT_PATTERN.test(p)) throw new Error(`Invalid port mapping "${p}" — use HOST:CONTAINER`)
  }
  for (const e of cfg.envVars || []) {
    if (!ENV_PATTERN.test(e)) throw new Error(`Invalid env var "${e}" — use KEY=value`)
  }
  for (const v of cfg.volumes || []) {
    if (!VOLUME_PATTERN.test(v)) throw new Error(`Invalid volume "${v}" — use HOST:CONTAINER[:ro]`)
  }

  const authMode = cfg.authMode === 'users' ? 'users' : 'none'
  const authUsers = Array.isArray(cfg.users) ? cfg.users : []
  if (authMode === 'users') {
    if (authUsers.length === 0) {
      throw new Error('Add at least one ScriptDB user or select No authentication')
    }
    const usernames = new Set<string>()
    for (const user of authUsers) {
      const username = String(user?.username || '').trim()
      const password = String(user?.password || '')
      if (!username) throw new Error('Every ScriptDB user must have a username')
      if (/\s|[:@/]/.test(username)) {
        throw new Error(`Invalid ScriptDB username "${username}"`)
      }
      if (!password) throw new Error(`ScriptDB user "${username}" must have a password`)
      if (usernames.has(username.toLowerCase())) {
        throw new Error(`Duplicate ScriptDB username "${username}"`)
      }
      usernames.add(username.toLowerCase())
    }
  }

  const args: string[] = ['run', '-d']
  const name = (cfg.containerName || '').trim()
  if (name) {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(name)) {
      throw new Error(`Invalid container name "${name}"`)
    }
    args.push('--name', name)
  }
  for (const p of cfg.ports || []) args.push('-p', p)
  const reservedAuthEnvKeys = [
    'SCRIPTDB_AUTH_MODE=',
    'SCRIPTDB_SECURE=',
    'SCRIPTDB_USERS_JSON=',
  ]
  for (const e of cfg.envVars || []) {
    if (!reservedAuthEnvKeys.some((key) => e.startsWith(key))) args.push('-e', e)
  }
  args.push('-e', `SCRIPTDB_AUTH_MODE=${authMode}`)
  args.push('-e', `SCRIPTDB_SECURE=${authMode === 'users' ? 'true' : 'false'}`)
  args.push('-e', `SCRIPTDB_USERS_JSON=${JSON.stringify(
    authMode === 'users'
      ? authUsers.map((user) => ({ username: user.username.trim(), password: user.password }))
      : []
  )}`)
  for (const v of cfg.volumes || []) args.push('-v', v)
  args.push(imageRef)

  const { stdout } = await runDockerOnce(args)
  const containerId = stdout.trim().split(/\r?\n/)[0]
  if (!CONTAINER_ID_PATTERN.test(containerId)) {
    throw new Error(`Unexpected output from docker run: ${stdout.trim().slice(0, 200)}`)
  }
  return {
    containerId,
    endpoints: createContainerEndpoints({
      containerId,
      rawPort: hostPortFromConfig(cfg.ports || [], 9343),
      websocketPort: hostPortFromConfig(cfg.ports || [], 9344),
      apiPort: hostPortFromConfig(cfg.ports || [], 9345),
      oauthPort: hostPortFromConfig(cfg.ports || [], 9347),
      dockerApiPort: hostPortFromConfig(cfg.ports || [], 9346),
    }),
  }
}

export async function stopDockerContainerCommand(params: {
  object: CommandObject
  secret: string
  containerId: string
}) {
  verifyCommandToken(params.object, params.secret)
  return stopLocalDockerContainer(params.containerId)
}

export async function stopLocalDockerContainer(containerId: string) {
  if (!CONTAINER_ID_PATTERN.test(containerId)) {
    throw new Error(`Invalid containerId: ${containerId}`)
  }
  await runDockerOnce(['stop', containerId])
  return { stopped: true }
}

export async function removeLocalDockerContainer(containerId: string, force = false) {
  if (!CONTAINER_ID_PATTERN.test(containerId)) {
    throw new Error(`Invalid containerId: ${containerId}`)
  }
  await runDockerOnce(['rm', ...(force ? ['-f'] : []), containerId])
  return { removed: true }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function restartLocalDockerContainer(
  containerId: string,
  imageRef: string,
  runtimeConfig?: RuntimeConfig
) {
  if (!CONTAINER_ID_PATTERN.test(containerId)) {
    throw new Error(`Invalid containerId: ${containerId}`)
  }
  if (!IMAGE_REF_PATTERN.test(imageRef)) {
    throw new Error(`Invalid imageRef: ${imageRef}`)
  }

  // Stop gracefully first so Docker releases port bindings cleanly.
  // Ignore errors if the container is already stopped.
  try {
    await runDockerOnce(['stop', containerId])
  } catch (err: any) {
    const msg = String(err?.message || err)
    if (!/not running|no such container/i.test(msg)) throw err
  }

  // Remove the stopped container. Force flag ensures removal even if stop
  // didn't fully complete.
  try {
    await runDockerOnce(['rm', '-f', containerId])
  } catch (err: any) {
    const msg = String(err?.message || err)
    if (!/no such container/i.test(msg)) throw err
  }

  // Give Docker's networking driver a moment to release port bindings.
  // Without this delay, the subsequent `docker run` can fail with
  // "port is already allocated" because the OS hasn't freed the socket yet.
  await sleep(700)

  try {
    return await runLocalDockerImage(imageRef, runtimeConfig)
  } catch (err: any) {
    // If the run failed because of a port conflict (rare race between
    // Docker releasing the port and us rebinding it), wait longer and
    // retry once before surfacing the error.
    const msg = String(err?.message || err)
    if (/port is already (allocated|in use)|Bind for .* failed/i.test(msg)) {
      await sleep(1500)
      return await runLocalDockerImage(imageRef, runtimeConfig)
    }
    throw err
  }
}

export async function removeDockerImageCommand(params: {
  object: CommandObject
  secret: string
  imageRef: string
  removeDependentContainers?: boolean
}) {
  verifyCommandToken(params.object, params.secret)
  return removeLocalDockerImage(params.imageRef, {
    removeDependentContainers: params.removeDependentContainers,
  })
}

export async function removeLocalDockerImage(
  imageRef: string,
  options: { removeDependentContainers?: boolean } = {}
) {
  if (!IMAGE_REF_PATTERN.test(imageRef)) {
    throw new Error(`Invalid imageRef: ${imageRef}`)
  }

  const { containers } = await listLocalDockerContainers(imageRef)
  if (containers.length > 0 && options.removeDependentContainers) {
    await runDockerOnce(['rm', '-f', ...containers.map((container) => container.id)])
  }
  await runDockerOnce(['rmi', imageRef])
  return {
    removed: true,
    removedContainers: options.removeDependentContainers
      ? containers.map((container) => container.id)
      : [],
  }
}
