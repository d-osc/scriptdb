// create.ts
// Module for creating new code snippets in the system-modules database

import fs from 'node:fs';
import path from 'node:path';
import * as os from "os";
/**
 * Creates a new code snippet in the specified database file.
 * @param dbName Name of the database file (without extension)
 * @param code Code content of the snippet
 */
export function create(dbName: string, code: string | Function): void {
    const DIR = "databases";
    const basePath = path.join(os.homedir(), '.scriptdb');
    const baseDir: string = path.resolve(basePath, DIR); // โฟลเดอร์ที่อนุญาต   
    const dbPath = path.join(baseDir, `${dbName}.ts`);
    // Prepare the export line
    fs.appendFileSync(dbPath, code.toString(), 'utf8');
}

/**
 * Example usage:
 * create('myDatabase', 'function myFunc() { return 42; }');
 */
