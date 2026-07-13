import { aside, div, button } from '@elitjs/el'
import { reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { HomeIcon, DatabaseIcon, ServiceIcon, SettingsIcon, LayersIcon } from '../icons'

export type ViewId = 'home' | 'database' | 'service' | 'middleware' | 'settings'

export interface ActivityBarProps {
  activeView: State<ViewId>
  onSelectView: (view: ViewId) => void
}

export function ActivityBar({ activeView, onSelectView }: ActivityBarProps) {
  return reactive(activeView, (active) =>
    aside({ class: 'activity-bar' },
      div({ class: 'activity-bar-top' },
        button({
          class: active === 'home' ? 'activity-item active' : 'activity-item',
          onclick: () => onSelectView('home'),
          title: 'Home'
        }, HomeIcon(20)),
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
          class: active === 'settings' ? 'activity-item active' : 'activity-item',
          onclick: () => onSelectView('settings'),
          title: 'Settings'
        }, SettingsIcon(20))
      )
    )
  )
}
