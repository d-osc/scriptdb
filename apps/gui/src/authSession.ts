import type { OAuthProfile, OAuthProvider } from './oauth'

const STORAGE_KEY = 'scriptdb-oauth-session'

export interface AuthSession {
  token: string
  provider: OAuthProvider
  displayName: string
  username: string
}

const tokenExpiresAt = (token: string): number | null => {
  try {
    const encodedPayload = token.split('.')[1]
    if (!encodedPayload) return null
    const normalized = encodedPayload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const payload = JSON.parse(atob(padded))
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

export function loadAuthSession(): AuthSession | null {
  if (typeof sessionStorage === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as Partial<AuthSession>
    if (
      typeof session.token !== 'string' || !session.token ||
      (session.provider !== 'github' && session.provider !== 'google') ||
      typeof session.displayName !== 'string' ||
      typeof session.username !== 'string'
    ) {
      clearAuthSession()
      return null
    }
    const expiresAt = tokenExpiresAt(session.token)
    if (!expiresAt || expiresAt <= Date.now()) {
      clearAuthSession()
      return null
    }
    return session as AuthSession
  } catch {
    clearAuthSession()
    return null
  }
}

export function saveAuthSession(
  provider: OAuthProvider,
  token: string,
  profile: OAuthProfile
): AuthSession {
  const session: AuthSession = {
    token,
    provider,
    displayName: profile.name || profile.username || profile.email || provider,
    username: profile.username || profile.email || provider,
  }
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } catch {
      // Authentication still works for the current page when storage is unavailable.
    }
  }
  return session
}

export function clearAuthSession(): void {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
}
