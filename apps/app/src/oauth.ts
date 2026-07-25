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

export type OAuthPopupResult =
  | { kind: 'complete'; token: string; profile: OAuthProfile }
  | { kind: 'pending-2fa'; pendingToken: string; profile: OAuthProfile }

const normalizeHost = (value: string) => value.trim().replace(/^\w+:\/\//, '').replace(/\/$/, '')

export function deriveServiceBaseUrl(serverHost: string, prefix: string, portOffset: number): string {
  const fallback = `http://localhost:${9243 + portOffset}`
  try {
    const parsed = new URL(`http://${normalizeHost(serverHost) || 'localhost:9243'}`)
    const hostname = parsed.hostname
    const local = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.127.0.0.1.sslip.io')
    let serviceHostname = hostname
    if (/^db\./i.test(serviceHostname)) {
      serviceHostname = serviceHostname.replace(/^db\./i, `${prefix}.`)
    } else if (/-db\./i.test(serviceHostname)) {
      serviceHostname = serviceHostname.replace(/-db\./i, `-${prefix}.`)
    }
    const dbPort = parsed.port ? Number.parseInt(parsed.port, 10) : 0
    let servicePort = 0
    if (dbPort > 0) {
      servicePort = dbPort === 80 || dbPort === 443 ? dbPort : dbPort + portOffset
    }
    const pageProtocol = typeof window !== 'undefined' ? window.location.protocol : ''
    const protocol = local || pageProtocol === 'http:' ? 'http:' : 'https:'
    const defaultPort = (protocol === 'http:' && servicePort === 80) || (protocol === 'https:' && servicePort === 443)
    return `${protocol}//${serviceHostname}${servicePort && !defaultPort ? `:${servicePort}` : ''}`
  } catch {
    return fallback
  }
}

export function deriveAuthBaseUrl(_serverHost: string): string {
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
}

export function deriveCloudflareBaseUrl(_serverHost: string): string {
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
}

export function deriveServersBaseUrl(_serverHost: string): string {
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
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
): Promise<OAuthPopupResult> {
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
    const finish = (error?: Error, result?: OAuthPopupResult) => {
      if (settled) return
      settled = true
      cleanup()
      if (error) reject(error)
      else if (result) resolve(result)
    }
    const profile = (data: any): OAuthProfile => ({
      username: String(data?.profile?.username || ''),
      email: String(data?.profile?.email || ''),
      name: String(data?.profile?.name || ''),
      avatarUrl: String(data?.profile?.avatarUrl || ''),
    })
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== expectedOrigin) return // relaxed: popup ref unreliable after cross-origin nav (COOP)
      const data = event.data
      if (!data || data.type !== 'scriptdb-oauth') return
      if (!data.ok) {
        finish(new Error(data.error || `${provider} sign-in failed`))
        return
      }
      if (data.requiresTwoFactor && data.pendingToken) {
        finish(undefined, {
          kind: 'pending-2fa',
          pendingToken: String(data.pendingToken),
          profile: profile(data),
        })
        return
      }
      if (!data.token) {
        finish(new Error(data.error || `${provider} sign-in failed`))
        return
      }
      finish(undefined, {
        kind: 'complete',
        token: String(data.token),
        profile: profile(data),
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
