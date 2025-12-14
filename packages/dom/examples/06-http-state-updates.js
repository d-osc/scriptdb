/**
 * HTTP Server State Updates Example
 *
 * This example demonstrates how to update state values through HTTP requests
 * using @script-db/dom with Node.js HTTP server.
 *
 * Run with: node 06-http-state-updates.js
 * Then open: http://localhost:3001
 *
 * Features:
 * - Global state that persists across requests
 * - Update state via query parameters (GET)
 * - Update state via form submission (POST)
 * - Real-time state reflection in rendered HTML
 */

const http = require('http');
const url = require('url');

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
    html, head, title, meta, body, style,
    div, h1, h2, h3, p, ul, li, a, button, input, form, label, br, span, hr,
    table, thead, tbody, tr, th, td
} = require('../dist/index.js');

const PORT = 3001;

// ============================================================
// GLOBAL STATE - Persists across HTTP requests
// ============================================================

// Counter state
const counter = createState(0);

// User state
const currentUser = createState({
    name: 'Guest',
    email: '',
    loggedIn: false
});

// Todo list state
const todos = createState([
    { id: 1, text: 'Learn @script-db/dom', done: true },
    { id: 2, text: 'Build an HTTP server', done: true },
    { id: 3, text: 'Master state updates', done: false }
]);

// Shopping cart state
const cart = createState([]);

// Products catalog
const products = [
    { id: 1, name: 'Laptop', price: 999 },
    { id: 2, name: 'Mouse', price: 29 },
    { id: 3, name: 'Keyboard', price: 79 },
    { id: 4, name: 'Monitor', price: 299 },
    { id: 5, name: 'Headphones', price: 149 }
];

// Request counter (for demo)
const requestCount = createState(0);

// ============================================================
// CSS Styles
// ============================================================

const CSS = `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
        font-family: system-ui, -apple-system, sans-serif;
        line-height: 1.6;
        background: #f5f5f5;
        padding: 20px;
    }
    .container { max-width: 900px; margin: 0 auto; }
    h1 { color: #333; margin-bottom: 20px; }
    h2 { color: #667eea; margin: 20px 0 10px; }
    .card {
        background: white;
        border-radius: 8px;
        padding: 20px;
        margin: 15px 0;
        box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    }
    .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .btn {
        display: inline-block;
        padding: 8px 16px;
        background: #667eea;
        color: white;
        text-decoration: none;
        border-radius: 4px;
        border: none;
        cursor: pointer;
        font-size: 14px;
    }
    .btn:hover { background: #5a6fd6; }
    .btn-danger { background: #dc3545; }
    .btn-danger:hover { background: #c82333; }
    .btn-success { background: #28a745; }
    .btn-success:hover { background: #218838; }
    .btn-sm { padding: 4px 8px; font-size: 12px; }
    input[type="text"], input[type="email"], input[type="number"] {
        padding: 8px 12px;
        border: 1px solid #ddd;
        border-radius: 4px;
        font-size: 14px;
    }
    .counter-value {
        font-size: 48px;
        font-weight: bold;
        color: #667eea;
        text-align: center;
        padding: 20px;
    }
    .todo-item {
        padding: 10px;
        border-bottom: 1px solid #eee;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .todo-item.done { text-decoration: line-through; color: #999; }
    .cart-item {
        padding: 10px;
        display: flex;
        justify-content: space-between;
        border-bottom: 1px solid #eee;
    }
    .price { color: #28a745; font-weight: bold; }
    .total { font-size: 24px; color: #333; margin-top: 15px; }
    .nav { margin-bottom: 20px; }
    .nav a {
        margin-right: 15px;
        color: #667eea;
        text-decoration: none;
    }
    .nav a:hover { text-decoration: underline; }
    .info { background: #e7f3ff; padding: 15px; border-radius: 4px; margin: 10px 0; }
    .success { background: #d4edda; color: #155724; padding: 10px; border-radius: 4px; margin: 10px 0; }
    .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; }
    .stat-box { background: #667eea; color: white; padding: 15px; border-radius: 8px; text-align: center; }
    .stat-box .value { font-size: 32px; font-weight: bold; }
    .stat-box .label { font-size: 12px; opacity: 0.9; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #eee; }
    th { background: #f8f9fa; }
`;

