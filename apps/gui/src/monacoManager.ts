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

type InlineEditorSlot = {
  editor: Monaco.editor.IStandaloneCodeEditor | null
  subscription: Monaco.IDisposable | null
  changeHandler: ApiInlineChangeHandler | null
  lastMountKey: string | null
}

export function createMonacoManager(options: MonacoManagerOptions) {
  const databaseTypeLibs = new Map<string, Monaco.IDisposable>()
  const databaseModuleUris = new Map<string, string>()
  const pluginTypeLibs = new Map<string, Monaco.IDisposable>()
  const pluginModuleUris = new Map<string, string>()
  let runtimeGlobalsLib: Monaco.IDisposable | null = null
  let workspacePackageTypeLib: Monaco.IDisposable | null = null
  let suppressEditorDirtyTracking = 0
  let editorInstance: Monaco.editor.IStandaloneCodeEditor | null = null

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

  let currentTheme: 'vs' | 'vs-dark' = 'vs-dark'

  const createInlineEditorSlot = (buildUri: (name: string) => string) => {
    const slot: InlineEditorSlot = {
      editor: null,
      subscription: null,
      changeHandler: null,
      lastMountKey: null
    }

    const ensureModel = (name: string, nextContent: string): Monaco.editor.ITextModel | null => {
      if (!monaco) return null
      const uri = monaco.Uri.parse(buildUri(name))
      let model = monaco.editor.getModel(uri)
      if (!model) {
        model = monaco.editor.createModel(nextContent, 'typescript', uri)
      }
      return model
    }

    const disposeModel = (name: string) => {
      if (!monaco) return
      monaco.editor.getModel(monaco.Uri.parse(buildUri(name)))?.dispose()
    }

    const attachEditor = (container: HTMLElement, model: Monaco.editor.ITextModel) => {
      const newEditor = monaco!.editor.create(container, {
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
      slot.subscription = newEditor.onDidChangeModelContent(() => {
        if (suppressEditorDirtyTracking > 0) return
        slot.changeHandler?.(newEditor.getValue())
      })
      slot.editor = newEditor
    }

    const mount = (
      container: HTMLElement,
      name: string,
      nextContent: string,
      onChange: ApiInlineChangeHandler
    ) => {
      if (!monaco) return
      ensureRuntimeTypeDefinitions()
      const model = ensureModel(name, nextContent)
      if (!model) return

      if (
        slot.editor &&
        slot.lastMountKey === name &&
        slot.editor.getContainerDomNode()?.isConnected
      ) {
        slot.changeHandler = onChange
        return
      }

      slot.lastMountKey = name

      if (!slot.editor) {
        attachEditor(container, model)
      } else {
        if (slot.editor.getModel() !== model) {
          slot.editor.setModel(model)
        }
        if (slot.editor.getContainerDomNode() !== container) {
          slot.subscription?.dispose()
          slot.subscription = null
          slot.editor.dispose()
          slot.editor = null
          attachEditor(container, model)
        }
      }

      slot.changeHandler = onChange
    }

    const setValue = (name: string, nextContent: string) => {
      if (!slot.editor || !monaco) return
      const model = ensureModel(name, nextContent)
      if (!model) return
      if (slot.editor.getModel() !== model) {
        slot.editor.setModel(model)
      }
      if (model.getValue() !== nextContent) {
        withSuppressedDirtyTracking(() => {
          model.setValue(nextContent)
        })
      }
    }

    const getValue = () => slot.editor?.getValue() || ''

    const unmount = () => {
      slot.subscription?.dispose()
      slot.subscription = null
      slot.changeHandler = null
      slot.editor?.dispose()
      slot.editor = null
      slot.lastMountKey = null
    }

    return { mount, unmount, getValue, setValue, ensureModel, disposeModel }
  }

  const apiInlineSlot = createInlineEditorSlot((name) => `inmemory:///apis/${name}/handler.ts`)
  const apiInputSchemaSlot = createInlineEditorSlot((name) => `inmemory:///apis/${name}/input-schema.ts`)
  const apiOutputSchemaSlot = createInlineEditorSlot((name) => `inmemory:///apis/${name}/output-schema.ts`)
  const apiHeadersSchemaSlot = createInlineEditorSlot((name) => `inmemory:///apis/${name}/headers.ts`)
  const middlewareInlineSlot = createInlineEditorSlot((name) => `inmemory:///middleware/${name}/code.ts`)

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

  const disposePluginTypeResources = (pluginName: string) => {
    pluginTypeLibs.get(pluginName)?.dispose()
    pluginTypeLibs.delete(pluginName)

    const modelUri = pluginModuleUris.get(pluginName)
    if (modelUri && monaco) {
      monaco.editor.getModel(monaco.Uri.parse(modelUri))?.dispose()
    }
    pluginModuleUris.delete(pluginName)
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

  const ensureApiModel = apiInlineSlot.ensureModel
  const disposeApiModel = apiInlineSlot.disposeModel
  const mountApiInlineEditor = apiInlineSlot.mount
  const setApiInlineContent = apiInlineSlot.setValue
  const getApiInlineValue = apiInlineSlot.getValue
  const unmountApiInlineEditor = apiInlineSlot.unmount

  const mountApiSchemaEditor = (
    kind: 'input' | 'output' | 'headers',
    container: HTMLElement,
    name: string,
    nextContent: string,
    onChange: ApiInlineChangeHandler
  ) => {
    const slot = kind === 'input'
      ? apiInputSchemaSlot
      : kind === 'output'
        ? apiOutputSchemaSlot
        : apiHeadersSchemaSlot
    slot.mount(container, name, nextContent, onChange)
  }

  const unmountApiSchemaEditors = () => {
    apiInputSchemaSlot.unmount()
    apiOutputSchemaSlot.unmount()
    apiHeadersSchemaSlot.unmount()
  }

  const getApiSchemaValue = (kind: 'input' | 'output' | 'headers') =>
    (kind === 'input'
      ? apiInputSchemaSlot
      : kind === 'output'
        ? apiOutputSchemaSlot
        : apiHeadersSchemaSlot).getValue()

  const disposeApiSchemaModels = (name: string) => {
    apiInputSchemaSlot.disposeModel(name)
    apiOutputSchemaSlot.disposeModel(name)
    apiHeadersSchemaSlot.disposeModel(name)
  }

  const ensureMiddlewareModel = middlewareInlineSlot.ensureModel
  const disposeMiddlewareModel = middlewareInlineSlot.disposeModel
  const mountMiddlewareInlineEditor = middlewareInlineSlot.mount
  const getMiddlewareInlineValue = middlewareInlineSlot.getValue
  const unmountMiddlewareInlineEditor = middlewareInlineSlot.unmount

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

  const updatePluginTypeDefinitions = async (
    clientInstance: BrowserClient,
    pluginList: DatabaseSummary[]
  ) => {
    if (!monaco) return

    const activePluginNames = new Set(pluginList.map(p => p.name))
    for (const pluginName of new Set([...pluginTypeLibs.keys(), ...pluginModuleUris.keys()])) {
      if (!activePluginNames.has(pluginName)) {
        disposePluginTypeResources(pluginName)
      }
    }

    for (const plugin of pluginList) {
      try {
        const result = await clientInstance.getPlugin(plugin.name)
        const content = typeof result?.content === 'string' ? result.content : ''

        const pluginUri = monaco.Uri.parse(`file:///@plugins/${plugin.name}.ts`)
        pluginModuleUris.set(plugin.name, pluginUri.toString())
        upsertVirtualModel(monaco, pluginUri, content)

        const extractedExports = extractExports(content)
        const typeDef = generateTypeDefinition(plugin.name, extractedExports, `@plugins/${plugin.name}`)
        const libUri = `file:///@plugins/${plugin.name}.d.ts`

        pluginTypeLibs.get(plugin.name)?.dispose()
        pluginTypeLibs.set(
          plugin.name,
          monaco.languages.typescript.typescriptDefaults.addExtraLib(typeDef, libUri)
        )
      } catch (error) {
        console.error(`Failed to generate types for plugin ${plugin.name}:`, error)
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
    mountApiSchemaEditor,
    unmountApiSchemaEditors,
    getApiSchemaValue,
    disposeApiSchemaModels,
    mountMiddlewareInlineEditor,
    unmountMiddlewareInlineEditor,
    getMiddlewareInlineValue,
    ensureMiddlewareModel,
    disposeMiddlewareModel,
    resetWorkspacePackageTypeDefinitions,
    updateWorkspacePackageTypeDefinitions,
    updateDatabaseTypeDefinitions,
    updatePluginTypeDefinitions
  }
}