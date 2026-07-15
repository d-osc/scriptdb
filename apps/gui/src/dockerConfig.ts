// Remove credentials saved by older builds that supported Harbor publishing.
try {
  if (typeof localStorage !== 'undefined') localStorage.removeItem('scriptdb-docker-harbor')
} catch {
  // Storage can be unavailable in restricted browser contexts.
}

export function createDockerImageSuffix(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '').slice(0, 8)
    }
  } catch {
    // Fall through to a local random suffix.
  }
  return Math.random().toString(16).slice(2, 10).padEnd(8, '0')
}

/**
 * Runtime Configuration (per image:tag)
 * Stored locally per browser. Used to drive `docker run -p -e -v --name` invocations.
 */
export interface RuntimeConfig {
  containerName: string
  ports: string[]
  envVars: string[]
  volumes: string[]
  authMode: 'none' | 'users'
  users: ScriptDbRuntimeUser[]
}

export interface ScriptDbRuntimeUser {
  username: string
  password: string
}

export interface CloudflareTunnelConfig {
  tunnelToken: string
  tunnelId: string
  tunnelSecret: string
  apiToken: string
  accountId: string
  zoneId: string
  zoneName: string
  appsBaseDomain: string
  appsDbDomain: string
  appsDbWsDomain: string
  appsDbApiDomain: string
  appsDbAuthDomain: string
}

const RUNTIME_KEY_PREFIX = 'scriptdb-docker-runtime-'
const RUNTIME_REGISTRY_KEY = 'scriptdb-docker-runtime-refs'

export const DEFAULT_DOCKER_PORTS = ['19343:9343', '19344:9344', '19345:9345', '19346:9346', '19347:9347'] as const
export const DEFAULT_CLOUDFLARE_ENV_VARS = [
  'SCRIPTDB_DOCKER_API_PORT=9346',
  'SCRIPTDB_OAUTH_PORT=9347',
  'CLOUDFLARE_TUNNEL_TOKEN=',
  'CLOUDFLARE_TUNNEL_ID=',
  'CLOUDFLARE_TUNNEL_SECRET=',
  'CLOUDFLARE_API_TOKEN=',
  'CLOUDFLARE_ACCOUNT_ID=',
  'CLOUDFLARE_ZONE_ID=',
  'CLOUDFLARE_ZONE_NAME=',
  'APPS_BASE_DOMAIN=example.com',
  'APPS_DB_DOMAIN=db.example.com',
  'APPS_DB_WS_DOMAIN=dbws.example.com',
  'APPS_DB_API_DOMAIN=api.example.com',
  'APPS_DB_AUTH_DOMAIN=auth.example.com',
] as const
const CLOUDFLARE_ENV_KEYS = [
  'CLOUDFLARE_TUNNEL_TOKEN',
  'CLOUDFLARE_TUNNEL_ID',
  'CLOUDFLARE_TUNNEL_SECRET',
  'CLOUDFLARE_API_TOKEN',
  'CLOUDFLARE_ACCOUNT_ID',
  'CLOUDFLARE_ZONE_ID',
  'CLOUDFLARE_ZONE_NAME',
  'APPS_BASE_DOMAIN',
  'APPS_DB_DOMAIN',
  'APPS_DB_WS_DOMAIN',
  'APPS_DB_API_DOMAIN',
  'APPS_DB_AUTH_DOMAIN',
] as const
const LEGACY_DOCKER_PORT_SETS = [
  ['9343:9243', '9344:9244', '9345:9245'],
  ['19343:9243', '19344:9244', '19345:9245'],
]

const withDockerApiPort = (ports: string[]) =>
  ports.some((entry) => entry.endsWith(':9346')) ? ports : [...ports, '19346:9346']

const withOAuthPort = (ports: string[]) =>
  ports.some((entry) => entry.endsWith(':9347')) ? ports : [...ports, '19347:9347']

const usesLegacyDockerPorts = (ports: string[]) =>
  LEGACY_DOCKER_PORT_SETS.some((legacy) =>
    legacy.length === ports.length && legacy.every((port, index) => ports[index] === port)
  )

