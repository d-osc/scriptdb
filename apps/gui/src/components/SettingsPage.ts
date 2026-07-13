import { div, h1, p, h2, button } from '@elitjs/el'
import { reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { SunIcon, MoonIcon } from '../icons'

export interface SettingsPageProps {
  themeMode: State<'dark' | 'light'>
  onToggleTheme: () => void
}

export function SettingsPage({ themeMode, onToggleTheme }: SettingsPageProps) {
  return div({ class: 'page page-settings' },
    div({ class: 'page-inner' },
      h1({ class: 'page-title' }, 'Settings'),
      p({ class: 'page-subtitle' }, 'Configure your ScriptDB GUI preferences.'),

      div({ class: 'settings-section' },
        h2({ class: 'settings-section-title' }, 'Appearance'),
        div({ class: 'settings-row' },
          div({ class: 'settings-row-text' },
            div({ class: 'settings-row-label' }, 'Theme'),
            div({ class: 'settings-row-hint' },
              reactive(themeMode, (mode) =>
                mode === 'dark' ? 'Currently using Dark theme' : 'Currently using Light theme'
              )
            )
          ),
          reactive(themeMode, (mode) =>
            button({
              class: 'settings-theme-btn',
              onclick: onToggleTheme,
              title: mode === 'dark' ? 'Switch to Light' : 'Switch to Dark'
            },
              mode === 'dark' ? SunIcon(18) : MoonIcon(18),
              mode === 'dark' ? 'Light' : 'Dark'
            )
          )
        )
      ),

      div({ class: 'settings-section' },
        h2({ class: 'settings-section-title' }, 'About'),
        p({ class: 'settings-about-text' }, 'ScriptDB GUI v1.1.4')
      ),

      div({ class: 'page-placeholder' },
        p({ class: 'page-placeholder-text' }, 'More settings coming soon'),
        p({ class: 'page-placeholder-hint' },
          'Connection defaults, editor preferences, and keybindings will appear here.'
        )
      )
    )
  )
}
