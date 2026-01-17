/**
 * Tab Management Functions
 * Handles editor tab creation, switching, and management
 */

import type * as Monaco from 'monaco-editor'
import type { EditorTab } from './types'
import type { State } from 'elit'
import { sanitizeDatabaseName, confirmSanitizedName, showPrompt, type DialogCallbacks } from './utils'
import BrowserClient from '@scriptdb/browser-client'
import { loadDatabaseContent } from './database'

export async function createTabForDatabase(
  tabs: State<EditorTab[]>,
  _selectedDb: State<string>,
  activeTabId: State<string>,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null,
  client: BrowserClient | null,
  databaseName: string
) {
  // Check if tab for this database already exists
  const existingTab = tabs.value.find(t => t.database === databaseName)
  if (existingTab) {
    // Switch to existing tab
    activeTabId.value = existingTab.id
    if (editorInstance) {
      editorInstance.setValue(existingTab.content)
    }
    return
  }

  // Create new tab and load content
  const newId = `tab-${Date.now()}`
  let content = '// Write your script here\n'

  if (client) {
    try {
      content = await loadDatabaseContent(client, databaseName)
    } catch (error) {
      console.error('Failed to load database content:', error)
    }
  }

  const newTab: EditorTab = {
    id: newId,
    label: databaseName,
    content,
    database: databaseName,
    isDirty: false
  }
  tabs.value = [...tabs.value, newTab]
  activeTabId.value = newId
  if (editorInstance) {
    editorInstance.setValue(content)
  }
}

export function createNewTab(
  tabs: State<EditorTab[]>,
  selectedDb: State<string>,
  activeTabId: State<string>,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null
) {
  const newId = `tab-${Date.now()}`
  const tabCount = tabs.value.filter(t => t.label.startsWith('untitled-')).length
  const newTab: EditorTab = {
    id: newId,
    label: `untitled-${tabCount + 1}.ts`,
    content: '// Write your script here\n',
    database: selectedDb.value || undefined,
    isDirty: false
  }
  tabs.value = [...tabs.value, newTab]
  activeTabId.value = newId
  if (editorInstance) {
    editorInstance.setValue(newTab.content)
  }
}

export function closeTab(
  tabId: string,
  tabs: State<EditorTab[]>,
  activeTabId: State<string>,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null,
  _recentlyClosedTabs: State<EditorTab[]>
) {
  if (tabs.value.length === 1) {
    return // Don't close the last tab
  }

  const tabIndex = tabs.value.findIndex(t => t.id === tabId)
  tabs.value = tabs.value.filter(t => t.id !== tabId)

  // Switch to adjacent tab
  if (activeTabId.value === tabId) {
    const newActiveIndex = Math.min(tabIndex, tabs.value.length - 1)
    activeTabId.value = tabs.value[newActiveIndex].id
    if (editorInstance) {
      editorInstance.setValue(tabs.value[newActiveIndex].content)
    }
  }
}

/**
 * Check if a tab has unsaved changes before closing
 * Returns true if the tab can be closed, false otherwise
 * This is separated so the UI layer can show a confirmation dialog
 */
export function canCloseTab(tabId: string, tabs: State<EditorTab[]>): boolean {
  if (tabs.value.length === 1) {
    return false // Don't close the last tab
  }

  const tab = tabs.value.find(t => t.id === tabId)
  return !tab?.isDirty // Can close if not dirty
}

export async function switchTab(
  tabId: string,
  tabs: State<EditorTab[]>,
  activeTabId: State<string>,
  selectedDb: State<string>,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null,
  client: BrowserClient | null
) {
  if (activeTabId.value === tabId) return

  try {
    // Save current tab content
    const currentTab = tabs.value.find(t => t.id === activeTabId.value)
    if (currentTab && editorInstance) {
      currentTab.content = editorInstance.getValue()
    }

    // Switch to new tab
    activeTabId.value = tabId
    const newTab = tabs.value.find(t => t.id === tabId)

    // Update selected database
    if (newTab?.database) {
      selectedDb.value = newTab.database
    }

    // Update editor content
    if (newTab && editorInstance) {
      // If this tab is associated with a database, load latest content
      if (newTab.database && client) {
        try {
          newTab.content = await loadDatabaseContent(client, newTab.database)
        } catch (error) {
          console.error('Failed to load database content:', error)
        }
      }
      editorInstance.setValue(newTab.content)
    }
  } catch (error) {
    console.error('Error switching tab:', error)
  }
}

