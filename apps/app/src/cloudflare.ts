import { deriveCloudflareBaseUrl } from './oauth'

export interface CloudflareAccountSummary {
  id: string
  label: string
  accountId: string
  tunnelId: string
  domain: string
  cnameTarget: string
  connectedAt: string
}

export interface PlatformCloudflareStatus {
  accountId: string
  tunnelId: string
  domain: string
  cnameTarget: string
}

async function cloudflareRequest<T>(
  serverHost: string,
  oauthToken: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  if (!oauthToken) throw new Error('Sign in is required to manage Cloudflare accounts.')
  const response = await fetch(`${deriveCloudflareBaseUrl(serverHost)}${path}`, {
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
  if (!response.ok) throw new Error(String(body?.error || `Cloudflare API returned HTTP ${response.status}`))
  return body as T
}

export const cloudflareApi = {
  listAccounts: (serverHost: string, token: string) =>
    cloudflareRequest<CloudflareAccountSummary[]>(serverHost, token, '/api/me/cloudflare/accounts'),

  getPlatformDefault: (serverHost: string, token: string) =>
    cloudflareRequest<PlatformCloudflareStatus | null>(serverHost, token, '/api/me/cloudflare/platform-default'),

  addAccount: (
    serverHost: string,
    token: string,
    body: { apiToken: string; label: string; domain: string; tunnelId?: string; tunnelSecret?: string }
  ) => cloudflareRequest<CloudflareAccountSummary>(serverHost, token, '/api/me/cloudflare/accounts', {
    method: 'POST',
    body: JSON.stringify(body)
  }),

  updateAccount: (
    serverHost: string,
    token: string,
    id: string,
    body: { label?: string; apiToken?: string; domain?: string; tunnelId?: string; tunnelSecret?: string }
  ) => cloudflareRequest<CloudflareAccountSummary>(
    serverHost,
    token,
    `/api/me/cloudflare/accounts/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(body) }
  ),

  removeAccount: (serverHost: string, token: string, id: string) =>
    cloudflareRequest<void>(
      serverHost,
      token,
      `/api/me/cloudflare/accounts/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),

  rotateSecret: (serverHost: string, token: string, apiToken: string, tunnelId: string) =>
    cloudflareRequest<{ tunnelSecret: string; tunnelName: string; cnameTarget: string }>(
      serverHost,
      token,
      '/api/me/cloudflare/tunnels/rotate-secret',
      { method: 'POST', body: JSON.stringify({ apiToken, tunnelId }) }
    )
}
