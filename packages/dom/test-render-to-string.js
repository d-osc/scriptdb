/**
 * Test renderToString with State, reactive(), and text()
 * Run this file with: node test-render-to-string.js
 */

// Mock browser globals for Node.js environment
global.document = {
    getElementById: () => null,
    head: { appendChild: () => {} },
    createTextNode: (text) => ({ nodeValue: text }),
    createElement: (tag) => ({
        tagName: tag,
        style: {},
        setAttribute: () => {},
        appendChild: () => {}
    }),
    createElementNS: (ns, tag) => ({
        tagName: tag,
        style: {},
        setAttributeNS: () => {},
        appendChild: () => {}
    }),
    createDocumentFragment: () => ({ appendChild: () => {} }),
    createTreeWalker: () => ({ nextNode: () => null })
};

global.cancelAnimationFrame = () => {};
global.requestAnimationFrame = (fn) => setTimeout(fn, 0);
global.NodeFilter = { SHOW_ELEMENT: 1 };

// Import the module
const dom = require('./dist/index.js');
const {
    renderToString,
    createState,
    reactive,
    text,
    div,
    h1,
    p,
    span,
    input
} = dom;

console.log('🧪 Testing renderToString with State...\n');

// Test 1: Direct State usage
console.log('Test 1: Direct State usage');
const count = createState(42);
const result1 = renderToString(div(count));
console.log('Expected: <div>42</div>');
console.log('Got:     ', result1);
console.log('✅ Pass:', result1 === '<div>42</div>');
console.log();

// Test 2: State in props
console.log('Test 2: State in props');
const isDisabled = createState(true);
const result2 = renderToString(input({ disabled: isDisabled, value: count }));
console.log('Expected: <input disabled value="42" />');
console.log('Got:     ', result2);
console.log('✅ Pass:', result2 === '<input disabled value="42" />');
console.log();

// Test 3: text() function with State
console.log('Test 3: text() function with State');
const title = createState('Hello World');
const result3 = renderToString(div(text(title)));
console.log('Expected: <div>Hello World</div>');
console.log('Got:     ', result3);
console.log('✅ Pass:', result3 === '<div>Hello World</div>');
console.log();

// Test 4: text() with primitive value
console.log('Test 4: text() with primitive value');
const result4 = renderToString(div(text('Plain text')));
console.log('Expected: <div>Plain text</div>');
console.log('Got:     ', result4);
console.log('✅ Pass:', result4 === '<div>Plain text</div>');
console.log();

// Test 5: reactive() function
console.log('Test 5: reactive() function');
const name = createState('Alice');
const result5 = renderToString(
    div(reactive(name, v => span(`Hello, ${v}!`)))
);
console.log('Expected: <div><span>Hello, Alice!</span></div>');
console.log('Got:     ', result5);
console.log('✅ Pass:', result5 === '<div><span>Hello, Alice!</span></div>');
console.log();

// Test 6: reactive() with primitive return
console.log('Test 6: reactive() with primitive return');
const counter = createState(100);
const result6 = renderToString(
    div(reactive(counter, v => `Count: ${v}`))
);
console.log('Expected: <div>Count: 100</div>');
console.log('Got:     ', result6);
console.log('✅ Pass:', result6 === '<div>Count: 100</div>');
console.log();

// Test 7: Multiple State children
console.log('Test 7: Multiple State children');
const firstName = createState('John');
const lastName = createState('Doe');
const result7 = renderToString(
    div(
        text(firstName),
        ' ',
        text(lastName)
    )
);
console.log('Expected: <div>John Doe</div>');
console.log('Got:     ', result7);
console.log('✅ Pass:', result7 === '<div>John Doe</div>');
console.log();

// Test 8: Nested reactive()
console.log('Test 8: Nested reactive()');
const data = createState('Test');
const result8 = renderToString(
    div(
        reactive(data, v =>
            p(reactive(createState(v.toUpperCase()), x => span(x)))
        )
    )
);
console.log('Expected: <div><p><span>TEST</span></p></div>');
console.log('Got:     ', result8);
console.log('✅ Pass:', result8 === '<div><p><span>TEST</span></p></div>');
console.log();

// Test 9: Complex example
console.log('Test 9: Complex example with State, text(), and reactive()');
const pageTitle = createState('My App');
const visitCount = createState(42);
const userName = createState('Guest');
const result9 = renderToString(
    div({ class: 'container' },
        h1(text(pageTitle)),
        p('Hello, ', reactive(userName, v => span(v)), '!'),
        p('Visitor #', text(visitCount))
    )
);
console.log('Expected: <div class="container"><h1>My App</h1><p>Hello, <span>Guest</span>!</p><p>Visitor #42</p></div>');
console.log('Got:     ', result9);
console.log('✅ Pass:', result9 === '<div class="container"><h1>My App</h1><p>Hello, <span>Guest</span>!</p><p>Visitor #42</p></div>');
console.log();

// Test 10: State update before render
console.log('Test 10: State update before render');
const mutableCount = createState(10);
mutableCount.value = 20;
const result10 = renderToString(div(text(mutableCount)));
console.log('Expected: <div>20</div>');
console.log('Got:     ', result10);
console.log('✅ Pass:', result10 === '<div>20</div>');
console.log();

console.log('🎉 All tests completed!');
