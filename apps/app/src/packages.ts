/**
 * Package Management Functions
 * Lists workspace packages and runs install/remove via server.
 */

import BrowserClient from '@scriptdb/browser-client'
import type { State } from '@elitjs/core'
import type { WorkspaceDependency } from './monacoTypes'
import { showPrompt, type DialogCallbacks } from './utils'

const PACKAGE_NAME_PATTERN = /^[@a-zA-Z0-9][a-zA-Z0-9._/@-]*$/

export const isValidPackageName = (name: string) => PACKAGE_NAME_PATTERN.test(name)

export async function loadPackages(
  client: BrowserClient,
  packages: State<WorkspaceDependency[]>
) {
  try {
    const result = await client.listPackages()
    if (result?.packages && Array.isArray(result.packages)) {
      packages.value = result.packages
    } else {
      packages.value = []
    }
  } catch (error: any) {
    console.error('Failed to load packages:', error)
    packages.value = []
  }
}

export async function installPackage(
  client: BrowserClient,
  packages: State<WorkspaceDependency[]>,
  output: State<string>,
  installingPackage: State<boolean>,
  loadPackagesList: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const handleName = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return

    if (!isValidPackageName(trimmed)) {
      output.value = `Invalid package name: "${trimmed}"`
      return
    }

    const doInstall = async () => {
      installingPackage.value = true
      try {
        output.value = `Installing ${trimmed}...`
        const result = await client.installPackage(trimmed)
        if (result?.packages && Array.isArray(result.packages)) {
          packages.value = result.packages
        } else {
          await loadPackagesList(client)
        }
        output.value = `Installed ${trimmed}${result?.output ? `\n${result.output}` : ''}`
      } catch (error: any) {
        output.value = `Failed to install ${trimmed}: ${error.message}`
      } finally {
        installingPackage.value = false
      }
    }

    void doInstall()
  }

  showPrompt('Install package:', '', handleName, dialogCallbacks)
}

export async function removePackage(
  client: BrowserClient,
  name: string,
  packages: State<WorkspaceDependency[]>,
  selectedPackage: State<string>,
  output: State<string>,
  installingPackage: State<boolean>,
  loadPackagesList: (client: BrowserClient) => Promise<void>,
  dialogCallbacks?: DialogCallbacks
) {
  const doRemove = async () => {
    installingPackage.value = true
    try {
      output.value = `Removing ${name}...`
      const result = await client.removePackage(name)
      if (result?.packages && Array.isArray(result.packages)) {
        packages.value = result.packages
      } else {
        await loadPackagesList(client)
      }
      if (selectedPackage.value === name) selectedPackage.value = ''
      output.value = `Removed ${name}${result?.output ? `\n${result.output}` : ''}`
    } catch (error: any) {
      output.value = `Failed to remove ${name}: ${error.message}`
    } finally {
      installingPackage.value = false
    }
  }

  if (dialogCallbacks) {
    dialogCallbacks.showConfirm({
      title: 'Remove Package?',
      message: `Remove "${name}" from the workspace? This runs \`bun remove ${name}\`.`,
      onConfirm: doRemove
    })
  } else {
    if (!confirm(`Remove package "${name}"?`)) return
    await doRemove()
  }
}
