/**
 * Simple test for DatabaseModuleResolver without Bun dependency
 */

import { PluginModuleResolver } from '../src/index';
import vm from 'node:vm';
import path from 'node:path';

async function testResolver() {
  console.log("=== Testing PluginModuleResolver (Simple) ===\n");

  try {
    // Get the test databases directory
    const testPluginsDir = path.resolve(__dirname, './plugins');
    console.log(`Loading modules from: ${testPluginsDir}`);

    // Create the resolver context
    const context = await PluginModuleResolver(testPluginsDir);
    console.log("✅ Resolver created successfully");

    // Test 1: Check available modules
    console.log("\n1. Available modules:");
    const moduleNames = Object.keys(context).filter(k => k !== 'require' && k !== 'import');
    console.log("   Modules:", moduleNames);

    // Test 2: Direct access to modules
    console.log("\n2. Direct module access:");
    for (const moduleName of moduleNames) {
      const module = context[moduleName];
      console.log(`   ${moduleName}:`, {
        hasDefault: !!module.default,
        keys: Object.keys(module).filter(k => k !== 'default')
      });
    }

    // Test 3: require function
    console.log("\n3. Testing require function:");
    try {
      const  _ = context.require('lodash');
      console.log("   ✅ lodash:", _);
      console.log("   - Keys:", Object.keys(_));
    } catch (error) {
      console.log("   ❌ lodash require failed:", error instanceof Error ? error.message : String(error));
    }

    try {
      const _ = context.require('lodash');
      console.log("   ✅ lodash:", _.defaults({ 'a': 1 }, { 'a': 3, 'b': 2 }));
      console.log("   - Length:", _?.length);
    } catch (error) {
      console.log("   ❌ lodash require failed:", error instanceof Error ? error.message : String(error));
    }

    // Test 4: VM execution
    console.log("\n4. Testing VM execution:");
    const vmContext = vm.createContext(context);

    const testCode = `
      (function() {
        try {
          const _ = require('lodash');
          
          return {
            testDataCount: _.length,
            testData: _.partition([1, 2, 3, 4], n => n % 2)
          };
        } catch (error) {
          return { error: error.message };
        }
      })();
    `;

    const result = vm.runInContext(testCode, vmContext);
    console.log("   ✅ VM execution result:", result);

    // Test 5: import function
    console.log("\n5. Testing import function:");
    try {
      const lodashImport = await context.import('lodash');
      console.log("   ✅ lodash imported:", lodashImport);
    } catch (error) {
      console.log("   ❌ lodash import failed:", error instanceof Error ? error.message : String(error));
    }

  } catch (error) {
    console.log("❌ Test failed:", error instanceof Error ? error.message : String(error));
    if (error instanceof Error && error.stack) {
      console.log("Stack:", error.stack);
    }
  }

  console.log("\n=== Test Complete ===");
}

// Run the test
testResolver().catch(console.error);