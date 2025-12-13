import Bun from "bun";
import vm from "node:vm";

interface VMOptions {
    language?: 'ts' | 'js';
    registerModules?: { [key: string]: any };
}

export class VM {
    private transpiler: Bun.Transpiler;
    private ctx: vm.Context;
    private registerModules: { [key: string]: any };
    constructor(options?:VMOptions) {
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

    async run(code: string, options?: vm.RunningCodeOptions | string) {
        // Remove import statements since modules are already registered in context
        // import { testdb } from 'testdb' -> testdb is already available in this.ctx
        const importRegex = /^\s*import\s+\{?\s*([^}]+?)\s*\}?\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm;
        const codeWithoutImports = code.replace(importRegex, '').trim();
        
        // Wrap code in async function
        const wrappedCode = `(async () => {\n${codeWithoutImports}\n})()`;
        
        const js = this.transpiler.transformSync(wrappedCode);
        const result = await vm.runInContext(js, this.ctx, options);
        return result;
    }
}


export default VM;