/**
 * Test file for DatabaseModuleResolver
 */

import { DatabaseModuleResolver } from '../src/index';
import vm from 'node:vm';
import path from 'node:path';
// Use dynamic import for Bun to avoid type issues

async function testResolver() {
  console.log("=== Testing DatabaseModuleResolver ===\n");

  try {
    // Get the test databases directory
    const testDbDir = path.resolve(__dirname, '../test-databases');
    console.log(`Loading modules from: ${testDbDir}`);

    // Create the resolver context
    const context = await DatabaseModuleResolver(testDbDir);
    console.log("✅ Resolver created successfully");

    // Test 1: Direct module access
    console.log("\n1. Testing direct module access:");
    console.log("Available modules:", Object.keys(context).filter(k => k !== 'require' && k !== 'import'));

    // Test 2: require function
    console.log("\n2. Testing require function:");
    try {
      const testData = context.require('testData');
      console.log("✅ testData loaded:", testData);
      console.log("   - Array length:", testData?.length);
      console.log("   - First item:", testData?.[0]);
    } catch (error) {
      console.log("❌ testData require failed:", error instanceof Error ? error.message : String(error));
    }

    try {
      const userData = context.require('userData');
      console.log("✅ userData loaded:", userData);
      console.log("   - Array length:", userData?.length);
      console.log("   - First item:", userData?.[0]);
    } catch (error) {
      console.log("❌ userData require failed:", error instanceof Error ? error.message : String(error));
    }

    // Test 3: Import function
    console.log("\n3. Testing import function:");
    try {
      const testDataImport = await context.import('testData');
      console.log("✅ testData imported:", testDataImport.default);
    } catch (error) {
      console.log("❌ testData import failed:", error instanceof Error ? error.message : String(error));
    }

    // Test 4: VM execution with imports
    console.log("\n4. Testing VM execution with imports:");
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
    console.log("✅ VM execution result:", result);

    // Test 5: TypeScript transpilation with imports
    console.log("\n5. Testing TypeScript transpilation with imports:");
    const tsCode = `
      import testData from 'testData';
      import userData from 'userData';
      
      const result = {
        totalValue: testData.reduce((sum, item) => sum + item.value, 0),
        averageValue: testData.reduce((sum, item) => sum + item.value, 0) / testData.length,
        adminUsers: userData.filter(u => u.role === 'admin').length
      };
      
      return result;
    `;

    try {
      // Dynamic import of Bun to avoid type issues
      const { Bun } = await import('bun');
      const transpiler = new Bun.Transpiler({ loader: 'ts' });
      const jsCode = transpiler.transformSync(tsCode);
      
      console.log("Transpiled code:");
      console.log(jsCode.substring(0, 200) + "...");
      
      // Replace imports with require calls
      const adaptedCode = `
        (function() {
          const testData = require('testData');
          const userData = require('userData');
          ${jsCode.replace(/import.*from.*;/g, '')}
        })();
      `;
      
      const tsResult = vm.runInContext(adaptedCode, vmContext);
      console.log("✅ TypeScript execution result:", tsResult);
      
    } catch (error) {
      console.log("❌ TypeScript execution failed:", error instanceof Error ? error.message : String(error));
    }

  } catch (error) {
    console.log("❌ Resolver creation failed:", error instanceof Error ? error.message : String(error));
    if (error instanceof Error && error.stack) {
      console.log("Stack:", error.stack);
    }
  }

  console.log("\n=== Test Complete ===");
}

// Run the test
testResolver().catch(console.error);