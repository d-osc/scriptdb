import { div, span, button } from '@elitjs/el'
import { createState, reactive, computed } from '@elitjs/state'
import BrowserClient from '@scriptdb/browser-client'
import type { ApiDefinition, ApiItem, DatabaseItem, EditorTab, MiddlewareDefinition, MiddlewareItem, OutputItem, PluginItem } from './types'
import type { WorkspaceDependency } from './monacoTypes'
import { PackageIcon, TrashIcon, CheckIcon, AlertIcon, CodeBracketIcon } from './icons'
import {
  loadSavedConnections,
  saveSavedConnections,
  generateConnectionId,
  buildConnectionUri,
  type SavedConnection,
  type ConnectionScheme
} from './savedConnections'
import type { OAuthPopupResult, OAuthProfile, OAuthProvider } from './oauth'
import {
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
  loadPendingTwoFactor,
  savePendingTwoFactor,
  clearPendingTwoFactor,
  type PendingTwoFactor
} from './authSession'

// Import components
import { renderConnectionModal } from './connection'
import { renderSignInModal } from './signIn'
import {
  connectToServer,
  disconnectFromServer,
  refreshDatabases as refreshDatabasesAction
} from './connectionActions'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { PluginSidebar } from './components/PluginSidebar'
import { PackagesSidebar } from './components/PackagesSidebar'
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
import { ServersPage } from './components/ServersPage'
import { DocumentsPage } from './components/DocumentsPage'
import { TwoFactorVerifyView } from './components/TwoFactorVerifyView'
import { createDialogCallbacks, openDialog } from './dialog'
import { createMonacoManager } from './monacoManager'
import { createDatabaseController, createTabController } from './workspaceControllers'
import { createApiController } from './apiControllers'
import { createMiddlewareController } from './middlewareControllers'
import { createPluginController } from './pluginControllers'
import { loadApis as loadApisAction, loadApiDefinition } from './api'
import { sanitizeApiName } from './api'
import { loadMiddleware as loadMiddlewareAction, loadMiddlewareDefinition, sanitizeMiddlewareName } from './middleware'
import { loadPlugins as loadPluginsAction } from './plugins'
import { loadPackages as loadPackagesAction, installPackage as installPackageAction, removePackage as removePackageAction } from './packages'
import {
  createNewPluginTab,
  closePluginTab,
  switchPluginTab,
  renamePluginTab,
  handlePluginDragStart,
  handlePluginDragOver,
  handlePluginDrop,
  handlePluginDragEnd,
  reopenClosedPluginTab,
  canClosePluginTab
} from './pluginTabs'
import { confirmSanitizedName, showPrompt } from './utils'

