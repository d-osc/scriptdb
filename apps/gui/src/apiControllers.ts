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
    // If the currently selected API no longer exists, clear it.
    if (params.selectedApi.value) {
      const stillExists = params.apis.value.some(a => a.name === params.selectedApi.value)
      if (!stillExists) {
        params.selectedApi.value = ''
        params.activeDefinition.value = null
      }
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
    },
    runApi: async (name: string, input: unknown): Promise<{ ok: boolean; result?: any; error?: string; logs: any[]; durationMs: number }> => {
      if (!params.client.value) {
        return { ok: false, error: 'Not connected', logs: [], durationMs: 0 }
      }
      try {
        const response = await params.client.value.runApi(name, input)
        const data = response?.data ?? response
        return {
          ok: !!data?.ok,
          result: data?.result,
          error: data?.error,
          logs: Array.isArray(data?.logs) ? data.logs : [],
          durationMs: typeof data?.durationMs === 'number' ? data.durationMs : 0
        }
      } catch (error: any) {
        return { ok: false, error: error?.message || String(error), logs: [], durationMs: 0 }
      }
    }
  }
}
