/**
 * Express.js State Updates Example
 *
 * This example demonstrates how to update state values through HTTP requests
 * using @script-db/dom with Express.js framework.
 *
 * Install dependencies: npm install express
 * Run with: node 07-express-state-updates.js
 * Then open: http://localhost:3002
 *
 * Features:
 * - Global state that persists across requests
 * - RESTful API endpoints for state updates
 * - Middleware for request logging
 * - JSON API responses
 * - Form handling with express.urlencoded
 */

const express = require('express');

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
    html, head, title, meta, body, style,
    div, h1, h2, h3, p, ul, li, a, button, input, form, label, br, span, hr,
    table, thead, tbody, tr, th, td, pre, code
} = require('../dist/index.js');

const app = express();
const PORT = 3002;

// ============================================================
// Middleware
// ============================================================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// ============================================================
// GLOBAL STATE
// ============================================================

const appState = {
    counter: createState(0),
    user: createState({ name: 'Guest', email: '', role: 'guest' }),
    todos: createState([
        { id: 1, text: 'Learn Express.js', done: true, createdAt: new Date().toISOString() },
        { id: 2, text: 'Master @script-db/dom', done: false, createdAt: new Date().toISOString() },
        { id: 3, text: 'Build awesome apps', done: false, createdAt: new Date().toISOString() }
    ]),
    cart: createState([]),
    settings: createState({ theme: 'light', language: 'en', notifications: true }),
    messages: createState([])
};

// Products catalog
const products = [
    { id: 1, name: 'MacBook Pro', price: 1999, category: 'laptop' },
    { id: 2, name: 'iPhone 15', price: 999, category: 'phone' },
    { id: 3, name: 'AirPods Pro', price: 249, category: 'audio' },
    { id: 4, name: 'iPad Air', price: 599, category: 'tablet' },
    { id: 5, name: 'Apple Watch', price: 399, category: 'wearable' }
];

// ============================================================
// CSS Styles
// ============================================================

