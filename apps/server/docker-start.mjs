import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'

const scriptdbDir = path.join(os.homedir(), '.scriptdb')
const configPath = path.join(scriptdbDir, 'config.json')

fs.mkdirSync(scriptdbDir, { recursive: true })

let config = {}
try {
  config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
} catch {
  config = {}
}

const parsePort = (value, fallback) => {
  const parsed = Number.parseInt(String(value || ''), 10)
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 ? parsed : fallback
}

config = {
  ...config,
  host: process.env.SCRIPTDB_HOST || '0.0.0.0',
  port: parsePort(process.env.SCRIPTDB_PORT, 9343),
  wsPort: parsePort(process.env.SCRIPTDB_WS_PORT, 9344),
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

fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8')

const tunnelToken = String(process.env.CLOUDFLARE_TUNNEL_TOKEN || '').trim()
if (tunnelToken) {
  const tunnelId = String(process.env.CLOUDFLARE_TUNNEL_ID || '').trim()
  const zoneName = String(process.env.CLOUDFLARE_ZONE_NAME || '').trim()
  const appsBaseDomain = String(process.env.APPS_BASE_DOMAIN || '').trim()
  const metadata = [
    tunnelId ? `tunnel=${tunnelId}` : '',
    zoneName ? `zone=${zoneName}` : '',
    appsBaseDomain ? `apps=${appsBaseDomain}` : '',
  ].filter(Boolean).join(' ')

  console.log(`Starting Cloudflare Tunnel${metadata ? ` (${metadata})` : ''}...`)
  const cloudflared = spawn(
    '/usr/local/bin/cloudflared',
    ['tunnel', '--no-autoupdate', 'run'],
    {
      env: { ...process.env, TUNNEL_TOKEN: tunnelToken },
      stdio: 'inherit',
    }
  )
  cloudflared.on('error', (error) => {
    console.error(`Cloudflare Tunnel failed to start: ${error.message}`)
  })
  cloudflared.on('exit', (code, signal) => {
    console.warn(`Cloudflare Tunnel stopped (${signal ? `signal ${signal}` : `code ${code}`})`)
  })
} else if (process.env.CLOUDFLARE_TUNNEL_ID || process.env.CLOUDFLARE_TUNNEL_SECRET) {
  console.warn('Cloudflare Tunnel is disabled: CLOUDFLARE_TUNNEL_TOKEN is required.')
}

const serverEntry = process.env.SCRIPTDB_SERVER_ENTRY || '@scriptdb/server'
const { server } = await import(serverEntry)
await server()