// ============================================================
// Helper Functions
// ============================================================

function parseBody(req) {
    return new Promise((resolve) => {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            const params = new URLSearchParams(body);
            resolve(Object.fromEntries(params));
        });
    });
}

function redirect(res, location) {
    res.writeHead(302, { Location: location });
    res.end();
}

// ============================================================
// Layout Component
// ============================================================

function layout(pageTitle, content, message = null) {
    // Increment request counter
    requestCount.value += 1;

    return html(
        head(
            meta({ charset: 'utf-8' }),
            meta({ name: 'viewport', content: 'width=device-width, initial-scale=1' }),
            title(pageTitle + ' - State Updates Demo'),
            style(CSS)
        ),
        body(
            div({ class: 'container' },
                h1('State Updates Demo'),
                div({ class: 'nav' },
                    a({ href: '/' }, 'Home'),
                    a({ href: '/counter' }, 'Counter'),
                    a({ href: '/todos' }, 'Todos'),
                    a({ href: '/cart' }, 'Cart'),
                    a({ href: '/user' }, 'User'),
                    a({ href: '/stats' }, 'Stats')
                ),
                message ? div({ class: 'success' }, message) : null,
                content
            )
        )
    );
}

// ============================================================
// Page Handlers
// ============================================================

const pages = {
    // Home page - Overview
    home: () => {
        const cartTotal = computed([cart], (c) => c.reduce((sum, item) => sum + item.price, 0));

        return layout('Home', [
            div({ class: 'card' },
                h2('Welcome to State Updates Demo'),
                p('This demo shows how to update state via HTTP requests.'),
                div({ class: 'info' },
                    p('All state is stored in memory and persists across page loads.'),
                    p('Try the different pages to see state updates in action!')
                )
            ),
            div({ class: 'card' },
                h2('Current State Overview'),
                div({ class: 'stats' },
                    div({ class: 'stat-box' },
                        div({ class: 'value' }, String(counter.value)),
                        div({ class: 'label' }, 'Counter')
                    ),
                    div({ class: 'stat-box' },
                        div({ class: 'value' }, String(todos.value.length)),
                        div({ class: 'label' }, 'Todos')
                    ),
                    div({ class: 'stat-box' },
                        div({ class: 'value' }, '$' + String(cartTotal.value)),
                        div({ class: 'label' }, 'Cart Total')
                    )
                )
            ),
            div({ class: 'card' },
                h2('Quick Actions'),
                div({ class: 'row' },
                    a({ href: '/counter/increment', class: 'btn' }, 'Increment Counter'),
                    a({ href: '/counter/reset', class: 'btn btn-danger' }, 'Reset Counter'),
                    a({ href: '/cart/clear', class: 'btn btn-danger' }, 'Clear Cart')
                )
            )
        ]);
    },

    // Counter page
    counter: () => {
        return layout('Counter', [
            div({ class: 'card' },
                h2('Counter Example'),
                p('Update counter value via URL actions'),
                div({ class: 'counter-value' }, String(counter.value)),
                div({ class: 'row', style: { justifyContent: 'center' } },
                    a({ href: '/counter/decrement?amount=10', class: 'btn' }, '-10'),
                    a({ href: '/counter/decrement', class: 'btn' }, '-1'),
                    a({ href: '/counter/increment', class: 'btn' }, '+1'),
                    a({ href: '/counter/increment?amount=10', class: 'btn' }, '+10')
                ),
                br(),
                div({ class: 'row', style: { justifyContent: 'center' } },
                    a({ href: '/counter/reset', class: 'btn btn-danger' }, 'Reset'),
                    a({ href: '/counter/set?value=100', class: 'btn btn-success' }, 'Set to 100')
                )
            ),
            div({ class: 'card' },
                h2('Set Custom Value'),
                form({ action: '/counter/set', method: 'POST' },
                    div({ class: 'row' },
                        label('Value: '),
                        input({ type: 'number', name: 'value', value: String(counter.value) }),
                        button({ type: 'submit', class: 'btn' }, 'Set Value')
                    )
                )
            ),
            div({ class: 'card' },
                h2('How It Works'),
                p('State is updated via these endpoints:'),
                ul(
                    li('GET /counter/increment - Adds 1 (or ?amount=N)'),
                    li('GET /counter/decrement - Subtracts 1 (or ?amount=N)'),
                    li('GET /counter/set?value=N - Sets to N'),
                    li('POST /counter/set - Sets from form data'),
                    li('GET /counter/reset - Resets to 0')
                )
            )
        ]);
    },

    // Todos page
    todos: () => {
        const completed = todos.value.filter(t => t.done).length;
        const pending = todos.value.length - completed;

        return layout('Todos', [
            div({ class: 'card' },
                h2('Todo List'),
                p(`${completed} completed, ${pending} pending`),
                div(
                    todos.value.map(todo =>
                        div({ class: 'todo-item' + (todo.done ? ' done' : '') },
                            span(todo.text),
                            div({ class: 'row' },
                                a({
                                    href: `/todos/toggle?id=${todo.id}`,
                                    class: 'btn btn-sm ' + (todo.done ? 'btn-success' : '')
                                }, todo.done ? 'Undo' : 'Done'),
                                a({
                                    href: `/todos/delete?id=${todo.id}`,
                                    class: 'btn btn-sm btn-danger'
                                }, 'Delete')
                            )
                        )
                    )
                )
            ),
            div({ class: 'card' },
                h2('Add New Todo'),
                form({ action: '/todos/add', method: 'POST' },
                    div({ class: 'row' },
                        input({ type: 'text', name: 'text', placeholder: 'Enter todo text...', style: { flex: '1' } }),
                        button({ type: 'submit', class: 'btn' }, 'Add Todo')
                    )
                )
            ),
            div({ class: 'card' },
                h2('Bulk Actions'),
                div({ class: 'row' },
                    a({ href: '/todos/complete-all', class: 'btn btn-success' }, 'Complete All'),
                    a({ href: '/todos/clear-completed', class: 'btn' }, 'Clear Completed'),
                    a({ href: '/todos/reset', class: 'btn btn-danger' }, 'Reset List')
                )
            )
        ]);
    },

    // Cart page
    cart: () => {
        const cartTotal = cart.value.reduce((sum, item) => sum + item.price, 0);

        return layout('Shopping Cart', [
            div({ class: 'card' },
                h2('Products'),
                table(
                    thead(
                        tr(
                            th('Product'),
                            th('Price'),
                            th('Action')
                        )
                    ),
                    tbody(
                        products.map(product =>
                            tr(
                                td(product.name),
                                td({ class: 'price' }, '$' + product.price),
                                td(
                                    a({
                                        href: `/cart/add?id=${product.id}`,
                                        class: 'btn btn-sm btn-success'
                                    }, 'Add to Cart')
                                )
                            )
                        )
                    )
                )
            ),
            div({ class: 'card' },
                h2('Your Cart (' + cart.value.length + ' items)'),
                cart.value.length === 0
                    ? p({ style: { color: '#999' } }, 'Your cart is empty')
                    : div(
                        cart.value.map((item, index) =>
                            div({ class: 'cart-item' },
                                span(item.name),
                                div({ class: 'row' },
                                    span({ class: 'price' }, '$' + item.price),
                                    a({
                                        href: `/cart/remove?index=${index}`,
                                        class: 'btn btn-sm btn-danger'
                                    }, 'Remove')
                                )
                            )
                        ),
                        hr(),
                        div({ class: 'total' }, 'Total: $' + cartTotal)
                    ),
                br(),
                cart.value.length > 0
                    ? a({ href: '/cart/clear', class: 'btn btn-danger' }, 'Clear Cart')
                    : null
            )
        ]);
    },

    // User page
    user: () => {
        return layout('User Profile', [
            div({ class: 'card' },
                h2('Current User'),
                currentUser.value.loggedIn
                    ? div(
                        p('Name: ' + currentUser.value.name),
                        p('Email: ' + currentUser.value.email),
                        br(),
                        a({ href: '/user/logout', class: 'btn btn-danger' }, 'Logout')
                    )
                    : div(
                        p('Not logged in'),
                        p({ style: { color: '#999' } }, 'Use the form below to login')
                    )
            ),
            !currentUser.value.loggedIn
                ? div({ class: 'card' },
                    h2('Login'),
                    form({ action: '/user/login', method: 'POST' },
                        div({ style: { marginBottom: '10px' } },
                            label('Name: '),
                            input({ type: 'text', name: 'name', placeholder: 'Your name' })
                        ),
                        div({ style: { marginBottom: '10px' } },
                            label('Email: '),
                            input({ type: 'email', name: 'email', placeholder: 'your@email.com' })
                        ),
                        button({ type: 'submit', class: 'btn' }, 'Login')
                    )
                )
                : null,
            currentUser.value.loggedIn
                ? div({ class: 'card' },
                    h2('Update Profile'),
                    form({ action: '/user/update', method: 'POST' },
                        div({ style: { marginBottom: '10px' } },
                            label('Name: '),
                            input({ type: 'text', name: 'name', value: currentUser.value.name })
                        ),
                        div({ style: { marginBottom: '10px' } },
                            label('Email: '),
                            input({ type: 'email', name: 'email', value: currentUser.value.email })
                        ),
                        button({ type: 'submit', class: 'btn' }, 'Update')
                    )
                )
                : null
        ]);
    },

    // Stats page
    stats: () => {
        const completedTodos = todos.value.filter(t => t.done).length;
        const cartTotal = cart.value.reduce((sum, item) => sum + item.price, 0);

        return layout('Statistics', [
            div({ class: 'card' },
                h2('Application Statistics'),
                div({ class: 'stats' },
                    div({ class: 'stat-box' },
                        div({ class: 'value' }, String(requestCount.value)),
                        div({ class: 'label' }, 'Total Requests')
                    ),
                    div({ class: 'stat-box' },
                        div({ class: 'value' }, String(counter.value)),
                        div({ class: 'label' }, 'Counter Value')
                    ),
                    div({ class: 'stat-box' },
                        div({ class: 'value' }, currentUser.value.loggedIn ? '1' : '0'),
                        div({ class: 'label' }, 'Logged In Users')
                    )
                )
            ),
            div({ class: 'card' },
                h2('State Summary'),
                table(
                    thead(tr(th('State'), th('Current Value'))),
                    tbody(
                        tr(td('Counter'), td(String(counter.value))),
                        tr(td('User'), td(currentUser.value.loggedIn ? currentUser.value.name : 'Guest')),
                        tr(td('Todos (total)'), td(String(todos.value.length))),
                        tr(td('Todos (completed)'), td(String(completedTodos))),
                        tr(td('Cart Items'), td(String(cart.value.length))),
                        tr(td('Cart Total'), td('$' + cartTotal))
                    )
                )
            ),
            div({ class: 'card' },
                h2('Reset All State'),
                p('Warning: This will reset all state to initial values'),
                br(),
                a({ href: '/reset-all', class: 'btn btn-danger' }, 'Reset Everything')
            )
        ]);
    }
};

