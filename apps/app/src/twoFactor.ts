import { deriveCloudflareBaseUrl } from './oauth'

export interface TwoFactorStatus {
  enabled: boolean
  enabledAt?: string
}

export interface TwoFactorSetup {
  secret: string
  qrDataUrl: string
  setupToken: string
}

export interface TwoFactorEnabled {
  backupCodes: string[]
  enabledAt: string
}

async function twoFactorRequest<T>(
  serverHost: string,
  token: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  if (!token) throw new Error('Authentication is required to manage two-factor settings.')
  const response = await fetch(`${deriveCloudflareBaseUrl(serverHost)}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {})
    },
    cache: 'no-store'
  })
  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(String(body?.error || `Two-factor API returned HTTP ${response.status}`))
  return body as T
}

export const twoFactorApi = {
  status: (serverHost: string, token: string) =>
    twoFactorRequest<TwoFactorStatus>(serverHost, token, '/api/me/2fa/status'),

  setup: (serverHost: string, token: string) =>
    twoFactorRequest<TwoFactorSetup>(serverHost, token, '/api/me/2fa/setup', { method: 'POST' }),

  enable: (serverHost: string, setupToken: string, code: string) =>
    twoFactorRequest<TwoFactorEnabled>(serverHost, setupToken, '/api/me/2fa/enable', {
      method: 'POST',
      body: JSON.stringify({ code })
    }),

  disable: (serverHost: string, token: string, code: string) =>
    twoFactorRequest<{ ok: true }>(serverHost, token, '/api/me/2fa/disable', {
      method: 'POST',
      body: JSON.stringify({ code })
    }),

  verify: (serverHost: string, pendingToken: string, code: string) =>
    twoFactorRequest<{ token: string }>(serverHost, pendingToken, '/api/me/2fa/verify', {
      method: 'POST',
      body: JSON.stringify({ code })
    }),

  verifyBackup: (serverHost: string, pendingToken: string, backupCode: string) =>
    twoFactorRequest<{ token: string }>(serverHost, pendingToken, '/api/me/2fa/verify-backup', {
      method: 'POST',
      body: JSON.stringify({ backupCode })
    }),

  regenerateBackupCodes: (serverHost: string, token: string, code: string) =>
    twoFactorRequest<{ backupCodes: string[] }>(
      serverHost,
      token,
      '/api/me/2fa/backup-codes/regenerate',
      { method: 'POST', body: JSON.stringify({ code }) }
    )
}
