import VM from "./src/index.ts";

const vm = new VM();

const wrapper = `const __handler = function handler(input) { return { ok: true } }
const __input = null
if (typeof __handler !== "function") {
  throw new Error("Default export must be a function")
}
export default await __handler(__input)
`;

console.log("Wrapper code:");
console.log(wrapper);
console.log("---");

try {
  const result = await vm.run(wrapper, undefined);
  console.log("Result namespace:", result.namespace);
  console.log("Logs:", result.logs);
} catch (err) {
  console.error("Error:", err);
}
