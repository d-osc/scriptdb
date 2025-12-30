import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

/**
 * Read database file content
 * @param dbName - Database name (without .ts extension)
 * @returns File content as string
 */
export function read(dbName: string): string {
    const DIR = "databases";
    const basePath = path.join(os.homedir(), '.scriptdb');
    const baseDir: string = path.resolve(basePath, DIR);
    const dbPath = path.join(baseDir, `${dbName}.ts`);

    if (!fs.existsSync(dbPath)) {
        throw new Error(`Database '${dbName}' not found`);
    }

    return fs.readFileSync(dbPath, 'utf8');
}

export default read;
