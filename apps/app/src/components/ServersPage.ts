import { button, code, div, form, h1, h2, input, label, option, p, select, span, strong } from '@elitjs/el'
import { bindValue, createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { CheckIcon, CopyIcon, DatabaseIcon, PencilIcon, PlusIcon, PowerIcon, ServerIcon, TrashIcon } from '../icons'
import {
  serversApi,
  type ScriptDBServerDomain,
  type ScriptDBServerList,
  type ScriptDBServerSummary
} from '../databaseFleetApi'

export interface ServersPageProps {
  oauthToken: State<string>
  serverHost: State<string>
}

type ServersState =
  | { kind: 'loading' }
  | { kind: 'ready'; data: ScriptDBServerList }
  | { kind: 'error'; message: string }

type UserDraft = {
  id: number
  username: State<string>
  password: State<string>
}

type OriginDraft = {
  id: number
  value: State<string>
}

export function ServersPage({ oauthToken, serverHost }: ServersPageProps) {
  const state = createState<ServersState>({ kind: 'loading' })
  const busyId = createState('')
  const createBusy = createState(false)
  const createError = createState('')
  const editingId = createState('')
  const editError = createState('')
  const name = createState('')
  const storageGi = createState('1')
  const memoryMi = createState('1024')
  const cpuM = createState('1000')
  const authMode = createState<'none' | 'users'>('none')
  const selectedDomainIds = createState<string[]>([])
  let nextUserId = 1
  const seedUser = (): UserDraft => ({
    id: nextUserId++,
    username: createState(''),
    password: createState('')
  })
  const users = createState<UserDraft[]>([seedUser()])
  let nextOriginId = 1
  const seedOrigin = (value = ''): OriginDraft => ({
    id: nextOriginId++,
    value: createState(value)
  })
  const corsAllowOrigins = createState<OriginDraft[]>([seedOrigin()])
  let loadSequence = 0

  const reload = async (preserveForm = true) => {
    const requestSequence = ++loadSequence
    const token = oauthToken.value
    if (!token) {
      console.log('[reload] NO TOKEN -> stays loading (login did not deliver a token)')
      state.value = { kind: 'loading' }
      return
    }
    state.value = { kind: 'loading' }
    try {
      const data = await serversApi.list(serverHost.value, token)
      if (requestSequence !== loadSequence || token !== oauthToken.value) return
      console.log('[reload] list OK -> ready')
      state.value = { kind: 'ready', data }
      selectedDomainIds.value = selectedDomainIds.value.filter((id) =>
        data.domains.some((domain) => domain.id === id && !domain.isDefault)
      )
      if (!preserveForm || !storageGi.value) {
        storageGi.value = String(Math.max(
          1,
          Math.ceil(storageSizeToGi(data.defaults.storageSize) ?? 1)
        ))
      }
      if (!preserveForm || !memoryMi.value) memoryMi.value = String(data.defaults.memoryMi)
      if (!preserveForm || !cpuM.value) cpuM.value = String(data.defaults.cpuM)
    } catch (error: any) {
      if (requestSequence !== loadSequence || token !== oauthToken.value) return
      console.log('[reload] list ERROR:', error?.message || String(error))
      state.value = { kind: 'error', message: error?.message || String(error) }
    }
  }

  const addUser = () => {
    users.value = [...users.value, seedUser()]
  }

  const removeUser = (id: number) => {
    if (users.value.length === 1) {
      users.value = [seedUser()]
      return
    }
    users.value = users.value.filter((user) => user.id !== id)
  }

  const addOrigin = () => {
    corsAllowOrigins.value = [...corsAllowOrigins.value, seedOrigin()]
  }

  const removeOrigin = (id: number) => {
    if (corsAllowOrigins.value.length === 1) {
      corsAllowOrigins.value = [seedOrigin()]
      return
    }
    corsAllowOrigins.value = corsAllowOrigins.value.filter((origin) => origin.id !== id)
  }

  const collectCorsAllowOrigins = (): string[] =>
    Array.from(new Set(
      corsAllowOrigins.value
        .map((origin) => origin.value.value.trim())
        .filter((value) => value.length > 0)
    ))

  const createServer = async (event: Event) => {
    event.preventDefault()
    if (createBusy.value) return
    createBusy.value = true
    createError.value = ''
    try {
      await serversApi.create(serverHost.value, oauthToken.value, {
        name: name.value.trim(),
        storageSize: `${storageGi.value}Gib`,
        memoryMi: Number(memoryMi.value),
        cpuM: Number(cpuM.value),
        authMode: authMode.value,
        domainIds: selectedDomainIds.value,
        users: authMode.value === 'users'
          ? users.value.map((user) => ({ username: user.username.value.trim(), password: user.password.value }))
          : [],
        corsAllowOrigins: collectCorsAllowOrigins()
      })
      name.value = ''
      users.value = [seedUser()]
      corsAllowOrigins.value = [seedOrigin()]
      await reload()
    } catch (error: any) {
      createError.value = error?.message || String(error)
    } finally {
      createBusy.value = false
    }
  }

  const resetForm = () => {
    name.value = ''
    storageGi.value = state.value.kind === 'ready'
      ? String(Math.max(1, Math.ceil(storageSizeToGi(state.value.data.defaults.storageSize) ?? 1)))
      : '1'
    memoryMi.value = state.value.kind === 'ready'
      ? String(state.value.data.defaults.memoryMi)
      : '1024'
    cpuM.value = state.value.kind === 'ready'
      ? String(state.value.data.defaults.cpuM)
      : '1000'
    authMode.value = 'none'
    selectedDomainIds.value = []
    users.value = [seedUser()]
    corsAllowOrigins.value = [seedOrigin()]
  }

  const startEdit = (server: ScriptDBServerSummary) => {
    if (state.value.kind !== 'ready') return
    const data = state.value.data
    editingId.value = server.id
    editError.value = ''
    name.value = server.name
    storageGi.value = String(Math.max(1, Math.ceil(storageSizeToGi(server.storageSize) ?? 1)))
    memoryMi.value = String(server.resources.memoryMi ?? data.defaults.memoryMi)
    cpuM.value = String(server.resources.cpuM ?? data.defaults.cpuM)
    authMode.value = server.authMode
    const domainIdByName = new Map(data.domains.map((domain) => [domain.domain, domain.id]))
    selectedDomainIds.value = server.publicEndpoints
      .map((endpoint) => domainIdByName.get(endpoint.domain))
      .filter((id): id is string => Boolean(id))
    users.value = [seedUser()]
    const origins = Array.isArray(server.corsAllowOrigins)
      ? server.corsAllowOrigins.filter(Boolean)
      : []
    corsAllowOrigins.value = origins.length > 0
      ? origins.map((value) => seedOrigin(value))
      : [seedOrigin()]
  }

  const cancelEdit = () => {
    editingId.value = ''
    editError.value = ''
    resetForm()
  }

  const saveEdit = async (event: Event) => {
    event.preventDefault()
    if (createBusy.value || !editingId.value) return
    createBusy.value = true
    editError.value = ''
    try {
      await serversApi.update(serverHost.value, oauthToken.value, editingId.value, {
        storageSize: `${storageGi.value}Gib`,
        memoryMi: Number(memoryMi.value),
        cpuM: Number(cpuM.value),
        authMode: authMode.value,
        domainIds: selectedDomainIds.value,
        users: authMode.value === 'users'
          ? users.value.map((user) => ({ username: user.username.value.trim(), password: user.password.value }))
          : [],
        corsAllowOrigins: collectCorsAllowOrigins()
      })
      editingId.value = ''
      resetForm()
      await reload()
    } catch (error: any) {
      editError.value = error?.message || String(error)
    } finally {
      createBusy.value = false
    }
  }

  const restartServer = async (server: ScriptDBServerSummary) => {
    if (busyId.value) return
    busyId.value = server.id
    try {
      await serversApi.restart(serverHost.value, oauthToken.value, server.id)
      await reload()
    } catch (error: any) {
      window.alert(error?.message || String(error))
    } finally {
      busyId.value = ''
    }
  }

  const removeServer = async (server: ScriptDBServerSummary) => {
    if (!window.confirm(
      `Delete "${server.name}", its stored database data, and all Cloudflare hostnames? This cannot be undone.`
    )) return
    busyId.value = server.id
    try {
      await serversApi.remove(serverHost.value, oauthToken.value, server.id)
      await reload()
    } catch (error: any) {
      window.alert(error?.message || String(error))
    } finally {
      busyId.value = ''
    }
  }

  const serverCard = (server: ScriptDBServerSummary) =>
    div({ class: 'servers-card' },
      div({ class: 'servers-card-header' },
        div({ class: `servers-status-icon ${server.status}` }, ServerIcon(20)),
        div({ class: 'servers-card-title-block' },
          div({ class: 'servers-card-title-row' },
            strong({ class: 'servers-card-name' }, server.name),
            span({ class: `servers-status-badge ${server.status}` },
              span({ class: 'servers-status-dot' }),
              server.status
            )
          )
        ),
        reactive(busyId, (activeId) =>
          reactive(editingId, (currentEditingId) =>
            div({ class: 'servers-card-actions' },
              button({
                class: 'servers-secondary-btn',
                disabled: Boolean(activeId) || Boolean(currentEditingId),
                onclick: () => startEdit(server),
                title: 'Edit server resources, auth, and domains'
              }, PencilIcon(13), 'Edit'),
              button({
                class: 'servers-secondary-btn',
                disabled: Boolean(activeId) || Boolean(currentEditingId),
                onclick: () => { void restartServer(server) },
                title: 'Restart server'
              }, PowerIcon(13), activeId === server.id ? 'Working…' : 'Restart'),
              button({
                class: 'servers-danger-btn',
                disabled: Boolean(activeId) || Boolean(currentEditingId),
                onclick: () => { void removeServer(server) },
                title: 'Delete server and data'
              }, TrashIcon(13), 'Delete')
            )
          )
        )
      ),
      div({ class: 'servers-card-stats' },
        div(span('Replicas'), strong(`${server.readyReplicas}/${server.replicas}`)),
        div(span('Storage'), strong(formatStorageDisplay(server.storageSize))),
        div(span('Memory limit'), strong(formatLimit(server.resources.memoryMi, 'Mib'))),
        div(span('CPU limit'), strong(formatLimit(server.resources.cpuM, 'm'))),
        div(span('Authentication'), strong(server.authMode === 'none' ? 'No authentication' : `${server.userCount} user${server.userCount === 1 ? '' : 's'}`))
      ),
      renderCorsAllowSummary(server.corsAllowOrigins),
      div({ class: 'servers-endpoints' },
        ...(server.publicEndpoints.length === 0
          ? [
              endpointRow('Database', server.endpoints.database),
              endpointRow('WebSocket', server.endpoints.websocket),
              endpointRow('HTTP API', server.endpoints.api)
            ]
          : []),
        ...server.publicEndpoints.map((endpoint) =>
          div({ class: 'servers-public-domain' },
            div({ class: 'servers-public-domain-title' },
              span({ class: 'servers-public-dot' }),
              strong(endpoint.domain)
            ),
            endpointRow('Secure WebSocket', endpoint.websocket),
            endpointRow('HTTP API', endpoint.api)
          )
        )
      )
    )

  oauthToken.subscribe((token) => {
    loadSequence += 1
    busyId.value = ''
    createError.value = ''
    state.value = { kind: 'loading' }
    if (token) void reload(false)
  })

  if (oauthToken.value) void reload(false)

  return div({ class: 'page page-servers' },
    div({ class: 'servers-page-inner' },
      div({ class: 'servers-page-header' },
        div({ class: 'servers-page-heading' },
          div({ class: 'servers-page-icon' }, DatabaseIcon(24)),
          div(
            h1({ class: 'servers-page-title' }, 'Database Servers'),
            p({ class: 'servers-page-subtitle' }, 'Create and manage isolated ScriptDB servers in the ScriptDB cluster.')
          )
        ),
        button({ class: 'servers-secondary-btn', onclick: () => { void reload() } }, 'Refresh')
      ),
      div({ class: 'servers-layout' },
        sectionList(state, serverCard, reload),
        form({ class: 'servers-create-panel', onsubmit: (event: Event) => editingId.value ? saveEdit(event) : createServer(event) },
          reactive(editingId, (editId) =>
            div({ class: 'servers-create-heading' },
              div({ class: 'servers-create-icon' }, editId ? PencilIcon(17) : PlusIcon(17)),
              div(
                h2(editId ? 'Edit server' : 'Create server'),
                p(editId
                  ? 'Storage, resources, auth, and domains. Saving restarts the server briefly.'
                  : 'Deploy a new database server.')
              )
            )
          ),
          reactive(editingId, (editId) =>
            label({ class: 'servers-field' },
              span('Server name'),
              input({
                type: 'text',
                value: name.value,
                placeholder: 'production-db',
                required: true,
                maxlength: 45,
                autocomplete: 'off',
                readonly: Boolean(editId),
                ...bindValue(name)
              }),
              smallHint(editId
                ? 'Name cannot be changed after creation.'
                : 'Lowercase letters, numbers, and hyphens.')
            )
          ),
          reactive(state, (current) => current.kind === 'ready'
            ? renderSpecFields(current.data, memoryMi, cpuM, storageGi)
            : div({ class: 'servers-spec-loading' }, 'Loading resource limits…')
          ),
          reactive(state, (current) => current.kind === 'ready'
            ? renderDomainPicker(current.data.domains, selectedDomainIds)
            : div({ class: 'servers-domain-loading' }, 'Loading Cloudflare domains…')
          ),
          label({ class: 'servers-field' },
            span('ScriptDB authentication'),
            select({
              value: authMode.value,
              onchange: (event: Event) => {
                authMode.value = (event.target as HTMLSelectElement).value === 'users' ? 'users' : 'none'
              }
            },
              option({ value: 'none' }, 'No authentication'),
              option({ value: 'users' }, 'Username and password')
            )
          ),
          reactive(authMode, (mode) => mode === 'users'
            ? div({ class: 'servers-users-section' },
                div({ class: 'servers-users-header' },
                  div(
                    strong('Users'),
                    p('Add one or more accounts for this server.')
                  ),
                  button({ type: 'button', class: 'servers-secondary-btn', onclick: addUser }, PlusIcon(12), 'Add user')
                ),
                reactive(users, (items) => div({ class: 'servers-users-list' },
                  ...items.map((user) =>
                    div({ class: 'servers-user-row' },
                      input({
                        type: 'text',
                        placeholder: 'Username',
                        autocomplete: 'off',
                        ...bindValue(user.username)
                      }),
                      input({
                        type: 'password',
                        placeholder: 'Password',
                        autocomplete: 'new-password',
                        ...bindValue(user.password)
                      }),
                      button({
                        type: 'button',
                        class: 'servers-user-remove',
                        title: 'Remove user',
                        onclick: () => removeUser(user.id)
                      }, TrashIcon(13))
                    )
                  )
                ))
              )
            : div({ class: 'servers-auth-note' },
                strong('Anonymous access enabled'),
                p('Anyone who can reach this server can connect without a username or password.')
              )
          ),
          div({ class: 'servers-cors-section' },
            div({ class: 'servers-cors-header' },
              div(
                strong('CORS allow origins'),
                p('Origins allowed to call this server\'s HTTP API from a browser. Empty list blocks all cross-origin requests.')
              ),
              button({ type: 'button', class: 'servers-secondary-btn', onclick: addOrigin }, PlusIcon(12), 'Add origin')
            ),
            reactive(corsAllowOrigins, (items) => div({ class: 'servers-cors-list' },
              ...items.map((origin) =>
                div({ class: 'servers-cors-row' },
                  input({
                    type: 'url',
                    placeholder: 'https://example.com',
                    autocomplete: 'off',
                    ...bindValue(origin.value)
                  }),
                  button({
                    type: 'button',
                    class: 'servers-user-remove',
                    title: 'Remove origin',
                    onclick: () => removeOrigin(origin.id)
                  }, TrashIcon(13))
                )
              )
            ))
          ),
          reactive(createError, (message) => message ? p({ class: 'servers-form-error' }, message) : null),
          reactive(editError, (message) => message ? p({ class: 'servers-form-error' }, message) : null),
          reactive(editingId, (editId) =>
            reactive(state, (current) =>
              reactive(storageGi, (requestedStorage) =>
                reactive(memoryMi, (requestedMemory) =>
                  reactive(cpuM, (requestedCpu) =>
                    reactive(createBusy, (busy) => {
                      const editingServer = editId && current.kind === 'ready'
                        ? current.data.servers.find((server) => server.id === editId)
                        : null
                      const blocked = current.kind === 'ready'
                        ? editId
                          ? editQuotaBlockReason(
                              current.data,
                              editingServer,
                              requestedStorage,
                              requestedMemory,
                              requestedCpu
                            )
                          : quotaBlockReason(
                              current.data,
                              requestedStorage,
                              requestedMemory,
                              requestedCpu
                            )
                        : ''
                      console.log('[create-btn] busy:', busy, '| blocked:', JSON.stringify(blocked), '| kind:', current.kind)
                      return div({ class: 'servers-create-submit' },
                        blocked ? p({ class: 'servers-quota-blocked' }, blocked) : null,
                        div({ class: 'servers-create-actions' },
                          editId
                            ? button({
                                type: 'button',
                                class: 'servers-secondary-btn',
                                onclick: cancelEdit,
                                disabled: busy
                              }, 'Cancel')
                            : null,
                          button({
                            class: 'servers-primary-btn',
                            type: 'submit',
                            disabled: busy || Boolean(blocked)
                          },
                            ServerIcon(15),
                            busy
                              ? (editId ? 'Saving…' : 'Creating server…')
                              : (editId ? 'Save changes' : 'Create server')
                          )
                        )
                      )
                    })
                  )
                )
              )
            )
          )
        )
      )
    )
  )
}

function sectionList(
  state: State<ServersState>,
  renderCard: (server: ScriptDBServerSummary) => ReturnType<typeof div>,
  reload: () => Promise<void>
) {
  return div({ class: 'servers-list-panel' },
    div({ class: 'servers-list-heading' },
      div(
        h2('Your servers'),
        p('Servers and storage are kept inside the dedicated ScriptDB cluster.')
      )
    ),
    reactive(state, (current) => {
      if (current.kind === 'loading') {
        return div({ class: 'servers-loading' }, span({ class: 'servers-spinner' }), 'Loading servers…')
      }
      if (current.kind === 'error') {
        return div({ class: 'servers-error-state' },
          ServerIcon(26),
          strong('Could not load servers'),
          p(current.message),
          button({ class: 'servers-secondary-btn', onclick: () => { void reload() } }, 'Try again')
        )
      }
      return div(
        renderQuota(current.data),
        current.data.servers.length === 0
          ? div({ class: 'servers-empty-state' },
              div({ class: 'servers-empty-icon' }, ServerIcon(28)),
              strong('No database servers yet'),
              p('Use the form on the right to create your first ScriptDB server.')
            )
          : div({ class: 'servers-card-list' }, ...current.data.servers.map(renderCard))
      )
    })
  )
}

function renderQuota(data: ScriptDBServerList) {
  const { limits, usage } = data.quota
  return div({ class: 'servers-quota' },
    div({ class: 'servers-quota-heading' },
      div(
        strong('Usage & limits'),
        p('Allocated resources for your Database Servers.')
      ),
      span({ class: 'servers-quota-policy' }, 'Per user')
    ),
    div({ class: 'servers-quota-grid' },
      quotaMeter('Servers', usage.servers, limits.maxServers, ''),
      quotaMeter('Memory', usage.memoryMi, limits.maxMemoryMi, 'Mib'),
      quotaMeter('CPU', usage.cpuM, limits.maxCpuM, 'm'),
      quotaMeter('Storage', usage.storageGi, limits.maxStorageGi, 'Gib')
    ),
    div({ class: 'servers-quota-caps' },
      span(`Each new server: ${formatLimit(limits.perServerMemoryMi, 'Mib')} memory`),
      span(`· ${formatLimit(limits.perServerCpuM, 'm')} CPU`)
    )
  )
}

function quotaMeter(
  labelText: string,
  used: number,
  limit: number | null,
  unit: string
) {
  const percent = limit === null ? 0 : Math.min(100, (used / limit) * 100)
  const stateClass = limit !== null && used >= limit
    ? ' full'
    : limit !== null && percent >= 80 ? ' warning' : ''
  return div({ class: `servers-quota-item${stateClass}` },
    div({ class: 'servers-quota-label' },
      span(labelText),
      strong(`${formatQuantity(used)}${unit} / ${limit === null ? 'Unlimited' : `${formatQuantity(limit)}${unit}`}`)
    ),
    div({ class: 'servers-quota-track' },
      span({
        class: 'servers-quota-fill',
        style: `width: ${limit === null ? 0 : percent}%;`
      })
    )
  )
}

function renderSpecFields(
  data: ScriptDBServerList,
  memoryMi: State<string>,
  cpuM: State<string>,
  storageGi: State<string>
) {
  const memoryMax = availableSpecMax(
    data.quota.limits.perServerMemoryMi,
    data.quota.limits.maxMemoryMi,
    data.quota.usage.memoryMi
  )
  const cpuMax = availableSpecMax(
    data.quota.limits.perServerCpuM,
    data.quota.limits.maxCpuM,
    data.quota.usage.cpuM
  )
  const storageMax = data.quota.limits.maxStorageGi === null
    ? null
    : Math.max(0, Math.floor(
        data.quota.limits.maxStorageGi - data.quota.usage.storageGi
      ))
  return div({ class: 'servers-spec-section' },
    div({ class: 'servers-spec-heading' },
      strong('Server specification'),
      p('Resources reserved and enforced for this server.')
    ),
    div({ class: 'servers-spec-grid' },
      label({ class: 'servers-field' },
        span('Memory (Mib)'),
        input({
          type: 'number',
          min: 1,
          ...(memoryMax === null ? {} : { max: memoryMax }),
          required: true,
          ...bindValue(memoryMi)
        }),
        smallHint(memoryMax === null
          ? 'Maximum: Unlimited'
          : `Maximum available: ${formatQuantity(memoryMax)}Mib`)
      ),
      label({ class: 'servers-field' },
        span('CPU (millicores)'),
        input({
          type: 'number',
          min: 1,
          ...(cpuMax === null ? {} : { max: cpuMax }),
          required: true,
          ...bindValue(cpuM)
        }),
        smallHint(cpuMax === null
          ? 'Maximum: Unlimited'
          : `Maximum available: ${formatQuantity(cpuMax)}m`)
      ),
      label({ class: 'servers-field servers-spec-storage' },
        span('Storage (Gib)'),
        input({
          type: 'number',
          min: 1,
          step: 1,
          ...(storageMax === null ? {} : { max: storageMax }),
          required: true,
          ...bindValue(storageGi)
        }),
        smallHint(storageMax === null
          ? 'Maximum: Unlimited'
          : `Maximum available: ${formatQuantity(storageMax)}Gib`)
      )
    )
  )
}

function quotaBlockReason(
  data: ScriptDBServerList,
  requestedStorage: string,
  requestedMemory: string,
  requestedCpu: string
): string {
  const { limits, usage } = data.quota
  if (limits.maxServers !== null && usage.servers >= limits.maxServers) {
    return `Server limit reached (${usage.servers}/${limits.maxServers}). Delete a server before creating another.`
  }
  const storageGi = parsePositiveInteger(requestedStorage)
  const memory = parsePositiveInteger(requestedMemory)
  const cpu = parsePositiveInteger(requestedCpu)
  if (storageGi === null) return 'Storage spec must be a positive whole number.'
  if (memory === null) return 'Memory spec must be a positive whole number.'
  if (cpu === null) return 'CPU spec must be a positive whole number.'
  if (limits.perServerMemoryMi !== null && memory > limits.perServerMemoryMi) {
    return `Memory spec exceeds the per-server limit of ${formatQuantity(limits.perServerMemoryMi)}Mib.`
  }
  if (limits.perServerCpuM !== null && cpu > limits.perServerCpuM) {
    return `CPU spec exceeds the per-server limit of ${formatQuantity(limits.perServerCpuM)}m.`
  }
  if (
    storageGi !== null &&
    limits.maxStorageGi !== null &&
    usage.storageGi + storageGi > limits.maxStorageGi
  ) {
    return `Not enough storage quota. ${formatQuantity(usage.storageGi)}Gib of ${formatQuantity(limits.maxStorageGi)}Gib is already allocated.`
  }
  if (
    limits.maxMemoryMi !== null &&
    usage.memoryMi + memory > limits.maxMemoryMi
  ) {
    return `Not enough memory quota. ${formatQuantity(usage.memoryMi)}Mib of ${formatQuantity(limits.maxMemoryMi)}Mib is already allocated.`
  }
  if (
    limits.maxCpuM !== null &&
    usage.cpuM + cpu > limits.maxCpuM
  ) {
    return `Not enough CPU quota. ${formatQuantity(usage.cpuM)}m of ${formatQuantity(limits.maxCpuM)}m is already allocated.`
  }
  return ''
}

function editQuotaBlockReason(
  data: ScriptDBServerList,
  editing: ScriptDBServerSummary | null | undefined,
  requestedStorage: string,
  requestedMemory: string,
  requestedCpu: string
): string {
  if (!editing) return ''
  const { limits } = data.quota
  const storageGi = parsePositiveInteger(requestedStorage)
  const memory = parsePositiveInteger(requestedMemory)
  const cpu = parsePositiveInteger(requestedCpu)
  if (storageGi === null) return 'Storage spec must be a positive whole number.'
  if (memory === null) return 'Memory spec must be a positive whole number.'
  if (cpu === null) return 'CPU spec must be a positive whole number.'

  const currentStorageGi = Math.ceil(storageSizeToGi(editing.storageSize) ?? 0)
  if (storageGi < currentStorageGi) {
    return `Storage cannot be reduced from ${currentStorageGi}Gib to ${storageGi}Gib. PVC shrink is not supported.`
  }
  if (limits.perServerMemoryMi !== null && memory > limits.perServerMemoryMi) {
    return `Memory exceeds the per-server limit of ${formatQuantity(limits.perServerMemoryMi)}Mib.`
  }
  if (limits.perServerCpuM !== null && cpu > limits.perServerCpuM) {
    return `CPU exceeds the per-server limit of ${formatQuantity(limits.perServerCpuM)}m.`
  }

  const othersStorageGi = Math.max(0, data.quota.usage.storageGi - currentStorageGi)
  const othersMemoryMi = Math.max(0, data.quota.usage.memoryMi - (editing.resources.memoryMi ?? 0))
  const othersCpuM = Math.max(0, data.quota.usage.cpuM - (editing.resources.cpuM ?? 0))
  if (limits.maxStorageGi !== null && othersStorageGi + storageGi > limits.maxStorageGi) {
    return `Not enough storage quota. ${formatQuantity(data.quota.usage.storageGi)}Gib of ${formatQuantity(limits.maxStorageGi)}Gib is already allocated.`
  }
  if (limits.maxMemoryMi !== null && othersMemoryMi + memory > limits.maxMemoryMi) {
    return `Not enough memory quota. ${formatQuantity(data.quota.usage.memoryMi)}Mib of ${formatQuantity(limits.maxMemoryMi)}Mib is already allocated.`
  }
  if (limits.maxCpuM !== null && othersCpuM + cpu > limits.maxCpuM) {
    return `Not enough CPU quota. ${formatQuantity(data.quota.usage.cpuM)}m of ${formatQuantity(limits.maxCpuM)}m is already allocated.`
  }
  return ''
}

function availableSpecMax(
  perServer: number | null,
  aggregate: number | null,
  used: number
): number | null {
  const remaining = aggregate === null ? null : Math.max(0, aggregate - used)
  if (perServer === null) return remaining
  if (remaining === null) return perServer
  return Math.min(perServer, remaining)
}

function parsePositiveInteger(value: string): number | null {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function storageSizeToGi(value: string): number | null {
  const match = value.trim().match(/^([0-9]+(?:\.[0-9]+)?)(Mi|Gi|Ti|Mib|Gib|Tib)$/)
  if (!match) return null
  const amount = Number(match[1])
  if (match[2] === 'Mi' || match[2] === 'Mib') return amount / 1024
  if (match[2] === 'Ti' || match[2] === 'Tib') return amount * 1024
  return amount
}

function formatLimit(value: number | null, unit: string): string {
  return value === null ? 'Unlimited' : `${formatQuantity(value)}${unit}`
}

function formatStorageDisplay(value: string): string {
  return value
    .replace(/Mi$/, 'Mib')
    .replace(/Gi$/, 'Gib')
    .replace(/Ti$/, 'Tib')
}

function formatQuantity(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}

function endpointRow(labelText: string, value: string) {
  const host = extractHost(value)
  return div({ class: 'servers-endpoint-row' },
    span(labelText),
    div({ class: 'servers-endpoint-value' },
      code({ title: value }, value),
      copyButton(value)
    ),
    host
      ? div({ class: 'servers-endpoint-host' },
          span('Host'),
          code(host),
          copyButton(host)
        )
      : null
  )
}

function copyButton(value: string) {
  const copied = createState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      copied.value = true
      setTimeout(() => { copied.value = false }, 1500)
    } catch {
      // clipboard unavailable (permissions / non-secure context)
    }
  }
  return reactive(copied, (isCopied) =>
    button({
      class: 'servers-copy-btn' + (isCopied ? ' copied' : ''),
      type: 'button',
      title: isCopied ? 'Copied' : 'Copy',
      onclick: copy
    }, isCopied ? CheckIcon(11) : CopyIcon(11))
  )
}

