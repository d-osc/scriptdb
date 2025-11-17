/**
 * Simple test showing how to use `import testData from 'testData';` syntax
 */

import Bun from "bun";
import vm from "node:vm";
import { createModuleAwareContext } from './module-resolver';

console.log("=== Simple Test: Import testData ===\n");

// The TypeScript code with import statement
const tsCode = `
  import testData from 'testData';
  return testData;
`;

// Transpile TypeScript to JavaScript
const transpiler = new Bun.Transpiler({ loader: 'ts' });
const js = transpiler.transformSync(tsCode);

// Create context with modules available
const ctx = createModuleAwareContext();

// Prepare the code with import simulation
const codeWithImport = `
(function() {
  // Simulate the import by replacing it with require
  const testData = require('testData');
  
  ${js.replace(/import.*testData.*from.*testData.*;?/g, '')}
})();
`;

// Execute the code
const result = vm.runInContext(codeWithImport, ctx);

console.log("Imported testData result:");
console.log(result);

// Also show specific data access
const specificCode = `
(function() {
  // Import the module
  const testData = require('testData');
  
  // Process the data
  const test1 = testData.find(item => item.name === 'test1');
  const highValues = testData.filter(item => item.value > 15);
  
  return {
    test1Value: test1?.value,
    highValueCount: highValues.length,
    totalSum: testData.reduce((sum, item) => sum + item.value, 0)
  };
})();
`;

const specificResult = vm.runInContext(specificCode, ctx);

console.log("\nProcessed data result:");
console.log(specificResult);

console.log("\n=== Test Complete ===");