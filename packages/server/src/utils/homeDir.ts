import * as os from "os";
import * as path from "path";

/**
 * Gets the home directory path for the current user
 * @returns The absolute path to the user's home directory
 */
export function getHomeDir(): string {
    return os.homedir();
}

/**
 * Gets the path to a file or directory relative to the user's home directory
 * @param relativePath - The path relative to the home directory
 * @returns The absolute path to the specified location in the home directory
 */
export function getHomePath(relativePath: string): string {
    return path.join(getHomeDir(), relativePath);
}

/**
 * Gets the path to the user's Documents directory
 * @returns The absolute path to the Documents folder
 */
export function getDocumentsDir(): string {
    const platform = os.platform();
    
    if (platform === 'win32') {
        return getHomePath('Documents');
    } else if (platform === 'darwin') {
        return getHomePath('Documents');
    } else {
        // For Linux and other Unix-like systems
        const xdgDocs = process.env.XDG_DOCUMENTS_DIR;
        if (xdgDocs) {
            return xdgDocs;
        }
        return getHomePath('Documents');
    }
}

/**
 * Gets the path to the user's Downloads directory
 * @returns The absolute path to the Downloads folder
 */
export function getDownloadsDir(): string {
    const platform = os.platform();
    
    if (platform === 'win32') {
        return getHomePath('Downloads');
    } else if (platform === 'darwin') {
        return getHomePath('Downloads');
    } else {
        // For Linux and other Unix-like systems
        return getHomePath('Downloads');
    }
}

/**
 * Gets the path to the user's Desktop directory
 * @returns The absolute path to the Desktop folder
 */
export function getDesktopDir(): string {
    const platform = os.platform();
    
    if (platform === 'win32') {
        return getHomePath('Desktop');
    } else if (platform === 'darwin') {
        return getHomePath('Desktop');
    } else {
        // For Linux and other Unix-like systems
        const xdgDesktop = process.env.XDG_DESKTOP_DIR;
        if (xdgDesktop) {
            return xdgDesktop;
        }
        return getHomePath('Desktop');
    }
}

/**
 * Creates a ScriptDB directory in the user's home directory
 * @param dirName - Optional custom directory name (defaults to 'scriptdb')
 * @returns The path to the created ScriptDB directory
 */
export function createScriptDBDir(dirName: string = 'scriptdb'): string {
    const scriptdbPath = getHomePath(dirName);
    
    const fs = require('fs');
    if (!fs.existsSync(scriptdbPath)) {
        fs.mkdirSync(scriptdbPath, { recursive: true });
    }
    
    return scriptdbPath;
}

/**
 * Gets the default ScriptDB directory path
 * @returns The path to the ScriptDB directory in the user's home folder
 */
export function getScriptDBDir(): string {
    return getHomePath('scriptdb');
}

/**
 * Checks if a path exists in the user's home directory
 * @param relativePath - The path relative to the home directory to check
 * @returns True if the path exists, false otherwise
 */
export function homePathExists(relativePath: string): boolean {
    const fs = require('fs');
    return fs.existsSync(getHomePath(relativePath));
}

export default {
    getHomeDir,
    getHomePath,
    getDocumentsDir,
    getDownloadsDir,
    getDesktopDir,
    createScriptDBDir,
    getScriptDBDir,
    homePathExists
};