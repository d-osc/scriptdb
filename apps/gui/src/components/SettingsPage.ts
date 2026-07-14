import { div, h1, p, h2, button, input, label } from '@elitjs/el'
import { computed, createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { SunIcon, MoonIcon } from '../icons'

export interface SettingsPageProps {
  themeMode: State<'dark' | 'light'>
  cloudServerBaseUrl: State<string>
  defaultCloudServerBaseUrl: string
  onToggleTheme: () => void
  onSaveCloudServerBaseUrl: (value: string) => string | null
}

export function SettingsPage({
  themeMode,
  cloudServerBaseUrl,
  defaultCloudServerBaseUrl,
  onToggleTheme,
  onSaveCloudServerBaseUrl,
}: SettingsPageProps) {
  const cloudServerBaseUrlDraft = createState(cloudServerBaseUrl.value)
  const cloudServerBaseUrlChanged = computed(
    [cloudServerBaseUrlDraft, cloudServerBaseUrl],
    (draft, saved) => draft.trim() !== saved.trim()
  )

  cloudServerBaseUrl.subscribe((value) => {
    cloudServerBaseUrlDraft.value = value
  })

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
        h2({ class: 'settings-section-title' }, 'Cloud Server'),
        div({ class: 'settings-field' },
          div({ class: 'settings-field-header' },
            div({ class: 'settings-row-text' },
              label({ class: 'settings-row-label', for: 'cloud-server-base-url' }, 'Base URL'),
              div({ class: 'settings-row-hint' },
                'Docker management API used when Cloud Server is selected.'
              )
            ),
            div({ class: 'settings-field-actions' },
              button({
                class: 'settings-reset-btn',
                type: 'button',
                onclick: () => { cloudServerBaseUrlDraft.value = defaultCloudServerBaseUrl },
                title: 'Fill in the default Cloud Server URL'
              }, 'Reset default'),
              reactive(cloudServerBaseUrlChanged, (changed) => button({
                class: 'settings-save-btn',
                type: 'button',
                disabled: !changed,
                onclick: () => {
                  const saved = onSaveCloudServerBaseUrl(cloudServerBaseUrlDraft.value)
                  if (saved) cloudServerBaseUrlDraft.value = saved
                },
                title: changed ? 'Save Cloud Server Base URL' : 'No changes to save'
              }, 'Save'))
            )
          ),
          reactive(cloudServerBaseUrlDraft, (value) => input({
            id: 'cloud-server-base-url',
            class: 'settings-url-input',
            type: 'url',
            value,
            placeholder: 'https://docker-scriptdb.d-osc.com/',
            autocomplete: 'url',
            spellcheck: false,
            oninput: (event: Event) => {
              cloudServerBaseUrlDraft.value = (event.target as HTMLInputElement).value
            }
          }))
        )
      ),

      div({ class: 'settings-section' },
        h2({ class: 'settings-section-title' }, 'About'),
        p({ class: 'settings-about-text' }, 'ScriptDB GUI v1.1.4')
      )
    )
  )
}
