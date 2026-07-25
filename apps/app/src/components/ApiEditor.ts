import { div, h1, p, pre, button, input, textarea, select, option, span, label } from '@elitjs/el'
import { bindValue, computed, createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { ApiDefinition, ApiMethod, ApiParam, ApiParamType, MiddlewareItem } from '../types'
import { API_METHODS, API_PARAM_TYPES, BODY_METHODS } from '../types'
import { CloseIcon } from '../icons'

export interface ApiEditorProps {
  definition: State<ApiDefinition | null>
  middleware: State<MiddlewareItem[]>
  serverUri: State<string>
  onSave: (definition: ApiDefinition) => Promise<ApiDefinition | null>
  onDelete: (name: string) => void | Promise<void>
  onMountInlineEditor: (container: HTMLElement, name: string, content: string, onChange: (content: string) => void) => void
  onUnmountInlineEditor: () => void
  onSetInlineContent: (name: string, content: string) => void
  onGetInlineValue: () => string
  onDisposeInlineModel: (name: string) => void
  onMountSchemaEditor: (kind: 'input' | 'output' | 'headers', container: HTMLElement, name: string, content: string, onChange: (content: string) => void) => void
  onUnmountSchemaEditors: () => void
  onGetSchemaValue: (kind: 'input' | 'output' | 'headers') => string
  onDisposeSchemaModels: (name: string) => void
}

// Wraps Elit's bindValue with a dirty-tracking side effect. Spread preserves the
// ELIT_NATIVE_BINDING symbol so the native renderer still treats the input as bound.
const bindValueDirty = (state: State<any>, onDirty: () => void) => {
  const binding = bindValue(state)
  const original = binding.onInput as (event: Event) => void
  return {
    ...binding,
    onInput: (event: Event) => {
      original?.(event)
      onDirty()
    }
  }
}

function clone(def: ApiDefinition): ApiDefinition {
  return JSON.parse(JSON.stringify(def))
}

// Extract `:name` path variables from a route path, e.g. "/api/users/:id" → ["id"]
const extractPathVars = (path: string): string[] => {
  const result: string[] = []
  const re = /:([a-zA-Z_][a-zA-Z0-9_]*)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(path)) !== null) result.push(m[1])
  return result
}

// Substitute path variables with the supplied values, e.g. "/api/users/:id" + {id:"abc"} → "/api/users/abc"
const renderUrl = (path: string, values: Record<string, string>): string => {
  return path.replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, (_, name) => {
    const v = values[name]
    return v ? encodeURIComponent(v) : `:${name}`
  })
}

// Build a query string from a {name: value} map, skipping empty values
const renderQueryString = (values: Record<string, string>): string => {
  const entries = Object.entries(values).filter(([, v]) => v !== '' && v != null)
  if (entries.length === 0) return ''
  return '?' + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')
}

// Convert a scriptdb:// URI to its HTTP origin for the Run URL bar.
// scriptdb:// and scriptdb+ws:// are HTTP; scriptdb+wss:// is HTTPS.
const serverHttpOrigin = (uri: string): string => {
  let s = (uri || '').trim()
  if (!s) return ''
  if (s.startsWith('scriptdb+wss://')) s = 'https://' + s.slice('scriptdb+wss://'.length)
  else if (s.startsWith('scriptdb+ws://')) s = 'http://' + s.slice('scriptdb+ws://'.length)
  else if (s.startsWith('scriptdb://')) s = 'http://' + s.slice('scriptdb://'.length)
  try { return new URL(s).origin } catch { return '' }
}

// Origin for the API HTTP server.
// - Cloudflare-tunneled connection (the common deployed case): the API HTTP
//   server is exposed on a SEPARATE tunnel whose subdomain swaps the `dbws`
//   (WebSocket proxy) label for `api`, e.g. `*-dbws-scriptdb.ndkit.com` ->
//   `*-api-scriptdb.ndkit.com`. Rewrite the host instead of the port, otherwise
//   the Run request hits the WS tunnel host and fails with "Failed to fetch".
// - Direct/local connection: the API HTTP server runs on dbPort + 2 (db port N,
//   WS proxy on N+1, API HTTP server on N+2). Matches packages/server/src/index.ts.
const apiHttpOrigin = (uri: string): string => {
  const origin = serverHttpOrigin(uri)
  if (!origin) return ''
  try {
    const u = new URL(origin)
    if (u.hostname.includes('dbws')) {
      u.hostname = u.hostname.replace('dbws', 'api')
      return u.origin
    }
    const port = parseInt(u.port, 10)
    if (Number.isFinite(port) && port > 0) u.port = String(port + 2)
    return u.origin
  } catch { return '' }
}

