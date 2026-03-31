import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { isIdentifier } from '../utils/isIdentifier'
import { valueToCode } from '../utils/valueToCode'

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function findInitializerEnd(source: string, startIndex: number): number {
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

    return source.length
}

function replaceExistingBindingValue(source: string, bindingName: string, serializedValue: string): string | null {
    const escapedName = escapeRegExp(bindingName)
    const declarationRegex = new RegExp(`(?:export\\s+)?(?:const|let|var)\\s+${escapedName}(?:\\s*:\\s*[^=;]+)?\\s*=`, 'm')
    const declarationMatch = declarationRegex.exec(source)

    if (!declarationMatch || declarationMatch.index === undefined) {
        return null
    }

    const equalsIndex = source.indexOf('=', declarationMatch.index)
    if (equalsIndex === -1) {
        return null
    }

    const initializerEnd = findInitializerEnd(source, equalsIndex + 1)
    const suffix = initializerEnd < source.length
        ? source.slice(initializerEnd)
        : ';'

    return `${source.slice(0, equalsIndex + 1)} ${serializedValue}${suffix}`
}

function buildDatabaseModuleSource(dbName: string, code: unknown, dbPath: string): string {
    if (typeof code === 'string') {
        return code
    }

    if (typeof code === 'function') {
        return code.toString()
    }

    const serializedValue = valueToCode(code, 0)

    if (fs.existsSync(dbPath) && isIdentifier(dbName)) {
        const existingSource = fs.readFileSync(dbPath, 'utf8')
        const updatedSource = replaceExistingBindingValue(existingSource, dbName, serializedValue)

        if (updatedSource) {
            return updatedSource
        }
    }

    if (isIdentifier(dbName)) {
        return `const ${dbName} = ${serializedValue};\n\nexport { ${dbName} };\nexport default ${dbName};\n`
    }

    return `const value = ${serializedValue};\n\nexport default value;\n`
}

/**
 * Saves a complete database module to disk.
 * When the input is a runtime value, the existing exported binding is updated in place when possible.
 */
export function save(dbName: string, code: unknown): void {
    const dirName = 'databases'
    const basePath = path.join(os.homedir(), '.scriptdb')
    const baseDir = path.resolve(basePath, dirName)
    const dbPath = path.join(baseDir, `${dbName}.ts`)

    const fileContent = buildDatabaseModuleSource(dbName, code, dbPath)
    fs.writeFileSync(dbPath, fileContent, 'utf8')
}

/**
 * Example usage:
 * save('myDatabase', 'export const answer = 42;');
 */