const CSS = `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        line-height: 1.6;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        min-height: 100vh;
        padding: 20px;
    }
    .container { max-width: 1000px; margin: 0 auto; }
    h1 { color: white; margin-bottom: 20px; text-shadow: 0 2px 4px rgba(0,0,0,0.2); }
    h2 { color: #667eea; margin: 0 0 15px; }
    h3 { color: #333; margin: 15px 0 10px; }
    .card {
        background: white;
        border-radius: 12px;
        padding: 25px;
        margin: 15px 0;
        box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    }
    .nav {
        background: rgba(255,255,255,0.95);
        padding: 15px 20px;
        border-radius: 12px;
        margin-bottom: 20px;
        display: flex;
        gap: 15px;
        flex-wrap: wrap;
        box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    }
    .nav a {
        color: #667eea;
        text-decoration: none;
        padding: 8px 16px;
        border-radius: 6px;
        transition: all 0.2s;
    }
    .nav a:hover { background: #667eea; color: white; }
    .btn {
        display: inline-block;
        padding: 10px 20px;
        background: #667eea;
        color: white;
        text-decoration: none;
        border-radius: 6px;
        border: none;
        cursor: pointer;
        font-size: 14px;
        transition: all 0.2s;
    }
    .btn:hover { background: #5a6fd6; transform: translateY(-1px); }
    .btn-danger { background: #dc3545; }
    .btn-danger:hover { background: #c82333; }
    .btn-success { background: #28a745; }
    .btn-success:hover { background: #218838; }
    .btn-warning { background: #ffc107; color: #333; }
    .btn-sm { padding: 6px 12px; font-size: 12px; }
    .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; }
    input, select {
        padding: 10px 14px;
        border: 2px solid #e0e0e0;
        border-radius: 6px;
        font-size: 14px;
        transition: border-color 0.2s;
    }
    input:focus, select:focus { border-color: #667eea; outline: none; }
    .counter-display {
        font-size: 72px;
        font-weight: bold;
        color: #667eea;
        text-align: center;
        padding: 30px;
        background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
        border-radius: 12px;
        margin: 20px 0;
    }
    .stat-card {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 20px;
        border-radius: 10px;
        text-align: center;
    }
    .stat-card .value { font-size: 36px; font-weight: bold; }
    .stat-card .label { font-size: 12px; opacity: 0.9; margin-top: 5px; }
    .todo-item {
        padding: 15px;
        border-bottom: 1px solid #eee;
        display: flex;
        justify-content: space-between;
        align-items: center;
        transition: background 0.2s;
    }
    .todo-item:hover { background: #f8f9fa; }
    .todo-item.done .todo-text { text-decoration: line-through; color: #999; }
    .cart-item {
        padding: 15px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid #eee;
    }
    .price { color: #28a745; font-weight: bold; font-size: 18px; }
    .total { font-size: 28px; color: #333; padding: 20px 0; border-top: 2px solid #eee; margin-top: 15px; }
    .message { padding: 12px 16px; border-radius: 6px; margin: 10px 0; }
    .message.success { background: #d4edda; color: #155724; border-left: 4px solid #28a745; }
    .message.error { background: #f8d7da; color: #721c24; border-left: 4px solid #dc3545; }
    .message.info { background: #cce5ff; color: #004085; border-left: 4px solid #007bff; }
    .api-info { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 15px 0; }
    .api-info code { background: #e9ecef; padding: 2px 6px; border-radius: 4px; font-size: 13px; }
    .endpoint { font-family: monospace; background: #2d3748; color: #68d391; padding: 8px 12px; border-radius: 4px; margin: 5px 0; display: inline-block; }
    .method { font-weight: bold; margin-right: 10px; }
    .method.get { color: #28a745; }
    .method.post { color: #007bff; }
    .method.put { color: #ffc107; }
    .method.delete { color: #dc3545; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #eee; }
    th { background: #f8f9fa; font-weight: 600; }
    .badge {
        display: inline-block;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 11px;
        font-weight: bold;
        text-transform: uppercase;
    }
    .badge-success { background: #d4edda; color: #155724; }
    .badge-warning { background: #fff3cd; color: #856404; }
    .badge-info { background: #cce5ff; color: #004085; }
    pre { background: #2d3748; color: #e2e8f0; padding: 15px; border-radius: 8px; overflow-x: auto; }
    .theme-light { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
    .theme-dark { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); }
    .theme-dark .card { background: #1f2937; color: #e5e7eb; }
    .theme-dark h2 { color: #818cf8; }
`;

// ============================================================
// Helper Functions
// ============================================================

function renderPage(pageTitle, content) {
    const theme = appState.settings.value.theme;

    return renderToString(
        html(
            head(
                meta({ charset: 'utf-8' }),
                meta({ name: 'viewport', content: 'width=device-width, initial-scale=1' }),
                title(pageTitle + ' | Express State Demo'),
                style(CSS)
            ),
            body({ class: `theme-${theme}` },
                div({ class: 'container' },
                    h1('Express.js + @script-db/dom'),
                    div({ class: 'nav' },
                        a({ href: '/' }, 'Home'),
                        a({ href: '/counter' }, 'Counter'),
                        a({ href: '/todos' }, 'Todos'),
                        a({ href: '/cart' }, 'Cart'),
                        a({ href: '/user' }, 'User'),
                        a({ href: '/settings' }, 'Settings'),
                        a({ href: '/api-docs' }, 'API Docs')
                    ),
                    // Show flash messages
                    ...appState.messages.value.map(msg =>
                        div({ class: `message ${msg.type}` }, msg.text)
                    ),
                    content
                )
            )
        ),
        { pretty: true }
    );
}

function flash(type, text) {
    appState.messages.value = [{ type, text, id: Date.now() }];
    // Auto-clear after render
    setTimeout(() => {
        appState.messages.value = [];
    }, 100);
}

function sendHtml(res, pageTitle, content) {
    res.type('html').send('<!DOCTYPE html>\n' + renderPage(pageTitle, content));
}

