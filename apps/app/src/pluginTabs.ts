/**
 * Plugin Tab Management Functions
 * Mirror of tabs.ts but parameterized for the plugin workspace's isolated state.
 */

import type { EditorTab } from './types'
import type { State } from '@elitjs/core'
import { sanitizeDatabaseName, confirmSanitizedName, showPrompt, type DialogCallbacks } from './utils'
import BrowserClient from '@scriptdb/browser-client'
import { loadPluginContent } from './plugins'

type ActivateTab = (tab: EditorTab) => void
type DisposeTab = (tab: EditorTab) => void

export async function createTabForPlugin(
  pluginTabs: State<EditorTab[]>,
  selectedPlugin: State<string>,
  activePluginTabId: State<string>,
  client: BrowserClient | null,
  pluginName: string,
  activateTab: ActivateTab
) {
  selectedPlugin.value = pluginName

  const existingTab = pluginTabs.value.find(t => t.database === pluginName)
  if (existingTab) {
    activePluginTabId.value = existingTab.id
    activateTab(existingTab)
    return
  }

  const newId = `plugin-tab-${Date.now()}`
  let content = '// Write your plugin here\n'

  if (client) {
    try {
      content = await loadPluginContent(client, pluginName)
    } catch (error) {
      console.error('Failed to load plugin content:', error)
    }
  }

  const newTab: EditorTab = {
    id: newId,
    label: pluginName,
    content,
    database: pluginName,
    isDirty: false
  }
  pluginTabs.value = [...pluginTabs.value, newTab]
  activePluginTabId.value = newId
  activateTab(newTab)
}

export function createNewPluginTab(
  pluginTabs: State<EditorTab[]>,
  selectedPlugin: State<string>,
  activePluginTabId: State<string>,
  activateTab: ActivateTab
) {
  const newId = `plugin-tab-${Date.now()}`
  const tabCount = pluginTabs.value.filter(t => t.label.startsWith('untitled-')).length
  const newTab: EditorTab = {
    id: newId,
    label: `untitled-${tabCount + 1}.ts`,
    content: '// Write your plugin here\n',
    database: selectedPlugin.value || undefined,
    isDirty: false
  }
  pluginTabs.value = [...pluginTabs.value, newTab]
  activePluginTabId.value = newId
  activateTab(newTab)
}

export function closePluginTab(
  tabId: string,
  pluginTabs: State<EditorTab[]>,
  activePluginTabId: State<string>,
  recentlyClosedPluginTabs: State<EditorTab[]>,
  activateTab: ActivateTab,
  disposeTab: DisposeTab
) {
  if (pluginTabs.value.length === 1) {
    return
  }

  const tabIndex = pluginTabs.value.findIndex(t => t.id === tabId)
  const closingTab = pluginTabs.value.find(t => t.id === tabId)
  if (!closingTab) return

  recentlyClosedPluginTabs.value = [closingTab, ...recentlyClosedPluginTabs.value].slice(0, 10)
  pluginTabs.value = pluginTabs.value.filter(t => t.id !== tabId)

  if (activePluginTabId.value === tabId) {
    const newActiveIndex = Math.min(tabIndex, pluginTabs.value.length - 1)
    const nextTab = pluginTabs.value[newActiveIndex]
    activePluginTabId.value = nextTab.id
    activateTab(nextTab)
  }

  disposeTab(closingTab)
}

export function canClosePluginTab(tabId: string, pluginTabs: State<EditorTab[]>): boolean {
  if (pluginTabs.value.length === 1) {
    return false
  }

  const tab = pluginTabs.value.find(t => t.id === tabId)
  return !tab?.isDirty
}

export async function switchPluginTab(
  tabId: string,
  pluginTabs: State<EditorTab[]>,
  activePluginTabId: State<string>,
  selectedPlugin: State<string>,
  activateTab: ActivateTab
) {
  if (activePluginTabId.value === tabId) return

  try {
    activePluginTabId.value = tabId
    const newTab = pluginTabs.value.find(t => t.id === tabId)

    if (newTab) {
      selectedPlugin.value = newTab.database || ''
      activateTab(newTab)
    }
  } catch (error) {
    console.error('Error switching plugin tab:', error)
  }
}

export async function renamePluginTab(
  tabId: string,
  pluginTabs: State<EditorTab[]>,
  selectedPlugin: State<string>,
  client: BrowserClient | null,
  output: State<string>,
  loadPlugins: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const tab = pluginTabs.value.find(t => t.id === tabId)
  if (!tab) return

  const oldName = tab.label

  const handleNewName = (newName: string) => {
    if (!newName || !newName.trim() || newName.trim() === oldName) return

    let trimmedName = newName.trim()

    if (tab.database && client) {
      const sanitizedName = sanitizeDatabaseName(trimmedName)

      const doRename = async () => {
        try {
          await client.renamePlugin(tab.database!, sanitizedName)
          output.value = `Plugin renamed to "${sanitizedName}"`

          tab.database = sanitizedName
          tab.label = sanitizedName

          if (selectedPlugin.value === oldName) {
            selectedPlugin.value = sanitizedName
          }

          await loadPlugins(client)
          pluginTabs.value = [...pluginTabs.value]
        } catch (error: any) {
          output.value = `Failed to rename plugin: ${error.message}`
        }
      }

      if (!confirmSanitizedName(trimmedName, sanitizedName, doRename, () => {}, dialogCallbacks)) return
    } else {
      tab.label = trimmedName
      pluginTabs.value = [...pluginTabs.value]
    }
  }

  showPrompt('Enter new tab name:', oldName, handleNewName, dialogCallbacks)
}

export function handlePluginDragStart(
  draggedPluginTabId: State<string | null>,
  tabId: string,
  e: DragEvent
) {
  draggedPluginTabId.value = tabId
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
  }
}

export function handlePluginDragOver(e: DragEvent) {
  e.preventDefault()
  if (e.dataTransfer) {
    e.dataTransfer.dropEffect = 'move'
  }
}

export function handlePluginDrop(
  draggedPluginTabId: State<string | null>,
  pluginTabs: State<EditorTab[]>,
  targetTabId: string,
  e: DragEvent
) {
  e.preventDefault()
  const draggedId = draggedPluginTabId.value
  if (!draggedId || draggedId === targetTabId) return

  const draggedIndex = pluginTabs.value.findIndex(t => t.id === draggedId)
  const targetIndex = pluginTabs.value.findIndex(t => t.id === targetTabId)

  if (draggedIndex === -1 || targetIndex === -1) return

  const newTabs = [...pluginTabs.value]
  const [draggedTab] = newTabs.splice(draggedIndex, 1)
  newTabs.splice(targetIndex, 0, draggedTab)

  pluginTabs.value = newTabs
  draggedPluginTabId.value = null
}

export function handlePluginDragEnd(draggedPluginTabId: State<string | null>) {
  draggedPluginTabId.value = null
}

export function reopenClosedPluginTab(
  index: number,
  recentlyClosedPluginTabs: State<EditorTab[]>,
  pluginTabs: State<EditorTab[]>,
  switchPluginTab: (tabId: string) => void
) {
  const closedTab = recentlyClosedPluginTabs.value[index]
  if (!closedTab) return

  recentlyClosedPluginTabs.value = recentlyClosedPluginTabs.value.filter((_, i) => i !== index)

  const newId = `plugin-tab-${Date.now()}`
  const newTab: EditorTab = {
    ...closedTab,
    id: newId,
    modelUri: undefined,
    isDirty: false
  }

  pluginTabs.value = [...pluginTabs.value, newTab]
  switchPluginTab(newId)
}
