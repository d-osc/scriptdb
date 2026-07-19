import type { State } from '@elitjs/core'
import type BrowserClient from '@scriptdb/browser-client'
import type { OpenDialogOptions } from './dialog'
import {
  createDatabase as createDb,
  deleteDatabase as deleteDb,
  renameDatabase as renameDb
} from './database'
import {
  createNewTab as createNewTabFn,
  closeTab as closeTabFn,
  switchTab as switchTabFn,
  renameTab as renameTabFn,
  reopenClosedTab as reopenClosedTabFn,
  handleDragStart as handleDragStartFn,
  handleDragOver as handleDragOverFn,
  handleDrop as handleDropFn,
  handleDragEnd as handleDragEndFn,
  canCloseTab
} from './tabs'
import type { DialogCallbacks } from './utils'
import type { DatabaseItem, EditorTab } from './types'

type LoadDatabases = (client: BrowserClient) => Promise<void>
type OpenTabInEditor = (tab: EditorTab, nextContent?: string) => void
type DisposeTabModel = (tab: EditorTab) => void

export function createDatabaseController(params: {
  client: State<BrowserClient | null>
  databases: State<DatabaseItem[]>
  selectedDb: State<string>
  output: State<string>
  tabs: State<EditorTab[]>
  loadDatabases: LoadDatabases
  dialogCallbacks: DialogCallbacks
}) {
  return {
    createDatabase: async () => {
      if (!params.client.value) return

      await createDb(
        params.client.value,
        params.databases,
        params.output,
        async (client) => params.loadDatabases(client),
        params.dialogCallbacks
      )
    },
    deleteDatabase: async (name: string) => {
      if (!params.client.value) return

      await deleteDb(
        params.client.value,
        name,
        params.databases,
        params.selectedDb,
        params.output,
        async (client) => params.loadDatabases(client),
        params.dialogCallbacks
      )
    },
    renameDatabase: async (oldName: string) => {
      if (!params.client.value) return

      await renameDb(
        params.client.value,
        oldName,
        params.databases,
        params.selectedDb,
        params.output,
        params.tabs,
        async (client) => params.loadDatabases(client),
        params.dialogCallbacks
      )
    }
  }
}

export function createTabController(params: {
  tabs: State<EditorTab[]>
  selectedDb: State<string>
  activeTabId: State<string>
  recentlyClosedTabs: State<EditorTab[]>
  draggedTabId: State<string | null>
  client: State<BrowserClient | null>
  output: State<string>
  loadDatabases: LoadDatabases
  dialogCallbacks: DialogCallbacks
  openTabInEditor: OpenTabInEditor
  disposeTabModel: DisposeTabModel
  openDialog: (options: OpenDialogOptions) => void
}) {
  const closeTabWithoutPrompt = (tabId: string) => {
    closeTabFn(
      tabId,
      params.tabs,
      params.activeTabId,
      params.recentlyClosedTabs,
      params.openTabInEditor,
      params.disposeTabModel
    )
  }

  const switchTab = (tabId: string) => {
    switchTabFn(tabId, params.tabs, params.activeTabId, params.selectedDb, params.openTabInEditor)
  }

  return {
    createNewTab: () => {
      createNewTabFn(params.tabs, params.selectedDb, params.activeTabId, params.openTabInEditor)
    },
    closeTab: (tabId: string, event?: Event) => {
      if (event) event.stopPropagation()

      if (canCloseTab(tabId, params.tabs)) {
        closeTabWithoutPrompt(tabId)
        return
      }

      const tab = params.tabs.value.find(currentTab => currentTab.id === tabId)
      if (!tab) return

      params.openDialog({
        title: 'Close Tab?',
        message: `"${tab.label}" has unsaved changes. Close anyway?`,
        type: 'warning',
        confirmText: 'Close',
        showCancel: true,
        onConfirm: () => {
          closeTabWithoutPrompt(tabId)
        }
      })
    },
    switchTab,
    renameTab: async (tabId: string) => {
      await renameTabFn(
        tabId,
        params.tabs,
        params.selectedDb,
        params.client.value,
        params.output,
        async (client) => params.loadDatabases(client),
        params.dialogCallbacks
      )
    },
    handleDragStart: (tabId: string, event: DragEvent) => {
      handleDragStartFn(params.draggedTabId, tabId, event)
    },
    handleDragOver: (event: DragEvent) => {
      handleDragOverFn(event)
    },
    handleDrop: (targetTabId: string, event: DragEvent) => {
      handleDropFn(params.draggedTabId, params.tabs, targetTabId, event)
    },
    handleDragEnd: () => {
      handleDragEndFn(params.draggedTabId)
    },
    reopenClosedTab: (index: number) => {
      reopenClosedTabFn(index, params.recentlyClosedTabs, params.tabs, switchTab)
    }
  }
}