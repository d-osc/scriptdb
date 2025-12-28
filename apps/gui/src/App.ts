import {
  div,
  header,
  h1,
  h3,
  span,
  button,
  aside,
  ul,
  li,
  input,
  label,
  p,
  pre,
  svgSvg,
  svgPath,
  svgLine,
  svgPolyline
} from 'elit/el'
import { createState, reactive, bindValue, bindChecked } from 'elit/state'
import type { VNode } from 'elit'
import type * as Monaco from 'monaco-editor'
import BrowserClient from './browserClient'
import './App.css'

// Use global monaco from CDN
declare const monaco: typeof Monaco

interface DatabaseItem {
  name: string
}

// SVG Icons
function DatabaseIcon(size = 24): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgPath({ d: 'M12 8c5.523 0 10-1.79 10-4s-4.477-4-10-4S2 1.79 2 4s4.477 4 10 4Z' }),
    svgPath({ d: 'M2 4v8c0 2.21 4.477 4 10 4s10-1.79 10-4V4' }),
    svgPath({ d: 'M2 12v8c0 2.21 4.477 4 10 4s10-1.79 10-4v-8' })
  )
}

function PlayIcon(size = 16): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgPath({ d: 'M6 4l15 8-15 8V4z', fill: 'currentColor' })
  )
}

function PlusIcon(size = 16): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgLine({ x1: '12', y1: '5', x2: '12', y2: '19' }),
    svgLine({ x1: '5', y1: '12', x2: '19', y2: '12' })
  )
}