// ============================================================
// PAGE ROUTES
// ============================================================

// Home page
app.get('/', (req, res) => {
    const cartTotal = computed([appState.cart], c => c.reduce((sum, item) => sum + item.price * item.qty, 0));
    const todosDone = appState.todos.value.filter(t => t.done).length;

    sendHtml(res, 'Home', [
        div({ class: 'card' },
            h2('Welcome to Express State Demo'),
            p('This demo shows state management with Express.js and @script-db/dom'),
            div({ class: 'api-info' },
                p('Features:'),
                ul(
                    li('RESTful API endpoints for state updates'),
                    li('Form handling with POST requests'),
                    li('JSON API responses'),
                    li('Flash messages'),
                    li('Theme switching')
                )
            )
        ),
        div({ class: 'card' },
            h2('Current State'),
            div({ class: 'grid' },
                div({ class: 'stat-card' },
                    div({ class: 'value' }, String(appState.counter.value)),
                    div({ class: 'label' }, 'Counter')
                ),
                div({ class: 'stat-card' },
                    div({ class: 'value' }, `${todosDone}/${appState.todos.value.length}`),
                    div({ class: 'label' }, 'Todos Done')
                ),
                div({ class: 'stat-card' },
                    div({ class: 'value' }, `$${cartTotal.value}`),
                    div({ class: 'label' }, 'Cart Total')
                ),
                div({ class: 'stat-card' },
                    div({ class: 'value' }, appState.user.value.name.charAt(0).toUpperCase()),
                    div({ class: 'label' }, appState.user.value.name)
                )
            )
        )
    ]);
});

// Counter page
app.get('/counter', (req, res) => {
    sendHtml(res, 'Counter', [
        div({ class: 'card' },
            h2('Counter'),
            div({ class: 'counter-display' }, String(appState.counter.value)),
            div({ class: 'row', style: { justifyContent: 'center' } },
                a({ href: '/counter/decrement?step=10', class: 'btn' }, '-10'),
                a({ href: '/counter/decrement', class: 'btn' }, '-1'),
                a({ href: '/counter/increment', class: 'btn' }, '+1'),
                a({ href: '/counter/increment?step=10', class: 'btn' }, '+10')
            ),
            br(),
            div({ class: 'row', style: { justifyContent: 'center' } },
                a({ href: '/counter/reset', class: 'btn btn-danger' }, 'Reset'),
                a({ href: '/counter/double', class: 'btn btn-warning' }, 'Double'),
                a({ href: '/counter/square', class: 'btn btn-success' }, 'Square')
            )
        ),
        div({ class: 'card' },
            h2('Set Value'),
            form({ action: '/counter/set', method: 'POST', class: 'row' },
                input({ type: 'number', name: 'value', value: String(appState.counter.value), style: { width: '150px' } }),
                button({ type: 'submit', class: 'btn' }, 'Set')
            )
        ),
        div({ class: 'card' },
            h2('API Endpoints'),
            div({ class: 'api-info' },
                p(span({ class: 'method get' }, 'GET'), code('/counter/increment?step=N')),
                p(span({ class: 'method get' }, 'GET'), code('/counter/decrement?step=N')),
                p(span({ class: 'method post' }, 'POST'), code('/counter/set'), ' body: { value: N }'),
                p(span({ class: 'method get' }, 'GET'), code('/counter/reset')),
                p(span({ class: 'method get' }, 'GET'), code('/api/counter'), ' - JSON response')
            )
        )
    ]);
});

