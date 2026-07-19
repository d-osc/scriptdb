/**
 * PackagesSidebar Component
 * Displays workspace package list with install/remove actions.
 */

import { aside, div, h3, ul, li, button, span, input } from '@elitjs/el'
import { createState, reactive, computed } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { WorkspaceDependency } from '../monacoTypes'
import { PackageIcon, PlusIcon, TrashIcon } from '../icons'

export interface PackagesSidebarProps {
  packages: State<WorkspaceDependency[]>
  selectedPackage: State<string>
  installingPackage: State<boolean>
  onInstallPackage: () => void | Promise<void>
  onRemovePackage: (name: string) => void | Promise<void>
  onSelectPackage: (name: string) => void | Promise<void>
}

export function PackagesSidebar({
  packages,
  selectedPackage,
  installingPackage,
  onInstallPackage,
  onRemovePackage,
  onSelectPackage
}: PackagesSidebarProps) {
  const searchQuery = createState('')
  const filteredPackages = createState<WorkspaceDependency[]>([])

  const updateFiltered = () => {
    const query = searchQuery.value.toLowerCase()
    if (!query) {
      filteredPackages.value = packages.value
    } else {
      filteredPackages.value = packages.value.filter(p =>
        p.name.toLowerCase().includes(query)
      )
    }
  }

  packages.subscribe(updateFiltered)
  searchQuery.subscribe(updateFiltered)

  updateFiltered()

  const renderPackageItem = (pkg: WorkspaceDependency) => {
    const isSelected = createState(selectedPackage.value === pkg.name)
    const isInstalling = createState(installingPackage.value)

    selectedPackage.subscribe(() => {
      isSelected.value = selectedPackage.value === pkg.name
    })
    installingPackage.subscribe(() => {
      isInstalling.value = installingPackage.value
    })

    const itemState = computed(
      [isSelected, isInstalling],
      (selected, installing) => ({ selected, installing })
    )

    return reactive(itemState, ({ selected, installing }) =>
      li({ class: 'db-item-wrapper' },
        div({
          class: selected ? 'package-item active' : 'package-item',
          onclick: () => { onSelectPackage(pkg.name) }
        },
          span({ class: 'package-item-icon' }, PackageIcon(15)),
          span({ class: 'package-item-name', title: pkg.name }, pkg.name),
          pkg.version
            ? span({ class: 'package-item-version', title: `version ${pkg.version}` }, pkg.version)
            : null,
          div({ class: 'package-item-actions' },
            button({
              onclick: (e: Event) => { e.stopPropagation(); onRemovePackage(pkg.name) },
              title: 'Remove package',
              disabled: installing
            }, TrashIcon(13))
          )
        )
      )
    )
  }

  return aside({ class: 'sidebar' },
    div({ class: 'sidebar-header' },
      h3('Packages'),
      reactive(installingPackage, (installing) =>
        button({
          class: 'sidebar-action-btn',
          onclick: onInstallPackage,
          title: 'Install Package',
          disabled: installing
        }, PlusIcon())
      )
    ),
    div({ class: 'sidebar-search' },
      reactive(searchQuery, (query) =>
        input({
          type: 'text',
          placeholder: 'Search packages...',
          class: 'search-input',
          value: query,
          oninput: (e: Event) => {
            searchQuery.value = (e.target as HTMLInputElement).value
          }
        })
      )
    ),
    div({ class: 'database-tree' },
      reactive(filteredPackages, (filtered) =>
        filtered.length === 0
          ? div({ class: 'package-tree-empty' },
              span({ class: 'package-tree-empty-text' },
                packages.value.length === 0 ? 'No packages installed' : 'No matches'
              )
            )
          : ul({ class: 'database-list' },
              ...filtered.map(p => renderPackageItem(p))
            )
      )
    )
  )
}
