// update.ts
// Module for updating existing code snippets in the system-modules database

import * as fs from 'fs';
import * as path from 'path';
import * as os from "os";
import { isIdentifier } from '../utils/isIdentifier';
import { valueToCode } from '../utils/valueToCode';

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findInitializerEnd(source: string, startIndex: number): number {
    let braceDepth = 0;
    let bracketDepth = 0;
    let parenDepth = 0;
    let stringChar: string | null = null;

    for (let index = startIndex; index < source.length; index += 1) {
        const char = source[index];
        const nextChar = source[index + 1];

        if (stringChar) {
            if (char === '\\') {
                index += 1;
                continue;
            }

            if (char === stringChar) {
                stringChar = null;
            }
            continue;
        }

        if (char === '/' && nextChar === '/') {
            index += 2;
            while (index < source.length && source[index] !== '\n') {
                index += 1;
            }
            continue;
        }

        if (char === '/' && nextChar === '*') {
            index += 2;
            while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
                index += 1;
            }
            index += 1;
            continue;
        }

        if (char === '"' || char === "'" || char === '`') {
            stringChar = char;
            continue;
        }

        if (char === '{') {
            braceDepth += 1;
        } else if (char === '}') {
            braceDepth = Math.max(0, braceDepth - 1);
        } else if (char === '[') {
            bracketDepth += 1;
        } else if (char === ']') {
            bracketDepth = Math.max(0, bracketDepth - 1);
        } else if (char === '(') {
            parenDepth += 1;
        } else if (char === ')') {
            parenDepth = Math.max(0, parenDepth - 1);
        } else if (char === ';' && braceDepth === 0 && bracketDepth === 0 && parenDepth === 0) {
            return index;
        }
    }

    return source.length;
}

function replaceExistingValue(source: string, exportName: string, serializedValue: string): string | null {
    const escapedName = escapeRegExp(exportName);
    const declarationRegex = new RegExp(`(?:export\\s+)?(?:const|let|var)\\s+${escapedName}(?:\\s*:\\s*[^=;]+)?\\s*=`, 'm');
    const declarationMatch = declarationRegex.exec(source);

    if (!declarationMatch || declarationMatch.index === undefined) {
        return null;
    }

    const equalsIndex = source.indexOf('=', declarationMatch.index);
    if (equalsIndex === -1) {
        return null;
    }

    const initializerEnd = findInitializerEnd(source, equalsIndex + 1);
    const suffix = initializerEnd < source.length
        ? source.slice(initializerEnd)
        : ';';

    return `${source.slice(0, equalsIndex + 1)} ${serializedValue}${suffix}`;
}

/**
 * Updates an existing code snippet in the specified database file.
 * If the snippet does not exist, it will be created.
 * @param dbFilePath Absolute path to the database file
 * @param name Name of the snippet
 * @param code New code content of the snippet
 */
export function save(dbName: string, code: string | Function | any): void {
    const DIR = "databases";
    const basePath = path.join(os.homedir(), '.scriptdb');
    const baseDir: string = path.resolve(basePath, DIR); // โฟลเดอร์ที่อนุญาต   
    const dbPath = path.join(baseDir, `${dbName}.ts`);

    let fileContent: string;

    if (typeof code === 'string') {
        fileContent = code;
    } else if (typeof code === 'function') {
        fileContent = code.toString();
    } else {
        const serializedValue = valueToCode(code, 0);

        if (fs.existsSync(dbPath) && isIdentifier(dbName)) {
            const existingSource = fs.readFileSync(dbPath, 'utf8');
            const updatedSource = replaceExistingValue(existingSource, dbName, serializedValue);

            if (updatedSource) {
                fileContent = updatedSource;
                fs.writeFileSync(dbPath, fileContent, 'utf8');
                return;
            }
        }

        if (isIdentifier(dbName)) {
            fileContent = `const ${dbName} = ${serializedValue};\n\nexport { ${dbName} };\nexport default ${dbName};\n`;
        } else {
            fileContent = `const value = ${serializedValue};\n\nexport default value;\n`;
        }
    }

    fs.writeFileSync(dbPath, fileContent, 'utf8');
}

/**
 * Example usage:
 * updateSnippet('path/to/db.ts', 'myFunc', 'function myFunc() { return 99; }');
 */
