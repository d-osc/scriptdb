/**
 * Connection Modal Component
 * Handles initial connection to ScriptDB server
 */

import { div, h1, p, label, input, button, span } from '@elitjs/el'
import { reactive, createState, bindValue, bindChecked } from '@elitjs/state'
import type { State } from '@elitjs/core'

export interface ConnectionModalProps {
  showModal: State<boolean>
  uri: State<string>
  username: State<string>
  password: State<string>
  anonymous: State<boolean>
  connecting: State<boolean>
  onConnect: () => void | Promise<void>
}

export function renderConnectionModal(props: ConnectionModalProps) {
  const { showModal, uri, username, password, anonymous, connecting, onConnect } = props

  // Track if user is editing URI directly
  const isEditingUri = createState(false)

  // Host field state (e.g., "localhost:9243")
  const host = createState('localhost:9243')

  // Display URI (masked version)
  const displayUri = createState(uri.value)

  // Parse host from URI
  const updateHostFromUri = (_value: string) => {
    if (isEditingUri.value) return

    try {
      const parsed = new URL(uri.value)
      const hostname = parsed.hostname || 'localhost'
      const port = parsed.port || '9243'
      host.value = `${hostname}:${port}`
    } catch {
      // Keep current host value
    }
  }

  // Update display URI from actual URI when not editing
  const updateDisplayUri = (_value: string | boolean) => {
    if (isEditingUri.value) return

    try {
      const parsed = new URL(uri.value)
      const hostname = parsed.hostname || 'localhost'
      const port = parsed.port || '9243'

      // Build display URI with masked password if authenticated
      if (!anonymous.value && username.value) {
        const maskedPassword = '*'.repeat(password.value?.length || 5)
        displayUri.value = `scriptdb://${username.value}:${maskedPassword}@${hostname}:${port}/`
      } else {
        displayUri.value = uri.value
      }
    } catch {
      displayUri.value = uri.value
    }
  }

  // Subscribe to URI changes
  uri.subscribe(updateHostFromUri)
  uri.subscribe(updateDisplayUri)

  // Subscribe to username/password/anonymous changes to update display URI
  username.subscribe(updateDisplayUri)
  password.subscribe(updateDisplayUri)
  anonymous.subscribe(updateDisplayUri)

  // Update URI when host changes
  const updateUriFromHost = (_value: string) => {
    if (isEditingUri.value) return

    const [hostname, port] = host.value.split(':')

    // Build URI WITHOUT auth - for security (passwords shouldn't be in URI state)
    uri.value = `scriptdb://${hostname || 'localhost'}:${port || '9243'}/`
  }

  // Update URI when username/password change
  const updateUriFromAuth = (_value: string | boolean) => {
    if (isEditingUri.value) return // Don't update while user is editing URI

    try {
      const parsed = new URL(uri.value)
      const hostname = parsed.hostname || 'localhost'
      const port = parsed.port || '9243'

      // Build URI WITH auth if not anonymous
      if (!anonymous.value && username.value && password.value) {
        uri.value = `scriptdb://${username.value}:${password.value}@${hostname}:${port}/`
      } else {
        uri.value = `scriptdb://${hostname}:${port}/`
      }
    } catch {
      // If URI is invalid, keep default
      if (!anonymous.value && username.value && password.value) {
        uri.value = `scriptdb://${username.value}:${password.value}@localhost:9243/`
      } else {
        uri.value = `scriptdb://localhost:9243/`
      }
    }
  }

  // Subscribe to host changes
  host.subscribe(updateUriFromHost)

  // Subscribe to username/password/anonymous changes
  username.subscribe(updateUriFromAuth)
  password.subscribe(updateUriFromAuth)
  anonymous.subscribe(updateUriFromAuth)

  // Handle URI change from input
  const handleUriInput = (e: Event) => {
    const value = (e.target as HTMLInputElement).value
    displayUri.value = value
  }

  const handleUriChange = (e: Event) => {
    const value = (e.target as HTMLInputElement).value
    uri.value = value
    displayUri.value = value

    try {
      const parsed = new URL(value)
      if (parsed.username) {
        username.value = decodeURIComponent(parsed.username)
        password.value = decodeURIComponent(parsed.password)
        anonymous.value = false
      } else {
        // No auth in URI
        anonymous.value = true
      }

      // Update host field
      const hostname = parsed.hostname || 'localhost'
      const port = parsed.port || '9243'
      host.value = `${hostname}:${port}`
    } catch {
      // Invalid URI, ignore
    }
  }

  // Handle URI focus - show plain text
  const handleUriFocus = () => {
    isEditingUri.value = true
    try {
      const parsed = new URL(uri.value)
      if (parsed.username && password.value) {
        const hostname = parsed.hostname || 'localhost'
        const port = parsed.port || '9243'
        displayUri.value = `scriptdb://${username.value}:${password.value}@${hostname}:${port}/`
      }
    } catch {
      displayUri.value = uri.value
    }
  }

  // Handle URI blur - mask password
  const handleUriBlur = () => {
    isEditingUri.value = false
    try {
      const parsed = new URL(uri.value)
      if (parsed.username && password.value) {
        const hostname = parsed.hostname || 'localhost'
        const port = parsed.port || '9243'
        uri.value = `scriptdb://${username.value}:${password.value}@${hostname}:${port}/`
        displayUri.value = `scriptdb://${username.value}:${'*'.repeat(password.value.length)}@${hostname}:${port}/`
      } else {
        displayUri.value = uri.value
      }
    } catch {
      displayUri.value = uri.value
    }
  }

  return reactive(showModal, (show) => show ? div({
    class: 'modal-overlay',
    style: 'cursor: default;'
  },
    div({
      class: 'connection-modal',
      style: 'cursor: default;'
    },
      div({ class: 'modal-header' },
        h1('Connect to Server'),
        p('Enter your ScriptDB server connection details')
      ),
      div({
        class: 'connection-form',
        onkeydown: (e: KeyboardEvent) => {
          if (e.key === 'Enter' && !connecting.value) {
            e.preventDefault()
            onConnect()
          }
        }
      },
        div({ class: 'form-section' },
          label('Host'),
          input({
            type: 'text',
            placeholder: 'localhost:9243',
            ...bindValue(host)
          })
        ),
        div({ class: 'form-section' },
          label('Server URI'),
          reactive(displayUri, (displayValue) => input({
            type: 'text',
            placeholder: 'scriptdb://localhost:9243/',
            value: displayValue,
            oninput: handleUriInput,
            onchange: handleUriChange,
            onfocus: handleUriFocus,
            onblur: handleUriBlur
          }))
        ),
        div({ class: 'form-section' },
          label({ class: 'checkbox-label' },
            input({ type: 'checkbox', ...bindChecked(anonymous) }),
            span('Connect anonymously')
          )
        ),
        reactive(anonymous, (isAnon) => !isAnon ? div({ class: 'auth-fields' },
          div({ class: 'form-section' },
            label('Username'),
            input({ type: 'text', placeholder: 'Enter username', ...bindValue(username) })
          ),
          div({ class: 'form-section' },
            label('Password'),
            input({ type: 'password', placeholder: 'Enter password', ...bindValue(password) })
          )
        ) : null),
        div({ class: 'form-actions' },
          reactive(connecting, (isConn) => button({
            class: 'btn-primary',
            disabled: isConn,
            onclick: onConnect
          }, isConn ? 'Connecting...' : 'Connect'))
        )
      )
    )
  ) : null)
}
