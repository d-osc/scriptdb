/**
 * Saved Connection Persistence
 * Stores user-defined server connections in localStorage.
 */

export type ConnectionScheme = 'scriptdb' | 'scriptdb+ws' | 'scriptdb+wss'

export interface SavedConnection {
  id: string
  name: string
  host: string
  username: string
  password: string
  anonymous: boolean
  scheme: ConnectionScheme
}

const LEGACY_STORAGE_KEY = 'scriptdb-connections'
const STORAGE_KEY_PREFIX = 'scriptdb-connections:'

const VALID_SCHEMES: ConnectionScheme[] = ['scriptdb', 'scriptdb+ws', 'scriptdb+wss']

function isValidConnection(c: any): c is SavedConnection {
  return (
    c &&
    typeof c.id === 'string' &&
    typeof c.name === 'string' &&
    typeof c.host === 'string' &&
    typeof c.username === 'string' &&
    typeof c.password === 'string' &&
    typeof c.anonymous === 'boolean' &&
    (c.scheme === undefined || VALID_SCHEMES.includes(c.scheme))
  )
}

function storageKey(accountId: string): string {
  return `${STORAGE_KEY_PREFIX}${encodeURIComponent(accountId)}`
}

function parseConnections(raw: string | null): SavedConnection[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidConnection)
  } catch {
    return []
  }
}

export function loadSavedConnections(accountId: string): SavedConnection[] {
  if (typeof localStorage === 'undefined' || !accountId) return []
  const key = storageKey(accountId)
  const scoped = localStorage.getItem(key)
  if (scoped !== null) return parseConnections(scoped)

  // Assign pre-account storage to the first signed-in account once, preserving
  // existing installations while ensuring all future reads are user-scoped.
  const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY)
  const legacy = parseConnections(legacyRaw)
  if (legacyRaw !== null) {
    localStorage.setItem(key, JSON.stringify(legacy))
    localStorage.removeItem(LEGACY_STORAGE_KEY)
  }
  return legacy
}

export function saveSavedConnections(accountId: string, connections: SavedConnection[]) {
  if (typeof localStorage === 'undefined' || !accountId) return
  localStorage.setItem(storageKey(accountId), JSON.stringify(connections))
}

export function generateConnectionId(): string {
  return `conn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function buildConnectionUri(c: SavedConnection): string {
  const host = c.host || 'localhost:9243'
  const scheme = c.scheme || 'scriptdb'
  if (c.anonymous || !c.username) {
    return `${scheme}://${host}/`
  }
  const encodedUser = encodeURIComponent(c.username)
  const encodedPass = encodeURIComponent(c.password || '')
  return `${scheme}://${encodedUser}:${encodedPass}@${host}/`
}
