import type * as Monaco from 'monaco-editor'

export type ExtractedExports = {
  valueExports: Record<string, string>
  typeDeclarations: string[]
}

export type WorkspaceDependency = {
  name: string
  version?: string
  exports?: string[]
  hasDefaultExport?: boolean
}

export const RUNTIME_TYPE_DEFINITIONS = [
  'declare global {',
  '  function create(dbName: string, code: string | Function): void',
  '  function read(dbName: string): string',
  '  function save(dbName: string, code: string | Function | unknown): void',
  '  function update(dbName: string, fnName: string, code: string | Function | unknown): string',
  '  function remove(dbName: string, fnName?: string): string | boolean',
  '}',
  '',
  'export {}'
].join('\n')

export const RUNTIME_TYPES_URI = 'file:///scriptdb-runtime-globals.d.ts'
export const WORKSPACE_PACKAGES_TYPES_URI = 'file:///scriptdb-workspace-packages.d.ts'

const isTypeScriptIdentifier = (value: string) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(value)

const findMatchingBrace = (source: string, openIndex: number) => {
  let depth = 0
  let stringChar: string | null = null

  for (let index = openIndex; index < source.length; index += 1) {
    const char = source[index]
    const nextChar = source[index + 1]

    if (stringChar) {
      if (char === '\\') {
        index += 1
        continue
      }

      if (char === stringChar) {
        stringChar = null
      }
      continue
    }

    if (char === '/' && nextChar === '/') {
      index += 2
      while (index < source.length && source[index] !== '\n') {
        index += 1
      }
      continue
    }

    if (char === '/' && nextChar === '*') {
      index += 2
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        index += 1
      }
      index += 1
      continue
    }

    if (char === '"' || char === "'" || char === '`') {
      stringChar = char
      continue
    }

    if (char === '{') {
      depth += 1
    } else if (char === '}') {
      depth -= 1
      if (depth === 0) {
        return index
      }
    }
  }

  return -1
}

const findTypeAliasEnd = (source: string, startIndex: number) => {
  let braceDepth = 0
  let bracketDepth = 0
  let parenDepth = 0
  let stringChar: string | null = null

  for (let index = startIndex; index < source.length; index += 1) {
    const char = source[index]
    const nextChar = source[index + 1]

    if (stringChar) {
      if (char === '\\') {
        index += 1
        continue
      }

      if (char === stringChar) {
        stringChar = null
      }
      continue
    }

    if (char === '/' && nextChar === '/') {
      index += 2
      while (index < source.length && source[index] !== '\n') {
        index += 1
      }
      continue
    }

    if (char === '/' && nextChar === '*') {
      index += 2
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        index += 1
      }
      index += 1
      continue
    }

    if (char === '"' || char === "'" || char === '`') {
      stringChar = char
      continue
    }

    if (char === '{') {
      braceDepth += 1
    } else if (char === '}') {
      braceDepth = Math.max(0, braceDepth - 1)
    } else if (char === '[') {
      bracketDepth += 1
    } else if (char === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1)
    } else if (char === '(') {
      parenDepth += 1
    } else if (char === ')') {
      parenDepth = Math.max(0, parenDepth - 1)
    } else if (char === ';' && braceDepth === 0 && bracketDepth === 0 && parenDepth === 0) {
      return index
    }
  }

  return source.length - 1
}

const indentBlock = (value: string, prefix = '  ') =>
  value
    .trim()
    .split('\n')
    .map(line => `${prefix}${line}`)
    .join('\n')

export const buildWorkspacePackageTypeDefinitions = (dependencies: WorkspaceDependency[]) => {
  const lines: string[] = ['// ScriptDB workspace package declarations']

  for (const dependency of dependencies) {
    if (!dependency?.name) continue

    const exportNames = Array.isArray(dependency.exports)
      ? dependency.exports.filter((exportName) => exportName !== 'default' && isTypeScriptIdentifier(exportName))
      : []
    const hasDefaultExport = dependency.hasDefaultExport !== false

    lines.push(`declare module '${dependency.name}' {`)

    if (hasDefaultExport) {
      lines.push('  const defaultExport: any')
      lines.push('  export default defaultExport')
    }

    for (const exportName of exportNames) {
      lines.push(`  export const ${exportName}: any`)
    }

    if (!hasDefaultExport && exportNames.length === 0) {
      lines.push('  export {}')
    }

    lines.push('}')
    lines.push(`declare module '${dependency.name}/*' {`)
    lines.push('  const submodule: any')
    lines.push('  export default submodule')
    lines.push('}')
    lines.push('')
  }

  return lines.join('\n')
}

