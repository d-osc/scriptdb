/**
 * Sidebar Component
 * Displays database list with create, rename, delete actions
 */

import { aside, div, h3, ul, li, button, span, input } from '@elitjs/el'
import { createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { DatabaseItem } from '../types'
import { DatabaseIcon, PlusIcon, EditIcon, TrashIcon } from '../icons'

export interface SidebarProps {
  databases: State<DatabaseItem[]>
  selectedDb: State<string>
  onCreateDatabase: () => void | Promise<void>
  onRenameDatabase: (name: string) => void | Promise<void>
  onDeleteDatabase: (name: string) => void | Promise<void>
  onLoadDatabase: (name: string) => void | Promise<void>
}

export function Sidebar({
  databases,
  selectedDb,
  onCreateDatabase,
  onRenameDatabase,
  onDeleteDatabase,
  onLoadDatabase
}: SidebarProps) {
  // Search state
  const searchQuery = createState('')
  const filteredDatabases = createState<DatabaseItem[]>([])

  // Update filtered databases when databases or search query changes
  const updateFiltered = () => {
    const query = searchQuery.value.toLowerCase()
    if (!query) {
      filteredDatabases.value = databases.value
    } else {
      filteredDatabases.value = databases.value.filter(db =>
        db.name.toLowerCase().includes(query)
      )
    }
  }

  // Subscribe to changes
  databases.subscribe(updateFiltered)
  searchQuery.subscribe(updateFiltered)

  // Initial filter
  updateFiltered()

  // Get highlighted indices for a name based on query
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

  // Render name with highlights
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

  // ===== RENDER DATABASE ITEM =====
  const renderDbItem = (db: DatabaseItem) => {
    const isSelected = createState(selectedDb.value === db.name)

    selectedDb.subscribe(() => {
      isSelected.value = selectedDb.value === db.name
    })

    return reactive(isSelected, (selected) =>
      li({ class: 'db-item-wrapper' },
        div({
          class: selected ? 'db-item active' : 'db-item',
          onclick: () => { onLoadDatabase(db.name) }
        },
          DatabaseIcon(16),
          renderHighlightedName(db.name, searchQuery.value),
          div({ class: 'db-actions' },
            button({
              onclick: (e: Event) => { e.stopPropagation(); onRenameDatabase(db.name) },
              title: 'Rename'
            }, EditIcon()),
            button({
              onclick: (e: Event) => { e.stopPropagation(); onDeleteDatabase(db.name) },
              title: 'Delete'
            }, TrashIcon())
          )
        )
      )
    )
  }

  return aside({ class: 'sidebar' },
    div({ class: 'sidebar-header' },
      h3('Databases'),
      button({ onclick: onCreateDatabase, title: 'Create Database' }, PlusIcon())
    ),
    div({ class: 'sidebar-search' },
      reactive(searchQuery, (query) =>
        input({
          type: 'text',
          placeholder: 'Search databases...',
          class: 'search-input',
          value: query,
          oninput: (e: Event) => {
            searchQuery.value = (e.target as HTMLInputElement).value
          }
        })
      )
    ),
    div({ class: 'database-tree' },
      reactive(filteredDatabases, (filteredDbs) =>
        ul({ class: 'database-list' },
          ...filteredDbs.map(db => renderDbItem(db))
        )
      )
    )
  )
}
