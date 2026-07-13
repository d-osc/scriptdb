import { div } from '@elitjs/el'
import { createState, reactive } from '@elitjs/state'
import BrowserClient from '@scriptdb/browser-client'
import type { ApiDefinition, ApiItem, DatabaseItem, EditorTab, MiddlewareDefinition, MiddlewareItem, OutputItem } from './types'

// Import components
import { renderConnectionModal } from './connection'
import {
  connectToServer,
  disconnectFromServer,
  refreshDatabases as refreshDatabasesAction
} from './connectionActions'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { EditorContainer } from './components/EditorContainer'
import { OutputPanel } from './components/OutputPanel'
import { ContextMenu } from './components/ContextMenu'
import { Dialog } from './components/Dialog'
import { InputDialog } from './components/InputDialog'
import { ActivityBar } from './components/ActivityBar'
import type { ViewId } from './components/ActivityBar'
import { HomePage } from './components/HomePage'
import { ServicePage } from './components/ServicePage'
import { MiddlewarePage } from './components/MiddlewarePage'
import { SettingsPage } from './components/SettingsPage'
import { createDialogCallbacks, openDialog } from './dialog'
import { createMonacoManager } from './monacoManager'
import { createDatabaseController, createTabController } from './workspaceControllers'
import { createApiController } from './apiControllers'
import { createMiddlewareController } from './middlewareControllers'
import { loadApis as loadApisAction, loadApiDefinition } from './api'
import { sanitizeApiName } from './api'
import { loadMiddleware as loadMiddlewareAction, loadMiddlewareDefinition, sanitizeMiddlewareName } from './middleware'
import { confirmSanitizedName, showPrompt } from './utils'

// Import extracted modules
import type { ConsoleLog } from './console'
import {
  executeActiveTab,
  promptSaveActiveTab,
  openDatabaseInEditorTab,
  handleEditorKeyboardShortcuts
} from './editorActions'
import {
  createConsoleController
} from './console'
import {
  createContextMenuController,
  openContextMenu as openContextMenuModule,
} from './contextMenu'

