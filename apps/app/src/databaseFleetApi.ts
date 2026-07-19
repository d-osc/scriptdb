import { deriveServersBaseUrl } from './oauth'

export interface ScriptDBServerUserInput {
  username: string
  password: string
}

export interface ScriptDBServerSummary {
  id: string
  name: string
  image: string
  authMode: 'none' | 'users'
  userCount: number
  storageSize: string
  status: 'running' | 'starting' | 'stopped'
  readyReplicas: number
  replicas: number
  createdAt: string
  corsAllowOrigins: string[]
  endpoints: {
    database: string
    websocket: string
    api: string
  }
  publicEndpoints: Array<{
    domain: string
    database: string
    websocket: string
    api: string
  }>
  resources: {
    memoryMi: number | null
    cpuM: number | null
  }
}

export interface ScriptDBServerLimits {
  perServerMemoryMi: number | null
  perServerCpuM: number | null
  maxMemoryMi: number | null
  maxCpuM: number | null
  maxServers: number | null
  maxStorageGi: number | null
}

export interface ScriptDBServerUsage {
  servers: number
  memoryMi: number
  cpuM: number
  storageGi: number
}

export interface ScriptDBServerDomain {
  id: string
  label: string
  domain: string
  isDefault: boolean
}

export interface ScriptDBServerList {
  servers: ScriptDBServerSummary[]
  domains: ScriptDBServerDomain[]
  defaults: {
    image: string
    storageSize: string
    memoryMi: number
    cpuM: number
    namespace: string
  }
  quota: {
    limits: ScriptDBServerLimits
    usage: ScriptDBServerUsage
  }
}

async function serverRequest<T>(
  serverHost: string,
  oauthToken: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  if (!oauthToken) throw new Error('Sign in is required to manage servers.')
  const response = await fetch(`${deriveServersBaseUrl(serverHost)}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${oauthToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {})
    },
    cache: 'no-store'
  })
  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(String(body?.message || body?.error || `Server API returned HTTP ${response.status}`))
  }
  return body as T
}

export const serversApi = {
  list: (serverHost: string, token: string) =>
    serverRequest<ScriptDBServerList>(serverHost, token, '/api/me/servers'),

  create: (
    serverHost: string,
    token: string,
    body: {
      name: string
      image?: string
      storageSize: string
      memoryMi: number
      cpuM: number
      authMode: 'none' | 'users'
      users: ScriptDBServerUserInput[]
      domainIds: string[]
      corsAllowOrigins?: string[]
    }
  ) => serverRequest<ScriptDBServerSummary>(serverHost, token, '/api/me/servers', {
    method: 'POST',
    body: JSON.stringify(body)
  }),

  restart: (serverHost: string, token: string, id: string) =>
    serverRequest<{ ok: true }>(
      serverHost,
      token,
      `/api/me/servers/${encodeURIComponent(id)}/restart`,
      { method: 'POST' }
    ),

  update: (
    serverHost: string,
    token: string,
    id: string,
    body: {
      memoryMi?: number
      cpuM?: number
      storageSize?: string
      authMode?: 'none' | 'users'
      users?: ScriptDBServerUserInput[]
      domainIds?: string[]
      corsAllowOrigins?: string[]
    }
  ) => serverRequest<ScriptDBServerSummary>(
    serverHost,
    token,
    `/api/me/servers/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(body) }
  ),

  remove: (serverHost: string, token: string, id: string) =>
    serverRequest<void>(
      serverHost,
      token,
      `/api/me/servers/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    )
}
