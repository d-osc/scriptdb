import { button, div, form, h1, input, label, p, span } from '@elitjs/el'
import { createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { LockIcon, KeyIcon, ShieldIcon } from '../icons'
import { twoFactorApi } from '../twoFactor'
import type { OAuthProfile } from '../oauth'

export interface TwoFactorVerifyViewProps {
  serverHost: State<string>
  pendingToken: string
  provider: 'github' | 'google'
  profile: OAuthProfile
  onVerified: (token: string) => void | Promise<void>
  onCancel: () => void | Promise<void>
}

export function TwoFactorVerifyView({
  serverHost,
  pendingToken,
  provider,
  profile,
  onVerified,
  onCancel,
}: TwoFactorVerifyViewProps) {
  const mode = createState<'totp' | 'backup'>('totp')
  const code = createState('')
  const backupCode = createState('')
  const busy = createState(false)
  const error = createState('')

  const providerName = provider === 'github' ? 'GitHub' : 'Google'
  const displayName = profile.name || profile.username || profile.email || providerName

  const submit = async (event: Event) => {
    event.preventDefault()
    if (busy.value) return
    const currentMode = mode.value
    if (currentMode === 'totp') {
      const trimmed = code.value.trim()
      if (trimmed.length !== 6) {
        error.value = 'Enter the 6-digit code from your authenticator app.'
        return
      }
      busy.value = true
      error.value = ''
      try {
        const result = await twoFactorApi.verify(serverHost.value, pendingToken, trimmed)
        await onVerified(result.token)
      } catch (cause: any) {
        error.value = cause?.message || String(cause)
      } finally {
        busy.value = false
      }
      return
    }
    const trimmedBackup = backupCode.value.trim()
    if (!trimmedBackup) {
      error.value = 'Enter a backup code.'
      return
    }
    busy.value = true
    error.value = ''
    try {
      const result = await twoFactorApi.verifyBackup(serverHost.value, pendingToken, trimmedBackup)
      await onVerified(result.token)
    } catch (cause: any) {
      error.value = cause?.message || String(cause)
    } finally {
      busy.value = false
    }
  }

  return div({ class: 'two-factor-overlay' },
    div({ class: 'two-factor-card' },
      div({ class: 'two-factor-icon' }, ShieldIcon(28)),
      h1({ class: 'two-factor-title' }, 'Two-factor authentication'),
      p({ class: 'two-factor-subtitle' },
        'Enter the code from your authenticator app to finish signing in as ',
        span({ class: 'two-factor-account' }, displayName),
        '.'
      ),
      form({ class: 'two-factor-form', onsubmit: submit },
        reactive(mode, (current) => current === 'totp'
          ? div({ class: 'two-factor-field' },
              label({ class: 'two-factor-label' }, span('Verification code')),
              input({
                type: 'text',
                class: 'two-factor-code-input',
                inputMode: 'numeric',
                autocomplete: 'one-time-code',
                maxlength: 6,
                pattern: '[0-9]{6}',
                placeholder: '000000',
                value: code.value,
                oninput: (event: Event) => {
                  const target = event.target as HTMLInputElement
                  code.value = target.value.replace(/[^0-9]/g, '').slice(0, 6)
                  target.value = code.value
                }
              })
            )
          : div({ class: 'two-factor-field' },
              label({ class: 'two-factor-label' }, span('Backup code')),
              input({
                type: 'text',
                class: 'two-factor-backup-input',
                autocomplete: 'off',
                placeholder: 'XXXX-XXXX',
                value: backupCode.value,
                oninput: (event: Event) => {
                  const target = event.target as HTMLInputElement
                  backupCode.value = target.value.toUpperCase()
                  target.value = backupCode.value
                }
              })
            )
        ),
        reactive(error, (message) => message
          ? p({ class: 'two-factor-error' }, message)
          : null
        ),
        reactive(busy, (isBusy) =>
          button(
            {
              class: 'two-factor-primary-btn',
              type: 'submit',
              disabled: isBusy
            },
            LockIcon(14),
            isBusy ? 'Verifying…' : 'Verify and sign in'
          )
        )
      ),
      reactive(mode, (current) =>
        div({ class: 'two-factor-footer' },
          current === 'totp'
            ? button({
                type: 'button',
                class: 'two-factor-link-btn',
                disabled: busy.value,
                onclick: () => {
                  mode.value = 'backup'
                  error.value = ''
                }
              }, KeyIcon(12), 'Use a backup code instead')
            : button({
                type: 'button',
                class: 'two-factor-link-btn',
                disabled: busy.value,
                onclick: () => {
                  mode.value = 'totp'
                  error.value = ''
                }
              }, 'Use authenticator code')
          ,
          span({ class: 'two-factor-footer-divider' }, '·'),
          button({
            type: 'button',
            class: 'two-factor-link-btn',
            disabled: busy.value,
            onclick: () => { void onCancel() }
          }, 'Cancel sign in')
        )
      )
    )
  )
}
