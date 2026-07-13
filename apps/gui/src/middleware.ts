import BrowserClient from '@scriptdb/browser-client'
import type { State } from '@elitjs/core'
import type { MiddlewareItem } from './types'
import {
  sanitizeDatabaseName,
  confirmSanitizedName,
  showPrompt,
  type DialogCallbacks
} from './utils'

export const sanitizeMiddlewareName = sanitizeDatabaseName

export async function loadMiddleware(
  client: BrowserClient,
  middleware: State<MiddlewareItem[]>
) {
  try {
    const result = await client.listMiddleware()
    if (result?.middleware && Array.isArray(result.middleware)) {
      middleware.value = result.middleware
    } else {
      middleware.value = []
    }
  } catch (error: any) {
    console.error('Failed to load middleware:', error)
    middleware.value = []
  }
}

export async function loadMiddlewareDefinition(
  client: BrowserClient,
  name: string
) {
  const result = await client.getMiddleware(name)
  if (result?.success && result.definition) {
    return result.definition
  }
  throw new Error(result?.message || `Middleware '${name}' not found`)
}

export async function createMiddleware(
  client: BrowserClient,
  _middleware: State<MiddlewareItem[]>,
  output: State<string>,
  loadMiddlewareFn: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const handleName = (name: string) => {
    if (!name) return
    name = name.trim()
    const sanitized = sanitizeMiddlewareName(name)

    const doCreate = async () => {
      try {
        await client.createMiddleware(sanitized)
        output.value = `Middleware "${sanitized}" created`
        await loadMiddlewareFn(client)
      } catch (error: any) {
        output.value = `Failed to create middleware: ${error.message}`
      }
    }

    if (!confirmSanitizedName(name, sanitized, doCreate, () => {}, dialogCallbacks)) return
  }

  showPrompt('Enter middleware name:', '', handleName, dialogCallbacks)
}

export async function deleteMiddleware(
  client: BrowserClient,
  name: string,
  _middleware: State<MiddlewareItem[]>,
  selectedMiddleware: State<string>,
  output: State<string>,
  loadMiddlewareFn: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const doDelete = async () => {
    try {
      await client.removeMiddleware(name)
      output.value = `Middleware "${name}" deleted`
      if (selectedMiddleware.value === name) selectedMiddleware.value = ''
      await loadMiddlewareFn(client)
    } catch (error: any) {
      output.value = `Failed to delete middleware: ${error.message}`
    }
  }

  if (dialogCallbacks) {
    dialogCallbacks.showConfirm({
      title: 'Delete middleware?',
      message: `Are you sure you want to delete middleware "${name}"?`,
      onConfirm: doDelete
    })
  } else {
    if (!confirm(`Delete middleware "${name}"?`)) return
    await doDelete()
  }
}

export async function saveMiddleware(
  client: BrowserClient,
  name: string,
  definition: any,
  output: State<string>
) {
  try {
    const result = await client.saveMiddleware(name, definition)
    if (result?.success) {
      output.value = `Middleware "${name}" saved`
      return result.definition || definition
    }
    throw new Error(result?.message || 'Save failed')
  } catch (error: any) {
    output.value = `Failed to save middleware: ${error.message}`
    throw error
  }
}
