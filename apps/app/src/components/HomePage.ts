import { div, h1, h2, p, ul, li, code, button, span } from '@elitjs/el'
import { computed, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { SavedConnection } from '../savedConnections'
import { buildConnectionUri } from '../savedConnections'
import { CheckIcon, GitHubIcon, LoginIcon, PlusIcon, TrashIcon, ServerIcon } from '../icons'

export interface HomePageProps {
  connected: State<boolean>
  authenticated: State<boolean>
  authDisplayName: State<string>
  uri: State<string>
  savedConnections: State<SavedConnection[]>
  onNewConnection: () => void
  onSignIn: () => void
  onSelectConnection: (conn: SavedConnection) => void
  onDeleteConnection: (conn: SavedConnection) => void
}

export function HomePage({
  connected,
  authenticated,
  authDisplayName,
  uri,
  savedConnections,
  onNewConnection,
  onSignIn,
  onSelectConnection,
  onDeleteConnection
}: HomePageProps) {
  return div({ class: 'page page-home' },
    div({ class: 'page-inner' },
      h1({ class: 'page-title' }, 'Welcome to ScriptDB'),
      p({ class: 'page-subtitle' },
        'A scripting-first database platform — write TypeScript, run queries, manage databases in real time.'
      ),

      reactive(connected, (conn) =>
        conn
          ? div({ class: 'home-card success' },
              h2({ class: 'home-card-title' }, 'Connected'),
              p({ class: 'home-card-text' },
                'You are connected to ',
                code(uri.value.replace(/^(scriptdb(?:\+(?:ws|wss))?:\/\/[^:]+):[^@]+@/, '$1:***@')),
                '.'
              ),
              p({ class: 'home-card-hint' },
                'Switch to the Database tab in the right sidebar to manage databases and run scripts.'
              )
            )
          : div(
              reactive(computed(
                [authenticated, authDisplayName],
                (isAuthenticated, displayName) => ({ isAuthenticated, displayName })
              ), ({ isAuthenticated, displayName }) => isAuthenticated
                ? div({ class: 'home-signin-card authenticated' },
                    div({ class: 'home-signin-icon authenticated' }, CheckIcon(24)),
                    div({ class: 'home-signin-copy' },
                      div({ class: 'home-signin-kicker authenticated' }, 'SIGNED IN'),
                      h2({ class: 'home-signin-title' }, displayName || 'Signed in'),
                      p({ class: 'home-signin-description' },
                        'Choose a saved connection below or add a new ScriptDB server.'
                      )
                    )
                  )
                : div({ class: 'home-signin-card' },
                    div({ class: 'home-signin-icon' }, LoginIcon(24)),
                    div({ class: 'home-signin-copy' },
                      div({ class: 'home-signin-kicker' }, 'SECURE ACCESS'),
                      h2({ class: 'home-signin-title' }, 'Sign in to ScriptDB'),
                      p({ class: 'home-signin-description' },
                        'Continue securely with GitHub or Google.'
                      ),
                      div({ class: 'home-signin-providers' },
                        span({ class: 'home-provider-chip' }, GitHubIcon(14), 'GitHub'),
                        span({ class: 'home-provider-chip google' }, span({ class: 'home-google-mark' }, 'G'), 'Google')
                      )
                    ),
                    button({
                      class: 'home-signin-btn',
                      onclick: onSignIn,
                      title: 'Open ScriptDB sign in'
                    }, LoginIcon(15), span('Sign in'))
                  )
              ),

              div({ class: 'home-connections-section' },
                div({ class: 'connections-header' },
                  h2({ class: 'connections-title' }, 'Saved connections'),
                  button({
                    class: 'new-connection-btn',
                    onclick: onNewConnection,
                    title: 'Add connection'
                  }, PlusIcon(14), span({ class: 'new-connection-btn-text' }, 'New'))
                ),
                reactive(savedConnections, (list) =>
                  list.length === 0
                    ? div({ class: 'connections-empty' },
                        div({ class: 'connections-empty-icon' }, ServerIcon(32)),
                        div({ class: 'connections-empty-title' }, 'No saved connections'),
                        div({ class: 'connections-empty-hint' },
                          'Click ',
                          code('+ New'),
                          ' to add your first ScriptDB server.'
                        )
                      )
                    : div({ class: 'connection-list' },
                        ...list.map(c => renderConnectionCard(c, onSelectConnection, onDeleteConnection))
                      )
                )
              )
            )
      ),

      div({ class: 'home-card' },
        h2({ class: 'home-card-title' }, 'Quickstart'),
        ul({ class: 'home-list' },
          li({ class: 'home-list-item' },
            'Connect to a server using a ',
            code('scriptdb://'),
            ', ',
            code('scriptdb+ws://'),
            ', or ',
            code('scriptdb+wss://'),
            ' URI.'
          ),
          li({ class: 'home-list-item' },
            'Open the Database tab and click any database to load it in the editor.'
          ),
          li({ class: 'home-list-item' },
            'Press ',
            code('Ctrl+S'),
            ' / ',
            code('Cmd+S'),
            ' to save the active tab back to the database.'
          ),
          li({ class: 'home-list-item' },
            'Press ',
            code('Ctrl+Enter'),
            ' to execute the active tab.'
          )
        )
      )
    )
  )
}

function renderConnectionCard(
  conn: SavedConnection,
  onSelect: (conn: SavedConnection) => void,
  onDelete: (conn: SavedConnection) => void
) {
  const uriDisplay = buildConnectionUri(conn).replace(/\/\/[^@]*@/, '//')
  const authLabel = conn.anonymous ? 'anonymous' : (conn.username || 'authenticated')

  return div({
    class: 'connection-card',
    onclick: () => { onSelect(conn) },
    title: `Open "${conn.name}"`
  },
    div({ class: 'connection-card-icon' }, ServerIcon(20)),
    div({ class: 'connection-card-body' },
      div({ class: 'connection-card-name', title: conn.name }, conn.name || 'Untitled'),
      div({ class: 'connection-card-meta' },
        span({ class: 'connection-card-uri', title: uriDisplay }, uriDisplay),
        span({ class: 'connection-card-badge' }, authLabel)
      )
    ),
    div({ class: 'connection-card-actions' },
      button({
        class: 'connection-card-action-btn danger',
        onclick: (e: Event) => {
          e.stopPropagation()
          onDelete(conn)
        },
        title: 'Delete connection'
      }, TrashIcon(14))
    )
  )
}