// Todos page
app.get('/todos', (req, res) => {
    const done = appState.todos.value.filter(t => t.done).length;
    const pending = appState.todos.value.length - done;

    sendHtml(res, 'Todos', [
        div({ class: 'card' },
            h2('Todo List'),
            p(`${done} completed, ${pending} pending`),
            div(
                appState.todos.value.map(todo =>
                    div({ class: `todo-item ${todo.done ? 'done' : ''}` },
                        div(
                            span({ class: 'todo-text' }, todo.text),
                            br(),
                            span({ style: { fontSize: '12px', color: '#999' } },
                                `Created: ${new Date(todo.createdAt).toLocaleString()}`
                            )
                        ),
                        div({ class: 'row' },
                            a({
                                href: `/todos/${todo.id}/toggle`,
                                class: `btn btn-sm ${todo.done ? 'btn-warning' : 'btn-success'}`
                            }, todo.done ? 'Undo' : 'Done'),
                            a({
                                href: `/todos/${todo.id}/delete`,
                                class: 'btn btn-sm btn-danger'
                            }, 'Delete')
                        )
                    )
                )
            ),
            appState.todos.value.length === 0
                ? p({ style: { color: '#999', textAlign: 'center', padding: '20px' } }, 'No todos yet!')
                : null
        ),
        div({ class: 'card' },
            h2('Add Todo'),
            form({ action: '/todos', method: 'POST', class: 'row' },
                input({ type: 'text', name: 'text', placeholder: 'What needs to be done?', style: { flex: '1' }, required: true }),
                button({ type: 'submit', class: 'btn' }, 'Add')
            )
        ),
        div({ class: 'card' },
            h2('Bulk Actions'),
            div({ class: 'row' },
                a({ href: '/todos/complete-all', class: 'btn btn-success' }, 'Complete All'),
                a({ href: '/todos/clear-done', class: 'btn' }, 'Clear Completed'),
                a({ href: '/todos/reset', class: 'btn btn-danger' }, 'Reset')
            )
        )
    ]);
});

// Cart page
app.get('/cart', (req, res) => {
    const cartTotal = appState.cart.value.reduce((sum, item) => sum + item.price * item.qty, 0);
    const itemCount = appState.cart.value.reduce((sum, item) => sum + item.qty, 0);

    sendHtml(res, 'Cart', [
        div({ class: 'card' },
            h2('Products'),
            table(
                thead(tr(th('Product'), th('Category'), th('Price'), th('Action'))),
                tbody(
                    products.map(p =>
                        tr(
                            td(p.name),
                            td(span({ class: 'badge badge-info' }, p.category)),
                            td({ class: 'price' }, `$${p.price}`),
                            td(a({ href: `/cart/add/${p.id}`, class: 'btn btn-sm btn-success' }, 'Add'))
                        )
                    )
                )
            )
        ),
        div({ class: 'card' },
            h2(`Shopping Cart (${itemCount} items)`),
            appState.cart.value.length === 0
                ? p({ style: { color: '#999', textAlign: 'center', padding: '20px' } }, 'Your cart is empty')
                : div(
                    appState.cart.value.map((item, idx) =>
                        div({ class: 'cart-item' },
                            div(
                                span({ style: { fontWeight: 'bold' } }, item.name),
                                span({ style: { color: '#666', marginLeft: '10px' } }, `x${item.qty}`)
                            ),
                            div({ class: 'row' },
                                span({ class: 'price' }, `$${item.price * item.qty}`),
                                a({ href: `/cart/decrease/${idx}`, class: 'btn btn-sm' }, '-'),
                                a({ href: `/cart/increase/${idx}`, class: 'btn btn-sm' }, '+'),
                                a({ href: `/cart/remove/${idx}`, class: 'btn btn-sm btn-danger' }, 'Remove')
                            )
                        )
                    ),
                    div({ class: 'total' }, `Total: $${cartTotal}`)
                ),
            appState.cart.value.length > 0
                ? div({ class: 'row', style: { marginTop: '15px' } },
                    a({ href: '/cart/clear', class: 'btn btn-danger' }, 'Clear Cart'),
                    a({ href: '/cart/checkout', class: 'btn btn-success' }, 'Checkout')
                )
                : null
        )
    ]);
});

