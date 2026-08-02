/**
 * Connection Modal Component
 * Add / edit / connect to a ScriptDB server.
 * Form state lives in the parent; this component renders inputs and dispatches
 * onConnect / onSave / onCancel callbacks.
 */

import { div, h1, p, label, input, button, span, select, option } from '@elitjs/el'
import { reactive, computed, createState, bindValue } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { ConnectionScheme } from './savedConnections'

export interface ConnectionModalProps {
  showModal: State<boolean>
  uri: State<string>
  username: State<string>
  password: State<string>
  anonymous: State<boolean>
  host: State<string>
  scheme: State<ConnectionScheme>
  connecting: State<boolean>
  connectionName: State<string>
  editingConnectionId: State<string | null>
  saving: State<boolean>
  onConnect: () => void | Promise<void>
  onSave: () => void | Promise<void>
  onCancel: () => void
}

export function renderConnectionModal(props: ConnectionModalProps) {
  const {
    showModal,
    uri,
    username,
    password,
    anonymous,
    host,
    scheme,
    connecting,
    connectionName,
    editingConnectionId,
    saving,
    onConnect,
    onSave,
    onCancel
  } = props

  // Track if user is editing URI directly
  const isEditingUri = createState(false)

  // Display URI (masked version)
  const displayUri = createState(uri.value)

  // Default port for each scheme. WS uses the ScriptDB WS proxy port (9244)
  // so local connections work out of the box. WSS defaults to 443 (production
  // TLS) — local WSS requires a reverse proxy with a certificate.
  const defaultPortFor = (s: ConnectionScheme): string => {
    if (s === 'scriptdb+ws') return '9244'
    if (s === 'scriptdb+wss') return '443'
    return '9243'
  }

  // A port equal to the scheme's well-known default (wss→443, ws→80) is omitted
  // from the displayed Host/URI — the client infers it automatically, so showing
  // it is redundant. Non-standard ports (9243/9244 used for local dev) are always
  // kept because the client cannot infer them.
  const isStandardPort = (s: ConnectionScheme, port: string): boolean =>
    (s === 'scriptdb+wss' && port === '443') || (s === 'scriptdb+ws' && port === '80')

  // hostname[:port] — drops the port when it is the scheme default.
  const hostPort = (hostname: string, port: string, s: ConnectionScheme): string =>
    isStandardPort(s, port) ? (hostname || 'localhost') : `${hostname || 'localhost'}:${port}`

  // Parse host from URI
  const updateHostFromUri = (_value: string) => {
    if (isEditingUri.value || !uri.value) return

    try {
      const parsed = new URL(uri.value)
      const hostname = parsed.hostname || 'localhost'
      const port = parsed.port || defaultPortFor(scheme.value)
      host.value = hostPort(hostname, port, scheme.value)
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
      const port = parsed.port || defaultPortFor(scheme.value)

      // Build display URI with masked password if authenticated
      if (!anonymous.value && username.value) {
        displayUri.value = `${scheme.value}://${username.value}:***@${hostPort(hostname, port, scheme.value)}/`
      } else {
        displayUri.value = `${scheme.value}://${hostPort(hostname, port, scheme.value)}/`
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
  scheme.subscribe(updateDisplayUri)

  // Update URI when host changes
  const updateUriFromHost = (_value: string) => {
    if (isEditingUri.value || !host.value) return

    const [hostname, port] = host.value.split(':')

    // Build URI WITHOUT auth - for security (passwords shouldn't be in URI state)
    const nextUri = `${scheme.value}://${hostPort(hostname, port || defaultPortFor(scheme.value), scheme.value)}/`
    uri.value = nextUri
    displayUri.value = nextUri
  }

  // Update URI when username/password change
  const updateUriFromAuth = (_value: string | boolean) => {
    if (isEditingUri.value || !host.value) return // Don't update while user is editing URI

    try {
      const parsed = new URL(uri.value)
      const hostname = parsed.hostname || 'localhost'
      const port = parsed.port || defaultPortFor(scheme.value)

      // Build URI WITH auth if not anonymous
      if (!anonymous.value && username.value && password.value) {
        uri.value = `${scheme.value}://${username.value}:${password.value}@${hostPort(hostname, port, scheme.value)}/`
      } else {
        uri.value = `${scheme.value}://${hostPort(hostname, port, scheme.value)}/`
      }
    } catch {
      // If URI is invalid, keep default
      if (!anonymous.value && username.value && password.value) {
        uri.value = `${scheme.value}://${username.value}:${password.value}@${hostPort('localhost', defaultPortFor(scheme.value), scheme.value)}/`
      } else {
        uri.value = `${scheme.value}://${hostPort('localhost', defaultPortFor(scheme.value), scheme.value)}/`
      }
    }
  }

  // Update URI when scheme changes
  const updateUriFromScheme = (_value: ConnectionScheme) => {
    if (isEditingUri.value) return
    updateUriFromAuth(_value as any)
  }

  // Subscribe to host changes
  host.subscribe(updateUriFromHost)

  // Subscribe to username/password/anonymous changes
  username.subscribe(updateUriFromAuth)
  password.subscribe(updateUriFromAuth)
  anonymous.subscribe(updateUriFromAuth)
  scheme.subscribe(updateUriFromScheme)

  // Sync the scheme <select> DOM value when scheme changes from other sources
  // (e.g. loading a saved connection or editing the URI). We can't use reactive()
  // here because it destroys the select on every change, breaking the onchange
  // handler mid-execution. Deferred via rAF so the select exists when we try to
  // update it (modal may still be opening when the state is set).
  const syncSchemeSelect = (next: ConnectionScheme) => {
    requestAnimationFrame(() => {
      const sel = document.querySelector('[data-scheme-select]') as HTMLSelectElement | null
      if (sel && sel.value !== next) sel.value = next
    })
  }
  scheme.subscribe(syncSchemeSelect)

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
      const protocol = parsed.protocol || ''
      if (protocol === 'scriptdb:') scheme.value = 'scriptdb'
      else if (protocol === 'scriptdb+ws:') scheme.value = 'scriptdb+ws'
      else if (protocol === 'scriptdb+wss:') scheme.value = 'scriptdb+wss'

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
      const port = parsed.port || defaultPortFor(scheme.value)
      host.value = hostPort(hostname, port, scheme.value)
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
        const port = parsed.port || defaultPortFor(scheme.value)
        displayUri.value = `${scheme.value}://${username.value}:${password.value}@${hostPort(hostname, port, scheme.value)}/`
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
        const port = parsed.port || defaultPortFor(scheme.value)
        uri.value = `${scheme.value}://${username.value}:${password.value}@${hostPort(hostname, port, scheme.value)}/`
        displayUri.value = `${scheme.value}://${username.value}:***@${hostPort(hostname, port, scheme.value)}/`
      } else {
        displayUri.value = uri.value
      }
    } catch {
      displayUri.value = uri.value
    }
  }

  const titleText = computed(
    [editingConnectionId],
    (id) => id ? 'Edit Connection' : 'Connect to Server'
  )

  const canSave = computed(
    [connectionName, saving, connecting],
    (name, isSaving, isConnecting) => (name || '').trim().length > 0 && !isSaving && !isConnecting
  )

  return reactive(showModal, (show) => show ? div({
    class: 'modal-overlay',
    style: 'cursor: default;'
  },
    div({
      class: 'connection-modal',
      style: 'cursor: default;'
    },
      div({ class: 'modal-header' },
        reactive(titleText, (title) => h1(title)),
        p('Enter your ScriptDB server connection details')
      ),
      div({
        class: 'connection-form',
        onkeydown: (e: KeyboardEvent) => {
          if (e.key === 'Enter' && !connecting.value) {
            e.preventDefault()
            onConnect()
          }
          if (e.key === 'Escape') {
            e.preventDefault()
            onCancel()
          }
        }
      },
        div({ class: 'form-section' },
          label('Connection name'),
          input({
            type: 'text',
            placeholder: 'My local server',
            ...bindValue(connectionName)
          })
        ),
        div({ class: 'form-section' },
          label('Connection type'),
          select({
            class: 'connection-type-select',
            value: scheme.value,
            'data-scheme-select': 'true',
            // Elit's renderer setAttribute's `value` on a <select>, which does NOT
            // change the selected option (only the .value property / option[selected]
            // do). So sync the DOM value via ref when the select mounts, otherwise
            // it stays on the first option (TCP) regardless of scheme.value.
            ref: (el: HTMLSelectElement) => { if (el) el.value = scheme.value },
            onchange: (event: Event) => {
              const selectEl = event.target as HTMLSelectElement
              const next = selectEl.value as ConnectionScheme
              const prev = scheme.value
              scheme.value = next
              // Rebuild URI with new scheme, swapping default ports if the old
              // port was a scheme default.
              const [hostname, port] = host.value.split(':')
              const oldDefault = defaultPortFor(prev)
              const newDefault = defaultPortFor(next)
              const nextPort = !port || port === oldDefault ? newDefault : port
              const nextHost = hostPort(hostname, nextPort, next)
              const nextUri = `${next}://${hostPort(hostname, nextPort, next)}/`
              host.value = nextHost
              uri.value = nextUri
              displayUri.value = nextUri
              // Manually sync DOM inputs — they live outside reactive() to avoid
              // focus loss, so state changes alone don't refresh their .value.
              const form = selectEl.closest('.connection-form')
              const hostInput = form?.querySelector('[data-host-input]') as HTMLInputElement | null
              const uriInput = form?.querySelector('[data-server-uri]') as HTMLInputElement | null
              if (hostInput) hostInput.value = nextHost
              if (uriInput) uriInput.value = nextUri
            }
          },
            option({ value: 'scriptdb' }, 'TCP (scriptdb://)'),
            option({ value: 'scriptdb+ws' }, 'WebSocket (scriptdb+ws://)'),
            option({ value: 'scriptdb+wss' }, 'Secure WebSocket (scriptdb+wss://)')
          )
        ),
        div({ class: 'form-section' },
          label('Host'),
          input({
            type: 'text',
            'data-host-input': 'true',
            placeholder: 'localhost',
            value: host.value,
            oninput: (event: Event) => {
              const nextHost = (event.target as HTMLInputElement).value
              host.value = nextHost
              const separator = nextHost.lastIndexOf(':')
              const hostname = separator > -1 ? nextHost.slice(0, separator) : nextHost
              const port = separator > -1 ? nextHost.slice(separator + 1) : defaultPortFor(scheme.value)
              const nextUri = `${scheme.value}://${hostPort(hostname, port || defaultPortFor(scheme.value), scheme.value)}/`
              uri.value = nextUri
              displayUri.value = nextUri
              const uriInput = (event.target as HTMLInputElement)
                .closest('.connection-form')
                ?.querySelector('[data-server-uri]') as HTMLInputElement | null
              if (uriInput) uriInput.value = nextUri
            }
          })
        ),
        div({ class: 'form-section' },
          label('Server URI'),
          reactive(displayUri, (displayValue) => input({
            type: 'text',
            'data-server-uri': 'true',
            placeholder: 'scriptdb://localhost/',
            value: displayValue,
            oninput: handleUriInput,
            onchange: handleUriChange,
            onfocus: handleUriFocus,
            onblur: handleUriBlur
          }))
        ),
        div({ class: 'form-section' },
          reactive(anonymous, (isAnonymous) => label({ class: 'checkbox-label' },
            input({
              type: 'checkbox',
              checked: isAnonymous,
              onchange: (event: Event) => {
                anonymous.value = (event.target as HTMLInputElement).checked
              }
            }),
            span('Connect anonymously')
          ))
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
          button({
            class: 'btn-secondary',
            onclick: onCancel,
            disabled: connecting.value || saving.value,
            title: 'Close without saving'
          }, 'Cancel'),
          reactive(canSave, (can) => button({
            class: 'btn-secondary',
            onclick: onSave,
            disabled: !can,
            title: can ? 'Save connection details' : 'Enter a name to save'
          }, saving.value ? 'Saving...' : 'Save')),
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
