import { a, aside, button, div, form, h1, h2, input, label, p, span, strong } from '@elitjs/el'
import { bindValue, createState, reactive } from '@elitjs/state'
import type { State, VNode } from '@elitjs/core'
import { CloudIcon, InfoIcon, MoonIcon, SettingsIcon, SunIcon } from '../icons'
import {
  cloudflareApi,
  type CloudflareAccountSummary,
  type PlatformCloudflareStatus
} from '../cloudflare'

export interface SettingsPageProps {
  themeMode: State<'dark' | 'light'>
  oauthToken: State<string>
  serverHost: State<string>
  onToggleTheme: () => void
}

type SettingsSection = 'appearance' | 'cloudflare' | 'about'
type CloudflareState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; accounts: CloudflareAccountSummary[]; platformDefault: PlatformCloudflareStatus | null }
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
          menuItem('about', 'About', 'Version information', InfoIcon(18))
        )
      ),

      div({ class: 'settings-content' },
        reactive(activeSection, (section) => {
          if (section === 'cloudflare') return renderCloudflare()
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