// User page
app.get('/user', (req, res) => {
    const user = appState.user.value;

    sendHtml(res, 'User', [
        div({ class: 'card' },
            h2('User Profile'),
            table(
                tbody(
                    tr(th('Name'), td(user.name)),
                    tr(th('Email'), td(user.email || '-')),
                    tr(th('Role'), td(span({ class: `badge badge-${user.role === 'admin' ? 'success' : 'info'}` }, user.role)))
                )
            )
        ),
        div({ class: 'card' },
            h2('Update Profile'),
            form({ action: '/user/update', method: 'POST' },
                div({ style: { marginBottom: '15px' } },
                    label({ style: { display: 'block', marginBottom: '5px' } }, 'Name'),
                    input({ type: 'text', name: 'name', value: user.name, style: { width: '100%' } })
                ),
                div({ style: { marginBottom: '15px' } },
                    label({ style: { display: 'block', marginBottom: '5px' } }, 'Email'),
                    input({ type: 'email', name: 'email', value: user.email, style: { width: '100%' } })
                ),
                div({ style: { marginBottom: '15px' } },
                    label({ style: { display: 'block', marginBottom: '5px' } }, 'Role'),
                    select({ name: 'role', style: { width: '100%' } },
                        ['guest', 'user', 'admin'].map(r =>
                            ({ tagName: 'option', props: { value: r, selected: user.role === r }, children: [r] })
                        )
                    )
                ),
                button({ type: 'submit', class: 'btn' }, 'Update')
            )
        ),
        div({ class: 'card' },
            h2('Actions'),
            div({ class: 'row' },
                a({ href: '/user/reset', class: 'btn btn-danger' }, 'Reset to Guest')
            )
        )
    ]);
});

// Settings page
app.get('/settings', (req, res) => {
    const settings = appState.settings.value;

    sendHtml(res, 'Settings', [
        div({ class: 'card' },
            h2('Application Settings'),
            form({ action: '/settings/update', method: 'POST' },
                div({ style: { marginBottom: '15px' } },
                    label({ style: { display: 'block', marginBottom: '5px' } }, 'Theme'),
                    select({ name: 'theme', style: { width: '100%' } },
                        ['light', 'dark'].map(t =>
                            ({ tagName: 'option', props: { value: t, selected: settings.theme === t }, children: [t] })
                        )
                    )
                ),
                div({ style: { marginBottom: '15px' } },
                    label({ style: { display: 'block', marginBottom: '5px' } }, 'Language'),
                    select({ name: 'language', style: { width: '100%' } },
                        [['en', 'English'], ['th', 'Thai'], ['ja', 'Japanese']].map(([v, l]) =>
                            ({ tagName: 'option', props: { value: v, selected: settings.language === v }, children: [l] })
                        )
                    )
                ),
                div({ style: { marginBottom: '15px' } },
                    label(
                        input({ type: 'checkbox', name: 'notifications', checked: settings.notifications, style: { marginRight: '8px' } }),
                        'Enable Notifications'
                    )
                ),
                button({ type: 'submit', class: 'btn' }, 'Save Settings')
            )
        ),
        div({ class: 'card' },
            h2('Current Settings (JSON)'),
            pre(JSON.stringify(settings, null, 2))
        )
    ]);
});

