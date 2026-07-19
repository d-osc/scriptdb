import { button, div, h1, p, span } from '@elitjs/el'
import { computed, createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { GitHubIcon } from './icons'
import {
  discoverOAuthProviders,
  openOAuthPopup,
  type OAuthProfile,
  type OAuthProvider,
  type OAuthProviders,
} from './oauth'

export interface SignInModalProps {
  showModal: State<boolean>
  host: State<string>
  onOAuthConnect: (provider: OAuthProvider, token: string, profile: OAuthProfile) => void | Promise<void>
}

export function renderSignInModal({
  showModal,
  host,
  onOAuthConnect,
}: SignInModalProps) {
  const providers = createState<OAuthProviders | null>(null)
  const loading = createState(false)
  const activeProvider = createState<OAuthProvider | null>(null)
  const error = createState('')
  let requestId = 0

  const refreshProviders = async () => {
    const currentRequest = ++requestId
    loading.value = true
    error.value = ''
    try {
      const result = await discoverOAuthProviders(host.value)
      if (currentRequest === requestId) providers.value = result
    } catch (cause: any) {
      if (currentRequest === requestId) {
        providers.value = null
        error.value = cause?.message || String(cause)
      }
    } finally {
      if (currentRequest === requestId) loading.value = false
    }
  }

  const signIn = async (provider: OAuthProvider) => {
    const available = providers.value
    if (!available || !available[provider] || !available.allowlistConfigured || activeProvider.value) return
    activeProvider.value = provider
    error.value = ''
    try {
      const result = await openOAuthPopup(provider, available.authBaseUrl)
      await onOAuthConnect(provider, result.token, result.profile)
    } catch (cause: any) {
      error.value = cause?.message || String(cause)
    } finally {
      activeProvider.value = null
    }
  }

  host.subscribe(() => {
    if (showModal.value) void refreshProviders()
  })
  showModal.subscribe((show) => {
    if (show) void refreshProviders()
  })
  if (showModal.value) void refreshProviders()

  return reactive(showModal, (show) => show ? div({ class: 'modal-overlay' },
    div({ class: 'connection-modal signin-modal' },
      div({ class: 'modal-header signin-modal-header' },
        h1('Sign in'),
        p('Choose an account to continue to ScriptDB')
      ),
      div({ class: 'signin-provider-section' },
        reactive(computed(
          [providers, loading, activeProvider],
          (available, isLoading, active) => ({ available, isLoading, active })
        ), ({ available, isLoading, active }) => div({ class: 'signin-provider-list' },
          button({
            type: 'button',
            class: 'oauth-provider-btn github signin-provider-btn',
            disabled: isLoading || !available?.github || !available?.allowlistConfigured || Boolean(active),
            onclick: () => { void signIn('github') },
            title: !available?.github
              ? 'GitHub sign in is not configured'
              : available.allowlistConfigured
                ? 'Sign in with GitHub'
                : 'GitHub sign in is not available'
          },
            span({ class: 'oauth-provider-icon' }, GitHubIcon(18)),
            span(active === 'github' ? 'Opening GitHub...' : 'Continue with GitHub')
          ),
          button({
            type: 'button',
            class: 'oauth-provider-btn google signin-provider-btn',
            disabled: isLoading || !available?.google || !available?.allowlistConfigured || Boolean(active),
            onclick: () => { void signIn('google') },
            title: !available?.google
              ? 'Google sign in is not configured'
              : available.allowlistConfigured
                ? 'Sign in with Google'
                : 'Google sign in is not available'
          },
            span({ class: 'oauth-provider-icon google-mark' }, 'G'),
            span(active === 'google' ? 'Opening Google...' : 'Continue with Google')
          )
        )),
        reactive(computed(
          [providers, loading, error],
          (available, isLoading, message) => ({ available, isLoading, message })
        ), ({ available, isLoading, message }) => {
          if (isLoading) return p({ class: 'oauth-provider-hint' }, 'Checking sign-in options...')
          if (message) return p({ class: 'oauth-provider-hint error' }, `Sign in unavailable: ${message}`)
          if (available && !available.allowlistConfigured) {
            return p({ class: 'oauth-provider-hint warning' }, 'Sign in has not been enabled by the administrator.')
          }
          return null
        })
      )
    )
  ) : null)
}
