import type { State } from '@elitjs/core'
import type BrowserClient from '@scriptdb/browser-client'
import { createTabForDatabase } from './tabs'
import { showPrompt, type DialogCallbacks } from './utils'
import type { EditorTab, OutputItem } from './types'

type ConsoleLogType = 'log' | 'warn' | 'error' | 'info'

type LoadDatabases = (client: BrowserClient) => Promise<void>
type OpenTabInEditor = (tab: EditorTab, nextContent?: string) => void
type AddConsoleLog = (type: ConsoleLogType, data: any[]) => void
type CloseTab = (tabId: string, event?: Event) => void
type CreateNewTab = () => void
type SaveToDatabase = () => void | Promise<void>
type SwitchTab = (tabId: string) => void
type ToggleOutputPanel = () => void

type ActiveEditorContext = {
  client: BrowserClient | null
  tabs: State<EditorTab[]>
  activeTabId: State<string>
  selectedDb: State<string>
  output: State<string>
  getCodeValue: () => string
}

export async function executeActiveTab({
  client,
  tabs,
  activeTabId,
  selectedDb,
  output,
  outputItems,
  getCodeValue,
  addConsoleLog
}: ActiveEditorContext & {
  outputItems: State<OutputItem[]>
  addConsoleLog: AddConsoleLog
}) {
  const activeTab = tabs.value.find(tab => tab.id === activeTabId.value)
  const codeValue = getCodeValue()

  if (!client) {
    output.value = 'Please connect to server first'
    return
  }

  if (!activeTab) {
    output.value = 'No active tab'
    return
  }

  const dbName = selectedDb.value || activeTab.label.replace('.ts', '')

  try {
    output.value = 'Executing...'
    outputItems.value = [{
      id: 'output-main',
      data: 'Executing...',
      expanded: {}
    }]

    const result = await client.run(codeValue, dbName)
    output.value = JSON.stringify(result, null, 2)
    outputItems.value = [{
      id: 'output-main',
      data: result,
      expanded: {}
    }]

    if (result && result.logs && Array.isArray(result.logs)) {
      result.logs.forEach((log: any) => {
        if (log && typeof log === 'object' && log.type) {
          const logType = log.type === 'log' ? 'log'
            : log.type === 'warn' ? 'warn'
            : log.type === 'error' ? 'error'
            : log.type === 'info' ? 'info'
            : 'log'
          const logData = log.args || [log]
          addConsoleLog(logType, logData)
        } else {
          addConsoleLog('log', [log])
        }
      })
    }

    activeTab.isDirty = false
    tabs.value = [...tabs.value]
  } catch (error: any) {
    const errorMsg = `Error: ${error.message}`
    output.value = errorMsg
    outputItems.value = [{
      id: 'output-main',
      data: errorMsg,
      expanded: {}
    }]
    addConsoleLog('error', [error.message])
  }
}

export async function promptSaveActiveTab({
  client,
  tabs,
  activeTabId,
  selectedDb,
  output,
  getCodeValue,
  loadDatabases,
  dialogCallbacks
}: ActiveEditorContext & {
  loadDatabases: LoadDatabases
  dialogCallbacks?: DialogCallbacks
}) {
  const activeTab = tabs.value.find(tab => tab.id === activeTabId.value)
  const codeValue = getCodeValue()

  if (!client) {
    output.value = 'Please connect to server first'
    return
  }

  if (!activeTab) {
    output.value = 'No active tab'
    return
  }

  const handleDbName = async (dbName: string) => {
    if (!dbName) return

    try {
      output.value = 'Saving...'
      await client.saveDatabase(dbName, codeValue)

      output.value = `Saved to database as "${dbName}"`
      activeTab.label = dbName
      activeTab.database = dbName
      activeTab.isDirty = false
      selectedDb.value = dbName
      tabs.value = [...tabs.value]

      await loadDatabases(client)
    } catch (error: any) {
      output.value = `Save error: ${error.message}`
    }
  }

  showPrompt(
    'Enter database name to save:',
    activeTab.label.replace('.ts', ''),
    handleDbName,
    dialogCallbacks
  )
}

export async function openDatabaseInEditorTab({
  client,
  output,
  tabs,
  selectedDb,
  activeTabId,
  databaseName,
  openTabInEditor
}: {
  client: BrowserClient | null
  output: State<string>
  tabs: State<EditorTab[]>
  selectedDb: State<string>
  activeTabId: State<string>
  databaseName: string
  openTabInEditor: OpenTabInEditor
}) {
  if (!client) {
    output.value = 'Please connect to server first'
    return
  }

  try {
    await createTabForDatabase(tabs, selectedDb, activeTabId, client, databaseName, openTabInEditor)
  } catch (error) {
    console.error('Error loading database in new tab:', error)
  }
}

export function handleEditorKeyboardShortcuts(
  event: KeyboardEvent,
  params: {
    tabs: State<EditorTab[]>
    activeTabId: State<string>
    switchTab: SwitchTab
    closeTab: CloseTab
    createNewTab: CreateNewTab
    saveToDatabase: SaveToDatabase
    toggleOutputPanel: ToggleOutputPanel
  }
) {
  const { tabs, activeTabId, switchTab, closeTab, createNewTab, saveToDatabase, toggleOutputPanel } = params

  if (event.ctrlKey && event.key === 'Tab' && !event.shiftKey) {
    event.preventDefault()
    const currentIndex = tabs.value.findIndex(tab => tab.id === activeTabId.value)
    const nextIndex = (currentIndex + 1) % tabs.value.length
    switchTab(tabs.value[nextIndex].id)
    return
  }

  if (event.ctrlKey && event.shiftKey && event.key === 'Tab') {
    event.preventDefault()
    const currentIndex = tabs.value.findIndex(tab => tab.id === activeTabId.value)
    const prevIndex = currentIndex === 0 ? tabs.value.length - 1 : currentIndex - 1
    switchTab(tabs.value[prevIndex].id)
    return
  }

  if (event.ctrlKey && event.key === 'w') {
    event.preventDefault()
    closeTab(activeTabId.value)
    return
  }

  if (event.ctrlKey && event.key === 't') {
    event.preventDefault()
    createNewTab()
    return
  }

  if (event.ctrlKey && event.key === 's') {
    event.preventDefault()
    void saveToDatabase()
    return
  }

  if (event.ctrlKey && event.key === '`') {
    event.preventDefault()
    toggleOutputPanel()
  }
}