// API Docs page
app.get('/api-docs', (req, res) => {
    sendHtml(res, 'API Docs', [
        div({ class: 'card' },
            h2('REST API Documentation'),
            p('All endpoints return JSON when called with ', code('Accept: application/json'))
        ),
        div({ class: 'card' },
            h3('Counter API'),
            div({ class: 'api-info' },
                p(span({ class: 'method get' }, 'GET'), ' ', code('/api/counter'), ' - Get current value'),
                p(span({ class: 'method post' }, 'POST'), ' ', code('/api/counter/increment'), ' - Increment'),
                p(span({ class: 'method post' }, 'POST'), ' ', code('/api/counter/decrement'), ' - Decrement'),
                p(span({ class: 'method put' }, 'PUT'), ' ', code('/api/counter'), ' - Set value { value: N }'),
                p(span({ class: 'method delete' }, 'DELETE'), ' ', code('/api/counter'), ' - Reset to 0')
            )
        ),
        div({ class: 'card' },
            h3('Todos API'),
            div({ class: 'api-info' },
                p(span({ class: 'method get' }, 'GET'), ' ', code('/api/todos'), ' - Get all todos'),
                p(span({ class: 'method post' }, 'POST'), ' ', code('/api/todos'), ' - Create todo { text }'),
                p(span({ class: 'method put' }, 'PUT'), ' ', code('/api/todos/:id'), ' - Update todo'),
                p(span({ class: 'method delete' }, 'DELETE'), ' ', code('/api/todos/:id'), ' - Delete todo')
            )
        ),
        div({ class: 'card' },
            h3('Cart API'),
            div({ class: 'api-info' },
                p(span({ class: 'method get' }, 'GET'), ' ', code('/api/cart'), ' - Get cart'),
                p(span({ class: 'method post' }, 'POST'), ' ', code('/api/cart'), ' - Add item { productId, qty }'),
                p(span({ class: 'method delete' }, 'DELETE'), ' ', code('/api/cart/:index'), ' - Remove item'),
                p(span({ class: 'method delete' }, 'DELETE'), ' ', code('/api/cart'), ' - Clear cart')
            )
        ),
        div({ class: 'card' },
            h3('Test with curl'),
            pre(`# Get counter
curl http://localhost:${PORT}/api/counter

# Increment counter
curl -X POST http://localhost:${PORT}/api/counter/increment

# Set counter
curl -X PUT http://localhost:${PORT}/api/counter -H "Content-Type: application/json" -d '{"value":100}'

# Add todo
curl -X POST http://localhost:${PORT}/api/todos -H "Content-Type: application/json" -d '{"text":"New todo"}'

# Get todos
curl http://localhost:${PORT}/api/todos`)
        )
    ]);
});

// ============================================================
// ACTION ROUTES (Form submissions / redirects)
// ============================================================

// Counter actions
app.get('/counter/increment', (req, res) => {
    const step = parseInt(req.query.step) || 1;
    appState.counter.value += step;
    flash('success', `Counter incremented by ${step}`);
    res.redirect('/counter');
});

app.get('/counter/decrement', (req, res) => {
    const step = parseInt(req.query.step) || 1;
    appState.counter.value -= step;
    flash('success', `Counter decremented by ${step}`);
    res.redirect('/counter');
});

app.get('/counter/reset', (req, res) => {
    appState.counter.value = 0;
    flash('info', 'Counter reset to 0');
    res.redirect('/counter');
});

app.get('/counter/double', (req, res) => {
    appState.counter.value *= 2;
    flash('success', 'Counter doubled');
    res.redirect('/counter');
});

app.get('/counter/square', (req, res) => {
    appState.counter.value = appState.counter.value ** 2;
    flash('success', 'Counter squared');
    res.redirect('/counter');
});

app.post('/counter/set', (req, res) => {
    const value = parseInt(req.body.value) || 0;
    appState.counter.value = value;
    flash('success', `Counter set to ${value}`);
    res.redirect('/counter');
});

// Todo actions
app.post('/todos', (req, res) => {
    const text = req.body.text?.trim();
    if (text) {
        const newId = Math.max(0, ...appState.todos.value.map(t => t.id)) + 1;
        appState.todos.value = [...appState.todos.value, {
            id: newId,
            text,
            done: false,
            createdAt: new Date().toISOString()
        }];
        flash('success', 'Todo added');
    }
    res.redirect('/todos');
});

app.get('/todos/:id/toggle', (req, res) => {
    const id = parseInt(req.params.id);
    appState.todos.value = appState.todos.value.map(t =>
        t.id === id ? { ...t, done: !t.done } : t
    );
    flash('success', 'Todo toggled');
    res.redirect('/todos');
});

app.get('/todos/:id/delete', (req, res) => {
    const id = parseInt(req.params.id);
    appState.todos.value = appState.todos.value.filter(t => t.id !== id);
    flash('success', 'Todo deleted');
    res.redirect('/todos');
});

