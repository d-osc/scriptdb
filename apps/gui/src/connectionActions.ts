import type { State } from '@elitjs/core'
import BrowserClient from '@scriptdb/browser-client'
import type { DatabaseItem } from './types'

type RefreshDatabaseTypes = (client: BrowserClient, databases: { name: string }[]) => Promise<void>
type RefreshWorkspaceTypes = (client: BrowserClient) => Promise<void>
type OpenConnectionError = (message: string) => void
type ResetWorkspaceTypes = () => void

export async function connectToServer(params: {
  uri: State<string>
  host: State<string>
  username: State<string>
  password: State<string>
  anonymous: State<boolean>
  oauthToken: State<string>
  client: State<BrowserClient | null>
  connected: State<boolean>
  showModal: State<boolean>
  output: State<string>
  connecting: State<boolean>
  openConnectionError: OpenConnectionError
  refreshDatabases: (client: BrowserClient) => Promise<void>
  refreshWorkspaceTypes: RefreshWorkspaceTypes
  refreshApis?: (client: BrowserClient) => Promise<void>
  refreshMiddleware?: (client: BrowserClient) => Promise<void>
  refreshPlugins?: (client: BrowserClient) => Promise<void>
  refreshPackages?: (client: BrowserClient) => Promise<void>
}) {
  const {
    uri,
    username,
    password,
    anonymous,
    oauthToken,
    client,
    connected,
    showModal,
    output,
    connecting,
    openConnectionError,
    refreshDatabases,
    refreshWorkspaceTypes,
    refreshApis,
    refreshMiddleware,
    refreshPlugins,
    refreshPackages
  } = params

  try {
    connecting.value = true
    output.value = 'Connecting...'

    // Build a URI with current credentials so BrowserClient picks up the
    // scheme (scriptdb://, scriptdb+ws://, scriptdb+wss://), host, port and
    // auth in one shot. The `uri` state may carry masked passwords when the
    // field is not focused, so we rebuild from the live credential states.
    let parsed: URL
    try {
      parsed = new URL(uri.value)
    } catch {
      output.value = 'Invalid connection URI'
      return
    }
    const hostname = parsed.hostname || 'localhost'
    if (!hostname) {
      output.value = 'Invalid connection: hostname is empty'
      return
    }

    const scheme = parsed.protocol // e.g. "scriptdb:", "scriptdb+ws:", "scriptdb+wss:"
    const authPart = (!anonymous.value && username.value)
      ? `${encodeURIComponent(username.value)}:${encodeURIComponent(password.value || '')}@`
      : ''
    const portPart = parsed.port ? `:${parsed.port}` : ''
    const pathPart = parsed.pathname || '/'
    const fullUri = `${scheme}//${authPart}${hostname}${portPart}${pathPart}`

    const newClient = new BrowserClient(fullUri, {
      username: anonymous.value ? '' : username.value,
      password: anonymous.value ? '' : password.value,
      oauthToken: oauthToken.value || undefined,
      secure: scheme === 'scriptdb+wss:',
      authSecure: Boolean(oauthToken.value) || !anonymous.value,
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
    await refreshDatabases(newClient)
    await refreshWorkspaceTypes(newClient)
    if (refreshApis) {
      await refreshApis(newClient)
    }
    if (refreshMiddleware) {
      await refreshMiddleware(newClient)
    }
    if (refreshPlugins) {
      await refreshPlugins(newClient)
    }
    if (refreshPackages) {
      await refreshPackages(newClient)
    }
  } catch (error: any) {
    output.value = `Connection failed: ${error.message}`
    openConnectionError(error.message)
  } finally {
    connecting.value = false
  }
}

export async function disconnectFromServer(params: {
  client: State<BrowserClient | null>
  connected: State<boolean>
  databases: State<DatabaseItem[]>
  selectedDb: State<string>
  output: State<string>
  showModal: State<boolean>
  resetWorkspaceTypes: ResetWorkspaceTypes
}) {
  const { client, connected, databases, selectedDb, output, resetWorkspaceTypes } = params
  const currentClient = client.value

  if (!currentClient) {
    return
  }

  try {
    await currentClient.disconnect()
    client.value = null
    connected.value = false
    databases.value = []
    selectedDb.value = ''
    output.value = 'Disconnected'
    resetWorkspaceTypes()
  } catch (error: any) {
    output.value = `Disconnect error: ${error.message}`
  }
}

export async function refreshDatabases(params: {
  client: BrowserClient
  databases: State<DatabaseItem[]>
  output: State<string>
  refreshDatabaseTypes: RefreshDatabaseTypes
}) {
  const { client, databases, output, refreshDatabaseTypes } = params

  try {
    const result = await client.listDatabases()
    if (result?.databases && Array.isArray(result.databases)) {
      databases.value = result.databases
      await refreshDatabaseTypes(client, result.databases)
    } else {
      databases.value = []
    }
  } catch (error: any) {
    output.value = `Failed to load databases: ${error.message}`
  }
}