// Rough byte size of a value, used for the response "size" badge
const approxSize = (value: unknown): number => {
  if (typeof value === 'string') return value.length
  try { return JSON.stringify(value ?? '').length } catch { return 0 }
}

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const normalizeSchema = (value: unknown): string => {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') return JSON.stringify(value, null, 2)
  return ''
}

export function ApiEditor({ definition, middleware, serverUri, onSave, onDelete, onMountInlineEditor, onUnmountInlineEditor, onGetInlineValue, onDisposeInlineModel, onMountSchemaEditor, onUnmountSchemaEditors, onGetSchemaValue, onDisposeSchemaModels }: ApiEditorProps) {
  const draft = createState<ApiDefinition | null>(definition.value ? clone(definition.value) : null)
  const saving = createState(false)
  const errorText = createState('')
  const activeTab = createState<'route' | 'handler' | 'schemas' | 'run'>('route')
  const activeSchemaTab = createState<'headers' | 'body' | 'response'>('headers')
  const activeParamsTab = createState<'query' | 'path'>('query')
  // Per-field states bound via Elit's native binding (preserves focus on re-render).
  // Draft stays as the source of truth at the API level; these mirror the active
  // definition and commit back at save time.
  const pathState = createState<string>(definition.value?.path || '')
  const descriptionState = createState<string>(definition.value?.description || '')
  // Params live in plain JS arrays. Typing mutates the array directly — no state write,
  // so no reactive update, so the params DOM isn't destroyed/recreated (which would
  // lose focus). Structural changes (add/remove row, switch API, switch tab) bump
  // paramsVersion to trigger a re-render.
  const queryParamsPlain: ApiParam[] = (definition.value?.queryParams || []).map(p => ({ ...p }))
  const pathParamsPlain: ApiParam[] = (definition.value?.pathParams || []).map(p => ({ ...p }))
  const paramsVersion = createState(0)
  const paramsDirty = createState(false)
  const getParamsPlain = (kind: 'query' | 'path') => kind === 'query' ? queryParamsPlain : pathParamsPlain
  const bumpParams = () => { paramsVersion.value++ }
  // Re-render trigger for the params section: fires on tab switch or structural change.
  // paramsVersion is intentionally unused inside the callback — its job is just to be
  // subscribed so that bumping it forces a re-render.
  const paramsView = computed(
    [activeParamsTab, paramsVersion],
    (tab, _v) => ({ tab, params: getParamsPlain(tab) })
  )
  const runInputText = createState('')
  const runResult = createState<{ ok: boolean; result?: any; error?: string; logs: any[]; durationMs: number } | null>(null)
  const running = createState(false)
  const runActiveTab = createState<'params' | 'body' | 'headers'>('body')
  const runResponseTab = createState<'body' | 'logs'>('body')
  const responseFormat = createState<'pretty' | 'raw'>('pretty')
  // Per-run request field values. Stored in plain objects keyed by param name so the
  // user can edit them between runs without losing what they typed. Path-variable keys
  // are extracted from the route path on load.
  const runPathVarValues: Record<string, string> = {}
  const runQueryValues: Record<string, string> = {}
  const runHeaderValues: Record<string, string> = {}
  const runPathVarsVersion = createState(0)

  // Sync draft when the loaded definition changes
  definition.subscribe((next) => {
    onUnmountInlineEditor()
    onUnmountSchemaEditors()
    draft.value = next ? clone(next) : null
    pathState.value = next?.path || ''
    descriptionState.value = next?.description || ''
    queryParamsPlain.length = 0
    queryParamsPlain.push(...(next?.queryParams || []).map(p => ({ ...p })))
    pathParamsPlain.length = 0
    pathParamsPlain.push(...(next?.pathParams || []).map(p => ({ ...p })))
    bumpParams()
    paramsDirty.value = false
    errorText.value = ''
    activeTab.value = 'route'
    activeSchemaTab.value = 'headers'
    activeParamsTab.value = 'query'
    runInputText.value = ''
    runResult.value = null
    runActiveTab.value = 'body'
    runResponseTab.value = 'body'
    responseFormat.value = 'pretty'
    // Re-seed per-run field values from the new definition
    Object.keys(runPathVarValues).forEach(k => delete runPathVarValues[k])
    Object.keys(runQueryValues).forEach(k => delete runQueryValues[k])
    Object.keys(runHeaderValues).forEach(k => delete runHeaderValues[k])
    extractPathVars(next?.path || '').forEach(name => { runPathVarValues[name] = '' })
    ;(next?.queryParams || []).forEach(p => { runQueryValues[p.name] = '' })
    ;(next?.pathParams || []).forEach(p => { runPathVarValues[p.name] = '' })
    runPathVarsVersion.value++
  })
  const isDirty = (): boolean => {
    const d = draft.value
    const orig = definition.value
    if (!d || !orig) return false
    const draftWithoutSchemas = {
      ...orig,
      inputSchema: d.inputSchema,
      outputSchema: d.outputSchema
    }
    if (JSON.stringify(d) !== JSON.stringify(draftWithoutSchemas)) return true
    if (paramsDirty.value) return true
    if (pathState.value !== orig.path) return true
    if ((descriptionState.value || '') !== (orig.description || '')) return true
    return false
  }

  const dirtyFlag = createState(isDirty())

  const markDirty = () => { dirtyFlag.value = true }
  const clearDirty = () => { dirtyFlag.value = false }

  // Derived state so the Save button re-renders on dirty *and* saving changes.
  // The button lives inside `reactive(draft, …)` below, which only subscribes to
  // draft — Monaco typing marks dirty without touching draft, so without this
  // the button would never enable. Params edits also mark dirty via paramsDirty.
  const saveState = computed([dirtyFlag, saving, paramsDirty, pathState, descriptionState], (dirty, isSaving, pDirty, _path, _desc) => ({
    dirty: dirty || pDirty,
    isSaving
  }))

  const updateMethod = (method: ApiMethod) => {
    if (!draft.value) return
    draft.value = { ...draft.value, method }
    markDirty()
  }

  // path/description updates come from bindValue (which sets the bound state).
  // We only need to mark dirty — the value already lives in pathState/descriptionState.
  const markPathDirty = () => markDirty()
  const markDescriptionDirty = () => markDirty()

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

  // Mutates the plain params array in place. Used by typing handlers — must NOT
  // write to any State, otherwise the params reactive block re-renders and loses
  // input focus. Only marks dirty; the Save button subscribes to that.
  const setParamField = (kind: 'query' | 'path', index: number, patch: Partial<ApiParam>) => {
    const arr = getParamsPlain(kind)
    arr[index] = { ...arr[index], ...patch }
    paramsDirty.value = true
  }

  const addParam = (kind: 'query' | 'path') => {
    getParamsPlain(kind).push({ name: '', type: 'string', required: false })
    bumpParams()
    paramsDirty.value = true
  }

  const removeParam = (kind: 'query' | 'path', index: number) => {
    const arr = getParamsPlain(kind)
    arr.splice(index, 1)
    bumpParams()
    paramsDirty.value = true
  }

  // Monaco onChange only marks dirty — actual value is read from the editor at save time
  // to avoid a draft update → reactive re-render → editor remount loop on every keystroke.
  const handleInlineEditorChange = () => {
    markDirty()
  }

  const inlineContainerRef = (el: HTMLElement | SVGElement | null) => {
    if (!(el instanceof HTMLElement)) return
    const d = draft.value
    if (!d) return
    const code = d.handler.code
    setTimeout(() => {
      onMountInlineEditor(el, d.name, code, handleInlineEditorChange)
    }, 0)
  }

  const schemaContainerRef = (kind: 'input' | 'output' | 'headers') => (el: HTMLElement | SVGElement | null) => {
    if (!(el instanceof HTMLElement)) return
    const d = draft.value
    if (!d) return
    const content = kind === 'input'
      ? normalizeSchema(d.inputSchema)
      : kind === 'output'
        ? normalizeSchema(d.outputSchema)
        : normalizeSchema(d.headers)
    setTimeout(() => {
      onMountSchemaEditor(kind, el, d.name, content, handleInlineEditorChange)
    }, 0)
  }

  const inputSchemaContainerRef = schemaContainerRef('input')
  const outputSchemaContainerRef = schemaContainerRef('output')
  const headersContainerRef = schemaContainerRef('headers')

  const handleSave = async () => {
    const d = draft.value
    if (!d) return
    saving.value = true
    errorText.value = ''

    const inputSchema = onGetSchemaValue('input').trim() || undefined
    const outputSchema = onGetSchemaValue('output').trim() || undefined
    const headers = onGetSchemaValue('headers').trim() || undefined

    const next: ApiDefinition = {
      ...d,
      path: pathState.value,
      description: descriptionState.value,
      inputSchema,
      outputSchema,
      headers,
      queryParams: queryParamsPlain.map(p => ({ ...p })),
      pathParams: pathParamsPlain.map(p => ({ ...p })),
      handler: { kind: 'inline', code: onGetInlineValue() }
    }

    try {
      const saved = await onSave(next)
      if (saved) {
        draft.value = clone(saved)
        pathState.value = saved.path
        descriptionState.value = saved.description || ''
        queryParamsPlain.length = 0
        queryParamsPlain.push(...(saved.queryParams || []).map(p => ({ ...p })))
        pathParamsPlain.length = 0
        pathParamsPlain.push(...(saved.pathParams || []).map(p => ({ ...p })))
        bumpParams()
        paramsDirty.value = false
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
    onUnmountSchemaEditors()
    onDisposeInlineModel(draft.value.name)
    onDisposeSchemaModels(draft.value.name)
    void onDelete(draft.value.name)
  }

  const handleRun = async () => {
    const d = draft.value
    if (!d) return
    running.value = true
    runResult.value = null
    const trimmed = runInputText.value.trim()
    let parsedInput: unknown = undefined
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
    const origin = apiHttpOrigin(serverUri.value)
    const url = origin + renderUrl(d.path, runPathVarValues) + renderQueryString(runQueryValues)
    const start = Date.now()
    try {
      const res = await fetch(url, {
        method: d.method,
        headers: { 'Content-Type': 'application/json' },
        body: trimmed ? JSON.stringify(parsedInput) : undefined
      })
      let data: any = null
      try {
        data = await res.json()
      } catch {
        data = { ok: false, error: `Response is not valid JSON (status ${res.status})`, logs: [], durationMs: Date.now() - start }
      }
      runResult.value = {
        ok: !!data?.ok,
        result: data?.result,
        error: data?.error,
        logs: Array.isArray(data?.logs) ? data.logs : [],
        durationMs: typeof data?.durationMs === 'number' ? data.durationMs : (Date.now() - start)
      }
    } catch (e: any) {
      runResult.value = {
        ok: false,
        error: e?.message || String(e),
        logs: [],
        durationMs: Date.now() - start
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
                      placeholder: '/api/users/:id',
                      ...bindValueDirty(pathState, markPathDirty)
                    })
                  )
                ),
                div({ class: 'api-form-field' },
                  label({ class: 'api-form-label' }, 'Description'),
                  input({
                    type: 'text',
                    class: 'api-form-input',
                    placeholder: 'Short description of what this API does',
                    ...bindValueDirty(descriptionState, markDescriptionDirty)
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
                ),
                div({ class: 'api-form-field' },
                  label({ class: 'api-form-label' }, 'Params'),
                  reactive(paramsView, ({ tab: paramsTab, params }) => {
                    return div({ class: 'api-params' },
                      div({ class: 'api-editor-tabs api-params-tabs' },
                        button({
                          class: paramsTab === 'query' ? 'api-editor-tab active' : 'api-editor-tab',
                          onclick: () => { activeParamsTab.value = 'query' }
                        }, 'Query Params'),
                        button({
                          class: paramsTab === 'path' ? 'api-editor-tab active' : 'api-editor-tab',
                          onclick: () => { activeParamsTab.value = 'path' }
                        }, 'Path Variables')
                      ),
                      params.length === 0
                        ? div({ class: 'api-params-empty' },
                            paramsTab === 'query'
                              ? 'No query params. Add one to document the query string this API accepts.'
                              : 'No path variables. Add one to document the path segments this API expects.'
                          )
                        : div({ class: 'api-params-table' },
                            div({ class: 'api-params-row api-params-header' },
                              span({ class: 'api-params-cell api-params-cell-name' }, 'Name'),
                              span({ class: 'api-params-cell api-params-cell-type' }, 'Type'),
                              span({ class: 'api-params-cell api-params-cell-required' }, 'Required'),
                              span({ class: 'api-params-cell api-params-cell-desc' }, 'Description'),
                              span({ class: 'api-params-cell api-params-cell-actions' }, '')
                            ),
                            ...params.map((param: ApiParam, index: number) => div({ class: 'api-params-row' },
                                input({
                                  type: 'text',
                                  class: 'api-params-cell api-params-cell-name api-form-input',
                                  value: param.name,
                                  placeholder: paramsTab === 'query' ? 'limit' : 'id',
                                  oninput: (e: Event) => setParamField(paramsTab, index, { name: (e.target as HTMLInputElement).value })
                                }),
                                select({
                                  class: 'api-params-cell api-params-cell-type api-form-select',
                                  value: param.type,
                                  onchange: (e: Event) => setParamField(paramsTab, index, { type: (e.target as HTMLSelectElement).value as ApiParamType })
                                },
                                  ...API_PARAM_TYPES.map(t => option({ value: t, selected: t === param.type }, t))
                                ),
                                label({ class: 'api-params-cell api-params-cell-required api-params-checkbox' },
                                  input({
                                    type: 'checkbox',
                                    checked: param.required,
                                    onchange: (e: Event) => setParamField(paramsTab, index, { required: (e.target as HTMLInputElement).checked })
                                  })
                                ),
                                input({
                                  type: 'text',
                                  class: 'api-params-cell api-params-cell-desc api-form-input',
                                  value: param.description || '',
                                  placeholder: 'Optional notes',
                                  oninput: (e: Event) => setParamField(paramsTab, index, { description: (e.target as HTMLInputElement).value })
                                }),
                                button({
                                  class: 'api-params-cell api-params-cell-actions api-params-remove',
                                  title: 'Remove param',
                                  onclick: (e: Event) => { e.stopPropagation(); removeParam(paramsTab, index) }
                                }, CloseIcon())
                              ))
                          ),
                      button({
                        class: 'api-btn api-btn-ghost api-params-add',
                        onclick: () => addParam(paramsTab)
                      }, `+ Add ${paramsTab === 'query' ? 'query param' : 'path variable'}`)
                    )
                  })
                )
              )
            )
          : tab === 'handler'
            ? div({ class: 'api-tab-pane' },
                div({ class: 'api-tab-handler' },
                  div({ class: 'api-form-field api-handler-inline-field' },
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
                  reactive(activeSchemaTab, (schemaTab) => {
                    const showBody = BODY_METHODS.includes(d.method)
                    const effectiveTab = schemaTab === 'body' && !showBody ? 'headers' : schemaTab
                    return div({ class: 'api-schemas' },
                      div({ class: 'api-editor-tabs api-schema-tabs' },
                        button({
                          class: effectiveTab === 'headers' ? 'api-editor-tab active' : 'api-editor-tab',
                          onclick: () => { activeSchemaTab.value = 'headers' }
                        }, 'Headers'),
                        showBody
                          ? button({
                              class: effectiveTab === 'body' ? 'api-editor-tab active' : 'api-editor-tab',
                              onclick: () => { activeSchemaTab.value = 'body' }
                            }, 'Body')
                          : null,
                        button({
                          class: effectiveTab === 'response' ? 'api-editor-tab active' : 'api-editor-tab',
                          onclick: () => { activeSchemaTab.value = 'response' }
                        }, 'Response')
                      ),
                      effectiveTab === 'body'
                        ? div({ class: 'api-form-field api-schema-field' },
                            label({ class: 'api-form-label' }, 'Body (TypeScript, optional)'),
                            div({
                              class: 'api-inline-editor-host',
                              ref: inputSchemaContainerRef
                            })
                          )
                        : effectiveTab === 'response'
                          ? div({ class: 'api-form-field api-schema-field' },
                              label({ class: 'api-form-label' }, 'Response (TypeScript, optional)'),
                              div({
                                class: 'api-inline-editor-host',
                                ref: outputSchemaContainerRef
                              })
                            )
                          : div({ class: 'api-form-field api-schema-field' },
                              label({ class: 'api-form-label' }, 'Headers (TypeScript, optional)'),
                              div({
                                class: 'api-inline-editor-host',
                                ref: headersContainerRef
                              })
                            )
                    )
                  })
                )
              : div({ class: 'api-tab-pane api-run-pane' },
                  div({ class: 'pm-url-bar' },
                    div({ class: 'pm-method-badge method-' + d.method.toLowerCase() }, d.method),
                    div({ class: 'pm-url-input-wrap' },
                      reactive(runPathVarsVersion, () => {
                        const origin = apiHttpOrigin(serverUri.value)
                        const base = renderUrl(d.path, runPathVarValues)
                        const qs = renderQueryString(runQueryValues)
                        return input({
                          type: 'text',
                          class: 'pm-url-input',
                          value: origin + base + qs,
                          readonly: true,
                          spellcheck: false
                        })
                      })
                    ),
                    button({
                      class: 'pm-send-btn',
                      onclick: handleRun,
                      disabled: running.value
                    }, running.value ? 'Sending…' : 'Send')
                  ),

                  div({ class: 'pm-request' },
                    reactive(runActiveTab, (runTab) => div({ class: 'api-editor-tabs pm-request-tabs' },
                      button({
                        class: runTab === 'params' ? 'api-editor-tab active' : 'api-editor-tab',
                        onclick: () => { runActiveTab.value = 'params' }
                      }, 'Params', reactive(runPathVarsVersion, () => span({ class: 'pm-tab-count' }, String(
                        Object.values(runPathVarValues).filter(v => v).length
                        + Object.values(runQueryValues).filter(v => v).length
                      ) || ''))),
                      button({
                        class: runTab === 'body' ? 'api-editor-tab active' : 'api-editor-tab',
                        onclick: () => { runActiveTab.value = 'body' }
                      }, 'Body'),
                      button({
                        class: runTab === 'headers' ? 'api-editor-tab active' : 'api-editor-tab',
                        onclick: () => { runActiveTab.value = 'headers' }
                      }, 'Headers')
                    )),

                    reactive(runActiveTab, (runTab) => runTab === 'params'
                      ? reactive(runPathVarsVersion, () => {
                          const pathVarNames = extractPathVars(d.path)
                          const queryNames = queryParamsPlain.map(p => p.name)
                          const hasAny = pathVarNames.length > 0 || queryNames.length > 0
                          if (!hasAny) {
                            return div({ class: 'pm-empty' },
                              'No params declared. Add query params or path variables in the Route tab.'
                            )
                          }
                          return div({ class: 'pm-section' },
                            pathVarNames.length > 0
                              ? div({ class: 'pm-section-group' },
                                  div({ class: 'pm-section-title' }, 'Path Variables'),
                                  ...pathVarNames.map(name => div({ class: 'pm-kv-row' },
                                    div({ class: 'pm-kv-key' }, name),
                                    input({
                                      type: 'text',
                                      class: 'pm-kv-value',
                                      value: runPathVarValues[name] || '',
                                      placeholder: `value for ${name}`,
                                      oninput: (e: Event) => {
                                        runPathVarValues[name] = (e.target as HTMLInputElement).value
                                        runPathVarsVersion.value++
                                      }
                                    })
                                  ))
                                )
                              : null,
                            queryNames.length > 0
                              ? div({ class: 'pm-section-group' },
                                  div({ class: 'pm-section-title' }, 'Query Params'),
                                  ...queryNames.map(name => div({ class: 'pm-kv-row' },
                                    div({ class: 'pm-kv-key' }, name),
                                    input({
                                      type: 'text',
                                      class: 'pm-kv-value',
                                      value: runQueryValues[name] || '',
                                      placeholder: `value for ${name}`,
                                      oninput: (e: Event) => {
                                        runQueryValues[name] = (e.target as HTMLInputElement).value
                                        runPathVarsVersion.value++
                                      }
                                    })
                                  ))
                                )
                              : null,
                            div({ class: 'pm-hint' },
                              'Note: ScriptDB executes the handler function directly — query and path values are for URL preview only. Pass them through the Body tab if your handler needs them as input.')
                          )
                        })
                      : runTab === 'body'
                        ? div({ class: 'pm-body-pane' },
                            div({ class: 'pm-body-toolbar' },
                              span({ class: 'pm-body-tag' }, 'raw'),
                              span({ class: 'pm-body-tag pm-body-tag-lang' }, 'JSON')
                            ),
                            textarea({
                              class: 'api-form-textarea api-form-code pm-body-editor',
                              value: runInputText.value,
                              placeholder: '{\n  "id": "abc"\n}',
                              spellcheck: false,
                              oninput: (e: Event) => { runInputText.value = (e.target as HTMLTextAreaElement).value }
                            })
                          )
                        : div({ class: 'pm-headers-pane' },
                            d.headers && d.headers.trim()
                              ? pre({ class: 'pm-headers-schema' }, d.headers.trim())
                              : div({ class: 'pm-empty' },
                                  'No headers schema declared. Add one in the Schemas tab.'
                                )
                          )
                    )
                  ),

                  reactive(runResult, (res) => div({ class: 'pm-response' },
                    div({ class: 'pm-response-header' },
                      span({ class: 'pm-response-title' }, 'Response'),
                      res
                        ? div({ class: 'pm-response-meta' },
                            span({ class: 'pm-status-badge ' + (res.ok ? 'pm-status-ok' : 'pm-status-fail') },
                              res.ok ? '200 OK' : 'Error'),
                            span({ class: 'pm-meta-item' }, `Time: ${res.durationMs} ms`),
                            span({ class: 'pm-meta-item' }, `Size: ${formatBytes(approxSize(res.result))}`)
                          )
                        : null
                    ),
                    res
                      ? res.error
                        ? div({ class: 'api-error pm-response-error' }, res.error)
                        : div({ class: 'pm-response-body' },
                            reactive(runResponseTab, (respTab) => div({ class: 'pm-response-tabs' },
                              button({
                                class: respTab === 'body' ? 'api-editor-tab active' : 'api-editor-tab',
                                onclick: () => { runResponseTab.value = 'body' }
                              }, 'Body'),
                              button({
                                class: respTab === 'logs' ? 'api-editor-tab active' : 'api-editor-tab',
                                onclick: () => { runResponseTab.value = 'logs' }
                              }, `Logs${res.logs && res.logs.length ? ` (${res.logs.length})` : ''}`)
                            )),
                            reactive(runResponseTab, (respTab) => respTab === 'logs'
                              ? (Array.isArray(res.logs) && res.logs.length > 0
                                  ? div({ class: 'api-run-logs' },
                                      ...res.logs.map((entry: any) =>
                                        div({ class: 'api-run-log-entry' },
                                          span({ class: 'api-run-log-level-' + (typeof entry?.level === 'string' ? entry.level : 'log') },
                                            (typeof entry?.level === 'string' ? entry.level.toUpperCase() : 'LOG')),
                                          pre({ class: 'api-run-log-text' },
                                            typeof entry === 'string' ? entry : JSON.stringify(entry))
                                        )
                                      )
                                    )
                                  : div({ class: 'pm-empty' }, 'No logs captured during this run.'))
                              : div({ class: 'pm-response-output' },
                                  reactive(responseFormat, (fmt) => div({ class: 'pm-response-toolbar' },
                                    button({
                                      class: fmt === 'pretty' ? 'pm-format-btn active' : 'pm-format-btn',
                                      onclick: () => { responseFormat.value = 'pretty' }
                                    }, 'Pretty'),
                                    button({
                                      class: fmt === 'raw' ? 'pm-format-btn active' : 'pm-format-btn',
                                      onclick: () => { responseFormat.value = 'raw' }
                                    }, 'Raw')
                                  )),
                                  reactive(responseFormat, (fmt2) => pre({ class: 'pm-response-output-body' },
                                    fmt2 === 'pretty'
                                      ? JSON.stringify(res.result, null, 2)
                                      : JSON.stringify(res.result)
                                  ))
                                ))
                          )
                      : div({ class: 'pm-response-empty' },
                          'Hit Send to execute the handler and see the response.'
                        )
                  ))
                )
      )),

      div({ class: 'api-meta' },
        span({ class: 'api-meta-item' }, `Created: ${new Date(d.createdAt).toLocaleString()}`),
        span({ class: 'api-meta-item' }, `Updated: ${new Date(d.updatedAt).toLocaleString()}`)
      )
    )
  })
}