function App() {
  // Connection Config States
  const uri = createState('scriptdb://localhost:9243/')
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

  // API Management States
  const apis = createState<ApiItem[]>([])
  const selectedApi = createState('')
  const activeApiDefinition = createState<ApiDefinition | null>(null)

  // Middleware Management States
  const middleware = createState<MiddlewareItem[]>([])
  const selectedMiddleware = createState('')
  const activeMiddlewareDefinition = createState<MiddlewareDefinition | null>(null)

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

  const dialogState = {
    show: showDialog,
    title: dialogTitle,
    message: dialogMessage,
    type: dialogType,
    confirmText: dialogConfirmText,
    showCancel: dialogShowCancel,
    onConfirm: dialogOnConfirm,
    onCancel: dialogOnCancel
  }

  const inputDialogState = {
    show: showInputDialog,
    title: inputDialogTitle,
    message: inputDialogMessage,
    value: inputDialogValue,
    placeholder: inputDialogPlaceholder,
    type: inputDialogType,
    confirmText: inputDialogConfirmText,
    showCancel: inputDialogShowCancel,
    onConfirm: inputDialogOnConfirm,
    onCancel: inputDialogOnCancel
  }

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
  const contextMenuState = {
    show: showContextMenu,
    x: contextMenuX,
    y: contextMenuY
  }

  // Track expanded state for objects/arrays in console
  const expandedObjects = createState<Record<string, boolean>>({})

  // Activity Bar States
  const themeMode = createState<'dark' | 'light'>(
    (typeof localStorage !== 'undefined' &&
      (localStorage.getItem('scriptdb-theme') as 'dark' | 'light')) || 'dark'
  )
  const activeView = createState<ViewId>('home')

  // Store output as array with expanded state
  const outputItems = createState<OutputItem[]>([])
  const monacoManager = createMonacoManager({
    onContextMenu: (event) => {
      openContextMenuModule(contextMenuState, event)
    },
    onModelContentChange: ({ modelUri, content }) => {
      const currentTab = tabs.value.find(t => t.modelUri === modelUri) || tabs.value.find(t => t.id === activeTabId.value)
      if (currentTab) {
        tabs.value = tabs.value.map(t =>
          t.id === currentTab.id
            ? { ...t, content, isDirty: true }
            : t
        )
      }
    }
  })
  const openTabInEditor = monacoManager.openTabInEditor
  const disposeTabModel = monacoManager.disposeTabModel
  const {
    addConsoleLog,
    toggleConsoleLog,
    clearConsoleLogs,
    toggleConsoleObjectExpand,
    toggleOutputObjectExpand,
    toggleOutputPanel,
    handleResizeMouseDown
  } = createConsoleController({
    consoleLogs,
    expandedObjects,
    outputItems,
    showOutputPanel,
    isResizing,
    outputPanelHeight
  })

  // ===== CONNECTION FUNCTIONS =====
  const connect = async () => {
    await connectToServer({
      uri,
      username,
      password,
      anonymous,
      client,
      connected,
      showModal,
      output,
      connecting,
      openConnectionError: (message) => {
        openDialog(dialogState, {
        title: 'Connection Failed',
        message,
        type: 'error'
        })
      },
      refreshDatabases: loadDatabases,
      refreshWorkspaceTypes: monacoManager.updateWorkspacePackageTypeDefinitions,
      refreshApis: loadApisList,
      refreshMiddleware: loadMiddlewareList
    })
  }

  const disconnect = async () => {
    await disconnectFromServer({
      client,
      connected,
      databases,
      selectedDb,
      output,
      showModal,
      resetWorkspaceTypes: monacoManager.resetWorkspacePackageTypeDefinitions
    })
    apis.value = []
    selectedApi.value = ''
    activeApiDefinition.value = null
    middleware.value = []
    selectedMiddleware.value = ''
    activeMiddlewareDefinition.value = null
  }

  const loadDatabases = async (clientInstance: BrowserClient) => {
    await refreshDatabasesAction({
      client: clientInstance,
      databases,
      output,
      refreshDatabaseTypes: monacoManager.updateDatabaseTypeDefinitions
    })
  }

  const loadApisList = async (clientInstance: BrowserClient) => {
    await loadApisAction(clientInstance, apis)
  }

  const loadMiddlewareList = async (clientInstance: BrowserClient) => {
    await loadMiddlewareAction(clientInstance, middleware)
  }

  // ===== DATABASE FUNCTIONS =====
  const dialogCallbacks = createDialogCallbacks(dialogState, inputDialogState)
  const { createDatabase, deleteDatabase, renameDatabase } = createDatabaseController({
    client,
    databases,
    selectedDb,
    output,
    tabs,
    loadDatabases,
    dialogCallbacks
  })

  // ===== API FUNCTIONS =====
  const apiController = createApiController({
    client,
    apis,
    selectedApi,
    activeDefinition: activeApiDefinition,
    output,
    dialogCallbacks
  })

  const selectApi = async (name: string) => {
    selectedApi.value = name
    await apiController.loadActiveDefinition()
  }

  const renameApi = async (oldName: string) => {
    const handleNewName = (newNameRaw: string) => {
      if (!newNameRaw) return
      const newName = newNameRaw.trim()
      if (!newName || newName === oldName) return
      const sanitized = sanitizeApiName(newName)

      const doRename = async () => {
        const clientInstance = client.value
        if (!clientInstance) return
        try {
          const current = await loadApiDefinition(clientInstance, oldName).catch(() => null)
          if (!current) {
            output.value = `Failed to rename: API "${oldName}" not found`
            return
          }
          const renamed: ApiDefinition = { ...current, name: sanitized }
          await apiController.saveActiveApi(renamed)
          await apiController.deleteApi(oldName)
          selectedApi.value = sanitized
          await apiController.loadActiveDefinition()
        } catch (error: any) {
          output.value = `Failed to rename API: ${error.message}`
        }
      }

      if (sanitized === newName) {
        void doRename()
        return
      }
      confirmSanitizedName(newName, sanitized, () => { void doRename() }, undefined, dialogCallbacks)
    }

    showPrompt(`Rename API "${oldName}" to:`, oldName, handleNewName, dialogCallbacks)
  }

  // ===== MIDDLEWARE FUNCTIONS =====
  const middlewareController = createMiddlewareController({
    client,
    middleware,
    selectedMiddleware,
    activeDefinition: activeMiddlewareDefinition,
    output,
    dialogCallbacks
  })

  const selectMiddleware = async (name: string) => {
    selectedMiddleware.value = name
    await middlewareController.loadActiveDefinition()
  }

  const renameMiddleware = async (oldName: string) => {
    const handleNewName = (newNameRaw: string) => {
      if (!newNameRaw) return
      const newName = newNameRaw.trim()
      if (!newName || newName === oldName) return
      const sanitized = sanitizeMiddlewareName(newName)

      const doRename = async () => {
        const clientInstance = client.value
        if (!clientInstance) return
        try {
          const current = await loadMiddlewareDefinition(clientInstance, oldName).catch(() => null)
          if (!current) {
            output.value = `Failed to rename: middleware "${oldName}" not found`
            return
          }
          const renamed: MiddlewareDefinition = { ...current, name: sanitized }
          await middlewareController.saveActiveMiddleware(renamed)
          await middlewareController.deleteMiddleware(oldName)
          selectedMiddleware.value = sanitized
          await middlewareController.loadActiveDefinition()
        } catch (error: any) {
          output.value = `Failed to rename middleware: ${error.message}`
        }
      }

      if (sanitized === newName) {
        void doRename()
        return
      }
      confirmSanitizedName(newName, sanitized, () => { void doRename() }, undefined, dialogCallbacks)
    }

    showPrompt(`Rename middleware "${oldName}" to:`, oldName, handleNewName, dialogCallbacks)
  }
  const {
    createNewTab,
    closeTab,
    switchTab,
    renameTab,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    reopenClosedTab
  } = createTabController({
    tabs,
    selectedDb,
    activeTabId,
    recentlyClosedTabs,
    draggedTabId,
    client,
    output,
    loadDatabases,
    dialogCallbacks,
    openTabInEditor,
    disposeTabModel,
    openDialog: (options) => {
      openDialog(dialogState, options)
    }
  })

  // ===== EXECUTION FUNCTIONS =====
  const executeCode = async () => {
    await executeActiveTab({
      client: client.value,
      tabs,
      activeTabId,
      selectedDb,
      output,
      outputItems,
      getCodeValue: monacoManager.getValue,
      addConsoleLog
    })
  }

  const saveToDatabase = async () => {
    await promptSaveActiveTab({
      client: client.value,
      tabs,
      activeTabId,
      selectedDb,
      output,
      getCodeValue: monacoManager.getValue,
      loadDatabases,
      dialogCallbacks
    })
  }

  const {
    closeContextMenu,
    handleExecuteFromMenu,
    handleCut,
    handleCopy,
    handlePaste,
    handleFind,
    handleReplace,
    handleFormatDocument,
    handleSaveToDatabase
  } = createContextMenuController({
    state: contextMenuState,
    getEditor: monacoManager.getEditor,
    executeCode: () => {
      void executeCode()
    },
    saveToDatabase
  })

  // ===== KEYBOARD SHORTCUTS =====
  const handleKeyboard = (e: KeyboardEvent) => {
    handleEditorKeyboardShortcuts(e, {
      tabs,
      activeTabId,
      switchTab,
      closeTab,
      createNewTab,
      saveToDatabase,
      toggleOutputPanel
    })
  }

  // ===== LOAD DATABASE IN NEW TAB =====
  const loadDatabaseInNewTab = async (dbName: string) => {
    await openDatabaseInEditorTab({
      client: client.value,
      output,
      tabs,
      selectedDb,
      activeTabId,
      databaseName: dbName,
      openTabInEditor
    })
  }

  // ===== INIT EDITOR =====
  const initEditor = (container: HTMLElement) => {
    const activeTab = tabs.value.find(t => t.id === activeTabId.value)
    monacoManager.initEditor(container, activeTab, client.value)
  }

  // ===== EVENT LISTENERS =====
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeyboard)
    window.addEventListener('click', closeContextMenu)
  }

  // ===== ACTIVITY BAR HANDLERS =====
  const toggleTheme = () => {
    themeMode.value = themeMode.value === 'dark' ? 'light' : 'dark'
  }

  const selectView = (view: ViewId) => {
    activeView.value = view
  }

  // Apply theme to document root + persist
  const applyTheme = (mode: 'dark' | 'light') => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', mode)
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('scriptdb-theme', mode)
    }
    monacoManager.setTheme(mode)
  }

  applyTheme(themeMode.value)
  themeMode.subscribe(applyTheme)

  // Toggle view visibility by swapping `hidden` class on `.view` elements.
  // We don't re-render the views (which would unmount the Monaco editor + output panel);
  // instead they all live in the DOM at once and we just hide the inactive ones.
  activeView.subscribe((view) => {
    if (typeof document === 'undefined') return
    document.querySelectorAll('.view').forEach((el) => {
      const elView = Array.from(el.classList).find(c => c.startsWith('view-') && c !== 'view-hidden')?.replace('view-', '')
      el.classList.toggle('hidden', elView !== view)
    })
  })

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

    // Main Content — render all 4 views once so editor/output don't unmount on view switch.
    // Visibility is toggled by swapping the `hidden` class on `.view` wrappers (see subscribe below).
    reactive(connected, (conn) => conn ? div({ class: 'main-content' },
      div({ class: `view view-home${activeView.value === 'home' ? '' : ' hidden'}` },
        HomePage({
          connected,
          uri,
          onConnect: () => { showModal.value = true }
        })
      ),
      div({ class: `view view-database${activeView.value === 'database' ? '' : ' hidden'}` },
        div({ class: 'database-workspace' },
          Sidebar({
            databases,
            selectedDb,
            onCreateDatabase: createDatabase,
            onRenameDatabase: renameDatabase,
            onDeleteDatabase: deleteDatabase,
            onLoadDatabase: loadDatabaseInNewTab
          }),
          div({ class: 'editor-column' },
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
          )
        )
      ),
      div({ class: `view view-service${activeView.value === 'service' ? '' : ' hidden'}` },
        ServicePage({
          apis,
          selectedApi,
          activeDefinition: activeApiDefinition,
          middleware,
          serverUri: uri,
          onSelectApi: selectApi,
          onCreateApi: apiController.createApi,
          onRenameApi: renameApi,
          onDeleteApi: apiController.deleteApi,
          onSaveApi: apiController.saveActiveApi,
          onMountInlineEditor: monacoManager.mountApiInlineEditor,
          onUnmountInlineEditor: monacoManager.unmountApiInlineEditor,
          onSetInlineContent: monacoManager.setApiInlineContent,
          onGetInlineValue: monacoManager.getApiInlineValue,
          onDisposeInlineModel: monacoManager.disposeApiModel,
          onMountSchemaEditor: monacoManager.mountApiSchemaEditor,
          onUnmountSchemaEditors: monacoManager.unmountApiSchemaEditors,
          onGetSchemaValue: monacoManager.getApiSchemaValue,
          onDisposeSchemaModels: monacoManager.disposeApiSchemaModels
        })
      ),
      div({ class: `view view-middleware${activeView.value === 'middleware' ? '' : ' hidden'}` },
        MiddlewarePage({
          middleware,
          selectedMiddleware,
          activeDefinition: activeMiddlewareDefinition,
          onSelectMiddleware: selectMiddleware,
          onCreateMiddleware: middlewareController.createMiddleware,
          onRenameMiddleware: renameMiddleware,
          onDeleteMiddleware: middlewareController.deleteMiddleware,
          onSaveMiddleware: middlewareController.saveActiveMiddleware,
          onMountInlineEditor: monacoManager.mountMiddlewareInlineEditor,
          onUnmountInlineEditor: monacoManager.unmountMiddlewareInlineEditor,
          onGetInlineValue: monacoManager.getMiddlewareInlineValue,
          onDisposeInlineModel: monacoManager.disposeMiddlewareModel
        })
      ),
      div({ class: `view view-settings${activeView.value === 'settings' ? '' : ' hidden'}` },
        SettingsPage({
          themeMode,
          onToggleTheme: toggleTheme
        })
      ),

      // Activity Bar (right icon menu)
      ActivityBar({
        activeView,
        onSelectView: selectView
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
