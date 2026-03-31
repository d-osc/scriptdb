import { div } from 'elit/el'
import { createState, reactive } from 'elit/state'
import type * as Monaco from 'monaco-editor'
import BrowserClient from '@scriptdb/browser-client'
import type { DatabaseItem, EditorTab, OutputItem } from './types'

// Import components
import { renderConnectionModal } from './connection'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { EditorContainer } from './components/EditorContainer'
import { OutputPanel } from './components/OutputPanel'
import { ContextMenu } from './components/ContextMenu'
import { Dialog } from './components/Dialog'
import { InputDialog } from './components/InputDialog'

// Import extracted modules
import type { ConsoleLog } from './console'
import {
  createDatabase as createDb,
  deleteDatabase as deleteDb,
  renameDatabase as renameDb
} from './database'
import {
  createNewTab as createNewTabFn,
  createTabForDatabase,
  closeTab as closeTabFn,
  switchTab as switchTabFn,
  renameTab as renameTabFn,
  reopenClosedTab as reopenClosedTabFn,
  canCloseTab
} from './tabs'
import { showPrompt } from './utils'
import {
  addConsoleLog as addConsoleLogModule,
  toggleConsoleLog as toggleConsoleLogModule,
  clearConsoleLogs as clearConsoleLogsModule,
  toggleConsoleObjectExpand as toggleConsoleObjectExpandModule,
  toggleOutputObjectExpand as toggleOutputObjectExpandModule,
  toggleOutputPanel as toggleOutputPanelModule,
  handleResizeMouseDown as handleResizeMouseDownModule
} from './console'
import {
  openContextMenu as openContextMenuModule,
  closeContextMenu as closeContextMenuModule,
  handleExecuteFromMenu as handleExecuteFromMenuModule,
  handleCut as handleCutModule,
  handleCopy as handleCopyModule,
  handlePaste as handlePasteModule,
  handleFind as handleFindModule,
  handleReplace as handleReplaceModule,
  handleFormatDocument as handleFormatDocumentModule
} from './contextMenu'
import {
  type WorkspaceDependency,
  RUNTIME_TYPE_DEFINITIONS,
  RUNTIME_TYPES_URI,
  WORKSPACE_PACKAGES_TYPES_URI,
  buildWorkspacePackageTypeDefinitions,
  upsertVirtualModel,
  extractExports,
  generateTypeDefinition
} from './monacoTypes'

// Use global monaco from CDN
declare const monaco: typeof Monaco

