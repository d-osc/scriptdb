/**
 * Plugin Management Functions
 * Handles plugin CRUD operations
 */

import BrowserClient from '@scriptdb/browser-client'
import type { PluginItem, EditorTab } from './types'
import type { State } from '@elitjs/core'
import { sanitizeDatabaseName, confirmSanitizedName, showPrompt, type DialogCallbacks } from './utils'

export const sanitizePluginName = sanitizeDatabaseName

export async function createPlugin(
  client: BrowserClient,
  _plugins: State<PluginItem[]>,
  output: State<string>,
  loadPlugins: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const handleName = (name: string) => {
    if (!name) return

    name = name.trim()
    const sanitizedName = sanitizePluginName(name)

    const doCreate = async () => {
      try {
        await client.createPlugin(sanitizedName)
        output.value = `Plugin "${sanitizedName}" created`
        await loadPlugins(client)
      } catch (error: any) {
        output.value = `Failed to create plugin: ${error.message}`
      }
    }

    if (!confirmSanitizedName(name, sanitizedName, doCreate, () => {}, dialogCallbacks)) return
  }

  showPrompt('Enter plugin name:', '', handleName, dialogCallbacks)
}

export async function deletePlugin(
  client: BrowserClient,
  name: string,
  _plugins: State<PluginItem[]>,
  selectedPlugin: State<string>,
  output: State<string>,
  loadPlugins: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const doDelete = async () => {
    try {
      await client.removePlugin(name)
      output.value = `Plugin "${name}" deleted`
      if (selectedPlugin.value === name) selectedPlugin.value = ''
      await loadPlugins(client)
    } catch (error: any) {
      output.value = `Failed to delete plugin: ${error.message}`
    }
  }

  if (dialogCallbacks) {
    dialogCallbacks.showConfirm({
      title: 'Delete Plugin?',
      message: `Are you sure you want to delete plugin "${name}"?`,
      onConfirm: doDelete
    })
  } else {
    if (!confirm(`Delete plugin "${name}"?`)) return
    await doDelete()
  }
}

export async function renamePlugin(
  client: BrowserClient,
  oldName: string,
  _plugins: State<PluginItem[]>,
  selectedPlugin: State<string>,
  output: State<string>,
  pluginTabs: State<EditorTab[]>,
  loadPlugins: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const handleNewName = (newName: string) => {
    if (!newName || newName.trim() === oldName) return

    newName = newName.trim()
    const sanitizedName = sanitizePluginName(newName)

    const doRename = async () => {
      try {
        await client.renamePlugin(oldName, sanitizedName)
        output.value = `Plugin renamed to "${sanitizedName}"`

        if (selectedPlugin.value === oldName) {
          selectedPlugin.value = sanitizedName
        }

        pluginTabs.value.forEach((tab: EditorTab) => {
          if (tab.database === oldName) {
            tab.database = sanitizedName
            tab.label = sanitizedName
          }
        })
        pluginTabs.value = [...pluginTabs.value]

        await loadPlugins(client)
      } catch (error: any) {
        output.value = `Failed to rename: ${error.message}`
      }
    }

    if (!confirmSanitizedName(newName, sanitizedName, doRename, () => {}, dialogCallbacks)) return
  }

  showPrompt(`Rename plugin "${oldName}" to:`, oldName, handleNewName, dialogCallbacks)
}

export async function loadPlugins(
  client: BrowserClient,
  plugins: State<PluginItem[]>
) {
  try {
    const result = await client.listPlugins()
    if (result?.plugins && Array.isArray(result.plugins)) {
      plugins.value = result.plugins
    } else {
      plugins.value = []
    }
  } catch (error: any) {
    console.error('Failed to load plugins:', error)
    plugins.value = []
  }
}

export async function loadPluginContent(
  client: BrowserClient,
  pluginName: string
): Promise<string> {
  try {
    const result = await client.getPlugin(pluginName)
    if (result?.success && result.content) {
      return result.content
    }
    return `// Plugin: ${pluginName}\n// Not found or empty\nexport const ${pluginName} = async () => {};\n`
  } catch (error: any) {
    console.error('Failed to load plugin content:', error)
    return `// Plugin: ${pluginName}\n// Error loading: ${error.message}\nexport const ${pluginName} = async () => {};\n`
  }
}
