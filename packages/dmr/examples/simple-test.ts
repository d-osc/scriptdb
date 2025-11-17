/**
 * Simple test for DatabaseModuleResolver without Bun dependency
 */

import { DatabaseModuleResolver } from '../src/index';
import vm from 'node:vm';
import path from 'node:path';

async function testResolver() {
  console.log("=== Testing DatabaseModuleResolver (Simple) ===\n");

  try {
    // Get the test databases directory
    const testDbDir = path.resolve(__dirname, '../test-databases');
    console.log(`Loading modules from: ${testDbDir}`);

    // Create the resolver context
    const context = await DatabaseModuleResolver(testDbDir);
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
      const testData = context.require('testData');
      console.log("   ✅ testData:", testData);
      console.log("   - Length:", testData?.length);
      console.log("   - First item:", testData?.[0]);
    } catch (error) {
      console.log("   ❌ testData require failed:", error instanceof Error ? error.message : String(error));
    }

    try {
      const userData = context.require('userData');
      console.log("   ✅ userData:", userData);
      console.log("   - Length:", userData?.length);
      console.log("   - First item:", userData?.[0]);
    } catch (error) {
      console.log("   ❌ userData require failed:", error instanceof Error ? error.message : String(error));
    }

    // Test 4: VM execution
    console.log("\n4. Testing VM execution:");
    const vmContext = vm.createContext(context);

    const testCode = `
      (function() {
        try {
          const db = require('testData');
          const users = require('userData');
          
          return {
            testDataCount: db.length,
            userDataCount: users.length,
            testDataSum: db.reduce((sum, item) => sum + item.value, 0),
            adminCount: users.filter(u => u.role === 'admin').length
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
      const testDataImport = await context.import('testData');
      console.log("   ✅ testData imported:", testDataImport);
    } catch (error) {
      console.log("   ❌ testData import failed:", error instanceof Error ? error.message : String(error));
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