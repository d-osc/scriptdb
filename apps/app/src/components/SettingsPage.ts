import { a, aside, button, div, form, h1, h2, img, input, label, p, span, strong } from '@elitjs/el'
import { bindValue, createState, reactive } from '@elitjs/state'
import type { State, VNode } from '@elitjs/core'
import { CloudIcon, InfoIcon, KeyIcon, LockIcon, MoonIcon, SettingsIcon, ShieldIcon, SunIcon } from '../icons'
import {
  cloudflareApi,
  type CloudflareAccountSummary,
  type PlatformCloudflareStatus
} from '../cloudflare'
import { twoFactorApi } from '../twoFactor'

export interface SettingsPageProps {
  themeMode: State<'dark' | 'light'>
  oauthToken: State<string>
  serverHost: State<string>
  onToggleTheme: () => void
}

type SettingsSection = 'appearance' | 'cloudflare' | 'security' | 'about'
type CloudflareState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; accounts: CloudflareAccountSummary[]; platformDefault: PlatformCloudflareStatus | null }
  | { kind: 'error'; message: string }

type SecurityState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'disabled' }
  | { kind: 'enabled'; enabledAt?: string }
  | { kind: 'setup'; secret: string; qrDataUrl: string; setupToken: string }
  | { kind: 'error'; message: string }

const shortId = (value: string) => value.length > 12 ? `${value.slice(0, 8)}…` : value

