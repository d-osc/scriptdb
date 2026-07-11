/**
 * Header Component
 * Displays app title, version, connection info, and disconnect button
 */

import { header, div, h1, span, button } from '@elitjs/el'
import { reactive, createState } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { DatabaseIcon } from '../icons'

export interface HeaderProps {
  connected: State<boolean>
  uri: State<string>
  onDisconnect: () => void | Promise<void>
}

export function Header({ connected, uri, onDisconnect }: HeaderProps) {
  // Create a display state that subscribes to both connected and uri
  const displayText = createState('')

  const updateDisplay = (_value: boolean | string) => {
    if (!connected.value) {
      displayText.value = ''
      return
    }

    // Mask password in URI using regex
    // Pattern: scriptdb://username:password@host:port/
    const maskedUri = uri.value.replace(/^(scriptdb:\/\/[^:]+):([^@]+)@/, '$1:*****@')
    displayText.value = maskedUri
  }

  connected.subscribe(updateDisplay)
  uri.subscribe(updateDisplay)

  return header({ class: 'header' },
    div({ class: 'header-left' },
      DatabaseIcon(24),
      h1('ScriptDB'),
      span({ class: 'version-badge' }, 'v1.1.4')
    ),
    div({ class: 'header-center' },
      reactive(displayText, (text) => text ? span({ class: 'connection-info' }, text) : span())
    ),
    div({ class: 'header-right' },
      reactive(connected, (conn) => conn ? button({ class: 'disconnect-btn', onclick: onDisconnect }, 'Disconnect') : span())
    )
  )
}
