import { div, h1, p, pre, button, input, textarea, select, option, span, label } from '@elitjs/el'
import { computed, createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { ApiDefinition, ApiMethod, DatabaseItem, MiddlewareItem } from '../types'
import { API_METHODS } from '../types'
import { CloseIcon } from '../icons'

export interface ApiEditorProps {
  definition: State<ApiDefinition | null>
  databases: State<DatabaseItem[]>
  middleware: State<MiddlewareItem[]>
  onSave: (definition: ApiDefinition) => Promise<ApiDefinition | null>
  onDelete: (name: string) => void | Promise<void>
  onRun: (name: string, input: unknown) => Promise<{ ok: boolean; result?: any; error?: string; logs: any[]; durationMs: number }>
  onMountInlineEditor: (container: HTMLElement, name: string, content: string, onChange: (content: string) => void) => void
  onUnmountInlineEditor: () => void
  onSetInlineContent: (name: string, content: string) => void
  onGetInlineValue: () => string
  onDisposeInlineModel: (name: string) => void
}

function clone(def: ApiDefinition): ApiDefinition {
  return JSON.parse(JSON.stringify(def))
}

export function ApiEditor({ definition, databases, middleware, onSave, onDelete, onRun, onMountInlineEditor, onUnmountInlineEditor, onGetInlineValue, onDisposeInlineModel }: ApiEditorProps) {
  const draft = createState<ApiDefinition | null>(definition.value ? clone(definition.value) : null)
  const inputSchemaText = createState('')
  const outputSchemaText = createState('')
  const saving = createState(false)
  const errorText = createState('')
  const parseErrorField = createState<'' | 'inputSchema' | 'outputSchema'>('')
  const activeTab = createState<'route' | 'handler' | 'schemas' | 'run'>('route')
  const runInputText = createState('')
  const runResult = createState<{ ok: boolean; result?: any; error?: string; logs: any[]; durationMs: number } | null>(null)
  const running = createState(false)

  // Sync draft + schema text fields when the loaded definition changes
  definition.subscribe((next) => {
    onUnmountInlineEditor()
    draft.value = next ? clone(next) : null
    inputSchemaText.value = next?.inputSchema ? JSON.stringify(next.inputSchema, null, 2) : ''
    outputSchemaText.value = next?.outputSchema ? JSON.stringify(next.outputSchema, null, 2) : ''
    errorText.value = ''
    parseErrorField.value = ''
    activeTab.value = 'route'
    runInputText.value = ''
    runResult.value = null
  })

  // Initialize schema text for the first load too (subscribe fires only on changes)
  if (inputSchemaText.value === '' && definition.value?.inputSchema) {
    inputSchemaText.value = JSON.stringify(definition.value.inputSchema, null, 2)
  }
  if (outputSchemaText.value === '' && definition.value?.outputSchema) {
    outputSchemaText.value = JSON.stringify(definition.value.outputSchema, null, 2)
  }

  const isDirty = (): boolean => {
    const d = draft.value
    const orig = definition.value
    if (!d || !orig) return false
    return JSON.stringify(d) !== JSON.stringify({
      ...orig,
      inputSchema: d.inputSchema,
      outputSchema: d.outputSchema
    })
  }

  const dirtyFlag = createState(isDirty())

  const markDirty = () => { dirtyFlag.value = true }
  const clearDirty = () => { dirtyFlag.value = false }

  // Derived state so the Save button re-renders on dirty *and* saving changes.
  // The button lives inside `reactive(draft, …)` below, which only subscribes to
  // draft — Monaco typing marks dirty without touching draft, so without this
  // the button would never enable.
  const saveState = computed([dirtyFlag, saving], (dirty, isSaving) => ({ dirty, isSaving }))

  const updateMethod = (method: ApiMethod) => {
    if (!draft.value) return
    draft.value = { ...draft.value, method }
    markDirty()
  }

  const updatePath = (value: string) => {
    if (!draft.value) return
    draft.value = { ...draft.value, path: value }
    markDirty()
  }

  const updateDescription = (value: string) => {
    if (!draft.value) return
    draft.value = { ...draft.value, description: value }
    markDirty()
  }

  const addMiddleware = (name: string) => {
    if (!draft.value) return
    const current = draft.value.middleware || []
    if (current.includes(name)) return
    draft.value = { ...draft.value, middleware: [...current, name] }
    markDirty()
  }

  const removeMiddleware = (name: string) => {
    if (!draft.value) return
    const current = draft.value.middleware || []
    draft.value = { ...draft.value, middleware: current.filter(m => m !== name) }
    markDirty()
  }

  const setHandlerKind = (kind: 'script-ref' | 'inline') => {
    if (!draft.value) return
    if (kind === 'script-ref') {
      onUnmountInlineEditor()
      draft.value = {
        ...draft.value,
        handler: { kind: 'script-ref', database: databases.value[0]?.name || '', function: '' }
      }
    } else {
      draft.value = {
        ...draft.value,
        handler: { kind: 'inline', code: '// export default function handler(input) { return {} }\n' }
      }
    }
    markDirty()
  }

  const updateScriptRefDatabase = (value: string) => {
    if (!draft.value || draft.value.handler.kind !== 'script-ref') return
    draft.value = {
      ...draft.value,
      handler: { ...draft.value.handler, database: value }
    }
    markDirty()
  }

  const updateScriptRefFunction = (value: string) => {
    if (!draft.value || draft.value.handler.kind !== 'script-ref') return
    draft.value = {
      ...draft.value,
      handler: { ...draft.value.handler, function: value }
    }
    markDirty()
  }

  // Monaco onChange only marks dirty — actual value is read from the editor at save time
  // to avoid a draft update → reactive re-render → editor remount loop on every keystroke.
  const handleInlineEditorChange = () => {
    markDirty()
  }

  const inlineContainerRef = (el: HTMLElement | SVGElement | null) => {
    if (!(el instanceof HTMLElement)) return
    const d = draft.value
    if (!d || d.handler.kind !== 'inline') return
    const code = d.handler.code
    setTimeout(() => {
      onMountInlineEditor(el, d.name, code, handleInlineEditorChange)
    }, 0)
  }

  const updateSchemaText = (which: 'inputSchema' | 'outputSchema', text: string) => {
    if (which === 'inputSchema') inputSchemaText.value = text
    else outputSchemaText.value = text
    parseErrorField.value = ''
    markDirty()
  }

  const handleSave = async () => {
    const d = draft.value
    if (!d) return
    saving.value = true
    errorText.value = ''

    let inputSchema: object | undefined
    let outputSchema: object | undefined

    const inputText = inputSchemaText.value.trim()
    if (inputText) {
      try {
        inputSchema = JSON.parse(inputText)
      } catch (e: any) {
        parseErrorField.value = 'inputSchema'
        errorText.value = `Input schema is not valid JSON: ${e.message}`
        activeTab.value = 'schemas'
        saving.value = false
        return
      }
    }

    const outputText = outputSchemaText.value.trim()
    if (outputText) {
      try {
        outputSchema = JSON.parse(outputText)
      } catch (e: any) {
        parseErrorField.value = 'outputSchema'
        errorText.value = `Output schema is not valid JSON: ${e.message}`
        activeTab.value = 'schemas'
        saving.value = false
        return
      }
    }

    const next: ApiDefinition = {
      ...d,
      inputSchema,
      outputSchema,
      handler: d.handler.kind === 'inline'
        ? { kind: 'inline', code: onGetInlineValue() }
        : d.handler
    }

    try {
      const saved = await onSave(next)
      if (saved) {
        draft.value = clone(saved)
        clearDirty()
      }
    } catch (e: any) {
      errorText.value = e.message || 'Save failed'
    } finally {
      saving.value = false
    }
  }

  const handleDelete = () => {
    if (!draft.value) return
    onUnmountInlineEditor()
    onDisposeInlineModel(draft.value.name)
    void onDelete(draft.value.name)
  }

  const handleRun = async () => {
    const d = draft.value
    if (!d) return
    running.value = true
    runResult.value = null
    let parsedInput: unknown = undefined
    const trimmed = runInputText.value.trim()
    if (trimmed) {
      try {
        parsedInput = JSON.parse(trimmed)
      } catch (e: any) {
        runResult.value = {
          ok: false,
          error: `Input is not valid JSON: ${e.message}`,
          logs: [],
          durationMs: 0
        }
        running.value = false
        return
      }
    }
    try {
      runResult.value = await onRun(d.name, parsedInput)
    } catch (e: any) {
      runResult.value = {
        ok: false,
        error: e?.message || String(e),
        logs: [],
        durationMs: 0
      }
    } finally {
      running.value = false
    }
  }

  return reactive(draft, (d) => {
    if (!d) {
      return div({ class: 'api-editor api-editor-empty' },
        div({ class: 'api-empty-state' },
          h1({ class: 'page-title' }, 'No API selected'),
          p({ class: 'page-subtitle' }, 'Create an API from the sidebar to start configuring it.')
        )
      )
    }

    const handler = d.handler
    return div({ class: 'api-editor' },
      div({ class: 'api-editor-header' },
        div({ class: 'api-editor-title-row' },
          h1({ class: 'page-title api-editor-title' }, d.name),
          span({ class: 'api-method-badge method-' + d.method.toLowerCase() }, d.method),
          span({ class: 'api-editor-path' }, d.path || '/'),
          d.description
            ? span({ class: 'api-editor-desc' }, d.description)
            : null
        ),
        div({ class: 'api-editor-actions' },
          button({
            class: 'api-btn api-btn-danger',
            onclick: handleDelete,
            title: 'Delete API'
          }, 'Delete'),
          reactive(saveState, ({ dirty, isSaving }) => button({
            class: 'api-btn api-btn-primary',
            onclick: handleSave,
            disabled: !dirty || isSaving,
            style: !dirty || isSaving
              ? 'opacity: 0.5; cursor: not-allowed;'
              : ''
          }, isSaving ? 'Saving…' : 'Save'))
        )
      ),

      reactive(errorText, (err) => err
        ? div({ class: 'api-error' }, err)
        : null),

      reactive(activeTab, (tab) => div({ class: 'api-editor-tab-container' },
        div({ class: 'api-editor-tabs' },
          button({
            class: tab === 'route' ? 'api-editor-tab active' : 'api-editor-tab',
            onclick: () => { activeTab.value = 'route' }
          }, 'Route'),
          button({
            class: tab === 'handler' ? 'api-editor-tab active' : 'api-editor-tab',
            onclick: () => { activeTab.value = 'handler' }
          }, 'Handler'),
          button({
            class: tab === 'schemas' ? 'api-editor-tab active' : 'api-editor-tab',
            onclick: () => { activeTab.value = 'schemas' }
          }, 'Schemas'),
          button({
            class: tab === 'run' ? 'api-editor-tab active' : 'api-editor-tab',
            onclick: () => { activeTab.value = 'run' }
          }, 'Run')
        ),

        tab === 'route'
          ? div({ class: 'api-tab-pane' },
              div({ class: 'api-tab-route' },
                div({ class: 'api-form-row' },
                  div({ class: 'api-form-field' },
                    label({ class: 'api-form-label' }, 'Method'),
                    select({
                      class: 'api-form-select',
                      value: d.method,
                      onchange: (e: Event) => updateMethod((e.target as HTMLSelectElement).value as ApiMethod)
                    },
                      ...API_METHODS.map(m => option({ value: m, selected: m === d.method }, m))
                    )
                  ),
                  div({ class: 'api-form-field api-form-field-grow' },
                    label({ class: 'api-form-label' }, 'Path'),
                    input({
                      type: 'text',
                      class: 'api-form-input',
                      value: d.path,
                      placeholder: '/api/users/:id',
                      oninput: (e: Event) => updatePath((e.target as HTMLInputElement).value)
                    })
                  )
                ),
                div({ class: 'api-form-field' },
                  label({ class: 'api-form-label' }, 'Description'),
                  input({
                    type: 'text',
                    class: 'api-form-input',
                    value: d.description || '',
                    placeholder: 'Short description of what this API does',
                    oninput: (e: Event) => updateDescription((e.target as HTMLInputElement).value)
                  })
                ),
                div({ class: 'api-form-field' },
                  label({ class: 'api-form-label' }, 'Middleware chain'),
                  div({ class: 'middleware-chain' },
                    ...((d.middleware || []).map((name: string, index: number) => {
                      const exists = middleware.value.some(m => m.name === name)
                      return div({ class: 'chain-item' + (exists ? '' : ' chain-item-missing') },
                        span({ class: 'chain-item-index' }, String(index + 1)),
                        span({ class: 'chain-item-name' }, name),
                        button({
                          class: 'chain-item-remove',
                          title: 'Remove from chain',
                          onclick: (e: Event) => { e.stopPropagation(); removeMiddleware(name) }
                        }, CloseIcon())
                      )
                    })),
                    reactive(middleware, (available) => {
                      const used = new Set(d.middleware || [])
                      const unused = available.filter(m => !used.has(m.name))
                      if (unused.length === 0) {
                        return div({ class: 'chain-add chain-add-empty' },
                          middleware.value.length === 0
                            ? 'No middleware in library. Create some in the Middleware view.'
                            : 'All middleware already in chain.'
                        )
                      }
                      return div({ class: 'chain-add' },
                        select({
                          class: 'chain-add-select',
                          value: '',
                          onchange: (e: Event) => {
                            const value = (e.target as HTMLSelectElement).value
                            if (value) addMiddleware(value)
                            ;(e.target as HTMLSelectElement).value = ''
                          }
                        },
                          option({ value: '' }, '+ Add middleware…'),
                          ...unused.map(m => option({ value: m.name }, m.name))
                        )
                      )
                    })
                  )
                )
              )
            )
          : tab === 'handler'
            ? div({ class: 'api-tab-pane' },
                div({ class: 'api-tab-handler' },
                  div({ class: 'api-handler-toggle' },
                    button({
                      class: handler.kind === 'script-ref' ? 'api-tab active' : 'api-tab',
                      onclick: () => setHandlerKind('script-ref')
                    }, 'Script reference'),
                    button({
                      class: handler.kind === 'inline' ? 'api-tab active' : 'api-tab',
                      onclick: () => setHandlerKind('inline')
                    }, 'Inline code')
                  ),

                  handler.kind === 'script-ref'
                    ? div({ class: 'api-form-row' },
                        div({ class: 'api-form-field' },
                          label({ class: 'api-form-label' }, 'Database'),
                          reactive(databases, (dbs) => select({
                            class: 'api-form-select',
                            value: handler.database,
                            onchange: (e: Event) => updateScriptRefDatabase((e.target as HTMLSelectElement).value)
                          },
                            ...dbs.map(db => option({
                              value: db.name,
                              selected: db.name === handler.database
                            }, db.name))
                          ))
                        ),
                        div({ class: 'api-form-field api-form-field-grow' },
                          label({ class: 'api-form-label' }, 'Function'),
                          input({
                            type: 'text',
                            class: 'api-form-input',
                            value: handler.function,
                            placeholder: 'getUser',
                            oninput: (e: Event) => updateScriptRefFunction((e.target as HTMLInputElement).value)
                          })
                        )
                      )
                    : div({ class: 'api-form-field api-handler-inline-field' },
                        label({ class: 'api-form-label' }, 'Handler code'),
                        div({
                          class: 'api-inline-editor-host',
                          ref: inlineContainerRef
                        })
                      )
                )
              )
            : tab === 'schemas'
              ? div({ class: 'api-tab-pane' },
                  div({ class: 'api-schemas' },
                    div({ class: 'api-form-field' },
                      label({ class: 'api-form-label' }, 'Input schema (JSON, optional)'),
                      textarea({
                        class: 'api-form-textarea api-form-schema' + (parseErrorField.value === 'inputSchema' ? ' invalid' : ''),
                        value: inputSchemaText.value,
                        placeholder: '{\n  "type": "object",\n  "properties": { ... }\n}',
                        spellcheck: false,
                        oninput: (e: Event) => updateSchemaText('inputSchema', (e.target as HTMLTextAreaElement).value)
                      })
                    ),
                    div({ class: 'api-form-field' },
                      label({ class: 'api-form-label' }, 'Output schema (JSON, optional)'),
                      textarea({
                        class: 'api-form-textarea api-form-schema' + (parseErrorField.value === 'outputSchema' ? ' invalid' : ''),
                        value: outputSchemaText.value,
                        placeholder: '{\n  "type": "object",\n  "properties": { ... }\n}',
                        spellcheck: false,
                        oninput: (e: Event) => updateSchemaText('outputSchema', (e.target as HTMLTextAreaElement).value)
                      })
                    )
                  )
                )
              : div({ class: 'api-tab-pane api-run-pane' },
                  div({ class: 'api-run-toolbar' },
                    span({ class: 'api-run-toolbar-label' }, 'Test run'),
                    button({
                      class: 'api-btn api-btn-primary',
                      onclick: handleRun,
                      disabled: running.value,
                      style: running.value ? 'opacity: 0.5; cursor: not-allowed;' : ''
                    }, running.value ? 'Running…' : 'Run'),
                    reactive(runResult, (res) => res
                      ? div({ class: 'api-run-meta' },
                          span({ class: 'api-run-status' + (res.ok ? ' ok' : ' fail') }, res.ok ? '✓ OK' : '✗ Failed'),
                          span({ class: 'api-meta-item' }, `${res.durationMs} ms`)
                        )
                      : null)
                  ),
                  div({ class: 'api-run-split' },
                    div({ class: 'api-run-col' },
                      label({ class: 'api-form-label' }, 'Input (JSON, optional)'),
                      textarea({
                        class: 'api-form-textarea api-form-code',
                        value: runInputText.value,
                        placeholder: '{\n  "id": "abc"\n}',
                        spellcheck: false,
                        oninput: (e: Event) => { runInputText.value = (e.target as HTMLTextAreaElement).value }
                      })
                    ),
                    div({ class: 'api-run-col' },
                      reactive(runResult, (res) => !res
                        ? div({ class: 'api-run-placeholder' },
                            'Run the API to see the result, logs, and errors.'
                          )
                        : div({ class: 'api-run-output-body' },
                          res.error
                            ? div({ class: 'api-error' }, res.error)
                            : null,
                          res.result !== undefined && !res.error
                            ? div({ class: 'api-form-field api-run-output-field' },
                                label({ class: 'api-form-label' }, 'Result'),
                                textarea({
                                  class: 'api-form-textarea api-form-code',
                                  value: JSON.stringify(res.result, null, 2),
                                  readonly: true,
                                  spellcheck: false
                                })
                              )
                            : null,
                          Array.isArray(res.logs) && res.logs.length > 0
                            ? div({ class: 'api-form-field' },
                                label({ class: 'api-form-label' }, `Logs (${res.logs.length})`),
                                div({ class: 'api-run-logs' },
                                  ...res.logs.map((entry: any) =>
                                    div({ class: 'api-run-log-entry' },
                                      span({ class: 'api-run-log-level-' + (typeof entry?.level === 'string' ? entry.level : 'log') },
                                        (typeof entry?.level === 'string' ? entry.level.toUpperCase() : 'LOG')),
                                      pre({ class: 'api-run-log-text' },
                                        typeof entry === 'string' ? entry : JSON.stringify(entry))
                                    )
                                  )
                                )
                              )
                            : null
                        ))
                    )
                  )
                )
      )),

      div({ class: 'api-meta' },
        span({ class: 'api-meta-item' }, `Created: ${new Date(d.createdAt).toLocaleString()}`),
        span({ class: 'api-meta-item' }, `Updated: ${new Date(d.updatedAt).toLocaleString()}`)
      )
    )
  })
}
