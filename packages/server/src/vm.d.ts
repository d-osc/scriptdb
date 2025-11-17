// Mock type definitions for @scriptdb/vm
interface VMOptions {
    language?: 'ts' | 'js';
    registerModules?: { [key: string]: any };
}

export class VM {
  constructor(options: VMOptions);
}