// Import extracted modules
import type { ConsoleLog } from './console'
import {
  executeActiveTab,
  promptSaveActiveTab,
  openDatabaseInEditorTab,
  executeActivePluginTab,
  promptSavePluginTab,
  openPluginInEditorTab,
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
  const restoredAuthSession = loadAuthSession()
  const restoredPendingTwoFactor = loadPendingTwoFactor()

  // Connection Config States
  const uri = createState('scriptdb+wss://5f94ff0d-n-devs-dbws-scriptdb.ndkit.com/')
  const username = createState(restoredAuthSession?.username || '')
  const password = createState('')
  const anonymous = createState(true)
  const oauthToken = createState(restoredAuthSession?.token || '')
  const scheme = createState<ConnectionScheme>('scriptdb+wss')

  // Saved Connections (persisted to localStorage)
  const authAccountId = createState(restoredAuthSession?.accountId || '')
  const savedConnections = createState<SavedConnection[]>(
    loadSavedConnections(restoredAuthSession?.accountId || '')
  )
  const editingConnectionId = createState<string | null>(null)
  const connectionName = createState('')
  const savingConnection = createState(false)

  // App States
  const authenticated = createState(Boolean(restoredAuthSession))
  const authDisplayName = createState(restoredAuthSession?.displayName || '')
  const connected = createState(false)
  const pendingTwoFactor = createState<PendingTwoFactor | null>(restoredPendingTwoFactor)
  const showModal = createState(false)
  const showSignInModal = createState(!restoredAuthSession)
  const signInModalVisible = computed(
    [showSignInModal, authenticated],
    (show, isAuthenticated) => show && !isAuthenticated
  )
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

  // Plugin Management States
  const plugins = createState<PluginItem[]>([])
  const selectedPlugin = createState('')

  // Package Management States
  const packages = createState<WorkspaceDependency[]>([])
  const selectedPackage = createState('')
  const installingPackage = createState(false)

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

  // Plugin Editor State (separate workspace)
  const pluginTabs = createState<EditorTab[]>([
    {
      id: 'plugin-default',
      label: 'plugin-untitled-1.ts',
      content: '// Write your plugin here\n',
      isDirty: false,
      modelUri: 'inmemory:///plugin-tabs/default/plugin-untitled-1.ts'
    }
  ])
  const activePluginTabId = createState('plugin-default')
  const draggedPluginTabId = createState<string | null>(null)
  const recentlyClosedPluginTabs = createState<EditorTab[]>([])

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

  // Second Monaco manager for the plugin workspace â€” independent editor instance,
  // closure-scoped state. Shares runtime type definitions and worker with the
  // primary manager; only the editor instance + tab model tracking is separate.
  const pluginMonacoManager = createMonacoManager({
    onContextMenu: (event) => {
      openContextMenuModule(contextMenuState, event)
    },
    onModelContentChange: ({ modelUri, content }) => {
      const currentTab = pluginTabs.value.find(t => t.modelUri === modelUri) || pluginTabs.value.find(t => t.id === activePluginTabId.value)
      if (currentTab) {
        pluginTabs.value = pluginTabs.value.map(t =>
          t.id === currentTab.id
            ? { ...t, content, isDirty: true }
            : t
        )
      }
    }
  })
  const openPluginTabInEditor = pluginMonacoManager.openTabInEditor
  const disposePluginTabModel = pluginMonacoManager.disposeTabModel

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
      host,
      username,
      password,
      anonymous,
      oauthToken,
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
      refreshMiddleware: loadMiddlewareList,
      refreshPlugins: loadPluginsList,
      refreshPackages: loadPackagesList
    })
  }

  const completeOAuthSignIn = (
    provider: OAuthProvider,
    result: OAuthPopupResult
  ) => {
    if (result.kind === 'pending-2fa') {
      handlePendingTwoFactor(provider, result.pendingToken, result.profile)
      return
    }
    finalizeOAuthSession(provider, result.token, result.profile)
  }

  const finalizeOAuthSession = (
    provider: OAuthProvider,
    token: string,
    profile: OAuthProfile
  ) => {
    const session = saveAuthSession(provider, token, profile)
    oauthToken.value = session.token
    authAccountId.value = session.accountId
    username.value = session.username
    password.value = ''
    authDisplayName.value = session.displayName
    authenticated.value = true
    const accountConnections = loadSavedConnections(session.accountId)
    savedConnections.value = accountConnections
    host.value = accountConnections[0]?.host || '5f94ff0d-n-devs-dbws-scriptdb.ndkit.com'
    showSignInModal.value = false
    output.value = `Signed in with ${provider === 'github' ? 'GitHub' : 'Google'}. Choose a server to connect.`
  }

  const handlePendingTwoFactor = (
    provider: OAuthProvider,
    pendingToken: string,
    profile: OAuthProfile
  ) => {
    const pending: PendingTwoFactor = { pendingToken, provider, profile }
    savePendingTwoFactor(pending)
    pendingTwoFactor.value = pending
    showSignInModal.value = false
  }

  const handleTwoFactorVerified = (token: string) => {
    const pending = pendingTwoFactor.value
    if (!pending) return
    clearPendingTwoFactor()
    pendingTwoFactor.value = null
    finalizeOAuthSession(pending.provider, token, pending.profile)
  }

  const handleCancelTwoFactor = () => {
    clearPendingTwoFactor()
    pendingTwoFactor.value = null
    showSignInModal.value = true
  }

  // ===== SAVED CONNECTION FUNCTIONS =====
  const host = createState(savedConnections.value[0]?.host || '5f94ff0d-n-devs-dbws-scriptdb.ndkit.com')

  const resetFormFields = () => {
    uri.value = 'scriptdb+wss://5f94ff0d-n-devs-dbws-scriptdb.ndkit.com/'
    username.value = ''
    password.value = ''
    anonymous.value = true
    connectionName.value = ''
    editingConnectionId.value = null
    host.value = '5f94ff0d-n-devs-dbws-scriptdb.ndkit.com'
    scheme.value = 'scriptdb+wss'
  }

  const populateFormFromConnection = (conn: SavedConnection) => {
    connectionName.value = conn.name
    host.value = conn.host || '5f94ff0d-n-devs-dbws-scriptdb.ndkit.com'
    username.value = conn.username
    password.value = conn.password
    anonymous.value = conn.anonymous
    scheme.value = conn.scheme || 'scriptdb+wss'
    uri.value = buildConnectionUri(conn)
    editingConnectionId.value = conn.id
  }

  const openNewConnectionModal = () => {
    resetFormFields()
    showModal.value = true
  }

  const openEditConnectionModal = (conn: SavedConnection) => {
    showModal.value = true
    populateFormFromConnection(conn)
  }

  const openSignInModal = () => {
    const preferredConnection = savedConnections.value[0]
    if (preferredConnection) populateFormFromConnection(preferredConnection)
    else resetFormFields()
    showModal.value = false
    showSignInModal.value = true
  }

  const cancelConnectionModal = () => {
    if (connecting.value || savingConnection.value) return
    showModal.value = false
    editingConnectionId.value = null
  }

  const saveCurrentConnection = async () => {
    const trimmedName = connectionName.value.trim()
    if (!trimmedName) {
      openDialog(dialogState, {
        title: 'Name required',
        message: 'Please enter a connection name before saving.',
        type: 'warning'
      })
      return
    }

    try {
      savingConnection.value = true
      const id = editingConnectionId.value
      const conn: SavedConnection = {
        id: id || generateConnectionId(),
        name: trimmedName,
        host: host.value || '5f94ff0d-n-devs-dbws-scriptdb.ndkit.com',
        username: anonymous.value ? '' : username.value,
        password: anonymous.value ? '' : password.value,
        anonymous: anonymous.value,
        scheme: scheme.value
      }

      const current = savedConnections.value
      const next = id
        ? current.map(c => c.id === id ? conn : c)
        : [...current, conn]

      savedConnections.value = next
      saveSavedConnections(authAccountId.value, next)
      editingConnectionId.value = conn.id
      output.value = id ? `Updated connection "${conn.name}"` : `Saved connection "${conn.name}"`
    } catch (err: any) {
      openDialog(dialogState, {
        title: 'Save failed',
        message: err?.message || String(err),
        type: 'error'
      })
    } finally {
      savingConnection.value = false
    }
  }

  const deleteSavedConnection = (conn: SavedConnection) => {
    openDialog(dialogState, {
      title: 'Delete connection',
      message: `Remove "${conn.name}" from your saved connections?`,
      type: 'warning',
      confirmText: 'Delete',
      showCancel: true,
      onConfirm: () => {
        const next = savedConnections.value.filter(c => c.id !== conn.id)
        savedConnections.value = next
        saveSavedConnections(authAccountId.value, next)
        if (editingConnectionId.value === conn.id) {
          editingConnectionId.value = null
        }
      }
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
    // Disconnecting a ScriptDB server must not affect the OAuth session or
    // reveal a stale sign-in modal when the disconnected layout is rendered.
    showModal.value = false
    if (authenticated.value) showSignInModal.value = false
    apis.value = []
    selectedApi.value = ''
    activeApiDefinition.value = null
    middleware.value = []
    selectedMiddleware.value = ''
    activeMiddlewareDefinition.value = null
    plugins.value = []
    selectedPlugin.value = ''
    packages.value = []
    selectedPackage.value = ''
    // Default to Home so the disconnected layout doesn't sit on a now-empty
    // workspace view (Service/Middleware/Plugins/etc.).
    activeView.value = 'home'
  }

  const signOut = async () => {
    if (connected.value) await disconnect()
    clearAuthSession()
    clearPendingTwoFactor()
    oauthToken.value = ''
    authAccountId.value = ''
    authDisplayName.value = ''
    authenticated.value = false
    pendingTwoFactor.value = null
    savedConnections.value = []
    host.value = '5f94ff0d-n-devs-dbws-scriptdb.ndkit.com'
    activeView.value = 'home'
    showModal.value = false
    showSignInModal.value = true
    output.value = 'Signed out'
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

  const loadPluginsList = async (clientInstance: BrowserClient) => {
    await loadPluginsAction(clientInstance, plugins)
    await monacoManager.updatePluginTypeDefinitions(clientInstance, plugins.value)
  }

  const loadPackagesList = async (clientInstance: BrowserClient) => {
    await loadPackagesAction(clientInstance, packages)
    await monacoManager.updateWorkspacePackageTypeDefinitions(clientInstance)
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

  // ===== PLUGIN FUNCTIONS =====
  const pluginController = createPluginController({
    client,
    plugins,
    selectedPlugin,
    output,
    pluginTabs,
    loadPlugins: loadPluginsList,
    dialogCallbacks
  })

  // ===== PACKAGE FUNCTIONS =====
  const handleInstallPackage = () => {
    const clientInstance = client.value
    if (!clientInstance) return
    void installPackageAction(
      clientInstance,
      packages,
      output,
      installingPackage,
      loadPackagesList,
      dialogCallbacks
    )
  }

  const handleRemovePackage = (name: string) => {
    const clientInstance = client.value
    if (!clientInstance) return
    void removePackageAction(
      clientInstance,
      name,
      packages,
      selectedPackage,
      output,
      installingPackage,
      loadPackagesList,
      dialogCallbacks
    )
  }

  const selectPackage = (name: string) => {
    selectedPackage.value = name
  }

  const {
    createNewPluginTabInstance,
    closePluginTabInstance,
    switchPluginTabInstance,
    renamePluginTabInstance,
    handlePluginDragStartInstance,
    handlePluginDragOverInstance,
    handlePluginDropInstance,
    handlePluginDragEndInstance,
    reopenClosedPluginTabInstance
  } = (() => {
    const closePluginTabWithoutPrompt = (tabId: string) => {
      closePluginTab(
        tabId,
        pluginTabs,
        activePluginTabId,
        recentlyClosedPluginTabs,
        openPluginTabInEditor,
        disposePluginTabModel
      )
    }

    const switchTab = (tabId: string) => {
      switchPluginTab(tabId, pluginTabs, activePluginTabId, selectedPlugin, openPluginTabInEditor)
    }

    return {
      createNewPluginTabInstance: () => {
        createNewPluginTab(pluginTabs, selectedPlugin, activePluginTabId, openPluginTabInEditor)
      },
      closePluginTabInstance: (tabId: string, event?: Event) => {
        if (event) event.stopPropagation()

        if (canClosePluginTab(tabId, pluginTabs)) {
          closePluginTabWithoutPrompt(tabId)
          return
        }

        const tab = pluginTabs.value.find(currentTab => currentTab.id === tabId)
        if (!tab) return

        openDialog(dialogState, {
          title: 'Close Tab?',
          message: `"${tab.label}" has unsaved changes. Close anyway?`,
          type: 'warning',
          confirmText: 'Close',
          showCancel: true,
          onConfirm: () => {
            closePluginTabWithoutPrompt(tabId)
          }
        })
      },
      switchPluginTabInstance: switchTab,
      renamePluginTabInstance: async (tabId: string) => {
        await renamePluginTab(
          tabId,
          pluginTabs,
          selectedPlugin,
          client.value,
          output,
          async (c) => loadPluginsList(c),
          dialogCallbacks
        )
      },
      handlePluginDragStartInstance: (tabId: string, event: DragEvent) => {
        handlePluginDragStart(draggedPluginTabId, tabId, event)
      },
      handlePluginDragOverInstance: (event: DragEvent) => {
        handlePluginDragOver(event)
      },
      handlePluginDropInstance: (targetTabId: string, event: DragEvent) => {
        handlePluginDrop(draggedPluginTabId, pluginTabs, targetTabId, event)
      },
      handlePluginDragEndInstance: () => {
        handlePluginDragEnd(draggedPluginTabId)
      },
      reopenClosedPluginTabInstance: (index: number) => {
        reopenClosedPluginTab(index, recentlyClosedPluginTabs, pluginTabs, switchTab)
      }
    }
  })()

  const executePluginCode = async () => {
    if (activeView.value !== 'plugins') return
    await executeActivePluginTab({
      client: client.value,
      pluginTabs,
      activePluginTabId,
      selectedPlugin,
      output,
      outputItems,
      getPluginCodeValue: pluginMonacoManager.getValue,
      addConsoleLog
    })
  }

  const savePluginToDatabase = async () => {
    await promptSavePluginTab({
      client: client.value,
      pluginTabs,
      activePluginTabId,
      selectedPlugin,
      output,
      getPluginCodeValue: pluginMonacoManager.getValue,
      loadPlugins: loadPluginsList,
      dialogCallbacks
    })
  }

  const loadPluginInNewTab = async (pluginName: string) => {
    await openPluginInEditorTab({
      client: client.value,
      output,
      pluginTabs,
      selectedPlugin,
      activePluginTabId,
      pluginName,
      openTabInEditor: openPluginTabInEditor
    })
  }

  const initPluginEditor = (container: HTMLElement) => {
    const activeTab = pluginTabs.value.find(t => t.id === activePluginTabId.value)
    pluginMonacoManager.initEditor(container, activeTab, client.value)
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
    if (activeView.value === 'plugins') {
      await executeActivePluginTab({
        client: client.value,
        pluginTabs,
        activePluginTabId,
        selectedPlugin,
        output,
        outputItems,
        getPluginCodeValue: pluginMonacoManager.getValue,
        addConsoleLog
      })
      return
    }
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
    if (activeView.value === 'plugins') {
      await savePluginToDatabase()
      return
    }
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
    if (view === 'servers' && !authenticated.value) return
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
    reactive(pendingTwoFactor, (pending) => pending
      ? TwoFactorVerifyView({
          serverHost: host,
          pendingToken: pending.pendingToken,
          provider: pending.provider,
          profile: pending.profile,
          onVerified: handleTwoFactorVerified,
          onCancel: handleCancelTwoFactor
        })
      : null
    ),

    // Connection Modal
    renderConnectionModal({
      showModal,
      uri,
      username,
      password,
      anonymous,
      host,
      scheme,
      connecting,
      connectionName,
      editingConnectionId,
      saving: savingConnection,
      onConnect: connect,
      onSave: saveCurrentConnection,
      onCancel: cancelConnectionModal
    }),

    renderSignInModal({
      showModal: signInModalVisible,
      host,
      onOAuthConnect: completeOAuthSignIn
    }),

    // Header
    Header({
      connected,
      authenticated,
      authDisplayName,
      uri,
      onSignIn: openSignInModal,
      onDisconnect: disconnect
    }),

    // Main Content â€” render all 4 views once so editor/output don't unmount on view switch.
    // Visibility is toggled by swapping the `hidden` class on `.view` wrappers (see subscribe below).
    reactive(connected, (conn) => conn ? div({ class: 'main-content' },
      div({ class: `view view-home${activeView.value === 'home' ? '' : ' hidden'}` },
        HomePage({
          connected,
          authenticated,
          authDisplayName,
          uri,
          savedConnections,
          onNewConnection: openNewConnectionModal,
          onSignIn: openSignInModal,
          onSelectConnection: openEditConnectionModal,
          onDeleteConnection: deleteSavedConnection
        })
      ),
      div({ class: `view view-servers${activeView.value === 'servers' ? '' : ' hidden'}` },
        ServersPage({
          oauthToken,
          serverHost: host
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
      div({ class: `view view-plugins${activeView.value === 'plugins' ? '' : ' hidden'}` },
        div({ class: 'database-workspace' },
          PluginSidebar({
            plugins,
            selectedPlugin,
            onCreatePlugin: pluginController.createPlugin,
            onRenamePlugin: pluginController.renamePlugin,
            onDeletePlugin: pluginController.deletePlugin,
            onLoadPlugin: loadPluginInNewTab
          }),
          div({ class: 'editor-column' },
            EditorContainer({
              tabs: pluginTabs,
              activeTabId: activePluginTabId,
              client,
              recentlyClosedTabs: recentlyClosedPluginTabs,
              showOutputPanel,
              onInitEditor: initPluginEditor,
              onCloseTab: closePluginTabInstance,
              onSwitchTab: switchPluginTabInstance,
              onRenameTab: (tabId) => renamePluginTabInstance(tabId),
              onExecuteCode: executePluginCode,
              onDragStart: handlePluginDragStartInstance,
              onDragOver: handlePluginDragOverInstance,
              onDrop: handlePluginDropInstance,
              onDragEnd: handlePluginDragEndInstance,
              onReopenClosedTab: reopenClosedPluginTabInstance,
              onToggleOutputPanel: toggleOutputPanel,
              onCreateTab: createNewPluginTabInstance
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
      div({ class: `view view-packages${activeView.value === 'packages' ? '' : ' hidden'}` },
        div({ class: 'database-workspace' },
          PackagesSidebar({
            packages,
            selectedPackage,
            installingPackage,
            onInstallPackage: handleInstallPackage,
            onRemovePackage: handleRemovePackage,
            onSelectPackage: selectPackage
          }),
          div({ class: 'editor-column' },
            (() => {
              const detailState = computed(
                [selectedPackage, packages, installingPackage],
                (selected, pkgs, installing) => ({ selected, pkgs, installing })
              )
              return reactive(detailState, ({ selected, pkgs, installing }) => {
                const pkg = pkgs.find(p => p.name === selected)
                if (!pkg) {
                  return div({ class: 'package-detail-empty' },
                    div({ class: 'package-detail-empty-icon' }, PackageIcon(28)),
                    div({ class: 'package-detail-empty-title' }, 'No package selected'),
                    div({ class: 'package-detail-empty-hint' },
                      'Pick a package from the list, or click the + in the sidebar to install a new one.'
                    )
                  )
                }
                const exportCount = Array.isArray(pkg.exports) ? pkg.exports.length : 0
                const scopeMatch = pkg.name.match(/^@([^/]+)\//)
                const scope = scopeMatch ? scopeMatch[1] : null
                return div({ class: 'package-detail' },
                  div({ class: 'package-detail-card' },
                    div({ class: 'package-detail-header' },
                      div({ class: 'package-detail-icon' }, PackageIcon(28)),
                      div({ class: 'package-detail-title-block' },
                        div({ class: 'package-detail-name-row' },
                          div({ class: 'package-detail-name' }, pkg.name),
                          pkg.version
                            ? span({ class: 'package-version-chip', title: 'Installed version' }, `v${pkg.version}`)
                            : null,
                          scope
                            ? span({ class: 'package-scope-badge', title: `Scoped under @${scope}` }, `@${scope}`)
                            : null,
                          installing
                            ? span({ class: 'package-detail-working' },
                                span({ class: 'package-detail-working-dot' }),
                                'Working...'
                              )
                            : null
                        ),
                        div({ class: 'package-detail-meta' },
                          span({ class: 'package-detail-meta-item' },
                            span({ class: 'package-detail-meta-icon ok' },
                              pkg.hasDefaultExport ? CheckIcon(12) : AlertIcon(12)
                            ),
                            pkg.hasDefaultExport ? 'Has default export' : 'No default export'
                          ),
                          span({ class: 'package-detail-meta-item' },
                            span({ class: 'package-detail-meta-icon muted' }, CodeBracketIcon(12)),
                            `${exportCount} named export${exportCount === 1 ? '' : 's'}`
                          )
                        )
                      ),
                      div({ class: 'package-detail-actions' },
                        button({
                          class: 'package-detail-action-btn danger',
                          onclick: () => { void handleRemovePackage(pkg.name) },
                          disabled: installing,
                          title: `Remove ${pkg.name}`
                        }, TrashIcon(13), 'Remove')
                      )
                    ),
                    div({ class: 'package-detail-section' },
                      div({ class: 'package-detail-section-title' }, 'Default export'),
                      div({ class: 'package-detail-default-row' },
                        div({
                          class: pkg.hasDefaultExport
                            ? 'package-detail-default-icon yes'
                            : 'package-detail-default-icon no'
                        },
                          pkg.hasDefaultExport ? CheckIcon(12) : AlertIcon(12)
                        ),
                        div({ class: 'package-detail-default-text' },
                          pkg.hasDefaultExport ? 'Available' : 'Not available'
                        ),
                        div({ class: 'package-detail-default-hint' },
                          pkg.hasDefaultExport ? `import ${pkg.name.replace(/[^a-zA-Z0-9]/g, '_')} from '${pkg.name}'` : 'use named imports'
                        )
                      )
                    ),
                    div({ class: 'package-detail-section' },
                      div({ class: 'package-detail-section-title' },
                        'Named exports',
                        span({ class: 'package-detail-section-count' }, `(${exportCount})`)
                      ),
                      exportCount === 0
                        ? div({ class: 'package-export-empty' }, 'No named exports detected')
                        : div({ class: 'package-export-grid' },
                            ...(pkg.exports || []).map((name: string) =>
                              div({
                                class: 'package-export-chip',
                                title: `import { ${name} } from '${pkg.name}'`
                              },
                                span({ class: 'package-export-chip-icon' }, CodeBracketIcon(11)),
                                span({ class: 'package-export-chip-name' }, String(name))
                              )
                            )
                          )
                    )
                  )
                )
              })
            })()
          )
        )
      ),
      div({ class: `view view-documents${activeView.value === 'documents' ? '' : ' hidden'}` },
        DocumentsPage()
      ),
      div({ class: `view view-settings${activeView.value === 'settings' ? '' : ' hidden'}` },
        SettingsPage({
          themeMode,
          oauthToken,
          serverHost: host,
          onToggleTheme: toggleTheme
        })
      ),

      // Activity Bar (right icon menu)
      ActivityBar({
        activeView,
        authenticated,
        onSelectView: selectView,
        onSignOut: signOut
      })
    ) : div({ class: 'main-content' },
      div({ class: `view view-home${activeView.value === 'home' ? '' : ' hidden'}` },
        HomePage({
          connected,
          authenticated,
          authDisplayName,
          uri,
          savedConnections,
          onNewConnection: openNewConnectionModal,
          onSignIn: openSignInModal,
          onSelectConnection: openEditConnectionModal,
          onDeleteConnection: deleteSavedConnection
        })
      ),
      div({ class: `view view-servers${activeView.value === 'servers' ? '' : ' hidden'}` },
        ServersPage({
          oauthToken,
          serverHost: host
        })
      ),
      div({ class: `view view-documents${activeView.value === 'documents' ? '' : ' hidden'}` },
        DocumentsPage()
      ),
      div({ class: `view view-settings${activeView.value === 'settings' ? '' : ' hidden'}` },
        SettingsPage({
          themeMode,
          oauthToken,
          serverHost: host,
          onToggleTheme: toggleTheme
        })
      ),

      // Activity Bar (right icon menu)
      ActivityBar({
        activeView,
        authenticated,
        onSelectView: selectView,
        onSignOut: signOut,
        connected: false
      })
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
