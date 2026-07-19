import { aside, div, h3, ul, li, button, span, input } from '@elitjs/el'
import { createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { ApiItem } from '../types'
import { PlusIcon, EditIcon, TrashIcon } from '../icons'

export interface ServiceSidebarProps {
  apis: State<ApiItem[]>
  selectedApi: State<string>
  onCreateApi: () => void | Promise<void>
  onRenameApi: (name: string) => void | Promise<void>
  onDeleteApi: (name: string) => void | Promise<void>
  onSelectApi: (name: string) => void | Promise<void>
}

export function ServiceSidebar({
  apis,
  selectedApi,
  onCreateApi,
  onRenameApi,
  onDeleteApi,
  onSelectApi
}: ServiceSidebarProps) {
  const searchQuery = createState('')
  const filteredApis = createState<ApiItem[]>([])

  const updateFiltered = () => {
    const query = searchQuery.value.toLowerCase().trim()
    if (!query) {
      filteredApis.value = apis.value
      return
    }
    filteredApis.value = apis.value.filter(a =>
      a.name.toLowerCase().includes(query) ||
      a.path.toLowerCase().includes(query) ||
      a.method.toLowerCase().includes(query)
    )
  }

  apis.subscribe(updateFiltered)
  searchQuery.subscribe(updateFiltered)
  updateFiltered()

  const methodBadgeClass = (method: string) => `api-method-badge method-${method.toLowerCase()}`

  const renderApiItem = (api: ApiItem) => {
    const isSelected = createState(selectedApi.value === api.name)
    selectedApi.subscribe(() => {
      isSelected.value = selectedApi.value === api.name
    })

    return reactive(isSelected, (selected) =>
      li({ class: 'api-item-wrapper' },
        div({
          class: selected ? 'api-item active' : 'api-item',
          onclick: () => { void onSelectApi(api.name) }
        },
          span({ class: methodBadgeClass(api.method) }, api.method),
          div({ class: 'api-info' },
            div({ class: 'api-path' }, api.path || `/${api.name}`),
            api.description
              ? span({ class: 'api-desc' }, api.description)
              : span({ class: 'api-name-muted' }, api.name)
          ),
          div({ class: 'api-actions' },
            button({
              onclick: (e: Event) => { e.stopPropagation(); void onRenameApi(api.name) },
              title: 'Rename'
            }, EditIcon()),
            button({
              onclick: (e: Event) => { e.stopPropagation(); void onDeleteApi(api.name) },
              title: 'Delete'
            }, TrashIcon())
          )
        )
      )
    )
  }

  return aside({ class: 'sidebar service-sidebar' },
    div({ class: 'sidebar-header' },
      h3('APIs'),
      button({ onclick: onCreateApi, title: 'Create API' }, PlusIcon())
    ),
    div({ class: 'sidebar-search' },
      reactive(searchQuery, (query) =>
        input({
          type: 'text',
          placeholder: 'Search APIs...',
          class: 'search-input',
          value: query,
          oninput: (e: Event) => {
            searchQuery.value = (e.target as HTMLInputElement).value
          }
        })
      )
    ),
    div({ class: 'api-tree' },
      reactive(filteredApis, (list) =>
        list.length === 0
          ? div({ class: 'api-tree-empty' },
              span({ class: 'api-tree-empty-text' },
                apis.value.length === 0 ? 'No APIs yet. Click + to create one.' : 'No APIs match your search.'
              )
            )
          : ul({ class: 'api-list' },
              ...list.map(renderApiItem)
            )
      )
    )
  )
}
