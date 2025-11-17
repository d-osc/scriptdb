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
        const js = this.transpiler.transformSync(code);
        return vm.runInContext(js, this.ctx, options);
    }
}


export default VM;