function EditIcon(size = 14): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgPath({ d: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7' }),
    svgPath({ d: 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z' })
  )
}

function TrashIcon(size = 14): VNode {
  return svgSvg(
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    },
    svgPolyline({ points: '3 6 5 6 21 6' }),
    svgPath({ d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' })
  )
}

function App() {
  // Connection Config States
  const host = createState('localhost')
  const port = createState(1234)
  const username = createState('')
  const password = createState('')
  const anonymous = createState(true)

  // App States
  const connected = createState(false)
  const showModal = createState(true)
  const databases = createState<DatabaseItem[]>([])
  const selectedDb = createState('')
  const code = createState('// Write your script here\n')
  const output = createState('')
  const client = createState<BrowserClient | null>(null)
  const connecting = createState(false)

  let editorInstance: Monaco.editor.IStandaloneCodeEditor | null = null

  // Functions
  const connect = async () => {
    try {
      connecting.value = true
      output.value = 'Connecting...'

      const newClient = new BrowserClient({
        host: host.value,
        port: port.value,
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
    } catch (error: any) {
      output.value = `Connection failed: ${error.message}`
      alert(`Connection failed: ${error.message}`)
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
      } else {
        databases.value = []
      }
    } catch (error: any) {
      output.value = `Failed to load databases: ${error.message}`
    }
  }

  const createDatabase = async () => {
    const name = prompt('Enter database name:')
    if (!name || !client.value) return

    try {
      await client.value.createDatabase(name)
      output.value = `Database "${name}" created`
      await loadDatabases(client.value)
    } catch (error: any) {
      output.value = `Failed to create database: ${error.message}`
    }
  }

  const deleteDatabase = async (name: string) => {
    if (!confirm(`Delete database "${name}"?`) || !client.value) return

    try {
      await client.value.removeDatabase(name)
      output.value = `Database "${name}" deleted`
      if (selectedDb.value === name) selectedDb.value = ''
      await loadDatabases(client.value)
    } catch (error: any) {
      output.value = `Failed to delete database: ${error.message}`
    }
  }

  const renameDatabase = async (oldName: string) => {
    const newName = prompt(`Rename database "${oldName}" to:`, oldName)
    if (!newName || newName === oldName || !client.value) return

    try {
      await client.value.renameDatabase(oldName, newName)
      output.value = `Database renamed to "${newName}"`
      if (selectedDb.value === oldName) selectedDb.value = newName
      await loadDatabases(client.value)
    } catch (error: any) {
      output.value = `Failed to rename: ${error.message}`
    }
  }

  const executeCode = async () => {
    const c = client.value
    const db = selectedDb.value
    const codeValue = editorInstance?.getValue() || code.value

    if (!c || !db) {
      output.value = 'Please select a database first'
      return
    }

    try {
      output.value = 'Executing...'
      const result = await c.run(codeValue, db)
      output.value = JSON.stringify(result, null, 2)
    } catch (error: any) {
      output.value = `Error: ${error.message}`
    }
  }

  const initEditor = (container: HTMLElement) => {
    if (editorInstance) return
    editorInstance = monaco.editor.create(container, {
      value: code.value,
      language: 'typescript',
      theme: 'vs-dark',
      minimap: { enabled: false },
      fontSize: 14,
      lineNumbers: 'on',
      automaticLayout: true
    })
    editorInstance.onDidChangeModelContent(() => {
      code.value = editorInstance?.getValue() || ''
    })
  }

  // Render database item
  const renderDbItem = (db: DatabaseItem) => {
    // Create a derived state for this item's selected status
    const isSelected = createState(selectedDb.value === db.name)
    selectedDb.subscribe(() => {
      isSelected.value = selectedDb.value === db.name
    })

    return reactive(isSelected, (selected) => li({
      class: selected ? 'active' : '',
      onclick: () => { selectedDb.value = db.name }
    },
      DatabaseIcon(16),
      span(db.name),
      button({
        onclick: (e: Event) => { e.stopPropagation(); renameDatabase(db.name) },
        title: 'Rename'
      }, EditIcon()),
      button({
        onclick: (e: Event) => { e.stopPropagation(); deleteDatabase(db.name) },
        title: 'Delete'
      }, TrashIcon())
    ))
  }

  // Main App structure
  return div({ class: 'app' },
    // Connection Modal
    reactive(showModal, (show) => show ? div({ class: 'modal-overlay' },
      div({ class: 'connection-modal' },
        div({ class: 'modal-header' },
          DatabaseIcon(32),
          h1('Connect to ScriptDB'),
          p('Enter your connection details below')
        ),
        div({ class: 'connection-form' },
          div({ class: 'form-section' },
            label('Connection String'),
            div({ class: 'connection-string' },
              span({ class: 'protocol' }, 'scriptdb://'),
              input({
                type: 'text',
                placeholder: 'localhost:3800',
                value: `${host.value}:${port.value}`,
                oninput: (e: Event) => {
                  const parts = (e.target as HTMLInputElement).value.split(':')
                  host.value = parts[0] || 'localhost'
                  port.value = parts[1] ? parseInt(parts[1]) : 3800
                }
              })
            )
          ),
          div({ class: 'form-row' },
            div({ class: 'form-section' },
              label('Host'),
              input({ type: 'text', placeholder: 'localhost', ...bindValue(host) })
            ),
            div({ class: 'form-section' },
              label('Port'),
              input({
                type: 'number',
                placeholder: '3800',
                value: port.value,
                oninput: (e: Event) => { port.value = parseInt((e.target as HTMLInputElement).value) || 3800 }
              })
            )
          ),
          div({ class: 'form-section' },
            label({ style: { display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' } },
              input({ type: 'checkbox', style: { cursor: 'pointer' }, ...bindChecked(anonymous) }),
              'Anonymous Connection'
            )
          ),
          reactive(anonymous, (isAnon) => !isAnon ? div({ class: 'auth-fields' },
            div({ class: 'form-section' },
              label('Username'),
              input({ type: 'text', placeholder: 'Username', ...bindValue(username) })
            ),
            div({ class: 'form-section' },
              label('Password'),
              input({ type: 'password', placeholder: 'Password', ...bindValue(password) })
            )
          ) : null),
          div({ class: 'form-actions' },
            reactive(connecting, (isConn) => button({
              class: 'btn-primary',
              disabled: isConn,
              onclick: connect
            }, isConn ? 'Connecting...' : 'Connect'))
          )
        )
      )
    ) : null),

    // Header
    header({ class: 'header' },
      div({ class: 'header-left' },
        DatabaseIcon(24),
        h1('ScriptDB'),
        reactive(connected, (conn) => conn ? span({ class: 'connection-info' }, `${host.value}:${port.value}`) : span())
      ),
      div({ class: 'header-right' },
        reactive(connected, (conn) => conn ? button({ class: 'disconnect-btn', onclick: disconnect }, 'Disconnect') : span())
      )
    ),

    // Main Content
    reactive(connected, (conn) => conn ? div({ class: 'main-content' },
      aside({ class: 'sidebar' },
        div({ class: 'sidebar-header' },
          h3('Databases'),
          button({ onclick: createDatabase, title: 'Create Database' }, PlusIcon())
        ),
        reactive(databases, (dbs) => ul({ class: 'database-list' },
          ...dbs.map(db => renderDbItem(db))
        ))
      ),
      div({ class: 'editor-container' },
        div({ class: 'editor-header' },
          reactive(selectedDb, (db) => span(`Script Editor ${db ? `- ${db}` : ''}`)),
          reactive(selectedDb, (db) => button({
            onclick: executeCode,
            disabled: !db
          }, PlayIcon(), 'Execute'))
        ),
        div({
          class: 'editor',
          ref: (el: HTMLElement | SVGElement) => {
            if (el instanceof HTMLElement && !editorInstance) {
              setTimeout(() => initEditor(el), 100)
            }
          }
        }),
        div({ class: 'output-panel' },
          div({ class: 'output-header' }, span('Output')),
          reactive(output, (out) => pre({ class: 'output' }, out))
        )
      )
    ) : div({ class: 'main-content empty' },
      div({ class: 'empty-state' }, 'Connect to a server to get started')
    ))
  )
}

export default App
