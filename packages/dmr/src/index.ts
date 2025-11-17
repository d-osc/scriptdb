import fs from 'node:fs';
import path from 'node:path';

export async function DatabaseModuleResolver(baseBase: string) {
    const DIR = baseBase;

    const moduleRegistry = new Map<string, any>();

    const files = fs.readdirSync(DIR)
        .filter(f => f.endsWith(".ts"))
        .map(f => path.join(DIR, f));

    for (const filePath of files) {
        const moduleName = path.basename(filePath, '.ts');
        moduleRegistry.set(moduleName, await import(path.resolve(filePath)));
    }


    const context: Record<string, any> = {
        // Add require-like functionality
        require: (moduleName: string) => {
            const module = moduleRegistry.get(moduleName);
            if (!module) {
                throw new Error(`Module '${moduleName}' not found`);
            }
            // Return the default export if available, otherwise the module itself
            return module.default || module;
        },

        // Add import functionality (simulated)
        import: async (moduleName: string) => {
            const module = moduleRegistry.get(moduleName);
            if (!module) {
                throw new Error(`Module '${moduleName}' not found`);
            }
            return {
                default: module.default || module
            };
        }
    };

    for (const [name, moduleExports] of moduleRegistry) {
        context[name] = moduleExports.default || moduleExports;
    }

    return context;
}

export default DatabaseModuleResolver;