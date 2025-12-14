/**
 * State Updates Example
 *
 * This example demonstrates how to create, update, and subscribe to state
 * using @script-db/dom's reactive state management system.
 *
 * Run with: node 04-state-updates.js
 */

// Mock browser globals for Node.js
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

// Import the library
const {
    renderToString,
    createState,
    computed,
    text,
    div, h1, h2, h3, p, span, ul, li
} = require('../dist/index.js');

console.log('='.repeat(60));
console.log('  State Updates Example - @script-db/dom');
console.log('='.repeat(60));
console.log();

// ============================================================
// Example 1: Basic State Update
// ============================================================
console.log('Example 1: Basic State Update');
console.log('-'.repeat(40));

const counter = createState(0);

console.log('Initial value:', counter.value);

// Update state directly
counter.value = 1;
console.log('After counter.value = 1:', counter.value);

counter.value = counter.value + 1;
console.log('After increment:', counter.value);

counter.value += 10;
console.log('After += 10:', counter.value);

console.log();

// ============================================================
// Example 2: State with Objects
// ============================================================
console.log('Example 2: State with Objects');
console.log('-'.repeat(40));

const user = createState({
    name: 'John',
    age: 25,
    email: 'john@example.com'
});

console.log('Initial user:', user.value);

// Update entire object
user.value = { ...user.value, age: 26 };
console.log('After birthday:', user.value);

// Replace entire object
user.value = {
    name: 'Jane',
    age: 30,
    email: 'jane@example.com'
};
console.log('After replacing user:', user.value);

console.log();

// ============================================================
// Example 3: State with Arrays
// ============================================================
console.log('Example 3: State with Arrays');
console.log('-'.repeat(40));

const todos = createState([
    { id: 1, text: 'Learn @script-db/dom', done: false },
    { id: 2, text: 'Build an app', done: false }
]);

console.log('Initial todos:', todos.value.length, 'items');

// Add item
todos.value = [...todos.value, { id: 3, text: 'Deploy to production', done: false }];
console.log('After adding:', todos.value.length, 'items');

// Update item (mark as done)
todos.value = todos.value.map(todo =>
    todo.id === 1 ? { ...todo, done: true } : todo
);
console.log('After marking done:', todos.value.find(t => t.id === 1));

// Remove item
todos.value = todos.value.filter(todo => todo.id !== 2);
console.log('After removing:', todos.value.length, 'items');

console.log();

// ============================================================
// Example 4: Subscribe to State Changes
// ============================================================
console.log('Example 4: Subscribe to State Changes');
console.log('-'.repeat(40));

const score = createState(0);

// Subscribe to changes
const unsubscribe = score.subscribe((newValue) => {
    console.log('  > Score changed to:', newValue);
});

console.log('Updating score...');
score.value = 10;
score.value = 25;
score.value = 50;

// Unsubscribe
unsubscribe();
console.log('After unsubscribe, updating...');
score.value = 100; // This won't log because we unsubscribed
console.log('Final score:', score.value);

console.log();

// ============================================================
// Example 5: Computed State
// ============================================================
console.log('Example 5: Computed State');
console.log('-'.repeat(40));

const price = createState(100);
const quantity = createState(3);

// Create computed state from multiple states
const total = computed([price, quantity], (p, q) => p * q);

console.log('Price:', price.value, '| Quantity:', quantity.value);
console.log('Total (computed):', total.value);

// Update source states
price.value = 150;
console.log('After price change to 150:');
console.log('Total:', total.value);

quantity.value = 5;
console.log('After quantity change to 5:');
console.log('Total:', total.value);

console.log();

// ============================================================
// Example 6: Deep State Comparison
// ============================================================
console.log('Example 6: Deep State Comparison');
console.log('-'.repeat(40));

const settings = createState({ theme: 'dark', lang: 'en' }, { deep: true });

settings.subscribe(() => {
    console.log('  > Settings changed!');
});

console.log('Initial settings:', settings.value);

// With deep: true, comparing object contents
settings.value = { theme: 'dark', lang: 'en' }; // Same content - might not trigger
settings.value = { theme: 'light', lang: 'en' }; // Different content - will trigger
console.log('Updated settings:', settings.value);

console.log();

// ============================================================
// Example 7: Throttled State Updates
// ============================================================
console.log('Example 7: Throttled State Updates');
console.log('-'.repeat(40));

const throttledCounter = createState(0, { throttle: 100 });

let updateCount = 0;
throttledCounter.subscribe(() => {
    updateCount++;
});

console.log('Rapidly updating 10 times...');
for (let i = 1; i <= 10; i++) {
    throttledCounter.value = i;
}

// Wait for throttle to complete
setTimeout(() => {
    console.log('Final value:', throttledCounter.value);
    console.log('Subscriber called:', updateCount, 'times (throttled!)');
    console.log();

    // ============================================================
    // Example 8: Rendering with State Updates
    // ============================================================
    console.log('Example 8: Rendering with State Updates');
    console.log('-'.repeat(40));

    const appState = createState({
        title: 'My App',
        count: 0,
        items: ['Item 1', 'Item 2']
    });

    // Initial render
    console.log('Initial render:');
    console.log(renderToString(
        div({ class: 'app' },
            h1(appState.value.title),
            p('Count: ', String(appState.value.count)),
            ul(appState.value.items.map(item => li(item)))
        ),
        { pretty: true }
    ));

    // Update state
    appState.value = {
        ...appState.value,
        count: 5,
        items: [...appState.value.items, 'Item 3']
    };

    // Re-render with new state
    console.log('After state update:');
    console.log(renderToString(
        div({ class: 'app' },
            h1(appState.value.title),
            p('Count: ', String(appState.value.count)),
            ul(appState.value.items.map(item => li(item)))
        ),
        { pretty: true }
    ));

    // ============================================================
    // Example 9: State Cleanup
    // ============================================================
    console.log('Example 9: State Cleanup');
    console.log('-'.repeat(40));

    const tempState = createState('temporary');

    tempState.subscribe(() => console.log('  > Temp state changed'));

    tempState.value = 'updated';

    // Cleanup - removes all subscribers and timers
    tempState.destroy();
    console.log('State destroyed');

    tempState.value = 'after destroy'; // Subscriber won't be called
    console.log('Final temp value:', tempState.value);

    console.log();
    console.log('='.repeat(60));
    console.log('  All examples completed!');
    console.log('='.repeat(60));
}, 200);