export function markTabDirty(
  tabs: State<EditorTab[]>,
  activeTabId: State<string>
) {
  const currentTab = tabs.value.find(t => t.id === activeTabId.value)
  if (currentTab && !currentTab.isDirty) {
    currentTab.isDirty = true
    tabs.value = [...tabs.value] // Trigger reactivity
  }
}

export async function renameTab(
  tabId: string,
  tabs: State<EditorTab[]>,
  selectedDb: State<string>,
  client: BrowserClient | null,
  output: State<string>,
  loadDatabases: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const tab = tabs.value.find(t => t.id === tabId)
  if (!tab) return

  const oldName = tab.label

  const handleNewName = (newName: string) => {
    if (!newName || !newName.trim() || newName.trim() === oldName) return

    let trimmedName = newName.trim()

    // If this tab is associated with a database, rename the database too
    if (tab.database && client) {
      const sanitizedName = sanitizeDatabaseName(trimmedName)

      const doRename = async () => {
        try {
          await client.renameDatabase(tab.database!, sanitizedName)
          output.value = `Database renamed to "${sanitizedName}"`

          // Update tab database reference
          tab.database = sanitizedName
          tab.label = sanitizedName

          // Update selected database if needed
          if (selectedDb.value === oldName) {
            selectedDb.value = sanitizedName
          }

          // Reload database list
          await loadDatabases(client)
          tabs.value = [...tabs.value]
        } catch (error: any) {
          output.value = `Failed to rename database: ${error.message}`
        }
      }

      if (!confirmSanitizedName(trimmedName, sanitizedName, doRename, () => {}, dialogCallbacks)) return
    } else {
      // Just rename the tab label (no restrictions for non-database tabs)
      tab.label = trimmedName
      tabs.value = [...tabs.value]
    }
  }

  showPrompt('Enter new tab name:', oldName, handleNewName, dialogCallbacks)
}

// Drag and drop handlers
export function handleDragStart(
  draggedTabId: State<string | null>,
  tabId: string,
  e: DragEvent
) {
  draggedTabId.value = tabId
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
  }
}

export function handleDragOver(e: DragEvent) {
  e.preventDefault()
  if (e.dataTransfer) {
    e.dataTransfer.dropEffect = 'move'
  }
}

export function handleDrop(
  draggedTabId: State<string | null>,
  tabs: State<EditorTab[]>,
  targetTabId: string,
  e: DragEvent
) {
  e.preventDefault()
  const draggedId = draggedTabId.value
  if (!draggedId || draggedId === targetTabId) return

  const draggedIndex = tabs.value.findIndex(t => t.id === draggedId)
  const targetIndex = tabs.value.findIndex(t => t.id === targetTabId)

  if (draggedIndex === -1 || targetIndex === -1) return

  // Reorder tabs
  const newTabs = [...tabs.value]
  const [draggedTab] = newTabs.splice(draggedIndex, 1)
  newTabs.splice(targetIndex, 0, draggedTab)

  tabs.value = newTabs
  draggedTabId.value = null
}

export function handleDragEnd(draggedTabId: State<string | null>) {
  draggedTabId.value = null
}

export function reopenClosedTab(
  index: number,
  recentlyClosedTabs: State<EditorTab[]>,
  tabs: State<EditorTab[]>,
  switchTab: (tabId: string) => void
) {
  const closedTab = recentlyClosedTabs.value[index]
  if (!closedTab) return

  // Remove from recently closed
  recentlyClosedTabs.value = recentlyClosedTabs.value.filter((_, i) => i !== index)

  // Create new tab with same content
  const newId = `tab-${Date.now()}`
  const newTab: EditorTab = {
    ...closedTab,
    id: newId,
    isDirty: false
  }

  tabs.value = [...tabs.value, newTab]
  switchTab(newId)
}
