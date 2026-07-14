import Bun from "bun";
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
interface VMOptions {
    language?: 'ts' | 'js';
    registerModules?: { [key: string]: any };
}

export class VM {
    private transpiler: Bun.Transpiler;
    private ctx: vm.Context;
    private registerModules: { [key: string]: any };
    private DATABASE_DIR = path.join(os.homedir(), '.scriptdb', 'databases');
    private PLUGINS_DIR = path.join(os.homedir(), '.scriptdb', 'plugins');
    private SCRIPTDB_DIR = path.join(os.homedir(), '.scriptdb');
    private pkgScriptDB: { dependencies?: Record<string, string> } = {};
    constructor(options?: VMOptions) {
        // Ensure directories exist
        if (!fs.existsSync(this.DATABASE_DIR)) {
            fs.mkdirSync(this.DATABASE_DIR, { recursive: true });
        }
        if (!fs.existsSync(this.PLUGINS_DIR)) {
            fs.mkdirSync(this.PLUGINS_DIR, { recursive: true });
        }
        if (!fs.existsSync(this.SCRIPTDB_DIR)) {
            fs.mkdirSync(this.SCRIPTDB_DIR, { recursive: true });
        }

        // Load scriptdb workspace package.json if it exists
        const pkgPath = path.join(this.SCRIPTDB_DIR, 'package.json');
        if (fs.existsSync(pkgPath)) {
            this.pkgScriptDB = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        }
        this.transpiler = new Bun.Transpiler({
            loader: options?.language || 'ts',
        });



        this.registerModules = options?.registerModules || {};

        this.ctx = vm.createContext(this.registerModules);


    }

    register(context: { [key: string]: any }) {
        this.registerModules = { ...this.registerModules, ...context };
        // Register any custom modules or plugins here if needed
        this.ctx = vm.createContext(this.registerModules);
    }

    resolvePath(fileList: any[], query: string) {
        const aliases = { '@db': this.DATABASE_DIR, '@plugins': this.PLUGINS_DIR };
        
        let resolvedPath = query;
        for (const [alias, target] of Object.entries(aliases)) {
            if (resolvedPath.startsWith(alias + '/')) {
                resolvedPath = resolvedPath.replace(alias, target);
                break;
            }
        }

        // Normalize path separators for cross-platform compatibility
        resolvedPath = path.normalize(resolvedPath);

        return fileList.find(file => {
            const normalizedFile = path.normalize(file);
            const fileWithoutExt = normalizedFile.replace(/\.[^/.]+$/, "");
            return normalizedFile === resolvedPath || 
                   fileWithoutExt === resolvedPath || 
                   normalizedFile === resolvedPath + '.ts' || 
                   normalizedFile === resolvedPath + '.js';
        });
    }

    async moduleLinker(specifier: any, referencingModule: any) {
        // Try database files first
        const dbFiles = fs.readdirSync(this.DATABASE_DIR)
            .filter(f => f.endsWith(".ts"))
            .map(f => path.join(this.DATABASE_DIR, f));

        const dbResult = this.resolvePath(dbFiles, specifier);
        if (dbResult) {
            try {
                const actualModule = await import(pathToFileURL(dbResult).href);
                const exportNames = Object.keys(actualModule);
                return new vm.SyntheticModule(
                    exportNames,
                    function () {
                        exportNames.forEach(key => {
                            this.setExport(key, actualModule[key]);
                        });
                    },
                    { identifier: specifier, context: referencingModule.context }
                );
            } catch (err) {
                console.error(`Failed to load database module ${specifier}:`, err);
                throw err;
            }
        }

        // Try plugin files (via @plugins/* alias)
        const pluginFiles = fs.existsSync(this.PLUGINS_DIR)
            ? fs.readdirSync(this.PLUGINS_DIR)
                .filter(f => f.endsWith(".ts"))
                .map(f => path.join(this.PLUGINS_DIR, f))
            : [];

        const pluginResult = this.resolvePath(pluginFiles, specifier);
        if (pluginResult) {
            try {
                const actualModule = await import(pathToFileURL(pluginResult).href);
                const exportNames = Object.keys(actualModule);
                return new vm.SyntheticModule(
                    exportNames,
                    function () {
                        exportNames.forEach(key => {
                            this.setExport(key, actualModule[key]);
                        });
                    },
                    { identifier: specifier, context: referencingModule.context }
                );
            } catch (err) {
                console.error(`Failed to load plugin module ${specifier}:`, err);
                throw err;
            }
        }

        // Try workspace packages
        const allowedPackages = Object.keys(this.pkgScriptDB.dependencies || {});
        if (allowedPackages.includes(specifier)) {
            try {
                // Import from scriptdb workspace node_modules
                const modulePath = path.join(this.SCRIPTDB_DIR, 'node_modules', specifier);
                const actualModule = await import(pathToFileURL(modulePath).href);
                const exportNames = Object.keys(actualModule);
                return new vm.SyntheticModule(
                    exportNames,
                    function () {
                        exportNames.forEach(key => {
                            this.setExport(key, actualModule[key]);
                        });
                    },
                    { identifier: specifier, context: referencingModule.context }
                );
            } catch (err) {
                console.error(`Failed to load workspace module ${specifier}:`, err);
                throw err;
            }
        }

        throw new Error(`Module ${specifier} is not allowed or not found.`);
    }

    async run(code: string, options?: vm.RunningCodeOptions | string) {
        // Remove import statements since modules are already registered in context
        // import { testdb } from 'testdb' -> testdb is already available in this.ctx
        // const importRegex = /^\s*import\s+\{?\s*([^}]+?)\s*\}?\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm;
        // const importMatches = code.match(importRegex);
        // const importCode = importMatches ? importMatches.join('\n') : '';


        // const codeWithoutImports = code.replace(importRegex, '').trim();

        // // Wrap code in async function
        // const wrappedCode = `(async () => {\n${codeWithoutImports}\n})()`;

        const logs: any[] = [];

        const customConsole = ['log', 'error', 'warn', 'info', 'debug', 'trace'].reduce((acc: any, type: any) => {
            acc[type] = (...args: any[]) => logs.push({ type, args });
            return acc;
        }, {});

        this.register({
            console: customConsole
        });


        const js = this.transpiler.transformSync(code);
        const mod = new vm.SourceTextModule(js, { context: this.ctx, identifier: path.join(this.SCRIPTDB_DIR, 'virtual-entry.js') });
        await mod.link(this.moduleLinker.bind(this));
        await mod.evaluate();

        return {
            namespace: mod.namespace,
            logs: logs
        }
    }
}


export default VM;