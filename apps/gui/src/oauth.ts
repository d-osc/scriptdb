export type OAuthProvider = 'github' | 'google'

export interface OAuthProfile {
  username: string
  email: string
  name: string
  avatarUrl: string
}

export interface OAuthProviders {
  authBaseUrl: string
  github: boolean
  google: boolean
  allowlistConfigured: boolean
  authRequired: boolean
}

const normalizeHost = (value: string) => value.trim().replace(/^\w+:\/\//, '').replace(/\/$/, '')

export function deriveAuthBaseUrl(serverHost: string): string {
  const fallback = 'http://localhost:9247'
  try {
    const parsed = new URL(`http://${normalizeHost(serverHost) || 'localhost:9243'}`)
    const hostname = parsed.hostname
    const local = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.127.0.0.1.sslip.io')
    let authHostname = hostname
    if (/^db\./i.test(authHostname)) {
      authHostname = authHostname.replace(/^db\./i, 'auth.')
    } else if (/-db\./i.test(authHostname)) {
      authHostname = authHostname.replace(/-db\./i, '-auth.')
    }
    const dbPort = parsed.port ? Number.parseInt(parsed.port, 10) : 0
    let authPort = 0
    if (dbPort > 0) {
      authPort = dbPort === 80 || dbPort === 443 ? dbPort : dbPort + 4
    }
    const pageProtocol = typeof window !== 'undefined' ? window.location.protocol : ''
    const protocol = local || pageProtocol === 'http:' ? 'http:' : 'https:'
    const defaultPort = (protocol === 'http:' && authPort === 80) || (protocol === 'https:' && authPort === 443)
    return `${protocol}//${authHostname}${authPort && !defaultPort ? `:${authPort}` : ''}`
  } catch {
    return fallback
  }
}

export async function discoverOAuthProviders(serverHost: string): Promise<OAuthProviders> {
  const authBaseUrl = deriveAuthBaseUrl(serverHost)
  const response = await fetch(`${authBaseUrl}/_scriptdb/auth/providers`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok || !body?.ok) {
    throw new Error(body?.error || `OAuth server returned HTTP ${response.status}`)
  }
  return {
    authBaseUrl: String(body.publicUrl || authBaseUrl).replace(/\/$/, ''),
    github: body.providers?.github === true,
    google: body.providers?.google === true,
    allowlistConfigured: body.allowlistConfigured === true,
    authRequired: body.authRequired === true,
  }
}

export function openOAuthPopup(
  provider: OAuthProvider,
  authBaseUrl: string
): Promise<{ token: string; profile: OAuthProfile }> {
  return new Promise((resolve, reject) => {
    const returnOrigin = window.location.origin === 'null' ? 'null' : window.location.origin
    const startUrl = `${authBaseUrl}/_scriptdb/auth/${provider}/start?return_origin=${encodeURIComponent(returnOrigin)}`
    const popup = window.open(startUrl, `scriptdb-oauth-${provider}`, 'popup=yes,width=520,height=720')
    if (!popup) {
      reject(new Error('The OAuth popup was blocked by the browser'))
      return
    }
    const expectedOrigin = new URL(authBaseUrl).origin
    let settled = false
    const cleanup = () => {
      window.removeEventListener('message', onMessage)
      window.clearInterval(closedTimer)
      window.clearTimeout(timeout)
    }
    const finish = (error?: Error, result?: { token: string; profile: OAuthProfile }) => {
      if (settled) return
      settled = true
      cleanup()
      if (error) reject(error)
      else if (result) resolve(result)
    }
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== expectedOrigin || event.source !== popup) return
      const data = event.data
      if (!data || data.type !== 'scriptdb-oauth') return
      if (!data.ok || !data.token) {
        finish(new Error(data.error || `${provider} sign-in failed`))
        return
      }
      finish(undefined, {
        token: String(data.token),
        profile: {
          username: String(data.profile?.username || ''),
          email: String(data.profile?.email || ''),
          name: String(data.profile?.name || ''),
          avatarUrl: String(data.profile?.avatarUrl || ''),
        }
      })
    }
    window.addEventListener('message', onMessage)
    const closedTimer = window.setInterval(() => {
      if (popup.closed) finish(new Error('OAuth window was closed before sign-in completed'))
    }, 500)
    const timeout = window.setTimeout(() => {
      try { popup.close() } catch { /* ignored */ }
      finish(new Error('OAuth sign-in timed out'))
    }, 2 * 60 * 1000)
  })
}
