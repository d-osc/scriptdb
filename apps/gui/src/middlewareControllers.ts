import type { State } from '@elitjs/core'
import type BrowserClient from '@scriptdb/browser-client'
import type { MiddlewareDefinition, MiddlewareItem } from './types'
import {
  createMiddleware as createMiddlewareFn,
  deleteMiddleware as deleteMiddlewareFn,
  saveMiddleware as saveMiddlewareFn,
  loadMiddleware as loadMiddlewareFn,
  loadMiddlewareDefinition
} from './middleware'
import type { DialogCallbacks } from './utils'

export function createMiddlewareController(params: {
  client: State<BrowserClient | null>
  middleware: State<MiddlewareItem[]>
  selectedMiddleware: State<string>
  activeDefinition: State<MiddlewareDefinition | null>
  output: State<string>
  dialogCallbacks: DialogCallbacks
}) {
  const refresh = async (clientInstance: BrowserClient) => {
    await loadMiddlewareFn(clientInstance, params.middleware)
    if (params.selectedMiddleware.value) {
      const stillExists = params.middleware.value.some(m => m.name === params.selectedMiddleware.value)
      if (!stillExists) {
        params.selectedMiddleware.value = ''
        params.activeDefinition.value = null
      }
    }
  }

  return {
    refresh,
    loadActiveDefinition: async (): Promise<void> => {
      const clientInstance = params.client.value
      const name = params.selectedMiddleware.value
      if (!clientInstance || !name) {
        params.activeDefinition.value = null
        return
      }
      try {
        params.activeDefinition.value = await loadMiddlewareDefinition(clientInstance, name)
      } catch (error: any) {
        console.error('Failed to load middleware definition:', error)
        params.activeDefinition.value = null
      }
    },
    createMiddleware: async () => {
      if (!params.client.value) return
      await createMiddlewareFn(
        params.client.value,
        params.middleware,
        params.output,
        async (client) => { await refresh(client) },
        params.dialogCallbacks
      )
    },
    deleteMiddleware: async (name: string) => {
      if (!params.client.value) return
      await deleteMiddlewareFn(
        params.client.value,
        name,
        params.middleware,
        params.selectedMiddleware,
        params.output,
        async (client) => { await refresh(client) },
        params.dialogCallbacks
      )
    },
    saveActiveMiddleware: async (definition: MiddlewareDefinition): Promise<MiddlewareDefinition | null> => {
      if (!params.client.value) return null
      try {
        const saved = await saveMiddlewareFn(
          params.client.value,
          definition.name,
          definition,
          params.output
        )
        const next = saved as MiddlewareDefinition
        params.activeDefinition.value = next
        params.middleware.value = params.middleware.value.map(m =>
          m.name === next.name
            ? { name: next.name, description: next.description }
            : m
        )
        return next
      } catch {
        return null
      }
    }
  }
}