const withCloudflareEnvVars = (envVars: string[]) => {
  const legacyApiDomain = envVars.find((entry) => entry.startsWith('APPS_API_DOMAIN='))
  const hasDbApiDomain = envVars.some((entry) => entry.startsWith('APPS_DB_API_DOMAIN='))
  const migratedEnvVars = envVars.filter((entry) => !entry.startsWith('APPS_API_DOMAIN='))
  if (!hasDbApiDomain && legacyApiDomain) {
    migratedEnvVars.push(`APPS_DB_API_DOMAIN=${legacyApiDomain.slice(legacyApiDomain.indexOf('=') + 1)}`)
  }
  const normalizedEnvVars = [...migratedEnvVars]
  for (const defaultEntry of DEFAULT_CLOUDFLARE_ENV_VARS) {
    const separator = defaultEntry.indexOf('=')
    const key = defaultEntry.slice(0, separator)
    const defaultValue = defaultEntry.slice(separator + 1)
    const existingIndex = normalizedEnvVars.findIndex((entry) => entry.startsWith(`${key}=`))
    if (existingIndex < 0) {
      normalizedEnvVars.push(defaultEntry)
    } else if (!envValue(normalizedEnvVars, key) && defaultValue) {
      normalizedEnvVars[existingIndex] = defaultEntry
    }
  }
  return normalizedEnvVars
}

const envValue = (envVars: string[], key: string) => {
  const entry = envVars.find((value) => value.startsWith(`${key}=`))
  return entry ? entry.slice(entry.indexOf('=') + 1) : ''
}

export function applyCloudflareTunnelConfig(
  runtimeConfig: RuntimeConfig,
  cloudflare: CloudflareTunnelConfig
): RuntimeConfig {
  const values: Record<(typeof CLOUDFLARE_ENV_KEYS)[number], string> = {
    CLOUDFLARE_TUNNEL_TOKEN: cloudflare.tunnelToken,
    CLOUDFLARE_TUNNEL_ID: cloudflare.tunnelId,
    CLOUDFLARE_TUNNEL_SECRET: cloudflare.tunnelSecret,
    CLOUDFLARE_API_TOKEN: cloudflare.apiToken,
    CLOUDFLARE_ACCOUNT_ID: cloudflare.accountId,
    CLOUDFLARE_ZONE_ID: cloudflare.zoneId,
    CLOUDFLARE_ZONE_NAME: cloudflare.zoneName,
    APPS_BASE_DOMAIN: cloudflare.appsBaseDomain,
    APPS_DB_DOMAIN: cloudflare.appsDbDomain,
    APPS_DB_WS_DOMAIN: cloudflare.appsDbWsDomain,
    APPS_DB_API_DOMAIN: cloudflare.appsDbApiDomain,
    APPS_DB_AUTH_DOMAIN: cloudflare.appsDbAuthDomain,
  }
  const otherEnvVars = runtimeConfig.envVars.filter((entry) =>
    !CLOUDFLARE_ENV_KEYS.some((key) => entry.startsWith(`${key}=`))
    && !entry.startsWith('APPS_API_DOMAIN=')
  )
  return {
    ...runtimeConfig,
    envVars: [
      ...CLOUDFLARE_ENV_KEYS.map((key) => `${key}=${values[key]}`),
      ...otherEnvVars,
    ],
  }
}

export function readCloudflareTunnelConfig(runtimeConfig: RuntimeConfig): CloudflareTunnelConfig {
  return {
    tunnelToken: envValue(runtimeConfig.envVars, 'CLOUDFLARE_TUNNEL_TOKEN'),
    tunnelId: envValue(runtimeConfig.envVars, 'CLOUDFLARE_TUNNEL_ID'),
    tunnelSecret: envValue(runtimeConfig.envVars, 'CLOUDFLARE_TUNNEL_SECRET'),
    apiToken: envValue(runtimeConfig.envVars, 'CLOUDFLARE_API_TOKEN'),
    accountId: envValue(runtimeConfig.envVars, 'CLOUDFLARE_ACCOUNT_ID'),
    zoneId: envValue(runtimeConfig.envVars, 'CLOUDFLARE_ZONE_ID'),
    zoneName: envValue(runtimeConfig.envVars, 'CLOUDFLARE_ZONE_NAME'),
    appsBaseDomain: envValue(runtimeConfig.envVars, 'APPS_BASE_DOMAIN'),
    appsDbDomain: envValue(runtimeConfig.envVars, 'APPS_DB_DOMAIN'),
    appsDbWsDomain: envValue(runtimeConfig.envVars, 'APPS_DB_WS_DOMAIN'),
    appsDbApiDomain: envValue(runtimeConfig.envVars, 'APPS_DB_API_DOMAIN')
      || envValue(runtimeConfig.envVars, 'APPS_API_DOMAIN'),
    appsDbAuthDomain: envValue(runtimeConfig.envVars, 'APPS_DB_AUTH_DOMAIN'),
  }
}

const UNIQUE_DOMAIN_FIELDS = [
  'appsDbDomain',
  'appsDbWsDomain',
  'appsDbApiDomain',
  'appsDbAuthDomain',
] as const

