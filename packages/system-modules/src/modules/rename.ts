// rename.ts
// Module for renaming files in the system-modules database

import fs from 'node:fs';
import path from 'node:path';
import * as os from "os";

/**
 * Renames a file in the system-modules database directory
 * @param oldName Current name of the file (without extension)
 * @param newName New name for the file (without extension)
 * @returns Success message or error if operation fails
 */
export function rename(oldName: string, newName: string): string {
    const DIR = "databases";
    const basePath = path.join(os.homedir(), '.scriptdb');
    const baseDir: string = path.resolve(basePath, DIR); // โฟลเดอร์ที่อนุญาต   
    const oldPath = path.join(baseDir, `${oldName}.ts`);
    const newPath = path.join(baseDir, `${newName}.ts`);
    
    // Check if the source file exists
    if (!fs.existsSync(oldPath)) {
        return `Error: File '${oldName}.ts' does not exist in the database`;
    }
    
    // Check if the destination file already exists
    if (fs.existsSync(newPath)) {
        return `Error: File '${newName}.ts' already exists in the database`;
    }
    
    try {
        // Rename the file
        fs.renameSync(oldPath, newPath);
        return `Successfully renamed '${oldName}.ts' to '${newName}.ts'`;
    } catch (error) {
        return `Error renaming file: ${error instanceof Error ? error.message : String(error)}`;
    }
}

/**
 * Example usage:
 * renameSnippet('oldDatabase', 'newDatabase');
 */