export const upsertVirtualModel = (monaco: typeof Monaco, uri: Monaco.Uri, content: string) => {
  const existingModel = monaco.editor.getModel(uri)

  if (existingModel) {
    if (existingModel.getValue() !== content) {
      existingModel.setValue(content)
    }
    return existingModel
  }

  return monaco.editor.createModel(content, 'typescript', uri)
}

export const extractExports = (code: string): ExtractedExports => {
  const valueExports: Record<string, string> = {}
  const typeDeclarations: string[] = []

  const constExportRegex = /export\s+(?:const|let|var)\s+(\w+)(?:\s*:\s*([^=;]+))?\s*=\s*([^;]+);?/g
  let match
  while ((match = constExportRegex.exec(code)) !== null) {
    const name = match[1]
    const explicitType = match[2]?.trim()
    const value = match[3].trim()

    if (explicitType) {
      valueExports[name] = explicitType
      continue
    }

    if (value === 'true' || value === 'false') {
      valueExports[name] = 'boolean'
    } else if (!isNaN(Number(value))) {
      valueExports[name] = 'number'
    } else if (value.startsWith('"') || value.startsWith("'") || value.startsWith('`')) {
      valueExports[name] = 'string'
    } else if (value.startsWith('[')) {
      valueExports[name] = 'any[]'
    } else if (value.startsWith('{')) {
      valueExports[name] = 'Record<string, any>'
    } else if (value.includes('=>')) {
      valueExports[name] = '(...args: any[]) => any'
    } else {
      valueExports[name] = 'any'
    }
  }

  const funcExportRegex = /export\s+function\s+(\w+)\s*\(/g
  while ((match = funcExportRegex.exec(code)) !== null) {
    valueExports[match[1]] = '(...args: any[]) => any'
  }

  const classExportRegex = /export\s+class\s+(\w+)/g
  while ((match = classExportRegex.exec(code)) !== null) {
    valueExports[match[1]] = 'any'
  }

  const declarationRegex = /export\s+(interface|type)\s+([A-Za-z_$][\w$]*)/g
  while ((match = declarationRegex.exec(code)) !== null) {
    const declarationType = match[1]
    const startIndex = match.index

    if (declarationType === 'interface') {
      const braceStart = code.indexOf('{', declarationRegex.lastIndex)
      if (braceStart === -1) continue

      const braceEnd = findMatchingBrace(code, braceStart)
      if (braceEnd === -1) continue

      typeDeclarations.push(code.slice(startIndex, braceEnd + 1).trim())
      declarationRegex.lastIndex = braceEnd + 1
      continue
    }

    const equalsIndex = code.indexOf('=', declarationRegex.lastIndex)
    if (equalsIndex === -1) continue

    const declarationEnd = findTypeAliasEnd(code, equalsIndex + 1)
    typeDeclarations.push(code.slice(startIndex, declarationEnd + 1).trim())
    declarationRegex.lastIndex = declarationEnd + 1
  }

  const namedExportRegex = /export\s*{\s*([^}]+)\s*}/g
  while ((match = namedExportRegex.exec(code)) !== null) {
    const names = match[1].split(',').map(name => name.trim().split(' as ')[0])
    for (const name of names) {
      if (name && !valueExports[name]) {
        valueExports[name] = 'any'
      }
    }
  }

  if (/export\s+default/.test(code)) {
    valueExports.default = 'any'
  }

  return {
    valueExports,
    typeDeclarations
  }
}

export const generateTypeDefinition = (
  dbName: string,
  extractedExports: ExtractedExports,
  moduleSpecifier: string = `@db/${dbName}`
): string => {
  const lines: string[] = []
  lines.push(`// Type definitions for ${dbName}`)
  lines.push(`declare module '${moduleSpecifier}' {`)

  for (const declaration of extractedExports.typeDeclarations) {
    lines.push(indentBlock(declaration))
  }

  if (extractedExports.typeDeclarations.length > 0) {
    lines.push('')
  }

  for (const [name, type] of Object.entries(extractedExports.valueExports)) {
    if (name === 'default') {
      lines.push(`  const defaultExport: ${type}`)
      lines.push('  export default defaultExport')
    } else {
      lines.push(`  export const ${name}: ${type}`)
    }
  }

  lines.push('}')
  lines.push('')
  return lines.join('\n')
}