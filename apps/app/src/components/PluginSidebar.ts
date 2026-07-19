/**
 * PluginSidebar Component
 * Displays plugin list with create, rename, delete actions.
 * Mirrors Sidebar.ts; reuses CSS classes for visual parity.
 */

import { aside, div, h3, ul, li, button, span, input } from '@elitjs/el'
import { createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { PluginItem } from '../types'
import { PuzzleIcon, PlusIcon, EditIcon, TrashIcon } from '../icons'

export interface PluginSidebarProps {
  plugins: State<PluginItem[]>
  selectedPlugin: State<string>
  onCreatePlugin: () => void | Promise<void>
  onRenamePlugin: (name: string) => void | Promise<void>
  onDeletePlugin: (name: string) => void | Promise<void>
  onLoadPlugin: (name: string) => void | Promise<void>
}

export function PluginSidebar({
  plugins,
  selectedPlugin,
  onCreatePlugin,
  onRenamePlugin,
  onDeletePlugin,
  onLoadPlugin
}: PluginSidebarProps) {
  const searchQuery = createState('')
  const filteredPlugins = createState<PluginItem[]>([])

  const updateFiltered = () => {
    const query = searchQuery.value.toLowerCase()
    if (!query) {
      filteredPlugins.value = plugins.value
    } else {
      filteredPlugins.value = plugins.value.filter(p =>
        p.name.toLowerCase().includes(query)
      )
    }
  }

  plugins.subscribe(updateFiltered)
  searchQuery.subscribe(updateFiltered)

  updateFiltered()

  const getHighlightedIndices = (name: string, query: string): Set<number> => {
    const indices = new Set<number>()
    if (!query) return indices

    const nameLower = name.toLowerCase()
    const queryLower = query.toLowerCase()

    let nameIndex = 0
    let queryIndex = 0

    while (nameIndex < nameLower.length && queryIndex < queryLower.length) {
      if (nameLower[nameIndex] === queryLower[queryIndex]) {
        indices.add(nameIndex)
        queryIndex++
      }
      nameIndex++
    }

    return indices
  }

  const renderHighlightedName = (name: string, query: string) => {
    const highlightedIndices = getHighlightedIndices(name, query)

    if (highlightedIndices.size === 0) {
      return span({ class: 'db-name' }, name)
    }

    const parts: ReturnType<typeof span>[] = []
    let currentText = ''
    let inHighlight = false

    for (let i = 0; i <= name.length; i++) {
      const isHighlighted = i < name.length && highlightedIndices.has(i)

      if (isHighlighted !== inHighlight || i === name.length) {
        if (currentText) {
          if (inHighlight) {
            parts.push(span({ class: 'highlight' }, currentText))
          } else {
            parts.push(span(currentText))
          }
          currentText = ''
        }
        inHighlight = isHighlighted
      }

      if (i < name.length) {
        currentText += name[i]
      }
    }

    return span({ class: 'db-name' }, ...parts)
  }

  const renderPluginItem = (plugin: PluginItem) => {
    const isSelected = createState(selectedPlugin.value === plugin.name)

    selectedPlugin.subscribe(() => {
      isSelected.value = selectedPlugin.value === plugin.name
    })

    return reactive(isSelected, (selected) =>
      li({ class: 'db-item-wrapper' },
        div({
          class: selected ? 'db-item active' : 'db-item',
          onclick: () => { onLoadPlugin(plugin.name) }
        },
          PuzzleIcon(16),
          renderHighlightedName(plugin.name, searchQuery.value),
          div({ class: 'db-actions' },
            button({
              onclick: (e: Event) => { e.stopPropagation(); onRenamePlugin(plugin.name) },
              title: 'Rename'
            }, EditIcon()),
            button({
              onclick: (e: Event) => { e.stopPropagation(); onDeletePlugin(plugin.name) },
              title: 'Delete'
            }, TrashIcon())
          )
        )
      )
    )
  }

  return aside({ class: 'sidebar' },
    div({ class: 'sidebar-header' },
      h3('Plugins'),
      button({ onclick: onCreatePlugin, title: 'Create Plugin' }, PlusIcon())
    ),
    div({ class: 'sidebar-search' },
      reactive(searchQuery, (query) =>
        input({
          type: 'text',
          placeholder: 'Search plugins...',
          class: 'search-input',
          value: query,
          oninput: (e: Event) => {
            searchQuery.value = (e.target as HTMLInputElement).value
          }
        })
      )
    ),
    div({ class: 'database-tree' },
      reactive(filteredPlugins, (filteredPlugins) =>
        ul({ class: 'database-list' },
          ...filteredPlugins.map(p => renderPluginItem(p))
        )
      )
    )
  )
}
