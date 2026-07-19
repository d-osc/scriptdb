import type { State } from '@elitjs/core'
import type BrowserClient from '@scriptdb/browser-client'
import type { ApiDefinition, ApiItem } from './types'
import {
  createApi as createApiFn,
  deleteApi as deleteApiFn,
  saveApi as saveApiFn,
  loadApis as loadApisFn,
  loadApiDefinition
} from './api'
import type { DialogCallbacks } from './utils'

export function createApiController(params: {
  client: State<BrowserClient | null>
  apis: State<ApiItem[]>
  selectedApi: State<string>
  activeDefinition: State<ApiDefinition | null>
  output: State<string>
  dialogCallbacks: DialogCallbacks
}) {
  const refresh = async (clientInstance: BrowserClient) => {
    await loadApisFn(clientInstance, params.apis)
    // Clear editor state when there's no valid selected API. Covers both "selected
    // but no longer exists" and "selected was already cleared by deleteApi".
    const stillExists = params.selectedApi.value
      ? params.apis.value.some(a => a.name === params.selectedApi.value)
      : false
    if (!stillExists) {
      params.selectedApi.value = ''
      params.activeDefinition.value = null
    }
  }

  return {
    refresh,
    loadActiveDefinition: async (): Promise<void> => {
      const clientInstance = params.client.value
      const name = params.selectedApi.value
      if (!clientInstance || !name) {
        params.activeDefinition.value = null
        return
      }
      try {
        params.activeDefinition.value = await loadApiDefinition(clientInstance, name)
      } catch (error: any) {
        console.error('Failed to load API definition:', error)
        params.activeDefinition.value = null
      }
    },
    createApi: async () => {
      if (!params.client.value) return
      await createApiFn(
        params.client.value,
        params.apis,
        params.output,
        async (client) => { await refresh(client) },
        params.dialogCallbacks
      )
    },
    deleteApi: async (name: string) => {
      if (!params.client.value) return
      await deleteApiFn(
        params.client.value,
        name,
        params.apis,
        params.selectedApi,
        params.output,
        async (client) => { await refresh(client) },
        params.dialogCallbacks
      )
    },
    saveActiveApi: async (definition: ApiDefinition): Promise<ApiDefinition | null> => {
      if (!params.client.value) return null
      try {
        const saved = await saveApiFn(
          params.client.value,
          definition.name,
          definition,
          params.output
        )
        const next = saved as ApiDefinition
        params.activeDefinition.value = next
        params.apis.value = params.apis.value.map(a =>
          a.name === next.name
            ? { name: next.name, method: next.method, path: next.path, description: next.description }
            : a
        )
        return next
      } catch {
        return null
      }
    }
  }
}
