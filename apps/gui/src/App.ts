import { div } from '@elitjs/el'
import { createState, reactive } from '@elitjs/state'
import BrowserClient from '@scriptdb/browser-client'
import type { DatabaseItem, EditorTab, OutputItem } from './types'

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
import { createDialogCallbacks, openDialog } from './dialog'
import { createMonacoManager } from './monacoManager'
import { createDatabaseController, createTabController } from './workspaceControllers'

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
      refreshWorkspaceTypes: monacoManager.updateWorkspacePackageTypeDefinitions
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
  }

  const loadDatabases = async (clientInstance: BrowserClient) => {
    await refreshDatabasesAction({
      client: clientInstance,
      databases,
      output,
      refreshDatabaseTypes: monacoManager.updateDatabaseTypeDefinitions
    })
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
