import BrowserClient from '@scriptdb/browser-client'
import type { State } from '@elitjs/core'
import type { ApiItem } from './types'
import {
  sanitizeDatabaseName,
  confirmSanitizedName,
  showPrompt,
  type DialogCallbacks
} from './utils'

export const sanitizeApiName = sanitizeDatabaseName

export async function loadApis(
  client: BrowserClient,
  apis: State<ApiItem[]>
) {
  try {
    const result = await client.listApis()
    if (result?.apis && Array.isArray(result.apis)) {
      apis.value = result.apis
    } else {
      apis.value = []
    }
  } catch (error: any) {
    console.error('Failed to load APIs:', error)
    apis.value = []
  }
}

export async function loadApiDefinition(
  client: BrowserClient,
  name: string
) {
  const result = await client.getApi(name)
  if (result?.success && result.definition) {
    return result.definition
  }
  throw new Error(result?.message || `API '${name}' not found`)
}

export async function createApi(
  client: BrowserClient,
  _apis: State<ApiItem[]>,
  output: State<string>,
  loadApisFn: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const handleName = (name: string) => {
    if (!name) return
    name = name.trim()
    const sanitized = sanitizeApiName(name)

    const doCreate = async () => {
      try {
        await client.createApi(sanitized)
        output.value = `API "${sanitized}" created`
        await loadApisFn(client)
      } catch (error: any) {
        output.value = `Failed to create API: ${error.message}`
      }
    }

    if (!confirmSanitizedName(name, sanitized, doCreate, () => {}, dialogCallbacks)) return
  }

  showPrompt('Enter API name:', '', handleName, dialogCallbacks)
}

export async function deleteApi(
  client: BrowserClient,
  name: string,
  _apis: State<ApiItem[]>,
  selectedApi: State<string>,
  output: State<string>,
  loadApisFn: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const doDelete = async () => {
    try {
      await client.removeApi(name)
      output.value = `API "${name}" deleted`
      if (selectedApi.value === name) selectedApi.value = ''
      await loadApisFn(client)
    } catch (error: any) {
      output.value = `Failed to delete API: ${error.message}`
    }
  }

  if (dialogCallbacks) {
    dialogCallbacks.showConfirm({
      title: 'Delete API?',
      message: `Are you sure you want to delete API "${name}"?`,
      onConfirm: doDelete
    })
  } else {
    if (!confirm(`Delete API "${name}"?`)) return
    await doDelete()
  }
}

export async function saveApi(
  client: BrowserClient,
  name: string,
  definition: any,
  output: State<string>
) {
  try {
    const result = await client.saveApi(name, definition)
    if (result?.success) {
      output.value = `API "${name}" saved`
      return result.definition || definition
    }
    throw new Error(result?.message || 'Save failed')
  } catch (error: any) {
    output.value = `Failed to save API: ${error.message}`
    throw error
  }
}
