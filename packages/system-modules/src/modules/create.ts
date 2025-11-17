// create.ts
// Module for creating new code snippets in the system-modules database

import fs from 'node:fs';
import path from 'node:path';
/**
 * Creates a new code snippet in the specified database file.
 * @param dbName Name of the database file (without extension)
 * @param code Code content of the snippet
 */
export function create(dbName: string, code: string | Function): void {
    const DIR = "./databases/system-modules";
    const dbPath = path.join(DIR, `${dbName}.ts`);
    // Prepare the export line
    fs.appendFileSync(dbPath, code.toString(), 'utf8');
}

/**
 * Example usage:
 * create('myDatabase', 'function myFunc() { return 42; }');
 */
