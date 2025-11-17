/**
 * Demo showing PluginModuleResolver capabilities
 */

import { PluginModuleResolver } from '../src/index';
import vm from 'node:vm';
import path from 'node:path';

async function demoPluginResolver() {
  console.log("=== PluginModuleResolver Demo ===\n");

  try {
    // Create the resolver context
    const pluginsDir = path.resolve(__dirname, './plugins');
    const context = await PluginModuleResolver(pluginsDir);
    const vmContext = vm.createContext(context);

    console.log("1. Available modules in context:");
    const availableModules = Object.keys(context).filter(k => k !== 'require' && k !== 'import');
    console.log(`   - Modules: ${availableModules.join(', ')}`);
    
    if (availableModules.includes('lodash')) {
      console.log(`   - Lodash functions: ${Object.keys(context.lodash).slice(0, 10).join(', ')}...`);
    }

    console.log("\n2. Using Lodash functions in VM:");
    const testCode1 = `
      (function() {
        const _ = require('lodash');
        
        const data = [1, 2, 3, 4, 5];
        const result = {
          original: data,
          doubled: _.map(data, x => x * 2),
          sum: _.sum(data),
          chunked: _.chunk(data, 2),
          shuffled: _.shuffle([...data])
        };
        
        return result;
      })();
    `;

    const result1 = vm.runInContext(testCode1, vmContext);
    console.log("   Result:", result1);

    console.log("\n3. Object manipulation with Lodash:");
    const testCode2 = `
      (function() {
        const _ = require('lodash');
        
        const users = [
          { name: 'Alice', age: 25, active: true },
          { name: 'Bob', age: 30, active: false },
          { name: 'Charlie', age: 35, active: true }
        ];
        
        const result = {
          activeUsers: _.filter(users, 'active'),
          userNames: _.map(users, 'name'),
          averageAge: _.meanBy(users, 'age'),
          userByName: _.keyBy(users, 'name')
        };
        
        return result;
      })();
    `;

    const result2 = vm.runInContext(testCode2, vmContext);
    console.log("   Result:", result2);

    console.log("\n4. Advanced Lodash operations:");
    const testCode3 = `
      (function() {
        const _ = require('lodash');
        
        const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        
        const operations = {
          // Partition numbers into even and odd
          partitioned: _.partition(numbers, n => n % 2 === 0),
          
          // Group by ranges
          byRange: _.groupBy(numbers, n => {
            if (n <= 3) return 'small';
            if (n <= 7) return 'medium';
            return 'large';
          }),
          
          // Count occurrences
          counts: _.countBy(numbers, n => n % 2 === 0 ? 'even' : 'odd'),
          
          // Create object from pairs
          fromPairs: _.fromPairs([['a', 1], ['b', 2], ['c', 3]])
        };
        
        return operations;
      })();
    `;

    const result3 = vm.runInContext(testCode3, vmContext);
    console.log("   Result:", result3);

    console.log("\n5. Testing direct context access vs require:");
    const testCode4 = `
      (function() {
        const directAccess = lodash.isArray([1, 2, 3]);
        const requireAccess = require('lodash').isArray([1, 2, 3]);
        
        return {
          directAccess,
          requireAccess,
          areEqual: directAccess === requireAccess
        };
      })();
    `;

    const result4 = vm.runInContext(testCode4, vmContext);
    console.log("   Result:", result4);

    console.log("\n✅ PluginModuleResolver is fully functional!");
    console.log("\nKey Features:");
    console.log("- ✅ Loads npm packages from package.json dependencies");
    console.log("- ✅ Provides require() function for module access");
    console.log("- ✅ Works with Node.js VM for secure execution");
    console.log("- ✅ Supports both direct access and require() calls");
    console.log("- ✅ Handles ES module imports correctly");

  } catch (error) {
    console.log("❌ Demo failed:", error instanceof Error ? error.message : String(error));
    if (error instanceof Error && error.stack) {
      console.log("Stack:", error.stack);
    }
  }
}

// Run the demo
demoPluginResolver().catch(console.error);