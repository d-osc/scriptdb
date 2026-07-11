import * as fs from 'node:fs'
import * as path from 'node:path'
import { pathToFileURL } from 'node:url'
import { getHomeDir } from './homeDir'

export type WorkspaceDependencyInfo = {
  name: string
  version: string
  exports: string[]
  hasDefaultExport: boolean
}

export type ScriptDbWorkspaceInfo = {
  packageJsonPath: string
  dependencies: WorkspaceDependencyInfo[]
}

export const getScriptDbWorkspaceInfo = async (): Promise<ScriptDbWorkspaceInfo> => {
  const packageJsonPath = path.join(getHomeDir(), '.scriptdb', 'package.json')
  const nodeModulesPath = path.join(getHomeDir(), '.scriptdb', 'node_modules')
  const workspaceInfo: ScriptDbWorkspaceInfo = {
    packageJsonPath,
    dependencies: []
  }

  if (!fs.existsSync(packageJsonPath)) {
    return workspaceInfo
  }

  try {
    const workspacePackage = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'))
    const dependencyEntries = Object.entries(workspacePackage?.dependencies || {}) as Array<[string, string]>

    workspaceInfo.dependencies = await Promise.all(
      dependencyEntries.map(async ([name, version]) => inspectWorkspaceDependency(nodeModulesPath, name, version))
    )
  } catch (error) {
    console.warn('Failed to read ScriptDB workspace package.json:', error)
  }

  return workspaceInfo
}

const inspectWorkspaceDependency = async (
  nodeModulesPath: string,
  name: string,
  version: string
): Promise<WorkspaceDependencyInfo> => {
  try {
    const modulePath = path.join(nodeModulesPath, name)
    const actualModule = await import(pathToFileURL(modulePath).href)
    const exportNames = Object.keys(actualModule).filter((exportName) => exportName !== 'default')

    return {
      name,
      version,
      exports: exportNames,
      hasDefaultExport:
        Object.prototype.hasOwnProperty.call(actualModule, 'default') || exportNames.length === 0
    }
  } catch (error) {
    console.warn(`Failed to inspect workspace dependency ${name}:`, error)

    return {
      name,
      version,
      exports: [],
      hasDefaultExport: true
    }
  }
}