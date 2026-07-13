import { div, h1, h2, p, ul, li, code, button } from '@elitjs/el'
import { reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'

export interface HomePageProps {
  connected: State<boolean>
  uri: State<string>
  onConnect: () => void | Promise<void>
}

export function HomePage({ connected, uri, onConnect }: HomePageProps) {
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
                code(uri.value),
                '.'
              ),
              p({ class: 'home-card-hint' },
                'Switch to the Database tab in the right sidebar to manage databases and run scripts.'
              )
            )
          : div({ class: 'home-card' },
              h2({ class: 'home-card-title' }, 'Get started'),
              p({ class: 'home-card-text' },
                'Connect to a ScriptDB server to start managing databases.'
              ),
              button({ class: 'home-connect-btn', onclick: onConnect },
                'Connect to Server'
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
