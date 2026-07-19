/**
 * Database Management Functions
 * Handles database CRUD operations
 */

import BrowserClient from '@scriptdb/browser-client'
import type { DatabaseItem } from './types'
import type { State } from '@elitjs/core'
import { sanitizeDatabaseName, confirmSanitizedName, showPrompt, type DialogCallbacks } from './utils'

export async function createDatabase(
  client: BrowserClient,
  _databases: State<DatabaseItem[]>,
  output: State<string>,
  loadDatabases: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const handleName = (name: string) => {
    if (!name) return

    name = name.trim()
    const sanitizedName = sanitizeDatabaseName(name)

    const doCreate = async () => {
      try {
        await client.createDatabase(sanitizedName)
        output.value = `Database "${sanitizedName}" created`
        await loadDatabases(client)
      } catch (error: any) {
        output.value = `Failed to create database: ${error.message}`
      }
    }

    if (!confirmSanitizedName(name, sanitizedName, doCreate, () => {}, dialogCallbacks)) return
  }

  showPrompt('Enter database name:', '', handleName, dialogCallbacks)
}

export async function deleteDatabase(
  client: BrowserClient,
  name: string,
  _databases: State<DatabaseItem[]>,
  selectedDb: State<string>,
  output: State<string>,
  loadDatabases: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const doDelete = async () => {
    try {
      await client.removeDatabase(name)
      output.value = `Database "${name}" deleted`
      if (selectedDb.value === name) selectedDb.value = ''
      await loadDatabases(client)
    } catch (error: any) {
      output.value = `Failed to delete database: ${error.message}`
    }
  }

  if (dialogCallbacks) {
    dialogCallbacks.showConfirm({
      title: 'Delete Database?',
      message: `Are you sure you want to delete database "${name}"?`,
      onConfirm: doDelete
    })
  } else {
    // Fallback to native confirm
    if (!confirm(`Delete database "${name}"?`)) return
    await doDelete()
  }
}

export async function renameDatabase(
  client: BrowserClient,
  oldName: string,
  _databases: State<DatabaseItem[]>,
  selectedDb: State<string>,
  output: State<string>,
  tabs: State<any[]>,
  loadDatabases: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const handleNewName = (newName: string) => {
    if (!newName || newName.trim() === oldName) return

    newName = newName.trim()
    const sanitizedName = sanitizeDatabaseName(newName)

    const doRename = async () => {
      try {
        await client.renameDatabase(oldName, sanitizedName)
        output.value = `Database renamed to "${sanitizedName}"`

        // Update selected database
        if (selectedDb.value === oldName) {
          selectedDb.value = sanitizedName
        }

        // Update all tabs that reference this database
        tabs.value.forEach((tab: any) => {
          if (tab.database === oldName) {
            tab.database = sanitizedName
            tab.label = sanitizedName
          }
        })
        tabs.value = [...tabs.value]

        await loadDatabases(client)
      } catch (error: any) {
        output.value = `Failed to rename: ${error.message}`
      }
    }

    if (!confirmSanitizedName(newName, sanitizedName, doRename, () => {}, dialogCallbacks)) return
  }

  showPrompt(`Rename database "${oldName}" to:`, oldName, handleNewName, dialogCallbacks)
}

export async function loadDatabases(
  client: BrowserClient,
  databases: State<DatabaseItem[]>
) {
  try {
    const result = await client.listDatabases()
    if (result?.databases && Array.isArray(result.databases)) {
      databases.value = result.databases
    } else {
      databases.value = []
    }
  } catch (error: any) {
    console.error('Failed to load databases:', error)
    databases.value = []
  }
}

export async function loadDatabaseContent(
  client: BrowserClient,
  databaseName: string
): Promise<string> {
  try {
    const result = await client.getDatabase(databaseName)
    if (result?.success && result.content) {
      return result.content
    }
    return `// Database: ${databaseName}\n// Not found or empty\nexport const ${databaseName} = {};`
  } catch (error: any) {
    console.error('Failed to load database content:', error)
    return `// Database: ${databaseName}\n// Error loading: ${error.message}\nexport const ${databaseName} = {};`
  }
}