function App() {
  // Connection Config States
  const uri = createState('scriptdb://localhost:1234/')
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

  // Dialog States
  const showDialog = createState(false)
  const dialogTitle = createState('')
  const dialogMessage = createState('')
  const dialogType = createState<'error' | 'warning' | 'info' | 'success'>('info')
  const dialogConfirmText = createState('OK')
  const dialogShowCancel = createState(false)
  const dialogOnConfirm = createState<(() => void | Promise<void>) | null>(null)
  const dialogOnCancel = createState<(() => void) | null>(null)

  // Input Dialog States
  const showInputDialog = createState(false)
  const inputDialogTitle = createState('')
  const inputDialogMessage = createState('')
  const inputDialogValue = createState('')
  const inputDialogPlaceholder = createState('')
  const inputDialogType = createState<'error' | 'warning' | 'info' | 'success'>('info')
  const inputDialogConfirmText = createState('OK')
  const inputDialogShowCancel = createState(false)
  const inputDialogOnConfirm = createState<((value: string) => void | Promise<void>) | null>(null)
  const inputDialogOnCancel = createState<(() => void) | null>(null)

  // Output Panel States
  const showOutputPanel = createState(true)
  const activeOutputTab = createState<'output' | 'console'>('output')
  const outputPanelHeight = createState(200)
  const isResizing = createState(false)

  // Console States
  const consoleLogs = createState<ConsoleLog[]>([])

  // Recently Closed Tabs
  const recentlyClosedTabs = createState<EditorTab[]>([])

  // Editor State
  const tabs = createState<EditorTab[]>([
    {
      id: 'default',
      label: 'untitled-1.ts',
      content: '// Write your script here\n',
      isDirty: false,
      modelUri: 'inmemory:///tabs/default/untitled-1.ts'
    }
  ])
  const activeTabId = createState('default')
  const draggedTabId = createState<string | null>(null)

  // Context Menu
  const showContextMenu = createState(false)
  const contextMenuX = createState(0)
  const contextMenuY = createState(0)

  // Track expanded state for objects/arrays in console
  const expandedObjects = createState<Record<string, boolean>>({})

  // Store output as array with expanded state
  const outputItems = createState<OutputItem[]>([])

  const databaseTypeLibs = new Map<string, Monaco.IDisposable>()
  const databaseModuleUris = new Map<string, string>()
  let runtimeGlobalsLib: Monaco.IDisposable | null = null
  let workspacePackageTypeLib: Monaco.IDisposable | null = null
  let suppressEditorDirtyTracking = 0

  const ensureRuntimeTypeDefinitions = () => {
    if (!monaco || runtimeGlobalsLib) return

    runtimeGlobalsLib = monaco.languages.typescript.typescriptDefaults.addExtraLib(
      RUNTIME_TYPE_DEFINITIONS,
      RUNTIME_TYPES_URI
    )
  }

  const resetWorkspacePackageTypeDefinitions = () => {
    workspacePackageTypeLib?.dispose()
    workspacePackageTypeLib = null
  }

  const updateWorkspacePackageTypeDefinitions = async (clientInstance: BrowserClient) => {
    if (!monaco) return

    try {
      const info = await clientInstance.getInfo()
      const dependencies = Array.isArray(info?.workspace?.dependencies)
        ? info.workspace.dependencies as WorkspaceDependency[]
        : []

      resetWorkspacePackageTypeDefinitions()

      if (dependencies.length === 0) {
        return
      }

      workspacePackageTypeLib = monaco.languages.typescript.typescriptDefaults.addExtraLib(
        buildWorkspacePackageTypeDefinitions(dependencies),
        WORKSPACE_PACKAGES_TYPES_URI
      )
    } catch (error) {
      console.error('Failed to load workspace package types:', error)
      resetWorkspacePackageTypeDefinitions()
    }
  }

  const withSuppressedDirtyTracking = (callback: () => void) => {
    suppressEditorDirtyTracking += 1
    try {
      callback()
    } finally {
      suppressEditorDirtyTracking -= 1
    }
  }

  const createTabModelUri = (tab: Pick<EditorTab, 'id' | 'label'>) => {
    const safeLabel = (tab.label || 'script')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'script'

    const fileName = safeLabel.endsWith('.ts') ? safeLabel : `${safeLabel}.ts`
    return `inmemory:///tabs/${tab.id}/${fileName}`
  }

  const ensureTabModel = (tab: EditorTab, nextContent = tab.content) => {
    if (!monaco) return null

    const modelUri = tab.modelUri || createTabModelUri(tab)
    if (tab.modelUri !== modelUri) {
      tab.modelUri = modelUri
    }

    const uri = monaco.Uri.parse(modelUri)
    let model = monaco.editor.getModel(uri)

    if (!model) {
      model = monaco.editor.createModel(nextContent, 'typescript', uri)
    } else if (typeof nextContent === 'string' && model.getValue() !== nextContent) {
      withSuppressedDirtyTracking(() => {
        model!.setValue(nextContent)
      })
    }

    return model
  }

  const openTabInEditor = (tab: EditorTab, nextContent = tab.content) => {
    if (!editorInstance) return

    const model = ensureTabModel(tab, nextContent)
    if (model && editorInstance.getModel() !== model) {
      editorInstance.setModel(model)
    }
  }

  const disposeTabModel = (tab: EditorTab) => {
    if (!monaco || !tab.modelUri) return

    const model = monaco.editor.getModel(monaco.Uri.parse(tab.modelUri))
    model?.dispose()
  }

  const disposeDatabaseTypeResources = (dbName: string) => {
    databaseTypeLibs.get(dbName)?.dispose()
    databaseTypeLibs.delete(dbName)

    const modelUri = databaseModuleUris.get(dbName)
    if (modelUri && monaco) {
      monaco.editor.getModel(monaco.Uri.parse(modelUri))?.dispose()
    }
    databaseModuleUris.delete(dbName)
  }

  // ===== CONNECTION FUNCTIONS =====
  const connect = async () => {
    try {
      connecting.value = true
      output.value = 'Connecting...'

      // Parse URI: scriptdb://localhost:1234/
      const parsed = new URL(uri.value)
      const hostname = parsed.hostname || 'localhost'
      const portNum = Number.parseInt(parsed.port, 10) || 1234

      // Validate hostname before connecting
      if (!hostname || hostname === '') {
        output.value = 'Invalid connection: hostname is empty'
        connecting.value = false
        return
      }

      const newClient = new BrowserClient({
        host: hostname,
        port: portNum,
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
      await updateWorkspacePackageTypeDefinitions(newClient)
    } catch (error: any) {
      output.value = `Connection failed: ${error.message}`
      dialogTitle.value = 'Connection Failed'
      dialogMessage.value = error.message
      dialogType.value = 'error'
      dialogConfirmText.value = 'OK'
      dialogShowCancel.value = false
      dialogOnConfirm.value = null
      showDialog.value = true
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
        resetWorkspacePackageTypeDefinitions()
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
        // Update Monaco type definitions for all databases
        await updateDatabaseTypeDefinitions(clientInstance, result.databases)
      } else {
        databases.value = []
      }
    } catch (error: any) {
      output.value = `Failed to load databases: ${error.message}`
    }
  }

  // ===== UPDATE MONACO TYPE DEFINITIONS FOR DATABASES =====
  const updateDatabaseTypeDefinitions = async (clientInstance: BrowserClient, dbList: { name: string }[]) => {
    if (!monaco) return

    const activeDatabaseNames = new Set(dbList.map(db => db.name))
    for (const dbName of new Set([...databaseTypeLibs.keys(), ...databaseModuleUris.keys()])) {
      if (!activeDatabaseNames.has(dbName)) {
        disposeDatabaseTypeResources(dbName)
      }
    }

    for (const db of dbList) {
      try {
        const result = await clientInstance.getDatabase(db.name)
        const content = typeof result?.content === 'string' ? result.content : ''

        // Create virtual file for the database module at @db/{dbname}
        const dbUri = monaco.Uri.parse(`file:///@db/${db.name}.ts`)
        databaseModuleUris.set(db.name, dbUri.toString())
        upsertVirtualModel(monaco, dbUri, content)

        // Extract exports and add type definitions
        const extractedExports = extractExports(content)
        const typeDef = generateTypeDefinition(db.name, extractedExports)

        // Add type definition as extra lib
        const libUri = `file:///@db/${db.name}.d.ts`
        databaseTypeLibs.get(db.name)?.dispose()
        databaseTypeLibs.set(
          db.name,
          monaco.languages.typescript.typescriptDefaults.addExtraLib(typeDef, libUri)
        )
      } catch (error) {
        console.error(`Failed to generate types for ${db.name}:`, error)
      }
    }
  }

  // ===== DATABASE FUNCTIONS =====
  // Create dialog callbacks for database functions
  const dialogCallbacks = {
    showConfirm: (params: {
      title: string
      message: string
      onConfirm: () => void
      onCancel?: () => void
    }) => {
      dialogTitle.value = params.title
      dialogMessage.value = params.message
      dialogType.value = 'warning'
      dialogConfirmText.value = 'Continue'
      dialogShowCancel.value = true
      dialogOnConfirm.value = params.onConfirm
      dialogOnCancel.value = params.onCancel || (() => {})
      showDialog.value = true
    },
    showInput: (params: {
      title: string
      message: string
      value: string
      placeholder?: string
      onConfirm: (value: string) => void
      onCancel?: () => void
    }) => {
      inputDialogTitle.value = params.title
      inputDialogMessage.value = params.message
      inputDialogValue.value = params.value
      inputDialogPlaceholder.value = params.placeholder || ''
      inputDialogType.value = 'info'
      inputDialogConfirmText.value = 'OK'
      inputDialogShowCancel.value = true
      inputDialogOnConfirm.value = params.onConfirm
      inputDialogOnCancel.value = params.onCancel || (() => {})
      showInputDialog.value = true
    }
  }

  const createDatabase = async () => {
    if (!client.value) return
    await createDb(client.value, databases, output, async (c) => loadDatabases(c), dialogCallbacks)
  }

  const deleteDatabase = async (name: string) => {
    if (!client.value) return
    await deleteDb(client.value, name, databases, selectedDb, output, async (c) => loadDatabases(c), dialogCallbacks)
  }

  const renameDatabase = async (oldName: string) => {
    if (!client.value) return
    await renameDb(client.value, oldName, databases, selectedDb, output, tabs, async (c) => loadDatabases(c), dialogCallbacks)
  }

  // ===== TAB FUNCTIONS =====
  const createNewTab = () => {
    createNewTabFn(tabs, selectedDb, activeTabId, openTabInEditor)
  }

  const closeTab = (tabId: string, e?: Event) => {
    if (e) e.stopPropagation()

    // Check if tab can be closed without confirmation
    if (canCloseTab(tabId, tabs)) {
      closeTabFn(tabId, tabs, activeTabId, recentlyClosedTabs, openTabInEditor, disposeTabModel)
      return
    }

    // Tab has unsaved changes, show confirmation dialog
    const tab = tabs.value.find(t => t.id === tabId)
    if (!tab) return

    dialogTitle.value = 'Close Tab?'
    dialogMessage.value = `"${tab.label}" has unsaved changes. Close anyway?`
    dialogType.value = 'warning'
    dialogConfirmText.value = 'Close'
    dialogShowCancel.value = true
    dialogOnConfirm.value = () => {
      closeTabFn(tabId, tabs, activeTabId, recentlyClosedTabs, openTabInEditor, disposeTabModel)
    }
    dialogOnCancel.value = () => {
      // Do nothing, just close dialog
    }
    showDialog.value = true
  }

  const switchTab = (tabId: string) => {
    switchTabFn(tabId, tabs, activeTabId, selectedDb, openTabInEditor)
  }

  const renameTab = async (tabId: string) => {
    await renameTabFn(tabId, tabs, selectedDb, client.value, output, async (c) => loadDatabases(c), dialogCallbacks)
  }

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

    if (typeof draggedId !== 'string') {
      draggedTabId.value = null
      return
    }

    const draggedIndex = tabs.value.findIndex(t => t.id === draggedId)
    const targetIndex = tabs.value.findIndex(t => t.id === targetTabId)

    if (draggedIndex === -1 || targetIndex === -1) return

    const newTabs = [...tabs.value]
    const [draggedTab] = newTabs.splice(draggedIndex, 1)
    newTabs.splice(targetIndex, 0, draggedTab)

    tabs.value = newTabs
    draggedTabId.value = null
  }

  const handleDragEnd = () => {
    draggedTabId.value = null
  }

  const reopenClosedTab = (index: number) => {
    reopenClosedTabFn(index, recentlyClosedTabs, tabs, switchTab)
  }

  // ===== EXECUTION FUNCTIONS =====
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

      outputItems.value = [{
        id: 'output-main',
        data: result,
        expanded: {}
      }]

      if (result && result.logs && Array.isArray(result.logs)) {
        result.logs.forEach((log: any) => {
          if (log && typeof log === 'object' && log.type) {
            const logType = log.type === 'log' ? 'log' :
                           log.type === 'warn' ? 'warn' :
                           log.type === 'error' ? 'error' :
                           log.type === 'info' ? 'info' : 'log'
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

    const handleDbName = async (dbName: string) => {
      if (!dbName) return

      try {
        output.value = 'Saving...'

        await c.saveDatabase(dbName, codeValue)

        output.value = `Saved to database as "${dbName}"`

        activeTab.label = dbName
        activeTab.database = dbName
        activeTab.isDirty = false
        selectedDb.value = dbName
        tabs.value = [...tabs.value]

        await loadDatabases(c)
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

  // ===== CONSOLE FUNCTIONS =====
  const addConsoleLog = (type: 'log' | 'warn' | 'error' | 'info', data: any[]) => {
    addConsoleLogModule(consoleLogs, type, data)
  }

  const toggleConsoleLog = (logId: string) => {
    toggleConsoleLogModule(logId, consoleLogs)
  }

  const clearConsoleLogs = () => {
    clearConsoleLogsModule(consoleLogs)
  }

  const toggleConsoleObjectExpand = (objectId: string, e?: MouseEvent) => {
    toggleConsoleObjectExpandModule(objectId, expandedObjects, consoleLogs, e)
  }

  const toggleOutputObjectExpand = (objectId: string, e?: MouseEvent) => {
    toggleOutputObjectExpandModule(objectId, outputItems, e)
  }

  const toggleOutputPanel = () => {
    toggleOutputPanelModule(showOutputPanel)
  }

  // ===== RESIZE FUNCTION =====
  const resizeState = {
    startY: 0,
    startHeight: 0,
    outputPanelElement: null as HTMLElement | null,
    mouseMoveHandler: null as ((e: MouseEvent) => void) | null,
    mouseUpHandler: null as (() => void) | null,
    isResizing,
    outputPanelHeight
  }

  const handleResizeMouseDown = (e: MouseEvent) => {
    handleResizeMouseDownModule(resizeState, e)
  }

  // ===== CONTEXT MENU FUNCTIONS =====
  const contextMenuState = {
    show: showContextMenu,
    x: contextMenuX,
    y: contextMenuY
  }

  const handleContextMenu = (e: MouseEvent) => {
    openContextMenuModule(contextMenuState, e)
  }

  const closeContextMenu = () => {
    closeContextMenuModule(contextMenuState)
  }

  const handleExecuteFromMenu = () => {
    handleExecuteFromMenuModule(contextMenuState, executeCode)
  }

  const handleCut = () => {
    handleCutModule(contextMenuState, editorInstance)
  }

  const handleCopy = () => {
    handleCopyModule(contextMenuState, editorInstance)
  }

  const handlePaste = () => {
    handlePasteModule(contextMenuState, editorInstance)
  }

  const handleFind = () => {
    handleFindModule(contextMenuState, editorInstance)
  }

  const handleReplace = () => {
    handleReplaceModule(contextMenuState, editorInstance)
  }

  const handleFormatDocument = () => {
    handleFormatDocumentModule(contextMenuState, editorInstance)
  }

  const handleSaveToDatabase = () => {
    closeContextMenuModule(contextMenuState)
    saveToDatabase()
  }

  // ===== KEYBOARD SHORTCUTS =====
  const handleKeyboard = (e: KeyboardEvent) => {
    if (e.ctrlKey && e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      const currentIndex = tabs.value.findIndex(t => t.id === activeTabId.value)
      const nextIndex = (currentIndex + 1) % tabs.value.length
      switchTab(tabs.value[nextIndex].id)
    }
    else if (e.ctrlKey && e.shiftKey && e.key === 'Tab') {
      e.preventDefault()
      const currentIndex = tabs.value.findIndex(t => t.id === activeTabId.value)
      const prevIndex = currentIndex === 0 ? tabs.value.length - 1 : currentIndex - 1
      switchTab(tabs.value[prevIndex].id)
    }
    else if (e.ctrlKey && e.key === 'w') {
      e.preventDefault()
      closeTab(activeTabId.value)
    }
    else if (e.ctrlKey && e.key === 't') {
      e.preventDefault()
      createNewTab()
    }
    else if (e.ctrlKey && e.key === 's') {
      e.preventDefault()
      saveToDatabase()
    }
    else if (e.ctrlKey && e.key === '`') {
      e.preventDefault()
      toggleOutputPanel()
    }
  }

  // ===== LOAD DATABASE IN NEW TAB =====
  const loadDatabaseInNewTab = async (dbName: string) => {
    try {
      const c = client.value
      if (!c) {
        output.value = 'Please connect to server first'
        return
      }

      await createTabForDatabase(tabs, selectedDb, activeTabId, c, dbName, openTabInEditor)
    } catch (error) {
      console.error('Error loading database in new tab:', error)
    }
  }

  // ===== INIT EDITOR =====
  const initEditor = (container: HTMLElement) => {
    if (editorInstance) return // Already initialized

    if (!monaco) return

    ensureRuntimeTypeDefinitions()

    monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.ES2020,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.ESNext,
      noEmit: true,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      jsx: monaco.languages.typescript.JsxEmit.React,
      allowJs: true,
      typeRoots: ['node_modules/@types'],
      baseUrl: '/',
      noUnusedLocals: false,
      noUnusedParameters: false
    })

    if (client.value) {
      void updateWorkspacePackageTypeDefinitions(client.value)
    }

    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      diagnosticCodesToIgnore: [
        2792,
        6133
      ]
    })

    const activeTab = tabs.value.find(t => t.id === activeTabId.value)
    const initialModel = activeTab ? ensureTabModel(activeTab) : null

    const newEditor = monaco.editor.create(container, {
      model: initialModel,
      theme: 'vs-dark',
      minimap: { enabled: true },
      fontSize: 14,
      lineNumbers: 'on',
      automaticLayout: true,
      contextmenu: false
    })

    // Save content to tab on change
    newEditor.onDidChangeModelContent(() => {
      if (suppressEditorDirtyTracking > 0) {
        return
      }

      const activeModelUri = newEditor.getModel()?.uri.toString()
      const currentTab = tabs.value.find(t => t.modelUri === activeModelUri) || tabs.value.find(t => t.id === activeTabId.value)
      if (currentTab) {
        const content = newEditor.getValue()
        // Create new tabs array with updated content
        tabs.value = tabs.value.map(t =>
          t.id === currentTab.id
            ? { ...t, content, isDirty: true }
            : t
        )
      }
    })

    newEditor.onContextMenu((event) => {
      handleContextMenu(event.event.browserEvent as MouseEvent)
    })

    // Store editor instance
    editorInstance = newEditor
  }

  // Keep legacy editorInstance for backward compatibility
  let editorInstance: Monaco.editor.IStandaloneCodeEditor | null = null

  // ===== EVENT LISTENERS =====
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeyboard)
    window.addEventListener('click', closeContextMenu)
  }

  // ===== MAIN APP RENDER =====
  return div({ class: 'app' },
    // Connection Modal
    renderConnectionModal({
      showModal,
      uri,
      username,
      password,
      anonymous,
      connecting,
      onConnect: connect
    }),

    // Header
    Header({
      connected,
      uri,
      onDisconnect: disconnect
    }),

    // Main Content
    reactive(connected, (conn) => conn ? div({ class: 'main-content' },
      // Sidebar
      Sidebar({
        databases,
        selectedDb,
        onCreateDatabase: createDatabase,
        onRenameDatabase: renameDatabase,
        onDeleteDatabase: deleteDatabase,
        onLoadDatabase: loadDatabaseInNewTab
      }),

      // Editor Container
      EditorContainer({
        tabs,
        activeTabId,
        client,
        recentlyClosedTabs,
        showOutputPanel,
        onInitEditor: initEditor,
        onCloseTab: closeTab,
        onSwitchTab: switchTab,
        onRenameTab: (tabId) => renameTab(tabId),
        onExecuteCode: executeCode,
        onDragStart: handleDragStart,
        onDragOver: handleDragOver,
        onDrop: handleDrop,
        onDragEnd: handleDragEnd,
        onReopenClosedTab: reopenClosedTab,
        onToggleOutputPanel: toggleOutputPanel,
        onCreateTab: createNewTab
      }),

      // Output Panel
      OutputPanel({
        showOutputPanel,
        outputPanelHeight,
        activeOutputTab,
        outputItems,
        consoleLogs,
        expandedObjects,
        onResizeMouseDown: handleResizeMouseDown,
        onToggleOutputPanel: toggleOutputPanel,
        onClearConsoleLogs: clearConsoleLogs,
        onToggleConsoleLog: toggleConsoleLog,
        onToggleConsoleObjectExpand: toggleConsoleObjectExpand,
        onToggleOutputObjectExpand: toggleOutputObjectExpand
      })
    ) : div({ class: 'main-content empty' },
      div({ class: 'empty-state' }, 'Connect to a server to get started')
    )),

    // Context Menu
    ContextMenu({
      showContextMenu,
      contextMenuX,
      contextMenuY,
      client,
      onExecuteFromMenu: handleExecuteFromMenu,
      onSaveToDatabase: handleSaveToDatabase,
      onCut: handleCut,
      onCopy: handleCopy,
      onPaste: handlePaste,
      onFind: handleFind,
      onReplace: handleReplace,
      onFormatDocument: handleFormatDocument
    }),

    // Dialog
    Dialog({
      show: showDialog,
      title: dialogTitle,
      message: dialogMessage,
      type: dialogType,
      onConfirm: dialogOnConfirm,
      confirmText: dialogConfirmText,
      showCancel: dialogShowCancel,
      onCancel: dialogOnCancel
    }),

    // Input Dialog
    InputDialog({
      show: showInputDialog,
      title: inputDialogTitle,
      message: inputDialogMessage,
      type: inputDialogType,
      value: inputDialogValue,
      placeholder: inputDialogPlaceholder,
      onConfirm: inputDialogOnConfirm,
      confirmText: inputDialogConfirmText,
      showCancel: inputDialogShowCancel,
      onCancel: inputDialogOnCancel
    })
  )
}

export default App
