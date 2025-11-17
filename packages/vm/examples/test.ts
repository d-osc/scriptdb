import Bun from "bun";
import vm from "node:vm";
import testData from './databases/testData';

// Method 1: Direct access to testData
console.log('Direct testData import:', testData);

// Method 2: Using VM with testData in context
const tsCode = `
  // Access testData from context
  const data = testData;
  (function() {
    return data;
  })();
`;

const transpiler = new Bun.Transpiler({
  loader: 'ts',
});

const js = transpiler.transformSync(tsCode);

// Create context with testData available
const ctx = vm.createContext({
  testData
});

const result = vm.runInContext(js, ctx);
console.log('VM result:', result);

// Method 3: Test with specific data access
const tsCode2 = `
  // Access specific test data
  (function() {
    const test1 = testData.find(item => item.name === 'test1');
    const totalValue = testData.reduce((sum, item) => sum + item.value, 0);
    return { test1, totalValue, count: testData.length };
  })();
`;

const js2 = transpiler.transformSync(tsCode2);
const result2 = vm.runInContext(js2, ctx);
console.log('VM result with processing:', result2);