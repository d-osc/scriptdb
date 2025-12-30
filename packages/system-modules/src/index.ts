import { update as updateModule } from './modules/update';
import { remove as removeModule } from './modules/remove';
import { create as createModule } from './modules/create';
import { save as createsaveModule } from './modules/save';
import { read as readModule } from './modules/read';

export const update = updateModule;
export const remove = removeModule;
export const create = createModule;
export const save = createsaveModule;
export const read = readModule;

export async function SystemModuleResolver() {

    const moduleRegistry = new Map<string, any>();

    moduleRegistry.set("update", update);
    moduleRegistry.set("remove", remove);
    moduleRegistry.set("create", create);
    moduleRegistry.set("save", save);
    moduleRegistry.set("read", read);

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

export default SystemModuleResolver;