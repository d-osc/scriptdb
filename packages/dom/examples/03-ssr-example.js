/**
 * Server-Side Rendering Example
 *
 * This example shows how to use @script-db/dom for server-side rendering
 * Run with: node 03-ssr-example.js
 */

// Mock browser globals for Node.js (needed for some internal operations)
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
    reactive,
    text,
    html, head, title, meta, link, body,
    div, h1, h2, p, ul, li, button, input, script
} = require('../dist/index.js');

console.log('🚀 Server-Side Rendering Examples\n');

// Example 1: Basic HTML rendering
console.log('Example 1: Basic HTML');
console.log('─'.repeat(50));

const basicPage = renderToString(
    html(
        head(
            title('My App'),
            meta({ charset: 'utf-8' }),
            meta({ name: 'viewport', content: 'width=device-width, initial-scale=1' })
        ),
        body(
            div({ class: 'container' },
                h1('Welcome to My App'),
                p('This is server-side rendered!')
            )
        )
    ),
    { pretty: true }
);

console.log('<!DOCTYPE html>');
console.log(basicPage);
console.log();

// Example 2: Using State in SSR
console.log('Example 2: State in SSR');
console.log('─'.repeat(50));

const pageTitle = createState('Dynamic Page');
const userName = createState('Alice');
const visitCount = createState(42);

const statePage = renderToString(
    div({ class: 'user-info' },
        h1(text(pageTitle)),
        p('Welcome, ', text(userName), '!'),
        p('You are visitor #', text(visitCount))
    ),
    { pretty: true }
);

console.log(statePage);
console.log();

// Example 3: reactive() in SSR
console.log('Example 3: reactive() in SSR');
console.log('─'.repeat(50));

const counter = createState(100);
const reactivePage = renderToString(
    div({ class: 'dashboard' },
        h2('Dashboard'),
        reactive(counter, value =>
            div({ class: 'metric' },
                p('Current Count:'),
                p({ style: { fontSize: '24px', fontWeight: 'bold' } }, `${value}`)
            )
        )
    ),
    { pretty: true }
);

console.log(reactivePage);
console.log();

// Example 4: Dynamic content rendering
console.log('Example 4: Dynamic Content');
console.log('─'.repeat(50));

const products = [
    { id: 1, name: 'Laptop', price: 999 },
    { id: 2, name: 'Mouse', price: 29 },
    { id: 3, name: 'Keyboard', price: 79 }
];

const productList = renderToString(
    div({ class: 'products' },
        h2('Products'),
        ul(
            products.map(product =>
                li({ key: product.id },
                    `${product.name} - $${product.price}`
                )
            )
        )
    ),
    { pretty: true }
);

console.log(productList);
console.log();

// Example 5: Complete HTML page with styles
console.log('Example 5: Complete Page');
console.log('─'.repeat(50));

const userData = createState({
    name: 'John Doe',
    email: 'john@example.com',
    role: 'Admin'
});

const completePage = renderToString(
    html(
        head(
            title('User Profile'),
            meta({ charset: 'utf-8' }),
            meta({ name: 'viewport', content: 'width=device-width, initial-scale=1' }),
            meta({ name: 'description', content: 'User profile page' })
        ),
        body(
            div({ class: 'container', style: { maxWidth: '800px', margin: '0 auto', padding: '20px' } },
                h1('User Profile'),
                reactive(userData, user =>
                    div({ class: 'profile-card' },
                        p(`Name: ${user.name}`),
                        p(`Email: ${user.email}`),
                        p(`Role: ${user.role}`)
                    )
                ),
                div({ class: 'actions' },
                    button({ type: 'button' }, 'Edit Profile'),
                    button({ type: 'button' }, 'Logout')
                )
            )
        )
    ),
    { pretty: true }
);

console.log('<!DOCTYPE html>');
console.log(completePage);
console.log();

// Example 6: Using state updates before rendering
console.log('Example 6: State Updates');
console.log('─'.repeat(50));

const timestamp = createState(new Date().toISOString());
const status = createState('online');

// Update states before rendering
setTimeout(() => {
    timestamp.value = new Date().toISOString();
    status.value = 'active';
}, 100);

setTimeout(() => {
    const statusPage = renderToString(
        div({ class: 'status' },
            h2('Server Status'),
            p('Status: ', text(status)),
            p('Last updated: ', text(timestamp))
        ),
        { pretty: true }
    );

    console.log(statusPage);
    console.log();

    console.log('✅ All SSR examples completed!');
}, 200);
