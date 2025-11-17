/**
 * Demo file showing how to use testData with module imports in VM
 */

import Bun from "bun";
import vm from "node:vm";
import { createModuleAwareContext, registerModule } from './module-resolver';
import testData from './databases/testData';

console.log("=== VM Module Import Demo ===\n");

// Method 1: Using module resolver
console.log("1. Using Module Resolver:");
const moduleContext = createModuleAwareContext();

const codeWithImport = `
  // Use the simulated import
  (function() {
    const db = require('testData');
    return {
      totalItems: db.length,
      sumOfValues: db.reduce((sum, item) => sum + item.value, 0),
      firstItem: db[0]
    };
  })();
`;

const result1 = vm.runInContext(codeWithImport, moduleContext);
console.log("Result:", result1);
console.log();

// Method 2: Direct module access
console.log("2. Direct Module Access:");
const directContext = vm.createContext({ testData });

const codeDirect = `
  // Direct access to testData
  (function() {
    const items = testData.filter(item => item.value > 15);
    return {
      highValueItems: items,
      count: items.length
    };
  })();
`;

const result2 = vm.runInContext(codeDirect, directContext);
console.log("Result:", result2);
console.log();

// Method 3: TypeScript transpilation with imports
console.log("3. TypeScript Transpilation with Imports:");
const tsCode = `
  import testData from 'testData';
  
  interface ProcessedData {
    names: string[];
    totalValue: number;
    average: number;
  }
  
  const names = testData.map(item => item.name);
  const totalValue = testData.reduce((sum, item) => sum + item.value, 0);
  const average = totalValue / testData.length;
  
  return { names, totalValue, average } as ProcessedData;
`;

const transpiler = new Bun.Transpiler({ loader: 'ts' });
const jsCode = transpiler.transformSync(tsCode);

// Create context with the module
const tsContext = createModuleAwareContext();

// Wrap the code in a function to handle imports
const wrappedJsCode = `
(function() {
  // Simulate the import
  const testData = require('testData');
  ${jsCode.replace(/import.*testData.*from.*testData.*;/g, '')}
})();
`;

const result3 = vm.runInContext(wrappedJsCode, tsContext);
console.log("wrappedJsCode:", wrappedJsCode);
console.log("Result:", result3);
console.log();

// Method 4: Dynamic module registration
console.log("4. Dynamic Module Registration:");
const customData = {
  users: [
    { id: 1, name: "Alice", role: "admin" },
    { id: 2, name: "Bob", role: "user" },
    { id: 3, name: "Charlie", role: "user" }
  ]
};

registerModule('userData', customData);

const dynamicCode = `
  (function() {
    const db = require('testData');
    const users = require('userData');
    
    return {
      databaseEntries: db.length,
      userCount: users.users.length,
      adminUsers: users.users.filter(u => u.role === 'admin').length
    };
  })();
`;

const result4 = vm.runInContext(dynamicCode, createModuleAwareContext());
console.log("Result:", result4);

console.log("\n=== Demo Complete ===");