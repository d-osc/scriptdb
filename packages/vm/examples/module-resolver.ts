/**
 * Module resolver for VM package
 * Allows dynamic imports and module resolution within VM contexts
 */

import testData from './databases/testData';
import * as vm from 'vm';

// Module registry for VM context
const moduleRegistry = new Map<string, any>();

// Register built-in modules
moduleRegistry.set('testData', testData);

// Function to register additional modules
export function registerModule(name: string, moduleExports: any): void {
  moduleRegistry.set(name, moduleExports);
}

// Function to get module exports
export function getModule(name: string): any {
  return moduleRegistry.get(name);
}

// Function to create a VM context with all registered modules
export function createModuleAwareContext(): any {
  const context: Record<string, any> = {
    // Add require-like functionality
    require: (moduleName: string) => {
      const module = moduleRegistry.get(moduleName);
      if (!module) {
        throw new Error(`Module '${moduleName}' not found`);
      }
      return module;
    },
    
    // Add import functionality (simulated)
    import: async (moduleName: string) => {
      return {
        default: moduleRegistry.get(moduleName)
      };
    }
  };
  
  // Add all registered modules to the context
  for (const [name, moduleExports] of moduleRegistry) {
    context[name] = moduleExports;
  }
  
  // Create the VM context
  return vm.createContext(context);
}

// List all registered modules
export function listModules(): string[] {
  return Array.from(moduleRegistry.keys());
}