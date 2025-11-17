import path from 'node:path';

export async function PluginModuleResolver(baseBase: string) {
    const DIR = baseBase;

    const res = await import(path.resolve(path.join(DIR, "index.ts")))

    return await res.plugins();

}

export default PluginModuleResolver;