function extractHost(url: string): string {
  const match = url.match(/^[^:]+:\/\/([^/]+)/)
  return match ? match[1]! : ''
}

function renderDomainPicker(domains: ScriptDBServerDomain[], selectedIds: State<string[]>) {
  const defaultDomain = domains.find((domain) => domain.isDefault)
  const customDomains = domains.filter((domain) => !domain.isDefault)

  if (domains.length === 0) {
    return div({ class: 'servers-domain-section empty' },
      strong('Public domain'),
      p('No Cloudflare domain is configured. The server will use internal cluster addresses only. Add Cloudflare in Settings to enable public domains.')
    )
  }

  const toggleDomain = (id: string, checked: boolean) => {
    selectedIds.value = checked
      ? [...new Set([...selectedIds.value, id])]
      : selectedIds.value.filter((selectedId) => selectedId !== id)
  }

  const renderOption = (domain: ScriptDBServerDomain) =>
    reactive(selectedIds, (selected) =>
      label({ class: selected.includes(domain.id) ? 'servers-domain-option selected' : 'servers-domain-option' },
        input({
          type: 'checkbox',
          checked: selected.includes(domain.id),
          onchange: (event: Event) => toggleDomain(
            domain.id,
            (event.target as HTMLInputElement).checked
          )
        }),
        span({ class: 'servers-domain-option-copy' },
          strong(domain.domain),
          span(domain.label)
        )
      )
    )

  return div({ class: 'servers-domain-section' },
    div({ class: 'servers-domain-heading' },
      strong('Public domains'),
      p(defaultDomain
        ? 'The base domain always remains active. Select additional domains as aliases.'
        : 'Select one or more Cloudflare domains for this server.'
      )
    ),
    defaultDomain
      ? div({ class: 'servers-domain-default' },
          div(
            span({ class: 'servers-domain-kicker' }, 'DEFAULT · ALWAYS ACTIVE'),
            strong(defaultDomain.domain)
          ),
          span({ class: 'servers-domain-label' }, defaultDomain.label)
        )
      : null,
    customDomains.length > 0
      ? div({ class: 'servers-domain-options' }, ...customDomains.map(renderOption))
      : defaultDomain
        ? p({ class: 'servers-domain-empty-hint' }, 'Add another Cloudflare domain in Settings to create a custom alias.')
        : null
  )
}

function smallHint(text: string) {
  return span({ class: 'servers-field-hint' }, text)
}

function renderCorsAllowSummary(origins: string[]) {
  const list = Array.isArray(origins) ? origins.filter(Boolean) : []
  if (list.length === 0) {
    return div({ class: 'servers-card-cors empty' },
      span({ class: 'servers-card-cors-label' }, 'CORS'),
      span({ class: 'servers-card-cors-empty' }, 'All cross-origin requests blocked')
    )
  }
  const visible = list.slice(0, 3)
  const remaining = list.length - visible.length
  return div({ class: 'servers-card-cors' },
    span({ class: 'servers-card-cors-label' }, 'CORS allow'),
    div({ class: 'servers-card-cors-origins' },
      ...visible.map((origin) =>
        span({ class: 'servers-card-cors-chip', title: origin }, origin)
      ),
      remaining > 0
        ? span({ class: 'servers-card-cors-more', title: list.slice(3).join('\n') }, `+${remaining} more`)
        : null
    )
  )
}