// ============================================================
// HTTP Server
// ============================================================

const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    const query = parsedUrl.query;

    console.log(`[${new Date().toISOString()}] ${req.method} ${pathname}`);

    let pageContent;
    let message = null;

    // ============================================================
    // Route Handling
    // ============================================================

    // Counter routes
    if (pathname === '/counter/increment') {
        const amount = parseInt(query.amount) || 1;
        counter.value += amount;
        message = `Counter incremented by ${amount}`;
        return redirect(res, '/counter');
    }

    if (pathname === '/counter/decrement') {
        const amount = parseInt(query.amount) || 1;
        counter.value -= amount;
        message = `Counter decremented by ${amount}`;
        return redirect(res, '/counter');
    }

    if (pathname === '/counter/reset') {
        counter.value = 0;
        return redirect(res, '/counter');
    }

    if (pathname === '/counter/set') {
        if (req.method === 'POST') {
            const body = await parseBody(req);
            counter.value = parseInt(body.value) || 0;
        } else {
            counter.value = parseInt(query.value) || 0;
        }
        return redirect(res, '/counter');
    }

    // Todo routes
    if (pathname === '/todos/add' && req.method === 'POST') {
        const body = await parseBody(req);
        if (body.text && body.text.trim()) {
            const newId = Math.max(...todos.value.map(t => t.id), 0) + 1;
            todos.value = [...todos.value, { id: newId, text: body.text.trim(), done: false }];
        }
        return redirect(res, '/todos');
    }

    if (pathname === '/todos/toggle') {
        const id = parseInt(query.id);
        todos.value = todos.value.map(t =>
            t.id === id ? { ...t, done: !t.done } : t
        );
        return redirect(res, '/todos');
    }

    if (pathname === '/todos/delete') {
        const id = parseInt(query.id);
        todos.value = todos.value.filter(t => t.id !== id);
        return redirect(res, '/todos');
    }

    if (pathname === '/todos/complete-all') {
        todos.value = todos.value.map(t => ({ ...t, done: true }));
        return redirect(res, '/todos');
    }

    if (pathname === '/todos/clear-completed') {
        todos.value = todos.value.filter(t => !t.done);
        return redirect(res, '/todos');
    }

    if (pathname === '/todos/reset') {
        todos.value = [
            { id: 1, text: 'Learn @script-db/dom', done: true },
            { id: 2, text: 'Build an HTTP server', done: true },
            { id: 3, text: 'Master state updates', done: false }
        ];
        return redirect(res, '/todos');
    }

    // Cart routes
    if (pathname === '/cart/add') {
        const id = parseInt(query.id);
        const product = products.find(p => p.id === id);
        if (product) {
            cart.value = [...cart.value, { ...product }];
        }
        return redirect(res, '/cart');
    }

    if (pathname === '/cart/remove') {
        const index = parseInt(query.index);
        cart.value = cart.value.filter((_, i) => i !== index);
        return redirect(res, '/cart');
    }

    if (pathname === '/cart/clear') {
        cart.value = [];
        return redirect(res, '/cart');
    }

    // User routes
    if (pathname === '/user/login' && req.method === 'POST') {
        const body = await parseBody(req);
        if (body.name && body.email) {
            currentUser.value = {
                name: body.name,
                email: body.email,
                loggedIn: true
            };
        }
        return redirect(res, '/user');
    }

    if (pathname === '/user/update' && req.method === 'POST') {
        const body = await parseBody(req);
        currentUser.value = {
            ...currentUser.value,
            name: body.name || currentUser.value.name,
            email: body.email || currentUser.value.email
        };
        return redirect(res, '/user');
    }

    if (pathname === '/user/logout') {
        currentUser.value = { name: 'Guest', email: '', loggedIn: false };
        return redirect(res, '/user');
    }

    // Reset all
    if (pathname === '/reset-all') {
        counter.value = 0;
        currentUser.value = { name: 'Guest', email: '', loggedIn: false };
        todos.value = [
            { id: 1, text: 'Learn @script-db/dom', done: true },
            { id: 2, text: 'Build an HTTP server', done: true },
            { id: 3, text: 'Master state updates', done: false }
        ];
        cart.value = [];
        return redirect(res, '/');
    }

    // Page routes
    switch (pathname) {
        case '/':
            pageContent = pages.home();
            break;
        case '/counter':
            pageContent = pages.counter();
            break;
        case '/todos':
            pageContent = pages.todos();
            break;
        case '/cart':
            pageContent = pages.cart();
            break;
        case '/user':
            pageContent = pages.user();
            break;
        case '/stats':
            pageContent = pages.stats();
            break;
        default:
            res.statusCode = 404;
            pageContent = layout('404', [
                div({ class: 'card', style: { textAlign: 'center' } },
                    h1('404'),
                    p('Page not found'),
                    br(),
                    a({ href: '/', class: 'btn' }, 'Go Home')
                )
            ]);
    }

    // Render and send response
    const htmlString = renderToString(pageContent, { pretty: true });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end('<!DOCTYPE html>\n' + htmlString);
});

// Start server
server.listen(PORT, () => {
    console.log('\n' + '='.repeat(60));
    console.log('  HTTP State Updates Demo Server');
    console.log('='.repeat(60));
    console.log(`\nServer running at: http://localhost:${PORT}\n`);
    console.log('Available pages:');
    console.log(`  http://localhost:${PORT}/          - Home`);
    console.log(`  http://localhost:${PORT}/counter   - Counter demo`);
    console.log(`  http://localhost:${PORT}/todos     - Todo list demo`);
    console.log(`  http://localhost:${PORT}/cart      - Shopping cart demo`);
    console.log(`  http://localhost:${PORT}/user      - User profile demo`);
    console.log(`  http://localhost:${PORT}/stats     - Statistics`);
    console.log('\nPress Ctrl+C to stop\n');
});

process.on('SIGINT', () => {
    console.log('\nShutting down...');
    server.close(() => process.exit(0));
});
