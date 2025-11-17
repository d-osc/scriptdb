import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function plugins() {
      const pkgPath = path.join(__dirname, "package.json");

    // 1. อ่านไฟล์
    const raw = fs.readFileSync(pkgPath, "utf8");
    const pkg = JSON.parse(raw);

    const moduleRegistry = new Map<string, any>();

    const namePackages = Object.keys(pkg.dependencies)

    for (const name of namePackages) {
        moduleRegistry.set(name, await import(name));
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

export default plugins;