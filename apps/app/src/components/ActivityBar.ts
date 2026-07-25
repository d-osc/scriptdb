import { aside, div, button } from '@elitjs/el'
import { reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { HomeIcon, DatabaseIcon, ServiceIcon, SettingsIcon, LayersIcon, PuzzleIcon, PackageIcon, LogoutIcon, ServerIcon, BookIcon } from '../icons'

export type ViewId = 'home' | 'servers' | 'database' | 'service' | 'middleware' | 'plugins' | 'packages' | 'documents' | 'settings'

export interface ActivityBarProps {
  activeView: State<ViewId>
  authenticated: State<boolean>
  onSelectView: (view: ViewId) => void
  onSignOut: () => void | Promise<void>
  /**
   * When false, hide views that require a server connection
   * (Database, Service, Middleware, Plugins, Packages). Home and Settings stay visible.
   * Defaults to true.
   */
  connected?: boolean
}

export function ActivityBar({
  activeView,
  authenticated,
  onSelectView,
  onSignOut,
  connected = true
}: ActivityBarProps) {
  return reactive(activeView, (active) =>
    aside({ class: 'activity-bar' },
      div({ class: 'activity-bar-top' },
        button({
          class: active === 'home' ? 'activity-item active' : 'activity-item',
          onclick: () => onSelectView('home'),
          title: 'Home'
        }, HomeIcon(20)),

        function renderConnectedViews() {
          if (!connected) {
            return [
              reactive(authenticated, (isAuthenticated) => (isAuthenticated) ? button({
                class: active === 'servers' ? 'activity-item active' : 'activity-item',
                onclick: () => onSelectView('servers'),
                title: 'Database Servers'
              }, ServerIcon(20)) : null),
              button({
                class: active === 'settings' ? 'activity-item active' : 'activity-item',
                onclick: () => onSelectView('settings'),
                title: 'Settings'
              }, SettingsIcon(20))
            ]
          } else {
            return [
              button({
                class: active === 'database' ? 'activity-item active' : 'activity-item',
                onclick: () => onSelectView('database'),
                title: 'Database'
              }, DatabaseIcon(20)),
              button({
                class: active === 'service' ? 'activity-item active' : 'activity-item',
                onclick: () => onSelectView('service'),
                title: 'Service'
              }, ServiceIcon(20)),
              button({
                class: active === 'middleware' ? 'activity-item active' : 'activity-item',
                onclick: () => onSelectView('middleware'),
                title: 'Middleware'
              }, LayersIcon(20)),
              button({
                class: active === 'plugins' ? 'activity-item active' : 'activity-item',
                onclick: () => onSelectView('plugins'),
                title: 'Plugins'
              }, PuzzleIcon(20)),
              button({
                class: active === 'packages' ? 'activity-item active' : 'activity-item',
                onclick: () => onSelectView('packages'),
                title: 'Packages'
              }, PackageIcon(20)),
              button({
                class: active === 'settings' ? 'activity-item active' : 'activity-item',
                onclick: () => onSelectView('settings'),
                title: 'Settings'
              }, SettingsIcon(20))
            ]
          }
        }()
      ),
      div({ class: 'activity-bar-bottom' },
        button({
          class: active === 'documents' ? 'activity-item active' : 'activity-item',
          onclick: () => onSelectView('documents'),
          title: 'Documents'
        }, BookIcon(20)),
        reactive(authenticated, (isAuthenticated) => isAuthenticated ? button({
          class: 'activity-item activity-signout',
          onclick: onSignOut,
          title: 'Sign out'
        }, LogoutIcon(19)) : null)
      )
    )
  )
}
