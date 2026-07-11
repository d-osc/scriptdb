/**
 * Editor Container Component
 * Contains editor tabs and editor
 */

import { div, button, span } from '@elitjs/el'
import { createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { EditorTab } from '../types'
import type BrowserClient from '@scriptdb/browser-client'

export interface EditorContainerProps {
  tabs: State<EditorTab[]>
  activeTabId: State<string>
  client: State<BrowserClient | null>
  recentlyClosedTabs: State<EditorTab[]>
  showOutputPanel: State<boolean>

  onInitEditor: (container: HTMLElement) => void
  onCloseTab: (tabId: string, e?: Event) => void
  onSwitchTab: (tabId: string) => void
  onRenameTab: (tabId: string) => void | Promise<void>
  onExecuteCode: () => void
  onDragStart: (tabId: string, e: DragEvent) => void
  onDragOver: (e: DragEvent) => void
  onDrop: (targetTabId: string, e: DragEvent) => void
  onDragEnd: () => void
  onReopenClosedTab: (index: number) => void
  onToggleOutputPanel: () => void
  onCreateTab: () => void
}

export function EditorContainer({
  tabs,
  activeTabId,
  client,
  recentlyClosedTabs,
  showOutputPanel,
  onInitEditor,
  onCloseTab,
  onSwitchTab,
  onRenameTab,
  onExecuteCode,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onReopenClosedTab,
  onToggleOutputPanel,
  onCreateTab
}: EditorContainerProps) {
  // ===== RENDER TAB =====
  const renderTab = (tab: EditorTab) => {
    const isActive = createState(activeTabId.value === tab.id)
    const isDirtyState = createState(tab.isDirty)

    activeTabId.subscribe(() => {
      isActive.value = activeTabId.value === tab.id
    })

    tabs.subscribe(() => {
      const currentTab = tabs.value.find(t => t.id === tab.id)
      if (currentTab) {
        isDirtyState.value = currentTab.isDirty
      }
    })

    return reactive(isActive, (active) => {
      return div({
        class: `editor-tab ${active ? 'active' : ''}`,
        draggable: 'true',
        onclick: () => onSwitchTab(tab.id),
        ondragstart: (e: DragEvent) => onDragStart(tab.id, e),
        ondragend: onDragEnd
      },
        reactive(isDirtyState, (dirty) =>
          div({
            class: 'tab-label',
            ondblclick: (e: Event) => {
              e.stopPropagation()
              onRenameTab(tab.id)
            },
            title: 'Double-click to rename'
          }, dirty ? `● ${tab.label}` : tab.label)
        ),
        reactive(client, (c) => button({
          class: 'tab-execute-btn',
          onclick: (e: Event) => {
            e.stopPropagation()
            onExecuteCode()
          },
          disabled: !c,
          title: 'Execute (Ctrl+Enter)'
        }, span('▶'))),
        button({
          class: 'tab-close',
          onclick: (e: Event) => onCloseTab(tab.id, e),
          title: 'Close'
        }, span('×'))
      )
    })
  }

  return div({ class: 'editor-container' },
    div({ class: 'editor-header' },
      div({ class: 'editor-tabs' },
        reactive(tabs, (tabsValue) => div({ class: 'tabs-wrapper' },
          ...tabsValue.map(tab => renderTab(tab)),
          button({
            class: 'new-tab-btn',
            onclick: onCreateTab,
            title: 'New Tab'
          }, span('+'))
        ))
      )
    ),
    div({
      class: 'editor',
      ondragover: (e: DragEvent) => onDragOver(e),
      ondrop: (e: DragEvent) => {
        // Get the tab element being dragged over
        const target = e.target as HTMLElement
        const tabElement = target.closest('.editor-tab')
        if (tabElement) {
          // Find the tab ID - this will be handled by the drop handler
          onDrop('', e)
        }
        onDragEnd()
      },
      ref: (el: HTMLElement | SVGElement) => {
        if (el instanceof HTMLElement) {
          setTimeout(() => onInitEditor(el), 100)
        }
      }
    }),
    div({ class: 'bottom-bar' },
      div({ class: 'bottom-bar-left' },
        reactive(recentlyClosedTabs, (closedTabs) =>
          closedTabs.length > 0 ? div({ class: 'recently-closed' },
            span({ class: 'recently-closed-label' }, 'Recently Closed:'),
            ...closedTabs.slice(0, 5).map((tab, index) =>
              button({
                class: 'recently-closed-tab',
                onclick: () => onReopenClosedTab(index),
                title: `Reopen: ${tab.label}`
              }, span(tab.label))
            )
          ) : null
        )
      ),
      div({ class: 'bottom-bar-right' },
        reactive(showOutputPanel, (show) => !show ? button({
          class: 'bottom-bar-btn',
          onclick: onToggleOutputPanel,
          title: 'Open Panel (Ctrl+`)'
        }, span('Open Panel')) : null)
      )
    )
  )
}