export function SettingsPage({
  themeMode,
  oauthToken,
  serverHost,
  onToggleTheme,
}: SettingsPageProps) {
  const activeSection = createState<SettingsSection>('appearance')
  const cloudflareState = createState<CloudflareState>({ kind: 'idle' })
  const cloudflareBusy = createState(false)
  const cloudflareError = createState('')
  const newLabel = createState('')
  const newDomain = createState('')
  const newApiToken = createState('')
  const useExistingTunnel = createState(false)
  const newTunnelId = createState('')
  const newTunnelSecret = createState('')
  const rotatingSecret = createState(false)
  const rotateResult = createState('')
  const editingId = createState<string | null>(null)
  const editingLabel = createState('')
  const editingDomain = createState('')
  const editingApiToken = createState('')
  const editingTunnelId = createState('')
  const editingTunnelSecret = createState('')

  const securityState = createState<SecurityState>({ kind: 'idle' })
  const securityBusy = createState(false)
  const securityError = createState('')
  const enableCode = createState('')
  const disableCode = createState('')
  const regenerateCode = createState('')
  const backupCodes = createState<string[] | null>(null)

  const reloadCloudflare = async () => {
    cloudflareState.value = { kind: 'loading' }
    cloudflareError.value = ''
    try {
      const [accounts, platformDefault] = await Promise.all([
        cloudflareApi.listAccounts(serverHost.value, oauthToken.value),
        cloudflareApi.getPlatformDefault(serverHost.value, oauthToken.value).catch(() => null)
      ])
      cloudflareState.value = { kind: 'ready', accounts, platformDefault }
    } catch (error: any) {
      cloudflareState.value = { kind: 'error', message: error?.message || String(error) }
    }
  }

  const selectSection = (section: SettingsSection) => {
    activeSection.value = section
    if (section === 'cloudflare' && cloudflareState.value.kind === 'idle') {
      void reloadCloudflare()
    }
    if (section === 'security' && securityState.value.kind === 'idle') {
      void reloadSecurity()
    }
  }

  const reloadSecurity = async () => {
    securityState.value = { kind: 'loading' }
    securityError.value = ''
    try {
      const status = await twoFactorApi.status(serverHost.value, oauthToken.value)
      securityState.value = status.enabled
        ? { kind: 'enabled', enabledAt: status.enabledAt }
        : { kind: 'disabled' }
    } catch (error: any) {
      securityState.value = { kind: 'error', message: error?.message || String(error) }
    }
  }

  const startEnableFlow = async () => {
    if (securityBusy.value) return
    securityBusy.value = true
    securityError.value = ''
    try {
      const setup = await twoFactorApi.setup(serverHost.value, oauthToken.value)
      securityState.value = {
        kind: 'setup',
        secret: setup.secret,
        qrDataUrl: setup.qrDataUrl,
        setupToken: setup.setupToken
      }
    } catch (error: any) {
      securityError.value = error?.message || String(error)
    } finally {
      securityBusy.value = false
    }
  }

  const confirmEnable = async () => {
    const current = securityState.value
    if (securityBusy.value || current.kind !== 'setup') return
    const code = enableCode.value.trim()
    if (code.length !== 6) {
      securityError.value = 'Enter the 6-digit code from your authenticator app.'
      return
    }
    securityBusy.value = true
    securityError.value = ''
    try {
      const result = await twoFactorApi.enable(serverHost.value, current.setupToken, code)
      backupCodes.value = result.backupCodes
      enableCode.value = ''
      securityState.value = { kind: 'enabled', enabledAt: result.enabledAt }
    } catch (error: any) {
      securityError.value = error?.message || String(error)
    } finally {
      securityBusy.value = false
    }
  }

  const cancelSetup = () => {
    enableCode.value = ''
    securityError.value = ''
    securityState.value = { kind: 'disabled' }
  }

  const dismissBackupCodes = () => {
    backupCodes.value = null
  }

  const regenerateBackupCodes = async () => {
    if (securityBusy.value) return
    const code = regenerateCode.value.trim()
    if (code.length !== 6) {
      securityError.value = 'Enter your current 6-digit authenticator code to regenerate backup codes.'
      return
    }
    securityBusy.value = true
    securityError.value = ''
    try {
      const result = await twoFactorApi.regenerateBackupCodes(serverHost.value, oauthToken.value, code)
      backupCodes.value = result.backupCodes
      regenerateCode.value = ''
    } catch (error: any) {
      securityError.value = error?.message || String(error)
    } finally {
      securityBusy.value = false
    }
  }

  const disableTwoFactor = async () => {
    if (securityBusy.value) return
    const code = disableCode.value.trim()
    if (code.length !== 6) {
      securityError.value = 'Enter your current 6-digit authenticator code to disable 2FA.'
      return
    }
    securityBusy.value = true
    securityError.value = ''
    try {
      await twoFactorApi.disable(serverHost.value, oauthToken.value, code)
      disableCode.value = ''
      securityState.value = { kind: 'disabled' }
    } catch (error: any) {
      securityError.value = error?.message || String(error)
    } finally {
      securityBusy.value = false
    }
  }

  const menuItem = (
    section: SettingsSection,
    itemLabel: string,
    description: string,
    icon: VNode
  ) => reactive(activeSection, (active) =>
    button({
      class: active === section ? 'settings-nav-item active' : 'settings-nav-item',
      onclick: () => selectSection(section),
      'aria-current': active === section ? 'page' : undefined
    },
      span({ class: 'settings-nav-icon' }, icon),
      span({ class: 'settings-nav-copy' },
        span({ class: 'settings-nav-label' }, itemLabel),
        span({ class: 'settings-nav-description' }, description)
      )
    )
  )

  const addCloudflareAccount = async (event: Event) => {
    event.preventDefault()
    if (cloudflareBusy.value) return
    const apiToken = newApiToken.value.trim()
    const domain = newDomain.value.trim().toLowerCase()
    if (!apiToken || !domain) {
      cloudflareError.value = 'API Token and Base domain are required.'
      return
    }
    if (useExistingTunnel.value && (!newTunnelId.value.trim() || !newTunnelSecret.value.trim())) {
      cloudflareError.value = 'Tunnel ID and Tunnel Secret are required when using an existing tunnel.'
      return
    }
    cloudflareBusy.value = true
    cloudflareError.value = ''
    try {
      await cloudflareApi.addAccount(serverHost.value, oauthToken.value, {
        apiToken,
        label: newLabel.value.trim(),
        domain,
        ...(useExistingTunnel.value ? {
          tunnelId: newTunnelId.value.trim(),
          tunnelSecret: newTunnelSecret.value.trim()
        } : {})
      })
      newLabel.value = ''
      newDomain.value = ''
      newApiToken.value = ''
      newTunnelId.value = ''
      newTunnelSecret.value = ''
      useExistingTunnel.value = false
      rotateResult.value = ''
      await reloadCloudflare()
    } catch (error: any) {
      cloudflareError.value = error?.message || String(error)
    } finally {
      cloudflareBusy.value = false
    }
  }

  const rotateTunnelSecret = async () => {
    if (rotatingSecret.value) return
    if (!newApiToken.value.trim() || !newTunnelId.value.trim()) {
      cloudflareError.value = 'Enter the API Token and Tunnel ID before rotating the secret.'
      return
    }
    if (!window.confirm('Rotate this tunnel secret? The previous secret will stop working and existing connectors must be updated.')) return
    rotatingSecret.value = true
    cloudflareError.value = ''
    rotateResult.value = ''
    try {
      const result = await cloudflareApi.rotateSecret(
        serverHost.value,
        oauthToken.value,
        newApiToken.value.trim(),
        newTunnelId.value.trim()
      )
      newTunnelSecret.value = result.tunnelSecret
      rotateResult.value = `Secret rotated for ${result.tunnelName}. The new secret has been filled in.`
    } catch (error: any) {
      cloudflareError.value = error?.message || String(error)
    } finally {
      rotatingSecret.value = false
    }
  }

  const startEditing = (account: CloudflareAccountSummary) => {
    editingId.value = account.id
    editingLabel.value = account.label
    editingDomain.value = account.domain
    editingApiToken.value = ''
    editingTunnelId.value = account.tunnelId
    editingTunnelSecret.value = ''
  }

  const cancelEditing = () => {
    editingId.value = null
    editingApiToken.value = ''
    editingTunnelSecret.value = ''
  }

  const saveAccount = async (account: CloudflareAccountSummary) => {
    if (cloudflareBusy.value) return
    cloudflareBusy.value = true
    cloudflareError.value = ''
    try {
      await cloudflareApi.updateAccount(serverHost.value, oauthToken.value, account.id, {
        label: editingLabel.value.trim(),
        domain: editingDomain.value.trim(),
        tunnelId: editingTunnelId.value.trim(),
        ...(editingApiToken.value.trim() ? { apiToken: editingApiToken.value.trim() } : {}),
        ...(editingTunnelSecret.value.trim() ? { tunnelSecret: editingTunnelSecret.value.trim() } : {})
      })
      cancelEditing()
      await reloadCloudflare()
    } catch (error: any) {
      cloudflareError.value = error?.message || String(error)
    } finally {
      cloudflareBusy.value = false
    }
  }

  const removeAccount = async (account: CloudflareAccountSummary) => {
    if (!window.confirm(`Remove “${account.label}”? Its Cloudflare tunnel and Kubernetes connector will be deleted.`)) return
    cloudflareBusy.value = true
    cloudflareError.value = ''
    try {
      await cloudflareApi.removeAccount(serverHost.value, oauthToken.value, account.id)
      if (editingId.value === account.id) cancelEditing()
      await reloadCloudflare()
    } catch (error: any) {
      cloudflareError.value = error?.message || String(error)
    } finally {
      cloudflareBusy.value = false
    }
  }

  const panelHeader = (icon: VNode, title: string, description: string) =>
    div({ class: 'settings-panel-header' },
      div({ class: 'settings-panel-icon' }, icon),
      div(
        h2({ class: 'settings-panel-title' }, title),
        p({ class: 'settings-panel-description' }, description)
      )
    )

  const cloudflareAccountRow = (account: CloudflareAccountSummary) =>
    div({ class: 'settings-cf-account' },
      reactive(editingId, (activeId) => activeId === account.id
        ? div({ class: 'settings-cf-edit-grid' },
            label({ class: 'settings-cf-field' }, span('Label'), input({ type: 'text', ...bindValue(editingLabel) })),
            label({ class: 'settings-cf-field' }, span('Base domain'), input({ type: 'text', ...bindValue(editingDomain) })),
            label({ class: 'settings-cf-field' }, span('API Token ', smallHint('(leave blank to keep current)')), input({ type: 'password', autocomplete: 'off', ...bindValue(editingApiToken) })),
            label({ class: 'settings-cf-field' }, span('Tunnel ID'), input({ type: 'text', ...bindValue(editingTunnelId) })),
            label({ class: 'settings-cf-field' }, span('Tunnel Secret ', smallHint('(leave blank to keep current)')), input({ type: 'password', autocomplete: 'off', ...bindValue(editingTunnelSecret) }))
          )
        : div({ class: 'settings-cf-account-info' },
            div({ class: 'settings-cf-account-title' },
              span({ class: 'settings-cf-status-dot' }),
              strong(account.label)
            ),
            div({ class: 'settings-cf-account-meta' },
              span('Account ', codeText(shortId(account.accountId))),
              span('Tunnel ', codeText(shortId(account.tunnelId))),
              span('Wildcard ', codeText(`*.${account.domain}`)),
              span('CNAME ', codeText(account.cnameTarget))
            )
          )
      ),
      div({ class: 'settings-cf-account-actions' },
        reactive(editingId, (activeId) => activeId === account.id
          ? div({ class: 'settings-cf-button-row' },
              button({ class: 'settings-cf-primary-btn', disabled: cloudflareBusy.value, onclick: () => { void saveAccount(account) } }, 'Save'),
              button({ class: 'settings-cf-secondary-btn', disabled: cloudflareBusy.value, onclick: cancelEditing }, 'Cancel')
            )
          : div({ class: 'settings-cf-button-row' },
              button({ class: 'settings-cf-secondary-btn', disabled: cloudflareBusy.value, onclick: () => startEditing(account) }, 'Edit'),
              button({ class: 'settings-cf-danger-btn', disabled: cloudflareBusy.value, onclick: () => { void removeAccount(account) } }, 'Remove')
            )
        )
      )
    )

  const renderCloudflare = () => div({ class: 'settings-panel settings-cloudflare-panel' },
    panelHeader(CloudIcon(20), 'Cloudflare', 'Connect accounts and manage dedicated tunnels for ScriptDB applications.'),
    reactive(cloudflareState, (state) => {
      if (state.kind === 'idle' || state.kind === 'loading') {
        return div({ class: 'settings-cf-loading' }, span({ class: 'settings-cf-spinner' }), 'Loading Cloudflare accounts…')
      }
      if (state.kind === 'error') {
        return div({ class: 'settings-cf-error-card' },
          p(state.message),
          button({ class: 'settings-cf-secondary-btn', onclick: () => { void reloadCloudflare() } }, 'Try again')
        )
      }
      return div(
        div({ class: 'settings-cf-section' },
          div({ class: 'settings-cf-section-header' },
            div(
              h2({ class: 'settings-cf-section-title' }, 'Accounts'),
              p({ class: 'settings-cf-section-subtitle' }, 'Each account uses its own Cloudflare Tunnel and Kubernetes connector.')
            ),
            button({ class: 'settings-cf-secondary-btn', onclick: () => { void reloadCloudflare() } }, 'Refresh')
          ),
          state.platformDefault
            ? div({ class: 'settings-cf-default' },
                strong('Platform default'),
                span('CNAME '), codeText(state.platformDefault.cnameTarget)
              )
            : null,
          state.accounts.length === 0
            ? div({ class: 'settings-cf-empty' }, CloudIcon(24), p('No Cloudflare accounts connected yet.'))
            : div({ class: 'settings-cf-account-list' }, ...state.accounts.map(cloudflareAccountRow))
        ),
        form({ class: 'settings-cf-section settings-cf-form', onsubmit: addCloudflareAccount },
          div({ class: 'settings-cf-section-header' },
            div(
              h2({ class: 'settings-cf-section-title' }, 'Add account'),
              p({ class: 'settings-cf-section-subtitle' }, 'Create a new tunnel or connect one that already exists.')
            )
          ),
          p({ class: 'settings-cf-help' },
            'The token needs Cloudflare Tunnel Edit/Read, DNS Edit, Zone Read, and Memberships Read permissions. ',
            a({ href: 'https://dash.cloudflare.com/profile/api-tokens', target: '_blank', rel: 'noreferrer' }, 'Create API token')
          ),
          div({ class: 'settings-cf-form-grid' },
            label({ class: 'settings-cf-field' }, span('Label'), input({ type: 'text', placeholder: 'Personal or Work production', autocomplete: 'off', ...bindValue(newLabel) })),
            label({ class: 'settings-cf-field' }, span('Base domain'), input({ type: 'text', placeholder: 'example.com', autocomplete: 'off', required: true, ...bindValue(newDomain) })),
            label({ class: 'settings-cf-field settings-cf-field-wide' }, span('Cloudflare API Token'), input({ type: 'password', placeholder: 'Paste your scoped API token', autocomplete: 'off', required: true, ...bindValue(newApiToken) }))
          ),
          label({ class: 'settings-cf-toggle' },
            input({
              type: 'checkbox',
              checked: useExistingTunnel.value,
              onchange: (event: Event) => {
                useExistingTunnel.value = (event.target as HTMLInputElement).checked
                rotateResult.value = ''
              }
            }),
            span('Use an existing tunnel (advanced)')
          ),
          reactive(useExistingTunnel, (enabled) => enabled
            ? div({ class: 'settings-cf-adopt' },
                div({ class: 'settings-cf-form-grid' },
                  label({ class: 'settings-cf-field' }, span('Tunnel ID'), input({ type: 'text', placeholder: 'Tunnel UUID', ...bindValue(newTunnelId) })),
                  label({ class: 'settings-cf-field' }, span('Tunnel Secret'), input({ type: 'password', placeholder: '64 hexadecimal characters', autocomplete: 'off', ...bindValue(newTunnelSecret) }))
                ),
                div({ class: 'settings-cf-rotate-row' },
                  button({ type: 'button', class: 'settings-cf-secondary-btn', disabled: rotatingSecret.value, onclick: () => { void rotateTunnelSecret() } },
                    rotatingSecret.value ? 'Rotating…' : 'Rotate at Cloudflare'
                  ),
                  span('Rotating invalidates the previous connector secret.')
                ),
                reactive(rotateResult, (message) => message ? p({ class: 'settings-cf-success' }, message) : null)
              )
            : null
          ),
          reactive(cloudflareError, (message) => message ? p({ class: 'settings-cf-form-error' }, message) : null),
          reactive(cloudflareBusy, (busy) =>
            button({ class: 'settings-cf-primary-btn settings-cf-submit', type: 'submit', disabled: busy }, busy ? 'Adding…' : 'Add account')
          )
        )
      )
    })
  )

  const renderBackupCodesModal = () => reactive(backupCodes, (codes) => codes
    ? div({ class: 'two-factor-backup-modal' },
        div({ class: 'two-factor-backup-card' },
          div({ class: 'two-factor-backup-header' },
            span({ class: 'two-factor-backup-icon' }, KeyIcon(18)),
            h2({ class: 'two-factor-backup-title' }, 'Save your backup codes')
          ),
          p({ class: 'two-factor-backup-subtitle' },
            'These one-time codes let you sign in if you lose access to your authenticator. Store them somewhere safe — they won’t be shown again.'
          ),
          div({ class: 'two-factor-backup-grid' },
            ...codes.map((code, idx) => div({ class: 'two-factor-backup-code' },
              span({ class: 'two-factor-backup-code-index' }, `${idx + 1}.`),
              span({ class: 'two-factor-backup-code-value' }, code)
            ))
          ),
          button({
            class: 'two-factor-primary-btn',
            type: 'button',
            onclick: dismissBackupCodes
          }, 'I’ve saved them')
        )
      )
    : null
  )

  const renderSecurity = () => div({ class: 'settings-panel settings-security-panel' },
    panelHeader(ShieldIcon(20), 'Security', 'Add a second factor to your sign-in with TOTP authenticator apps.'),
    reactive(securityState, (state) => {
      if (state.kind === 'idle' || state.kind === 'loading') {
        return div({ class: 'settings-cf-loading' }, span({ class: 'settings-cf-spinner' }), 'Loading two-factor status…')
      }
      if (state.kind === 'error') {
        return div({ class: 'settings-cf-error-card' },
          p(state.message),
          button({ class: 'settings-cf-secondary-btn', onclick: () => { void reloadSecurity() } }, 'Try again')
        )
      }
      if (state.kind === 'setup') {
        return div({ class: 'settings-security-section' },
          div({ class: 'two-factor-setup-layout' },
            div({ class: 'two-factor-qr-column' },
              div({ class: 'two-factor-qr-wrap' },
                img({ src: state.qrDataUrl, alt: 'TOTP enrollment QR', class: 'two-factor-qr' })
              ),
              p({ class: 'two-factor-qr-hint' }, 'Scan with Google Authenticator, Authy, or 1Password.')
            ),
            div({ class: 'two-factor-manual-column' },
              h2({ class: 'two-factor-manual-title' }, 'Manual entry'),
              p({ class: 'two-factor-manual-hint' }, 'If your app cannot scan the QR, enter this secret:'),
              div({ class: 'two-factor-secret-row' },
                codeText(state.secret),
                button({
                  class: 'settings-cf-secondary-btn',
                  type: 'button',
                  onclick: () => {
                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                      void navigator.clipboard.writeText(state.secret)
                    }
                  }
                }, 'Copy')
              )
            )
          ),
          div({ class: 'two-factor-verify-row' },
            label({ class: 'settings-cf-field' },
              span('Enter the 6-digit code shown in your authenticator'),
              input({
                type: 'text',
                class: 'two-factor-code-input',
                inputMode: 'numeric',
                autocomplete: 'one-time-code',
                maxlength: 6,
                pattern: '[0-9]{6}',
                placeholder: '000000',
                value: enableCode.value,
                oninput: (event: Event) => {
                  const target = event.target as HTMLInputElement
                  enableCode.value = target.value.replace(/[^0-9]/g, '').slice(0, 6)
                  target.value = enableCode.value
                }
              })
            ),
            div({ class: 'two-factor-action-row' },
              reactive(securityBusy, (busy) =>
                button({
                  class: 'two-factor-primary-btn',
                  type: 'button',
                  disabled: busy,
                  onclick: () => { void confirmEnable() }
                }, busy ? 'Enabling…' : 'Enable 2FA')
              ),
              button({
                class: 'settings-cf-secondary-btn',
                type: 'button',
                disabled: securityBusy.value,
                onclick: cancelSetup
              }, 'Cancel')
            )
          ),
          reactive(securityError, (message) => message ? p({ class: 'settings-cf-form-error' }, message) : null)
        )
      }
      if (state.kind === 'disabled') {
        return div({ class: 'settings-security-section' },
          div({ class: 'two-factor-status-card' },
            div({ class: 'two-factor-status-icon disabled' }, LockIcon(28)),
            div({ class: 'two-factor-status-text' },
              div({ class: 'two-factor-status-title' }, 'Two-factor authentication is off'),
              p({ class: 'two-factor-status-hint' },
                'When enabled, you’ll need a 6-digit code from an authenticator app every time you sign in.'
              )
            ),
            span({ class: 'two-factor-status-badge off' }, 'Off')
          ),
          reactive(securityError, (message) => message ? p({ class: 'settings-cf-form-error' }, message) : null),
          reactive(securityBusy, (busy) =>
            button({
              class: 'two-factor-primary-btn',
              type: 'button',
              disabled: busy,
              onclick: () => { void startEnableFlow() }
            }, busy ? 'Preparing…' : 'Enable 2FA')
          )
        )
      }
      return div({ class: 'settings-security-section' },
        div({ class: 'two-factor-status-card' },
          div({ class: 'two-factor-status-icon enabled' }, ShieldIcon(28)),
          div({ class: 'two-factor-status-text' },
            div({ class: 'two-factor-status-title' }, 'Two-factor authentication is on'),
            p({ class: 'two-factor-status-hint' },
              state.enabledAt
                ? `Enabled ${new Date(state.enabledAt).toLocaleString()}`
                : 'Your account requires a TOTP code at sign-in.'
            ),
            div({ class: 'two-factor-regen-row' },
              input({
                type: 'text',
                class: 'two-factor-code-input',
                inputMode: 'numeric',
                autocomplete: 'one-time-code',
                maxlength: 6,
                pattern: '[0-9]{6}',
                placeholder: 'Current code',
                value: regenerateCode.value,
                oninput: (event: Event) => {
                  const target = event.target as HTMLInputElement
                  regenerateCode.value = target.value.replace(/[^0-9]/g, '').slice(0, 6)
                  target.value = regenerateCode.value
                }
              }),
              reactive(securityBusy, (busy) =>
                button({
                  class: 'settings-cf-secondary-btn',
                  type: 'button',
                  disabled: busy,
                  onclick: () => { void regenerateBackupCodes() }
                }, busy ? 'Working…' : 'Regenerate backup codes')
              )
            )
          ),
          span({ class: 'two-factor-status-badge on' }, 'On')
        ),
        div({ class: 'two-factor-disable-block' },
          h2({ class: 'two-factor-manual-title' }, 'Disable 2FA'),
          p({ class: 'two-factor-manual-hint' }, 'Enter your current 6-digit code to turn off two-factor authentication.'),
          div({ class: 'two-factor-verify-row' },
            label({ class: 'settings-cf-field' },
              span('Current TOTP code'),
              input({
                type: 'text',
                class: 'two-factor-code-input',
                inputMode: 'numeric',
                autocomplete: 'one-time-code',
                maxlength: 6,
                pattern: '[0-9]{6}',
                placeholder: '000000',
                value: disableCode.value,
                oninput: (event: Event) => {
                  const target = event.target as HTMLInputElement
                  disableCode.value = target.value.replace(/[^0-9]/g, '').slice(0, 6)
                  target.value = disableCode.value
                }
              })
            ),
            reactive(securityBusy, (busy) =>
              button({
                class: 'settings-cf-danger-btn',
                type: 'button',
                disabled: busy,
                onclick: () => { void disableTwoFactor() }
              }, 'Disable 2FA')
            )
          ),
          reactive(securityError, (message) => message ? p({ class: 'settings-cf-form-error' }, message) : null)
        )
      )
    }),
    renderBackupCodesModal()
  )

  return div({ class: 'page page-settings' },
    div({ class: 'settings-layout' },
      aside({ class: 'settings-sidebar' },
        div({ class: 'settings-sidebar-heading' },
          h1({ class: 'page-title' }, 'Settings'),
          p({ class: 'settings-sidebar-subtitle' }, 'Configure your ScriptDB GUI and infrastructure.')
        ),
        div({ class: 'settings-nav', role: 'navigation', 'aria-label': 'Settings sections' },
          menuItem('appearance', 'Appearance', 'Theme and display', SettingsIcon(18)),
          menuItem('cloudflare', 'Cloudflare', 'Accounts and tunnels', CloudIcon(18)),
          menuItem('security', 'Security', 'Two-factor authentication', ShieldIcon(18)),
          menuItem('about', 'About', 'Version information', InfoIcon(18))
        )
      ),

      div({ class: 'settings-content' },
        reactive(activeSection, (section) => {
          if (section === 'cloudflare') return renderCloudflare()
          if (section === 'security') return renderSecurity()
          if (section === 'appearance') {
            return div({ class: 'settings-panel' },
              panelHeader(SettingsIcon(20), 'Appearance', 'Choose how ScriptDB looks on this device.'),
              div({ class: 'settings-section' },
                div({ class: 'settings-row' },
                  div({ class: 'settings-row-text' },
                    div({ class: 'settings-row-label' }, 'Color theme'),
                    div({ class: 'settings-row-hint' },
                      reactive(themeMode, (mode) => mode === 'dark' ? 'Currently using Dark theme' : 'Currently using Light theme')
                    )
                  ),
                  reactive(themeMode, (mode) =>
                    button({ class: 'settings-theme-btn', onclick: onToggleTheme, title: mode === 'dark' ? 'Switch to Light' : 'Switch to Dark' },
                      mode === 'dark' ? SunIcon(18) : MoonIcon(18),
                      mode === 'dark' ? 'Light' : 'Dark'
                    )
                  )
                )
              )
            )
          }
          return div({ class: 'settings-panel' },
            panelHeader(InfoIcon(20), 'About', 'Product and version information.'),
            div({ class: 'settings-section settings-about-card' },
              div({ class: 'settings-about-brand' },
                div({ class: 'settings-about-logo' }, 'S'),
                div(div({ class: 'settings-about-name' }, 'ScriptDB GUI'), p({ class: 'settings-about-text' }, 'A scripting-first database workspace.'))
              ),
              div({ class: 'settings-about-details' },
                div({ class: 'settings-about-detail' }, span('Version'), span({ class: 'settings-about-value' }, 'v1.1.4')),
                div({ class: 'settings-about-detail' }, span('Platform'), span({ class: 'settings-about-value' }, 'Web & Desktop'))
              )
            )
          )
        })
      )
    )
  )
}

function codeText(value: string): VNode {
  return span({ class: 'settings-cf-code' }, value)
}

function smallHint(value: string): VNode {
  return span({ class: 'settings-cf-field-hint' }, value)
}