export function ensureUniqueCloudflareDomains(
  cloudflare: CloudflareTunnelConfig,
  existingRuntimeConfigs: Record<string, RuntimeConfig>,
  randomPrefix = createDockerImageSuffix()
): CloudflareTunnelConfig {
  const usedDomains = new Set<string>()
  for (const runtimeConfig of Object.values(existingRuntimeConfigs)) {
    const existing = readCloudflareTunnelConfig(runtimeConfig)
    for (const field of UNIQUE_DOMAIN_FIELDS) {
      const domain = existing[field].trim().toLowerCase()
      if (domain) usedDomains.add(domain)
    }
  }

  const result = { ...cloudflare }
  const domainsInCurrentConfig = new Set<string>()
  for (const field of UNIQUE_DOMAIN_FIELDS) {
    const original = result[field].trim()
    if (!original) continue
    const normalized = original.toLowerCase()
    if (usedDomains.has(normalized) || domainsInCurrentConfig.has(normalized)) {
      let candidate = `${randomPrefix}-${original}`
      while (usedDomains.has(candidate.toLowerCase()) || domainsInCurrentConfig.has(candidate.toLowerCase())) {
        candidate = `${createDockerImageSuffix()}-${original}`
      }
      result[field] = candidate
    }
    domainsInCurrentConfig.add(result[field].toLowerCase())
  }
  return result
}

export function createDefaultRuntimeConfig(): RuntimeConfig {
  return {
    containerName: '',
    ports: [...DEFAULT_DOCKER_PORTS],
    envVars: [...DEFAULT_CLOUDFLARE_ENV_VARS],
    volumes: [],
    authMode: 'none',
    users: [],
  }
}

function isValidRuntimeConfig(c: any): c is RuntimeConfig {
  return (
    c &&
    typeof c.containerName === 'string' &&
    Array.isArray(c.ports) && c.ports.every((p: any) => typeof p === 'string') &&
    Array.isArray(c.envVars) && c.envVars.every((p: any) => typeof p === 'string') &&
    Array.isArray(c.volumes) && c.volumes.every((p: any) => typeof p === 'string') &&
    (c.authMode === undefined || c.authMode === 'none' || c.authMode === 'users') &&
    (c.users === undefined || (
      Array.isArray(c.users) && c.users.every((user: any) =>
        user && typeof user.username === 'string' && typeof user.password === 'string'
      )
    ))
  )
}

const keyFor = (imageRef: string) => `${RUNTIME_KEY_PREFIX}${imageRef}`

export function loadRuntimeConfig(imageRef: string): RuntimeConfig {
  if (typeof localStorage === 'undefined') return createDefaultRuntimeConfig()
  try {
    const raw = localStorage.getItem(keyFor(imageRef))
    if (!raw) return createDefaultRuntimeConfig()
    const parsed = JSON.parse(raw)
    if (!isValidRuntimeConfig(parsed)) return createDefaultRuntimeConfig()
    return {
      ...parsed,
      ports: withOAuthPort(withDockerApiPort(usesLegacyDockerPorts(parsed.ports) ? [...DEFAULT_DOCKER_PORTS] : parsed.ports)),
      envVars: withCloudflareEnvVars(parsed.envVars),
      authMode: parsed.authMode === 'users' ? 'users' : 'none',
      users: Array.isArray(parsed.users) ? parsed.users : [],
    }
  } catch {
    return createDefaultRuntimeConfig()
  }
}

export function saveRuntimeConfig(imageRef: string, config: RuntimeConfig): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(keyFor(imageRef), JSON.stringify(config))
  // Track in registry so loadAllRuntimeConfigs can enumerate
  try {
    const rawReg = localStorage.getItem(RUNTIME_REGISTRY_KEY)
    const refs: string[] = rawReg ? JSON.parse(rawReg) : []
    if (!refs.includes(imageRef)) {
      refs.push(imageRef)
      localStorage.setItem(RUNTIME_REGISTRY_KEY, JSON.stringify(refs))
    }
  } catch {
    // ignore registry corruption
  }
}

export function loadAllRuntimeConfigs(): Record<string, RuntimeConfig> {
  if (typeof localStorage === 'undefined') return {}
  const out: Record<string, RuntimeConfig> = {}
  try {
    const rawReg = localStorage.getItem(RUNTIME_REGISTRY_KEY)
    const refs: string[] = rawReg ? JSON.parse(rawReg) : []
    for (const ref of refs) {
      out[ref] = loadRuntimeConfig(ref)
    }
  } catch {
    // ignore registry corruption
  }
  return out
}
