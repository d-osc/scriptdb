// update.ts
// Module for updating existing code snippets in the system-modules database

import * as fs from 'fs';
import * as path from 'path';

/**
 * Updates an existing code snippet in the specified database file.
 * If the snippet does not exist, it will be created.
 * @param dbFilePath Absolute path to the database file
 * @param name Name of the snippet
 * @param code New code content of the snippet
 */
export function save(dbName: string, code: string | Function | any): void {
    const DIR = "./databases/system-modules";
    const dbPath = path.join(DIR, `${dbName}.ts`);

    let fileContent = typeof code === 'function' ? code.toString() : code;

    fs.writeFileSync(dbPath, fileContent, 'utf8');
}

/**
 * Example usage:
 * updateSnippet('path/to/db.ts', 'myFunc', 'function myFunc() { return 99; }');
 */
