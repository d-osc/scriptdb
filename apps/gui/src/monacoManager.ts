import type * as Monaco from 'monaco-editor'
import BrowserClient from '@scriptdb/browser-client'
import type { EditorTab } from './types'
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

declare const monaco: typeof Monaco

type DatabaseSummary = { name: string }

type MonacoManagerOptions = {
  onContextMenu: (event: MouseEvent) => void
  onModelContentChange: (params: { modelUri?: string; content: string }) => void
}

type ApiInlineChangeHandler = (content: string) => void

const createTabModelUri = (tab: Pick<EditorTab, 'id' | 'label'>) => {
  const safeLabel = (tab.label || 'script')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'script'

  const fileName = safeLabel.endsWith('.ts') ? safeLabel : `${safeLabel}.ts`
  return `inmemory:///tabs/${tab.id}/${fileName}`
}

export function createMonacoManager(options: MonacoManagerOptions) {
  const databaseTypeLibs = new Map<string, Monaco.IDisposable>()
  const databaseModuleUris = new Map<string, string>()
  let runtimeGlobalsLib: Monaco.IDisposable | null = null
  let workspacePackageTypeLib: Monaco.IDisposable | null = null
  let suppressEditorDirtyTracking = 0
  let editorInstance: Monaco.editor.IStandaloneCodeEditor | null = null
  let apiInlineEditor: Monaco.editor.IStandaloneCodeEditor | null = null
  let apiInlineChangeSubscription: Monaco.IDisposable | null = null
  let apiInlineChangeHandler: ApiInlineChangeHandler | null = null

  // TODO: unify with api inline editor — duplicated for safety while the pattern settles.
  let middlewareInlineEditor: Monaco.editor.IStandaloneCodeEditor | null = null
  let middlewareInlineChangeSubscription: Monaco.IDisposable | null = null
  let middlewareInlineChangeHandler: ApiInlineChangeHandler | null = null
  let lastMiddlewareMountKey: string | null = null

  const ensureRuntimeTypeDefinitions = () => {
    if (!monaco || runtimeGlobalsLib) return

    runtimeGlobalsLib = monaco.languages.typescript.typescriptDefaults.addExtraLib(
      RUNTIME_TYPE_DEFINITIONS,
      RUNTIME_TYPES_URI
    )
  }

  const withSuppressedDirtyTracking = (callback: () => void) => {
    suppressEditorDirtyTracking += 1
    try {
      callback()
    } finally {
      suppressEditorDirtyTracking -= 1
    }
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

  const disposeDatabaseTypeResources = (dbName: string) => {
    databaseTypeLibs.get(dbName)?.dispose()
    databaseTypeLibs.delete(dbName)

    const modelUri = databaseModuleUris.get(dbName)
    if (modelUri && monaco) {
      monaco.editor.getModel(monaco.Uri.parse(modelUri))?.dispose()
    }
    databaseModuleUris.delete(dbName)
  }

  const getEditor = () => editorInstance

  const getValue = () => editorInstance?.getValue() || ''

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

  const ensureApiModel = (name: string, nextContent: string) => {
    if (!monaco) return null

    const modelUri = `inmemory:///apis/${name}/handler.ts`
    const uri = monaco.Uri.parse(modelUri)
    let model = monaco.editor.getModel(uri)

    if (!model) {
      model = monaco.editor.createModel(nextContent, 'typescript', uri)
    } else if (model.getValue() !== nextContent) {
      withSuppressedDirtyTracking(() => {
        model!.setValue(nextContent)
      })
    }

    return model
  }

  const disposeApiModel = (name: string) => {
    if (!monaco) return
    const uri = monaco.Uri.parse(`inmemory:///apis/${name}/handler.ts`)
    monaco.editor.getModel(uri)?.dispose()
  }

  const mountApiInlineEditor = (
    container: HTMLElement,
    name: string,
    nextContent: string,
    onChange: ApiInlineChangeHandler
  ) => {
    if (!monaco) return

    ensureRuntimeTypeDefinitions()

    const model = ensureApiModel(name, nextContent)!
    if (!model) return

    if (!apiInlineEditor) {
      const newEditor = monaco.editor.create(container, {
        model,
        theme: currentTheme,
        minimap: { enabled: false },
        fontSize: 14,
        lineNumbers: 'on',
        automaticLayout: true,
        contextmenu: false,
        scrollBeyondLastLine: false,
        padding: { top: 8, bottom: 8 }
      })

      apiInlineChangeSubscription = newEditor.onDidChangeModelContent(() => {
        if (suppressEditorDirtyTracking > 0) return
        apiInlineChangeHandler?.(newEditor.getValue())
      })

      apiInlineEditor = newEditor
    } else {
      if (apiInlineEditor.getModel() !== model) {
        apiInlineEditor.setModel(model)
      }
      if (model.getValue() !== nextContent) {
        withSuppressedDirtyTracking(() => {
          model.setValue(nextContent)
        })
      }
      // If the container changed (e.g. reactive re-mount), attach existing editor to it
      if (apiInlineEditor.getContainerDomNode() !== container) {
        // Monaco has no native re-parent; fall back to creating a fresh editor bound to the same model.
        apiInlineChangeSubscription?.dispose()
        apiInlineChangeSubscription = null
        apiInlineEditor.dispose()
        apiInlineEditor = null
        const newEditor = monaco.editor.create(container, {
          model,
          theme: currentTheme,
          minimap: { enabled: false },
          fontSize: 14,
          lineNumbers: 'on',
          automaticLayout: true,
          contextmenu: false,
          scrollBeyondLastLine: false,
          padding: { top: 8, bottom: 8 }
        })
        apiInlineChangeSubscription = newEditor.onDidChangeModelContent(() => {
          if (suppressEditorDirtyTracking > 0) return
          apiInlineChangeHandler?.(newEditor.getValue())
        })
        apiInlineEditor = newEditor
      }
    }

    apiInlineChangeHandler = onChange
  }

  const setApiInlineContent = (name: string, nextContent: string) => {
    if (!apiInlineEditor || !monaco) return
    const model = ensureApiModel(name, nextContent)!
    if (!model) return
    if (apiInlineEditor.getModel() !== model) {
      apiInlineEditor.setModel(model)
    }
    if (model.getValue() !== nextContent) {
      withSuppressedDirtyTracking(() => {
        model.setValue(nextContent)
      })
    }
  }

  const getApiInlineValue = () => apiInlineEditor?.getValue() || ''

  const unmountApiInlineEditor = () => {
    apiInlineChangeSubscription?.dispose()
    apiInlineChangeSubscription = null
    apiInlineChangeHandler = null
    apiInlineEditor?.dispose()
    apiInlineEditor = null
  }

  // TODO: unify with api inline editor — duplicated for safety while the pattern settles.
  const ensureMiddlewareModel = (name: string, nextContent: string) => {
    if (!monaco) return null

    const modelUri = `inmemory:///middleware/${name}/code.ts`
    const uri = monaco.Uri.parse(modelUri)
    let model = monaco.editor.getModel(uri)

    if (!model) {
      model = monaco.editor.createModel(nextContent, 'typescript', uri)
    } else if (model.getValue() !== nextContent) {
      withSuppressedDirtyTracking(() => {
        model!.setValue(nextContent)
      })
    }

    return model
  }

  const disposeMiddlewareModel = (name: string) => {
    if (!monaco) return
    const uri = monaco.Uri.parse(`inmemory:///middleware/${name}/code.ts`)
    monaco.editor.getModel(uri)?.dispose()
  }

  const mountMiddlewareInlineEditor = (
    container: HTMLElement,
    name: string,
    nextContent: string,
    onChange: ApiInlineChangeHandler
  ) => {
    if (!monaco) return

    ensureRuntimeTypeDefinitions()

    const model = ensureMiddlewareModel(name, nextContent)!
    if (!model) return

    // Guard against duplicate mount calls (reactive re-renders can fire ref many times).
    // If the existing editor already serves this name in a still-attached container,
    // just refresh the change handler and bail.
    if (
      middlewareInlineEditor &&
      lastMiddlewareMountKey === name &&
      middlewareInlineEditor.getContainerDomNode()?.isConnected
    ) {
      middlewareInlineChangeHandler = onChange
      return
    }

    lastMiddlewareMountKey = name

    if (!middlewareInlineEditor) {
      const newEditor = monaco.editor.create(container, {
        model,
        theme: currentTheme,
        minimap: { enabled: false },
        fontSize: 14,
        lineNumbers: 'on',
        automaticLayout: true,
        contextmenu: false,
        scrollBeyondLastLine: false,
        padding: { top: 8, bottom: 8 }
      })

      middlewareInlineChangeSubscription = newEditor.onDidChangeModelContent(() => {
        if (suppressEditorDirtyTracking > 0) return
        middlewareInlineChangeHandler?.(newEditor.getValue())
      })

      middlewareInlineEditor = newEditor
    } else {
      if (middlewareInlineEditor.getModel() !== model) {
        middlewareInlineEditor.setModel(model)
      }
      if (model && model.getValue() !== nextContent) {
        withSuppressedDirtyTracking(() => {
          model.setValue(nextContent)
        })
      }
      if (middlewareInlineEditor.getContainerDomNode() !== container) {
        middlewareInlineChangeSubscription?.dispose()
        middlewareInlineChangeSubscription = null
        middlewareInlineEditor.dispose()
        middlewareInlineEditor = null
        const newEditor = monaco.editor.create(container, {
          model,
          theme: currentTheme,
          minimap: { enabled: false },
          fontSize: 14,
          lineNumbers: 'on',
          automaticLayout: true,
          contextmenu: false,
          scrollBeyondLastLine: false,
          padding: { top: 8, bottom: 8 }
        })
        middlewareInlineChangeSubscription = newEditor.onDidChangeModelContent(() => {
          if (suppressEditorDirtyTracking > 0) return
          middlewareInlineChangeHandler?.(newEditor.getValue())
        })
        middlewareInlineEditor = newEditor
      }
    }

    middlewareInlineChangeHandler = onChange
  }

  const getMiddlewareInlineValue = () => middlewareInlineEditor?.getValue() || ''

  const unmountMiddlewareInlineEditor = () => {
    middlewareInlineChangeSubscription?.dispose()
    middlewareInlineChangeSubscription = null
    middlewareInlineChangeHandler = null
    middlewareInlineEditor?.dispose()
    middlewareInlineEditor = null
    lastMiddlewareMountKey = null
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

  const updateDatabaseTypeDefinitions = async (
    clientInstance: BrowserClient,
    dbList: DatabaseSummary[]
  ) => {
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

        const dbUri = monaco.Uri.parse(`file:///@db/${db.name}.ts`)
        databaseModuleUris.set(db.name, dbUri.toString())
        upsertVirtualModel(monaco, dbUri, content)

        const extractedExports = extractExports(content)
        const typeDef = generateTypeDefinition(db.name, extractedExports)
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

  const initEditor = (
    container: HTMLElement,
    activeTab: EditorTab | undefined,
    clientInstance: BrowserClient | null
  ) => {
    if (editorInstance || !monaco) return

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

    if (clientInstance) {
      void updateWorkspacePackageTypeDefinitions(clientInstance)
    }

    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      diagnosticCodesToIgnore: [2792, 6133]
    })

    const initialModel = activeTab ? ensureTabModel(activeTab) : null
    const newEditor = monaco.editor.create(container, {
      model: initialModel,
      theme: currentTheme,
      minimap: { enabled: true },
      fontSize: 14,
      lineNumbers: 'on',
      automaticLayout: true,
      contextmenu: false
    })

    newEditor.onDidChangeModelContent(() => {
      if (suppressEditorDirtyTracking > 0) {
        return
      }

      options.onModelContentChange({
        modelUri: newEditor.getModel()?.uri.toString(),
        content: newEditor.getValue()
      })
    })

    newEditor.onContextMenu((event) => {
      options.onContextMenu(event.event.browserEvent as MouseEvent)
    })

    editorInstance = newEditor
  }

  let currentTheme: 'vs' | 'vs-dark' = 'vs-dark'

  const getMonaco = (): typeof Monaco | null => {
    if (typeof monaco !== 'undefined' && monaco) return monaco
    if (typeof window !== 'undefined') {
      const w = window as unknown as { monaco?: typeof Monaco }
      if (w.monaco) return w.monaco
    }
    return null
  }

  const setTheme = (mode: 'dark' | 'light') => {
    currentTheme = mode === 'dark' ? 'vs-dark' : 'vs'
    const instance = getMonaco()
    if (instance) {
      instance.editor.setTheme(currentTheme)
    }
  }

  return {
    getEditor,
    getValue,
    initEditor,
    setTheme,
    openTabInEditor,
    disposeTabModel,
    mountApiInlineEditor,
    unmountApiInlineEditor,
    setApiInlineContent,
    getApiInlineValue,
    ensureApiModel,
    disposeApiModel,
    mountMiddlewareInlineEditor,
    unmountMiddlewareInlineEditor,
    getMiddlewareInlineValue,
    ensureMiddlewareModel,
    disposeMiddlewareModel,
    resetWorkspacePackageTypeDefinitions,
    updateWorkspacePackageTypeDefinitions,
    updateDatabaseTypeDefinitions
  }
}