/**
 * Header Component
 * Displays app title, version, connection info, and disconnect button
 */

import { header, div, h1, span, button } from '@elitjs/el'
import { reactive, createState, computed } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { DatabaseIcon, LoginIcon, PowerIcon } from '../icons'

export interface HeaderProps {
  connected: State<boolean>
  authenticated: State<boolean>
  authDisplayName: State<string>
  uri: State<string>
  onSignIn: () => void
  onDisconnect: () => void | Promise<void>
}

export function Header({
  connected,
  authenticated,
  authDisplayName,
  uri,
  onSignIn,
  onDisconnect
}: HeaderProps) {
  const renderAuthUser = (displayName: string) => span({
    class: 'header-auth-user',
    title: displayName
  },
    span({ class: 'header-auth-dot' }),
    span({ class: 'header-auth-name' }, displayName || 'Signed in')
  )

  // Create a display state that subscribes to both connected and uri
  const displayText = createState('')

  const updateDisplay = (_value: boolean | string) => {
    if (!connected.value) {
      displayText.value = ''
      return
    }

    // Mask password in URI using regex
    // Pattern: scriptdb://, scriptdb+ws://, scriptdb+wss:// — username:password@host:port/
    const maskedUri = uri.value.replace(/^(scriptdb(?:\+(?:ws|wss))?:\/\/[^:]+):[^@]+@/, '$1:***@')
    displayText.value = maskedUri
  }

  connected.subscribe(updateDisplay)
  uri.subscribe(updateDisplay)

  return header({ class: 'header' },
    div({ class: 'header-left' },
      DatabaseIcon(24),
      h1('ScriptDB'),
      // span({ class: 'version-badge' }, 'v1.1.4')
    ),
    div({ class: 'header-center' },
      reactive(displayText, (text) => text ? span({ class: 'connection-info' }, text) : span())
    ),
    div({ class: 'header-right' },
      reactive(computed(
        [connected, authenticated, authDisplayName],
        (isConnected, isAuthenticated, displayName) => ({ isConnected, isAuthenticated, displayName })
      ), ({ isConnected, isAuthenticated, displayName }) => isAuthenticated
        ? isConnected
          ? div({ class: 'header-auth-session' },
              renderAuthUser(displayName),
              button({
                class: 'disconnect-btn',
                onclick: onDisconnect,
                title: 'Disconnect from server'
              }, PowerIcon(14), span({ class: 'disconnect-btn-text' }, 'Disconnect'))
            )
          : renderAuthUser(displayName)
        : button({
            class: 'header-signin-btn',
            onclick: onSignIn,
            title: 'Sign in with GitHub or Google'
          }, LoginIcon(15), span({ class: 'header-signin-btn-text' }, 'Sign in'))
      )
    )
  )
}
