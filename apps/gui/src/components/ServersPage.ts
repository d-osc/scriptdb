import { button, code, div, form, h1, h2, input, label, option, p, select, span, strong } from '@elitjs/el'
import { bindValue, createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { DatabaseIcon, PlusIcon, PowerIcon, ServerIcon, TrashIcon } from '../icons'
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
  username: string
  password: string
}

export function ServersPage({ oauthToken, serverHost }: ServersPageProps) {
  const state = createState<ServersState>({ kind: 'loading' })
  const busyId = createState('')
  const createBusy = createState(false)
  const createError = createState('')
  const name = createState('')
  const image = createState('')
  const storageGi = createState('1')
  const memoryMi = createState('1024')
  const cpuM = createState('1000')
  const authMode = createState<'none' | 'users'>('none')
  const selectedDomainIds = createState<string[]>([])
  const users = createState<UserDraft[]>([{ id: 1, username: '', password: '' }])
  let nextUserId = 2
  let loadSequence = 0

  const reload = async (preserveForm = true) => {
    const requestSequence = ++loadSequence
    const token = oauthToken.value
    if (!token) {
      state.value = { kind: 'loading' }
      return
    }
    state.value = { kind: 'loading' }
    try {
      const data = await serversApi.list(serverHost.value, token)
      if (requestSequence !== loadSequence || token !== oauthToken.value) return
      state.value = { kind: 'ready', data }
      selectedDomainIds.value = selectedDomainIds.value.filter((id) =>
        data.domains.some((domain) => domain.id === id && !domain.isDefault)
      )
      if (!preserveForm || !image.value) image.value = data.defaults.image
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
      state.value = { kind: 'error', message: error?.message || String(error) }
    }
  }

  const updateUser = (id: number, patch: Partial<UserDraft>) => {
    users.value = users.value.map((user) => user.id === id ? { ...user, ...patch } : user)
  }

  const addUser = () => {
    users.value = [...users.value, { id: nextUserId++, username: '', password: '' }]
  }

  const removeUser = (id: number) => {
    if (users.value.length === 1) {
      users.value = [{ id: nextUserId++, username: '', password: '' }]
      return
    }
    users.value = users.value.filter((user) => user.id !== id)
  }

  const createServer = async (event: Event) => {
    event.preventDefault()
    if (createBusy.value) return
    createBusy.value = true
    createError.value = ''
    try {
      await serversApi.create(serverHost.value, oauthToken.value, {
        name: name.value.trim(),
        image: image.value.trim(),
        storageSize: `${storageGi.value}Gib`,
        memoryMi: Number(memoryMi.value),
        cpuM: Number(cpuM.value),
        authMode: authMode.value,
        domainIds: selectedDomainIds.value,
        users: authMode.value === 'users'
          ? users.value.map((user) => ({ username: user.username.trim(), password: user.password }))
          : []
      })
      name.value = ''
      users.value = [{ id: nextUserId++, username: '', password: '' }]
      await reload()
    } catch (error: any) {
      createError.value = error?.message || String(error)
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
          ),
          div({ class: 'servers-card-image', title: server.image }, server.image)
        ),
        reactive(busyId, (activeId) =>
          div({ class: 'servers-card-actions' },
            button({
              class: 'servers-secondary-btn',
              disabled: Boolean(activeId),
              onclick: () => { void restartServer(server) },
              title: 'Restart server'
            }, PowerIcon(13), activeId === server.id ? 'Working…' : 'Restart'),
            button({
              class: 'servers-danger-btn',
              disabled: Boolean(activeId),
              onclick: () => { void removeServer(server) },
              title: 'Delete server and data'
            }, TrashIcon(13), 'Delete')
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
      div({ class: 'servers-endpoints' },
        endpointRow('Database', server.endpoints.database),
        endpointRow('WebSocket', server.endpoints.websocket),
        endpointRow('HTTP API', server.endpoints.api),
        ...server.publicEndpoints.map((endpoint) =>
          div({ class: 'servers-public-domain' },
            div({ class: 'servers-public-domain-title' },
              span({ class: 'servers-public-dot' }),
              strong(endpoint.domain)
            ),
            endpointRow('Database TCP', endpoint.database),
            p({ class: 'servers-public-tcp-hint' }, 'Raw TCP requires Cloudflare Access TCP, Spectrum, or WARP.'),
            endpointRow('WebSocket', endpoint.websocket),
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
        form({ class: 'servers-create-panel', onsubmit: createServer },
          div({ class: 'servers-create-heading' },
            div({ class: 'servers-create-icon' }, PlusIcon(17)),
            div(
              h2('Create server'),
              p('Deploy a new database server from a Harbor image.')
            )
          ),
          label({ class: 'servers-field' },
            span('Server name'),
            input({
              type: 'text',
              placeholder: 'production-db',
              required: true,
              pattern: '[a-z0-9][a-z0-9-]*',
              maxlength: 45,
              autocomplete: 'off',
              ...bindValue(name)
            }),
            smallHint('Lowercase letters, numbers, and hyphens.')
          ),
          label({ class: 'servers-field' },
            span('Harbor runtime image'),
            input({
              type: 'text',
              placeholder: 'core.harbor-scriptdb.svc.cluster.local:80/scriptdb/scriptdb:latest',
              required: true,
              autocomplete: 'off',
              ...bindValue(image)
            })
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
                        value: user.username,
                        placeholder: 'Username',
                        autocomplete: 'off',
                        oninput: (event: Event) => updateUser(user.id, {
                          username: (event.target as HTMLInputElement).value
                        })
                      }),
                      input({
                        type: 'password',
                        value: user.password,
                        placeholder: 'Password',
                        autocomplete: 'new-password',
                        oninput: (event: Event) => updateUser(user.id, {
                          password: (event.target as HTMLInputElement).value
                        })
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
          reactive(createError, (message) => message ? p({ class: 'servers-form-error' }, message) : null),
          reactive(state, (current) =>
            reactive(storageGi, (requestedStorage) =>
              reactive(memoryMi, (requestedMemory) =>
                reactive(cpuM, (requestedCpu) =>
                  reactive(createBusy, (busy) => {
                    const blocked = current.kind === 'ready'
                      ? quotaBlockReason(
                          current.data,
                          requestedStorage,
                          requestedMemory,
                          requestedCpu
                        )
                      : ''
                    return div({ class: 'servers-create-submit' },
                      blocked ? p({ class: 'servers-quota-blocked' }, blocked) : null,
                      button({
                        class: 'servers-primary-btn',
                        type: 'submit',
                        disabled: busy || Boolean(blocked) || current.kind !== 'ready'
                      },
                        ServerIcon(15),
                        busy ? 'Creating server…' : 'Create server'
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
  return div({ class: 'servers-endpoint-row' },
    span(labelText),
    code({ title: value }, value)
  )
}

function renderDomainPicker(domains: ScriptDBServerDomain[], selectedIds: State<string[]>) {
  const defaultDomain = domains.find((domain) => domain.isDefault)
  const customDomains = domains.filter((domain) => !domain.isDefault)

  if (!defaultDomain) {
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

  return div({ class: 'servers-domain-section' },
    div({ class: 'servers-domain-heading' },
      strong('Public domains'),
      p('The base domain always remains active. Select additional domains as aliases.')
    ),
    div({ class: 'servers-domain-default' },
      div(
        span({ class: 'servers-domain-kicker' }, 'DEFAULT · ALWAYS ACTIVE'),
        strong(defaultDomain.domain)
      ),
      span({ class: 'servers-domain-label' }, defaultDomain.label)
    ),
    customDomains.length === 0
      ? p({ class: 'servers-domain-empty-hint' }, 'Add another Cloudflare domain in Settings to create a custom alias.')
      : div({ class: 'servers-domain-options' },
          ...customDomains.map((domain) =>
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
          )
        )
  )
}

function smallHint(text: string) {
  return span({ class: 'servers-field-hint' }, text)
}
