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

const STORAGE_KEY = 'scriptdb-connections'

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

export function loadSavedConnections(): SavedConnection[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidConnection)
  } catch {
    return []
  }
}

export function saveSavedConnections(connections: SavedConnection[]) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(connections))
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