app.get('/todos/complete-all', (req, res) => {
    appState.todos.value = appState.todos.value.map(t => ({ ...t, done: true }));
    flash('success', 'All todos completed');
    res.redirect('/todos');
});

app.get('/todos/clear-done', (req, res) => {
    appState.todos.value = appState.todos.value.filter(t => !t.done);
    flash('success', 'Completed todos cleared');
    res.redirect('/todos');
});

app.get('/todos/reset', (req, res) => {
    appState.todos.value = [
        { id: 1, text: 'Learn Express.js', done: true, createdAt: new Date().toISOString() },
        { id: 2, text: 'Master @script-db/dom', done: false, createdAt: new Date().toISOString() },
        { id: 3, text: 'Build awesome apps', done: false, createdAt: new Date().toISOString() }
    ];
    flash('info', 'Todos reset');
    res.redirect('/todos');
});

// Cart actions
app.get('/cart/add/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const product = products.find(p => p.id === id);
    if (product) {
        const existing = appState.cart.value.findIndex(item => item.productId === id);
        if (existing >= 0) {
            appState.cart.value = appState.cart.value.map((item, idx) =>
                idx === existing ? { ...item, qty: item.qty + 1 } : item
            );
        } else {
            appState.cart.value = [...appState.cart.value, { ...product, productId: id, qty: 1 }];
        }
        flash('success', `${product.name} added to cart`);
    }
    res.redirect('/cart');
});

app.get('/cart/increase/:index', (req, res) => {
    const idx = parseInt(req.params.index);
    appState.cart.value = appState.cart.value.map((item, i) =>
        i === idx ? { ...item, qty: item.qty + 1 } : item
    );
    res.redirect('/cart');
});

app.get('/cart/decrease/:index', (req, res) => {
    const idx = parseInt(req.params.index);
    appState.cart.value = appState.cart.value.map((item, i) =>
        i === idx ? { ...item, qty: Math.max(1, item.qty - 1) } : item
    );
    res.redirect('/cart');
});

app.get('/cart/remove/:index', (req, res) => {
    const idx = parseInt(req.params.index);
    appState.cart.value = appState.cart.value.filter((_, i) => i !== idx);
    flash('success', 'Item removed from cart');
    res.redirect('/cart');
});

app.get('/cart/clear', (req, res) => {
    appState.cart.value = [];
    flash('info', 'Cart cleared');
    res.redirect('/cart');
});

app.get('/cart/checkout', (req, res) => {
    const total = appState.cart.value.reduce((sum, item) => sum + item.price * item.qty, 0);
    appState.cart.value = [];
    flash('success', `Order placed! Total: $${total}`);
    res.redirect('/cart');
});

// User actions
app.post('/user/update', (req, res) => {
    appState.user.value = {
        name: req.body.name || appState.user.value.name,
        email: req.body.email || '',
        role: req.body.role || 'guest'
    };
    flash('success', 'Profile updated');
    res.redirect('/user');
});

app.get('/user/reset', (req, res) => {
    appState.user.value = { name: 'Guest', email: '', role: 'guest' };
    flash('info', 'User reset to Guest');
    res.redirect('/user');
});

// Settings actions
app.post('/settings/update', (req, res) => {
    appState.settings.value = {
        theme: req.body.theme || 'light',
        language: req.body.language || 'en',
        notifications: req.body.notifications === 'on'
    };
    flash('success', 'Settings saved');
    res.redirect('/settings');
});

// ============================================================
// JSON API ROUTES
// ============================================================

// Counter API
app.get('/api/counter', (req, res) => {
    res.json({ value: appState.counter.value });
});

app.post('/api/counter/increment', (req, res) => {
    const step = parseInt(req.body.step) || 1;
    appState.counter.value += step;
    res.json({ value: appState.counter.value, action: 'incremented', step });
});

