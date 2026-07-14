import type { State } from '@elitjs/core'
import type BrowserClient from '@scriptdb/browser-client'
import {
  createPlugin as createPluginFn,
  deletePlugin as deletePluginFn,
  renamePlugin as renamePluginFn
} from './plugins'
import type { DialogCallbacks } from './utils'
import type { PluginItem, EditorTab } from './types'

type LoadPlugins = (client: BrowserClient) => Promise<void>

export function createPluginController(params: {
  client: State<BrowserClient | null>
  plugins: State<PluginItem[]>
  selectedPlugin: State<string>
  output: State<string>
  pluginTabs: State<EditorTab[]>
  loadPlugins: LoadPlugins
  dialogCallbacks: DialogCallbacks
}) {
  return {
    createPlugin: async () => {
      if (!params.client.value) return

      await createPluginFn(
        params.client.value,
        params.plugins,
        params.output,
        async (client) => params.loadPlugins(client),
        params.dialogCallbacks
      )
    },
    deletePlugin: async (name: string) => {
      if (!params.client.value) return

      await deletePluginFn(
        params.client.value,
        name,
        params.plugins,
        params.selectedPlugin,
        params.output,
        async (client) => params.loadPlugins(client),
        params.dialogCallbacks
      )
    },
    renamePlugin: async (oldName: string) => {
      if (!params.client.value) return

      await renamePluginFn(
        params.client.value,
        oldName,
        params.plugins,
        params.selectedPlugin,
        params.output,
        params.pluginTabs,
        async (client) => params.loadPlugins(client),
        params.dialogCallbacks
      )
    }
  }
}
