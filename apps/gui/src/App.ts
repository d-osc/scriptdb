import {
  div,
  header,
  h1,
  h3,
  span,
  button,
  aside,
  ul,
  li,
  input,
  label,
  p,
  pre
} from 'elit/el'
import { createState, reactive, bindValue, bindChecked } from 'elit/state'
import type * as Monaco from 'monaco-editor'
import BrowserClient from './browserClient'
import { DatabaseIcon, PlayIcon, PlusIcon, CloseIcon, EditIcon, TrashIcon } from './icons'
import type { DatabaseItem, EditorTab, OutputItem } from './types'
import { sanitizeDatabaseName, confirmSanitizedName, renderInlineValue, renderTreeValue } from './utils'

// Use global monaco from CDN
declare const monaco: typeof Monaco

function App() {
  // Connection Config States
  const host = createState('localhost')
  const port = createState(1234)
  const username = createState('')
  const password = createState('')
  const anonymous = createState(true)

  // App States
  const connected = createState(false)
  const showModal = createState(true)
  const databases = createState<DatabaseItem[]>([])
  const selectedDb = createState('')
  const output = createState('')
  const client = createState<BrowserClient | null>(null)
  const connecting = createState(false)

  // Output Panel States
  const showOutputPanel = createState(true)
  const activeOutputTab = createState<'output' | 'console'>('output')
  const outputPanelHeight = createState(200) // Default height in pixels
  const isResizing = createState(false)

  // Console States
  interface ConsoleLog {
    id: string
    timestamp: number
    type: 'log' | 'warn' | 'error' | 'info'
    data: any[]
    expanded: boolean
  }
  const consoleLogs = createState<ConsoleLog[]>([])

  // Recently Closed Tabs
  const recentlyClosedTabs = createState<EditorTab[]>([])

  // Tab Management
  const tabs = createState<EditorTab[]>([
    {
      id: 'default',
      label: 'untitled-1.ts',
      content: '// Write your script here\n',
      isDirty: false
    }
  ])
  const activeTabId = createState('default')
  const draggedTabId = createState<string | null>(null)

  // Context Menu
  const showContextMenu = createState(false)
  const contextMenuX = createState(0)
  const contextMenuY = createState(0)

  let editorInstance: Monaco.editor.IStandaloneCodeEditor | null = null

  // Tab Functions
  const createNewTab = () => {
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

  const closeTab = (tabId: string, e?: Event) => {
    if (e) e.stopPropagation()

    if (tabs.value.length === 1) {
      return // Don't close the last tab
    }

    const tab = tabs.value.find(t => t.id === tabId)
    if (tab && tab.isDirty) {
      if (!confirm(`"${tab.label}" has unsaved changes. Close anyway?`)) {
        return
      }
    }

    // Add to recently closed tabs (keep max 10)
    if (tab) {
      recentlyClosedTabs.value = [tab, ...recentlyClosedTabs.value].slice(0, 10)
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

  const switchTab = (tabId: string) => {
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
        console.log('Switching to tab:', newTab.label)
        console.log('Tab content length:', newTab.content.length)
        console.log('Tab content preview:', newTab.content.substring(0, 100))
        editorInstance.setValue(newTab.content)
        console.log('Editor value after setValue:', editorInstance.getValue().substring(0, 100))
      }
    } catch (error) {
      console.error('Error switching tab:', error)
    }
  }

  const markTabDirty = () => {
    const currentTab = tabs.value.find(t => t.id === activeTabId.value)
    if (currentTab && !currentTab.isDirty) {
      currentTab.isDirty = true
      tabs.value = [...tabs.value] // Trigger reactivity
    }
  }

  const switchToNextTab = () => {
    const currentIndex = tabs.value.findIndex(t => t.id === activeTabId.value)
    const nextIndex = (currentIndex + 1) % tabs.value.length
    switchTab(tabs.value[nextIndex].id)
  }

  const switchToPrevTab = () => {
    const currentIndex = tabs.value.findIndex(t => t.id === activeTabId.value)
    const prevIndex = currentIndex === 0 ? tabs.value.length - 1 : currentIndex - 1
    switchTab(tabs.value[prevIndex].id)
  }

  // Keyboard shortcuts
  const handleKeyboard = (e: KeyboardEvent) => {
    // Ctrl+Tab - Next tab
    if (e.ctrlKey && e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      switchToNextTab()
    }
    // Ctrl+Shift+Tab - Previous tab
    else if (e.ctrlKey && e.shiftKey && e.key === 'Tab') {
      e.preventDefault()
      switchToPrevTab()
    }
    // Ctrl+W - Close current tab
    else if (e.ctrlKey && e.key === 'w') {
      e.preventDefault()
      closeTab(activeTabId.value)
    }
    // Ctrl+T - New tab
    else if (e.ctrlKey && e.key === 't') {
      e.preventDefault()
      createNewTab()
    }
    // Ctrl+S - Save to database
    else if (e.ctrlKey && e.key === 's') {
      e.preventDefault()
      saveToDatabase()
    }
    // Ctrl+` - Toggle output panel
    else if (e.ctrlKey && e.key === '`') {
      e.preventDefault()
      toggleOutputPanel()
    }
  }

  // Context menu handlers
  const handleContextMenu = (e: MouseEvent) => {
    e.preventDefault()
    contextMenuX.value = e.clientX
    contextMenuY.value = e.clientY
    showContextMenu.value = true
  }

  const closeContextMenu = () => {
    showContextMenu.value = false
  }

  const handleExecuteFromMenu = () => {
    closeContextMenu()
    executeCode()
  }

  const saveToDatabase = async () => {
    const c = client.value
    const activeTab = tabs.value.find(t => t.id === activeTabId.value)
    const codeValue = editorInstance?.getValue() || ''

    if (!c) {
      output.value = 'Please connect to server first'
      return
    }

    if (!activeTab) {
      output.value = 'No active tab'
      return
    }

    try {
      // Prompt for key name (use as database name for save function)
      const dbName = prompt('Enter database name to save:', activeTab.label.replace('.ts', ''))
      if (!dbName) return

      output.value = 'Saving...'

      // Escape the code for safe embedding in template literal
      const escapedCode = codeValue
        .replace(/\\/g, '\\\\')    // Escape backslashes
        .replace(/`/g, '\\`')      // Escape backticks
        .replace(/\$/g, '\\$')     // Escape dollar signs

      // Use save function from global context (registered by SystemModuleResolver)
      // Run in the database we're saving to (or use it as execution context)
      const saveScript = `save('${dbName}', \`${escapedCode}\`)`
      await c.run(saveScript, dbName)

      output.value = `Saved to database as "${dbName}"`

      // Mark tab as saved
      activeTab.isDirty = false
      tabs.value = [...tabs.value]

      // Reload database list to show the new/updated database
      await loadDatabases(c)
    } catch (error: any) {
      output.value = `Save error: ${error.message}`
    }
  }

  // Add keyboard event listener
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeyboard)
    // Close context menu on click anywhere
    window.addEventListener('click', closeContextMenu)
  }

  // Functions
  const connect = async () => {
    try {
      connecting.value = true
      output.value = 'Connecting...'

      const newClient = new BrowserClient({
        host: host.value,
        port: port.value,
        username: anonymous.value ? '' : username.value,
        password: anonymous.value ? '' : password.value,
        secure: !anonymous.value,
        logger: {
          debug: console.log,
          info: console.log,
          warn: console.warn,
          error: console.error
        }
      })

      await newClient.connect()
      client.value = newClient
      connected.value = true
      showModal.value = false
      output.value = 'Connected successfully!'
      await loadDatabases(newClient)
    } catch (error: any) {
      output.value = `Connection failed: ${error.message}`
      alert(`Connection failed: ${error.message}`)
    } finally {
      connecting.value = false
    }
  }

  const disconnect = async () => {
    const c = client.value
    if (c) {
      try {
        await c.disconnect()
        client.value = null
        connected.value = false
        databases.value = []
        selectedDb.value = ''
        output.value = 'Disconnected'
        showModal.value = true
      } catch (error: any) {
        output.value = `Disconnect error: ${error.message}`
      }
    }
  }

  const loadDatabases = async (clientInstance: BrowserClient) => {
    try {
      const result = await clientInstance.listDatabases()
      if (result?.databases && Array.isArray(result.databases)) {
        databases.value = result.databases
      } else {
        databases.value = []
      }
    } catch (error: any) {
      output.value = `Failed to load databases: ${error.message}`
    }
  }

  const createDatabase = async () => {
    let name = prompt('Enter database name:')
    if (!name || !client.value) return

    name = name.trim()
    const sanitizedName = sanitizeDatabaseName(name)

    if (!confirmSanitizedName(name, sanitizedName)) return

    try {
      await client.value.createDatabase(sanitizedName)
      output.value = `Database "${sanitizedName}" created`
      await loadDatabases(client.value)
    } catch (error: any) {
      output.value = `Failed to create database: ${error.message}`
    }
  }

  const deleteDatabase = async (name: string) => {
    if (!confirm(`Delete database "${name}"?`) || !client.value) return

    try {
      await client.value.removeDatabase(name)
      output.value = `Database "${name}" deleted`
      if (selectedDb.value === name) selectedDb.value = ''
      await loadDatabases(client.value)
    } catch (error: any) {
      output.value = `Failed to delete database: ${error.message}`
    }
  }

  const renameDatabase = async (oldName: string) => {
    let newName = prompt(`Rename database "${oldName}" to:`, oldName)
    if (!newName || newName.trim() === oldName || !client.value) return

    newName = newName.trim()
    const sanitizedName = sanitizeDatabaseName(newName)

    if (!confirmSanitizedName(newName, sanitizedName)) return

    try {
      await client.value.renameDatabase(oldName, sanitizedName)
      output.value = `Database renamed to "${sanitizedName}"`

      // Update selected database
      if (selectedDb.value === oldName) {
        selectedDb.value = sanitizedName
      }

      // Update all tabs that reference this database
      tabs.value.forEach(tab => {
        if (tab.database === oldName) {
          tab.database = sanitizedName
          tab.label = sanitizedName
        }
      })
      tabs.value = [...tabs.value]

      await loadDatabases(client.value)
    } catch (error: any) {
      output.value = `Failed to rename: ${error.message}`
    }
  }

  const executeCode = async () => {
    const c = client.value
    const activeTab = tabs.value.find(t => t.id === activeTabId.value)
    const codeValue = editorInstance?.getValue() || ''

    if (!c) {
      output.value = 'Please connect to server first'
      return
    }

    if (!activeTab) {
      output.value = 'No active tab'
      return
    }

    // Use selected database if available, otherwise use tab name as database name
    const dbName = selectedDb.value || activeTab.label.replace('.ts', '')

    try {
      output.value = 'Executing...'
      outputItems.value = [{
        id: 'output-main',
        data: 'Executing...',
        expanded: {}
      }]

      const result = await c.run(codeValue, dbName)
      output.value = JSON.stringify(result, null, 2)

      // Update output items
      outputItems.value = [{
        id: 'output-main',
        data: result,
        expanded: {}
      }]

      // Process console logs from result
      if (result && result.logs && Array.isArray(result.logs)) {
        result.logs.forEach((log: any) => {
          if (log && typeof log === 'object' && log.type) {
            // Handle console.log, console.warn, console.error, console.info
            const logType = log.type === 'log' ? 'log' :
                           log.type === 'warn' ? 'warn' :
                           log.type === 'error' ? 'error' :
                           log.type === 'info' ? 'info' : 'log'
            const logData = log.args || [log]
            addConsoleLog(logType, logData)
          } else {
            // Fallback: treat entire log as console.log
            addConsoleLog('log', [log])
          }
        })
      }

      // Mark tab as saved after successful execution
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

  const initEditor = (container: HTMLElement) => {
    if (editorInstance) return

    // Configure TypeScript compiler options for Monaco
    monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.ES2020,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.ESNext,
      noEmit: true,
      esModuleInterop: true,
      jsx: monaco.languages.typescript.JsxEmit.React,
      allowJs: true,
      typeRoots: ['node_modules/@types'],
      // Disable these diagnostics
      noUnusedLocals: false,
      noUnusedParameters: false
    })

    // Configure diagnostics options to disable certain errors
    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      diagnosticCodesToIgnore: [
        2792, // Cannot find module (for @db/ imports)
        6133  // Declared but never used
      ]
    })

    const activeTab = tabs.value.find(t => t.id === activeTabId.value)
    editorInstance = monaco.editor.create(container, {
      value: activeTab?.content || '',
      language: 'typescript',
      theme: 'vs-dark',
      minimap: { enabled: false },
      fontSize: 14,
      lineNumbers: 'on',
      automaticLayout: true,
      contextmenu: false // Disable Monaco's default context menu
    })
    editorInstance.onDidChangeModelContent(() => {
      markTabDirty()
    })

    // Add custom context menu handler to Monaco editor
    const editorDomNode = editorInstance.getDomNode()
    if (editorDomNode) {
      editorDomNode.addEventListener('contextmenu', handleContextMenu)
    }
  }

  // Rename tab
  const renameTab = async (tabId: string) => {
    const tab = tabs.value.find(t => t.id === tabId)
    if (!tab) return

    const oldName = tab.label
    const newName = prompt('Enter new tab name:', oldName)
    if (!newName || !newName.trim() || newName.trim() === oldName) return

    let trimmedName = newName.trim()

    // If this tab is associated with a database, rename the database too
    if (tab.database && client.value) {
      const sanitizedName = sanitizeDatabaseName(trimmedName)

      if (!confirmSanitizedName(trimmedName, sanitizedName)) return

      try {
        await client.value.renameDatabase(tab.database, sanitizedName)
        output.value = `Database renamed to "${sanitizedName}"`

        // Update tab database reference
        tab.database = sanitizedName
        tab.label = sanitizedName

        // Update selected database if needed
        if (selectedDb.value === oldName) {
          selectedDb.value = sanitizedName
        }

        // Reload database list
        await loadDatabases(client.value)
      } catch (error: any) {
        output.value = `Failed to rename database: ${error.message}`
        return
      }
    } else {
      // Just rename the tab label (no restrictions for non-database tabs)
      tab.label = trimmedName
    }

    tabs.value = [...tabs.value]
  }

  // Drag and drop handlers
  const handleDragStart = (tabId: string, e: DragEvent) => {
    draggedTabId.value = tabId
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move'
    }
  }

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move'
    }
  }

  const handleDrop = (targetTabId: string, e: DragEvent) => {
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

  const handleDragEnd = () => {
    draggedTabId.value = null
  }


  // Console functions
  const addConsoleLog = (type: 'log' | 'warn' | 'error' | 'info', data: any[]) => {
    const newLog: ConsoleLog = {
      id: `log-${Date.now()}-${Math.random()}`,
      timestamp: Date.now(),
      type,
      data,
      expanded: true
    }
    consoleLogs.value = [...consoleLogs.value, newLog]
  }

  const toggleConsoleLog = (logId: string) => {
    consoleLogs.value = consoleLogs.value.map(log =>
      log.id === logId ? { ...log, expanded: !log.expanded } : log
    )
  }

  const clearConsoleLogs = () => {
    consoleLogs.value = []
  }

  // Track expanded state for objects/arrays in console
  const expandedObjects = createState<Record<string, boolean>>({})

  const toggleConsoleObjectExpand = (objectId: string, e?: MouseEvent) => {
    if (e) {
      e.stopPropagation()
    }
    const current = expandedObjects.value[objectId]
    expandedObjects.value = {
      ...expandedObjects.value,
      [objectId]: !current
    }
    // Force re-render by updating consoleLogs
    consoleLogs.value = [...consoleLogs.value]
  }

  // Store output as array with expanded state (same pattern as consoleLogs)
  const outputItems = createState<OutputItem[]>([])

  const toggleOutputObjectExpand = (objectId: string, e?: MouseEvent) => {
    if (e) {
      e.stopPropagation()
    }

    if (outputItems.value.length === 0) return

    const item = outputItems.value[0]
    const current = item.expanded[objectId]

    // Update expanded state and force re-render with array copy
    outputItems.value = [{
      ...item,
      expanded: {
        ...item.expanded,
        [objectId]: !current
      }
    }]
  }

  const toggleOutputPanel = () => {
    showOutputPanel.value = !showOutputPanel.value
  }

  // Resize output panel
  let startY = 0
  let startHeight = 0
  let outputPanelElement: HTMLElement | null = null
  let mouseMoveHandler: ((e: MouseEvent) => void) | null = null
  let mouseUpHandler: (() => void) | null = null

  const handleResizeMouseDown = (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    // Find the output panel element
    const target = e.target as HTMLElement
    outputPanelElement = target.closest('.output-panel') as HTMLElement

    if (!outputPanelElement) return

    isResizing.value = true
    startY = e.clientY
    startHeight = outputPanelElement.offsetHeight

    mouseMoveHandler = (e: MouseEvent) => {
      if (!isResizing.value || !outputPanelElement) return
      e.preventDefault()
      const deltaY = startY - e.clientY
      const newHeight = Math.max(100, Math.min(600, startHeight + deltaY))

      // Update DOM directly
      outputPanelElement.style.height = `${newHeight}px`
      outputPanelHeight.value = newHeight
    }

    mouseUpHandler = () => {
      isResizing.value = false
      if (mouseMoveHandler) {
        document.removeEventListener('mousemove', mouseMoveHandler)
      }
      if (mouseUpHandler) {
        document.removeEventListener('mouseup', mouseUpHandler)
      }
      mouseMoveHandler = null
      mouseUpHandler = null
      outputPanelElement = null
    }

    document.addEventListener('mousemove', mouseMoveHandler)
    document.addEventListener('mouseup', mouseUpHandler)
  }

  const reopenClosedTab = (index: number) => {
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

  // Load database data into new tab
  const loadDatabaseInNewTab = async (dbName: string) => {
    try {
      const c = client.value
      if (!c) {
        output.value = 'Please connect to server first'
        return
      }

      // Check if tab for this database already exists
      const existingTab = tabs.value.find(t => t.database === dbName)
      if (existingTab) {
        // Switch to existing tab
        switchTab(existingTab.id)
        return
      }

      // Read database file content from server using read() function
      const readScript = `console.log(read('${dbName}'))`

      let content = `// Database: ${dbName}\n// Write your script here\n// Example: await db.get('key')\n`

      try {
        const result = await c.run(readScript, dbName)
        console.log('Read result:', result)
        console.log('Result type:', typeof result)

        // Handle different response formats
        if (typeof result === 'string') {
          content = result
        } else if (result && typeof result === 'object') {
          // Check logs first (console.log output)
          if (result.logs && Array.isArray(result.logs) && result.logs.length > 0) {
            // Logs format: { type: 'log', args: [actual_value] }
            const logEntry = result.logs[0]
            console.log('Log entry:', logEntry)
            if (logEntry && typeof logEntry === 'object' && logEntry.args && Array.isArray(logEntry.args) && logEntry.args.length > 0) {
              content = logEntry.args[0]
              console.log('Extracted from logs.args[0]')
            } else if (typeof logEntry === 'string') {
              content = logEntry
              console.log('Extracted from logs as string')
            }
          }
          // Check if it's wrapped in namespace
          else if (result.namespace && typeof result.namespace === 'object') {
            // VM might return the result in namespace
            const keys = Object.keys(result.namespace)
            if (keys.length > 0) {
              content = result.namespace[keys[0]]
              console.log('Extracted from namespace')
            }
          }
        }

        console.log('Final content:', content)
        console.log('Final content length:', content.length)
      } catch (error) {
        console.error('Failed to load database content:', error)
        // Use default content if file read fails
      }

      // Create new tab
      const newId = `tab-${Date.now()}`
      const newTab: EditorTab = {
        id: newId,
        label: dbName,
        content,
        database: dbName,
        isDirty: false
      }

      console.log('Created new tab:', newTab.label, 'with content length:', newTab.content.length)

      // Add tab and switch to it
      tabs.value = [...tabs.value, newTab]
      switchTab(newId)
    } catch (error) {
      console.error('Error loading database in new tab:', error)
    }
  }

  // Render database item
  const renderDbItem = (db: DatabaseItem) => {
    const isSelected = createState(selectedDb.value === db.name)

    selectedDb.subscribe(() => {
      isSelected.value = selectedDb.value === db.name
    })

    return reactive(isSelected, (selected) =>
      li({ class: 'db-item-wrapper' },
        div({
          class: selected ? 'db-item active' : 'db-item',
          onclick: () => { loadDatabaseInNewTab(db.name) }
        },
          DatabaseIcon(16),
          span({ class: 'db-name' }, db.name),
          div({ class: 'db-actions' },
            button({
              onclick: (e: Event) => { e.stopPropagation(); renameDatabase(db.name) },
              title: 'Rename'
            }, EditIcon()),
            button({
              onclick: (e: Event) => { e.stopPropagation(); deleteDatabase(db.name) },
              title: 'Delete'
            }, TrashIcon())
          )
        )
      )
    )
  }

  // Render tab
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
        onclick: () => switchTab(tab.id),
        ondragstart: (e: DragEvent) => handleDragStart(tab.id, e),
        ondragover: (e: DragEvent) => handleDragOver(e),
        ondrop: (e: DragEvent) => handleDrop(tab.id, e),
        ondragend: () => handleDragEnd()
      },
        reactive(isDirtyState, (dirty) =>
          div({
            class: 'tab-label',
            ondblclick: (e: Event) => {
              e.stopPropagation()
              renameTab(tab.id)
            },
            title: 'Double-click to rename'
          }, dirty ? `● ${tab.label}` : tab.label)
        ),
        reactive(isActive, (act) => act ? reactive(client, (c) => button({
          class: 'tab-execute-btn',
          onclick: (e: Event) => {
            e.stopPropagation()
            executeCode()
          },
          disabled: !c,
          title: 'Execute (Ctrl+Enter)'
        }, PlayIcon(10))) : span()),
        button({
          class: 'tab-close',
          onclick: (e: Event) => closeTab(tab.id, e),
          title: 'Close'
        }, CloseIcon(12))
      )
    })
  }

  // Main App structure
  return div({ class: 'app' },
    // Connection Modal
    reactive(showModal, (show) => show ? div({ class: 'modal-overlay' },
      div({ class: 'connection-modal' },
        div({ class: 'modal-header' },
          DatabaseIcon(32),
          h1('Connect to ScriptDB'),
          p('Enter your connection details below')
        ),
        div({ class: 'connection-form' },
          div({ class: 'form-section' },
            label('Connection String'),
            div({ class: 'connection-string' },
              span({ class: 'protocol' }, 'scriptdb://'),
              input({
                type: 'text',
                placeholder: 'localhost:3800',
                value: `${host.value}:${port.value}`,
                oninput: (e: Event) => {
                  const parts = (e.target as HTMLInputElement).value.split(':')
                  host.value = parts[0] || 'localhost'
                  port.value = parts[1] ? parseInt(parts[1]) : 3800
                }
              })
            )
          ),
          div({ class: 'form-row' },
            div({ class: 'form-section' },
              label('Host'),
              input({ type: 'text', placeholder: 'localhost', ...bindValue(host) })
            ),
            div({ class: 'form-section' },
              label('Port'),
              input({
                type: 'number',
                placeholder: '3800',
                value: port.value,
                oninput: (e: Event) => { port.value = parseInt((e.target as HTMLInputElement).value) || 3800 }
              })
            )
          ),
          div({ class: 'form-section' },
            label({ style: { display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' } },
              input({ type: 'checkbox', style: { cursor: 'pointer' }, ...bindChecked(anonymous) }),
              'Anonymous Connection'
            )
          ),
          reactive(anonymous, (isAnon) => !isAnon ? div({ class: 'auth-fields' },
            div({ class: 'form-section' },
              label('Username'),
              input({ type: 'text', placeholder: 'Username', ...bindValue(username) })
            ),
            div({ class: 'form-section' },
              label('Password'),
              input({ type: 'password', placeholder: 'Password', ...bindValue(password) })
            )
          ) : null),
          div({ class: 'form-actions' },
            reactive(connecting, (isConn) => button({
              class: 'btn-primary',
              disabled: isConn,
              onclick: connect
            }, isConn ? 'Connecting...' : 'Connect'))
          )
        )
      )
    ) : null),

    // Header
    header({ class: 'header' },
      div({ class: 'header-left' },
        DatabaseIcon(24),
        h1('ScriptDB'),
        span({ class: 'version-badge' }, 'v1.0.6')
      ),
      div({ class: 'header-center' },
        reactive(connected, (conn) => conn ? span({ class: 'connection-info' }, `${host.value}:${port.value}`) : span())
      ),
      div({ class: 'header-right' },
        reactive(connected, (conn) => conn ? button({ class: 'disconnect-btn', onclick: disconnect }, 'Disconnect') : span())
      )
    ),

    // Main Content
    reactive(connected, (conn) => conn ? div({ class: 'main-content' },
      aside({ class: 'sidebar' },
        div({ class: 'sidebar-header' },
          h3('Databases'),
          button({ onclick: createDatabase, title: 'Create Database' }, PlusIcon())
        ),
        div({ class: 'database-tree' },
          reactive(databases, (dbs) =>
            ul({ class: 'database-list' },
              ...dbs.map(db => renderDbItem(db))
            )
          )
        )
      ),
      div({ class: 'editor-container' },
        div({ class: 'editor-header' },
          div({ class: 'editor-tabs' },
            reactive(tabs, (tabsList) => div({ class: 'tabs-wrapper' },
              ...tabsList.map(tab => renderTab(tab)),
              button({
                class: 'new-tab-btn',
                onclick: createNewTab,
                title: 'New Tab'
              }, PlusIcon(14))
            ))
          )
        ),
        div({
          class: 'editor',
          ref: (el: HTMLElement | SVGElement) => {
            if (el instanceof HTMLElement && !editorInstance) {
              setTimeout(() => initEditor(el), 100)
            }
          }
        }),
        // Bottom Bar
        div({ class: 'bottom-bar' },
          div({ class: 'bottom-bar-left' },
            reactive(recentlyClosedTabs, (closedTabs) =>
              closedTabs.length > 0 ? div({ class: 'recently-closed' },
                span({ class: 'recently-closed-label' }, 'Recently Closed:'),
                ...closedTabs.slice(0, 5).map((tab, index) =>
                  button({
                    class: 'recently-closed-tab',
                    onclick: () => reopenClosedTab(index),
                    title: `Reopen: ${tab.label}`
                  }, span(tab.label))
                )
              ) : null
            )
          ),
          div({ class: 'bottom-bar-right' },
            reactive(showOutputPanel, (show) => button({
              class: show ? 'bottom-bar-btn icon-only active' : 'bottom-bar-btn icon-only',
              onclick: toggleOutputPanel,
              title: show ? 'Hide Panel (Ctrl+`)' : 'Show Panel (Ctrl+`)'
            },
              span(show ? '▼' : '▲')
            ))
          )
        ),
        reactive(showOutputPanel, (show) => show ? div({
            class: 'output-panel',
            style: `height: ${outputPanelHeight.value}px`
          },
          // Resize bar
          div({
            class: 'resize-bar',
            onmousedown: handleResizeMouseDown
          }),
          div({ class: 'output-header' },
            div({ class: 'output-tabs' },
              reactive(activeOutputTab, (activeTab) => button({
                class: activeTab === 'output' ? 'output-tab active' : 'output-tab',
                onclick: () => activeOutputTab.value = 'output'
              }, span('Output'))),
              reactive(activeOutputTab, (activeTab) => button({
                class: activeTab === 'console' ? 'output-tab active' : 'output-tab',
                onclick: () => activeOutputTab.value = 'console'
              }, span('Console')))
            ),
            div({ class: 'output-header-actions' },
              reactive(activeOutputTab, (activeTab) => activeTab === 'console' ? button({
                class: 'clear-shell-btn',
                onclick: clearConsoleLogs,
                title: 'Clear console'
              }, span('Clear')) : null),
              button({
                class: 'toggle-output-btn',
                onclick: toggleOutputPanel,
                title: 'Hide Panel (Ctrl+`)'
              }, span('×'))
            )
          ),
          reactive(activeOutputTab, (activeTab) =>
            activeTab === 'output'
              ? div({ class: 'output-container' },
                  reactive(outputItems, (items) => {
                    if (items.length === 0) {
                      return pre({ class: 'output' }, '')
                    }

                    const item = items[0]
                    const data = item.data
                    const expanded = item.expanded

                    if (data === null || data === undefined) {
                      return pre({ class: 'output' }, '')
                    }
                    if (typeof data === 'string') {
                      return pre({ class: 'output' }, data)
                    }
                    return div({ class: 'tree-view' },
                      ...renderTreeValue(data, 'root', expanded, 0, toggleOutputObjectExpand)
                    )
                  })
                )
              : activeTab === 'console'
              ? div({ class: 'console-container' },
                  reactive(consoleLogs, (logs) =>
                    reactive(expandedObjects, (expanded) =>
                      div({ class: 'console-logs' },
                        ...logs.map(log =>
                          div({
                            class: `console-log console-${log.type}`
                          },
                            div({
                              class: 'console-log-header',
                              onclick: () => toggleConsoleLog(log.id)
                            },
                              span({ class: 'console-expand-icon' }, log.expanded ? '▼' : '▶'),
                              span({ class: 'console-log-type' }, log.type.toUpperCase()),
                              span({ class: 'console-log-time' }, new Date(log.timestamp).toLocaleTimeString())
                            ),
                            log.expanded ? div({ class: 'console-log-content' },
                              ...log.data.map((item, index) => {
                                const itemId = `${log.id}-item-${index}`
                                const isObject = typeof item === 'object' && item !== null

                                if (isObject) {
                                  // Render as tree view
                                  return div({ class: 'tree-view', style: 'padding: 0.25rem; background: transparent;' },
                                    ...renderTreeValue(item, itemId, expanded, 0, toggleConsoleObjectExpand)
                                  )
                                }

                                // Simple value - render inline
                                return div({ class: 'tree-line', style: 'padding: 0.25rem;' },
                                  renderInlineValue(item)
                                )
                              })
                            ) : null
                          )
                        )
                      )
                    )
                  )
                )
              : null
          )
        ) : null)
      )
    ) : div({ class: 'main-content empty' },
      div({ class: 'empty-state' }, 'Connect to a server to get started')
    )),

    // Context Menu
    reactive(showContextMenu, (show) => show ? reactive(contextMenuX, (x) => reactive(contextMenuY, (y) => div({
      class: 'context-menu',
      style: {
        position: 'fixed',
        left: `${x}px`,
        top: `${y}px`
      },
      onclick: (e: Event) => e.stopPropagation()
    },
      reactive(client, (c) => button({
        class: 'context-menu-item',
        disabled: !c,
        onclick: handleExecuteFromMenu
      },
        PlayIcon(14),
        span('Execute')
      )),
      reactive(client, (c) => button({
        class: 'context-menu-item',
        disabled: !c,
        onclick: () => {
          closeContextMenu()
          saveToDatabase()
        }
      }, span('Save to Database'))),
      div({ class: 'context-menu-separator' }),
      button({
        class: 'context-menu-item',
        onclick: () => {
          closeContextMenu()
          if (editorInstance) {
            editorInstance.trigger('keyboard', 'editor.action.clipboardCutAction', null)
          }
        }
      }, span('Cut')),
      button({
        class: 'context-menu-item',
        onclick: () => {
          closeContextMenu()
          if (editorInstance) {
            editorInstance.trigger('keyboard', 'editor.action.clipboardCopyAction', null)
          }
        }
      }, span('Copy')),
      button({
        class: 'context-menu-item',
        onclick: () => {
          closeContextMenu()
          if (editorInstance) {
            editorInstance.trigger('keyboard', 'editor.action.clipboardPasteAction', null)
          }
        }
      }, span('Paste')),
      div({ class: 'context-menu-separator' }),
      button({
        class: 'context-menu-item',
        onclick: () => {
          closeContextMenu()
          if (editorInstance) {
            editorInstance.trigger('keyboard', 'actions.find', null)
          }
        }
      }, span('Find')),
      button({
        class: 'context-menu-item',
        onclick: () => {
          closeContextMenu()
          if (editorInstance) {
            editorInstance.trigger('keyboard', 'editor.action.startFindReplaceAction', null)
          }
        }
      }, span('Replace')),
      div({ class: 'context-menu-separator' }),
      button({
        class: 'context-menu-item',
        onclick: () => {
          closeContextMenu()
          if (editorInstance) {
            editorInstance.trigger('keyboard', 'editor.action.formatDocument', null)
          }
        }
      }, span('Format Document'))
    ))) : null)
  )
}

export default App