app.post('/api/counter/decrement', (req, res) => {
    const step = parseInt(req.body.step) || 1;
    appState.counter.value -= step;
    res.json({ value: appState.counter.value, action: 'decremented', step });
});

app.put('/api/counter', (req, res) => {
    const value = parseInt(req.body.value) || 0;
    appState.counter.value = value;
    res.json({ value: appState.counter.value, action: 'set' });
});

app.delete('/api/counter', (req, res) => {
    appState.counter.value = 0;
    res.json({ value: 0, action: 'reset' });
});

// Todos API
app.get('/api/todos', (req, res) => {
    res.json({ todos: appState.todos.value, count: appState.todos.value.length });
});

app.post('/api/todos', (req, res) => {
    const text = req.body.text?.trim();
    if (!text) {
        return res.status(400).json({ error: 'Text is required' });
    }
    const newId = Math.max(0, ...appState.todos.value.map(t => t.id)) + 1;
    const todo = { id: newId, text, done: false, createdAt: new Date().toISOString() };
    appState.todos.value = [...appState.todos.value, todo];
    res.status(201).json({ todo, action: 'created' });
});

app.put('/api/todos/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const todo = appState.todos.value.find(t => t.id === id);
    if (!todo) {
        return res.status(404).json({ error: 'Todo not found' });
    }
    appState.todos.value = appState.todos.value.map(t =>
        t.id === id ? { ...t, ...req.body, id } : t
    );
    res.json({ todo: appState.todos.value.find(t => t.id === id), action: 'updated' });
});

app.delete('/api/todos/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const before = appState.todos.value.length;
    appState.todos.value = appState.todos.value.filter(t => t.id !== id);
    if (appState.todos.value.length === before) {
        return res.status(404).json({ error: 'Todo not found' });
    }
    res.json({ action: 'deleted', id });
});

// Cart API
app.get('/api/cart', (req, res) => {
    const total = appState.cart.value.reduce((sum, item) => sum + item.price * item.qty, 0);
    res.json({ cart: appState.cart.value, total, itemCount: appState.cart.value.length });
});

app.post('/api/cart', (req, res) => {
    const { productId, qty = 1 } = req.body;
    const product = products.find(p => p.id === parseInt(productId));
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }
    const existing = appState.cart.value.findIndex(item => item.productId === product.id);
    if (existing >= 0) {
        appState.cart.value = appState.cart.value.map((item, idx) =>
            idx === existing ? { ...item, qty: item.qty + qty } : item
        );
    } else {
        appState.cart.value = [...appState.cart.value, { ...product, productId: product.id, qty }];
    }
    res.status(201).json({ action: 'added', product: product.name, qty });
});

app.delete('/api/cart/:index', (req, res) => {
    const idx = parseInt(req.params.index);
    if (idx < 0 || idx >= appState.cart.value.length) {
        return res.status(404).json({ error: 'Item not found' });
    }
    appState.cart.value = appState.cart.value.filter((_, i) => i !== idx);
    res.json({ action: 'removed', index: idx });
});

app.delete('/api/cart', (req, res) => {
    appState.cart.value = [];
    res.json({ action: 'cleared' });
});

// ============================================================
// Start Server
// ============================================================

app.listen(PORT, () => {
    console.log('\n' + '='.repeat(60));
    console.log('  Express.js + @script-db/dom State Demo');
    console.log('='.repeat(60));
    console.log(`\nServer: http://localhost:${PORT}\n`);
    console.log('Pages:');
    console.log(`  /           - Home`);
    console.log(`  /counter    - Counter demo`);
    console.log(`  /todos      - Todo list`);
    console.log(`  /cart       - Shopping cart`);
    console.log(`  /user       - User profile`);
    console.log(`  /settings   - Settings`);
    console.log(`  /api-docs   - API documentation`);
    console.log('\nAPI:');
    console.log(`  /api/counter`);
    console.log(`  /api/todos`);
    console.log(`  /api/cart`);
    console.log('\nPress Ctrl+C to stop\n');
});
