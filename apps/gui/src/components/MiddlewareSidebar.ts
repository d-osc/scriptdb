import { aside, div, h3, ul, li, button, span, input } from '@elitjs/el'
import { createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { MiddlewareItem } from '../types'
import { PlusIcon, EditIcon, TrashIcon } from '../icons'

export interface MiddlewareSidebarProps {
  middleware: State<MiddlewareItem[]>
  selectedMiddleware: State<string>
  onCreateMiddleware: () => void | Promise<void>
  onRenameMiddleware: (name: string) => void | Promise<void>
  onDeleteMiddleware: (name: string) => void | Promise<void>
  onSelectMiddleware: (name: string) => void | Promise<void>
}

export function MiddlewareSidebar({
  middleware,
  selectedMiddleware,
  onCreateMiddleware,
  onRenameMiddleware,
  onDeleteMiddleware,
  onSelectMiddleware
}: MiddlewareSidebarProps) {
  const searchQuery = createState('')
  const filteredMiddleware = createState<MiddlewareItem[]>([])

  const updateFiltered = () => {
    const query = searchQuery.value.toLowerCase().trim()
    if (!query) {
      filteredMiddleware.value = middleware.value
      return
    }
    filteredMiddleware.value = middleware.value.filter(m =>
      m.name.toLowerCase().includes(query) ||
      (m.description?.toLowerCase().includes(query) ?? false)
    )
  }

  middleware.subscribe(updateFiltered)
  searchQuery.subscribe(updateFiltered)
  updateFiltered()

  const renderItem = (item: MiddlewareItem) => {
    const isSelected = createState(selectedMiddleware.value === item.name)
    selectedMiddleware.subscribe(() => {
      isSelected.value = selectedMiddleware.value === item.name
    })

    return reactive(isSelected, (selected) =>
      li({ class: 'middleware-item-wrapper' },
        div({
          class: selected ? 'middleware-item active' : 'middleware-item',
          onclick: () => { void onSelectMiddleware(item.name) }
        },
          div({ class: 'middleware-info' },
            div({ class: 'middleware-name' }, item.name),
            item.description
              ? span({ class: 'middleware-desc' }, item.description)
              : span({ class: 'middleware-name-muted' }, ' ')
          ),
          div({ class: 'middleware-actions' },
            button({
              onclick: (e: Event) => { e.stopPropagation(); void onRenameMiddleware(item.name) },
              title: 'Rename'
            }, EditIcon()),
            button({
              onclick: (e: Event) => { e.stopPropagation(); void onDeleteMiddleware(item.name) },
              title: 'Delete'
            }, TrashIcon())
          )
        )
      )
    )
  }

  return aside({ class: 'sidebar middleware-sidebar' },
    div({ class: 'sidebar-header' },
      h3('Middleware'),
      button({ onclick: onCreateMiddleware, title: 'Create middleware' }, PlusIcon())
    ),
    div({ class: 'sidebar-search' },
      reactive(searchQuery, (query) =>
        input({
          type: 'text',
          placeholder: 'Search middleware...',
          class: 'search-input',
          value: query,
          oninput: (e: Event) => {
            searchQuery.value = (e.target as HTMLInputElement).value
          }
        })
      )
    ),
    div({ class: 'middleware-tree' },
      reactive(filteredMiddleware, (list) =>
        list.length === 0
          ? div({ class: 'middleware-tree-empty' },
              span({ class: 'middleware-tree-empty-text' },
                middleware.value.length === 0 ? 'No middleware yet. Click + to create one.' : 'No middleware matches your search.'
              )
            )
          : ul({ class: 'middleware-list' },
              ...list.map(renderItem)
            )
      )
    )
  )
}
