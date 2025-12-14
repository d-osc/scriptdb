/**
 * Express.js State Updates WITHOUT Page Reload
 *
 * This example demonstrates how to update state values without reloading
 * the page using fetch API and client-side JavaScript.
 *
 * Install: npm install express
 * Run: node 08-express-no-reload.js
 * Open: http://localhost:3003
 */

const express = require('express');

// Mock browser globals for Node.js SSR
global.document = {
    getElementById: () => null,
    head: { appendChild: () => {} },
    createTextNode: (text) => ({ nodeValue: text }),
    createElement: (tag) => ({ tagName: tag, style: {}, setAttribute: () => {}, appendChild: () => {} }),
    createElementNS: (ns, tag) => ({ tagName: tag, style: {}, setAttributeNS: () => {}, appendChild: () => {} }),
    createDocumentFragment: () => ({ appendChild: () => {} }),
    createTreeWalker: () => ({ nextNode: () => null })
};
global.cancelAnimationFrame = () => {};
global.requestAnimationFrame = (fn) => setTimeout(fn, 0);
global.NodeFilter = { SHOW_ELEMENT: 1 };

const {
    renderToString,
    createState,
    html, head, title, meta, body, style, script,
    div, h1, h2, h3, p, ul, li, a, button, input, form, span, br, code
} = require('../dist/index.js');

const app = express();
const PORT = 3003;

app.use(express.json());

// ============================================================
// SERVER STATE
// ============================================================

const state = {
    counter: createState(0),
    todos: createState([
        { id: 1, text: 'Learn @script-db/dom', done: true },
        { id: 2, text: 'Build without reload', done: false },
        { id: 3, text: 'Master fetch API', done: false }
    ]),
    user: createState({ name: 'Guest', online: true })
};

// ============================================================
// CLIENT-SIDE JAVASCRIPT (ส่งไปรันบน browser)
// ============================================================

const clientScript = `
// ============================================================
// Client-side State Management
// ============================================================

const state = {
    counter: 0,
    todos: [],
    user: { name: 'Guest', online: true }
};

// Helper: Update DOM element
function $(id) {
    return document.getElementById(id);
}

// Helper: Fetch API wrapper
async function api(method, url, data = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (data) options.body = JSON.stringify(data);
    const res = await fetch(url, options);
    return res.json();
}

// ============================================================
// COUNTER - No Reload Updates
// ============================================================

async function counterIncrement(step = 1) {
    const res = await api('POST', '/api/counter/increment', { step });
    state.counter = res.value;
    $('counter-value').textContent = state.counter;
    $('counter-value').classList.add('pulse');
    setTimeout(() => $('counter-value').classList.remove('pulse'), 300);
}

async function counterDecrement(step = 1) {
    const res = await api('POST', '/api/counter/decrement', { step });
    state.counter = res.value;
    $('counter-value').textContent = state.counter;
    $('counter-value').classList.add('pulse');
    setTimeout(() => $('counter-value').classList.remove('pulse'), 300);
}

async function counterSet() {
    const value = parseInt($('counter-input').value) || 0;
    const res = await api('PUT', '/api/counter', { value });
    state.counter = res.value;
    $('counter-value').textContent = state.counter;
}

async function counterReset() {
    const res = await api('DELETE', '/api/counter');
    state.counter = res.value;
    $('counter-value').textContent = state.counter;
}

// ============================================================
// TODOS - No Reload Updates
// ============================================================

function renderTodos() {
    const container = $('todo-list');
    const done = state.todos.filter(t => t.done).length;
    $('todo-stats').textContent = done + '/' + state.todos.length + ' completed';

    if (state.todos.length === 0) {
        container.innerHTML = '<p class="empty">No todos yet!</p>';
        return;
    }

    container.innerHTML = state.todos.map(todo =>
        '<div class="todo-item ' + (todo.done ? 'done' : '') + '">' +
            '<span class="todo-text">' + escapeHtml(todo.text) + '</span>' +
            '<div class="todo-actions">' +
                '<button onclick="todoToggle(' + todo.id + ')" class="btn btn-sm ' + (todo.done ? 'btn-warning' : 'btn-success') + '">' +
                    (todo.done ? 'Undo' : 'Done') +
                '</button>' +
                '<button onclick="todoDelete(' + todo.id + ')" class="btn btn-sm btn-danger">Delete</button>' +
            '</div>' +
        '</div>'
    ).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function todoAdd() {
    const input = $('todo-input');
    const text = input.value.trim();
    if (!text) return;

    const res = await api('POST', '/api/todos', { text });
    state.todos.push(res.todo);
    input.value = '';
    renderTodos();

    // Animation
    const items = document.querySelectorAll('.todo-item');
    if (items.length) items[items.length - 1].classList.add('slide-in');
}

async function todoToggle(id) {
    const res = await api('PUT', '/api/todos/' + id + '/toggle');
    const idx = state.todos.findIndex(t => t.id === id);
    if (idx >= 0) state.todos[idx] = res.todo;
    renderTodos();
}

async function todoDelete(id) {
    await api('DELETE', '/api/todos/' + id);
    state.todos = state.todos.filter(t => t.id !== id);
    renderTodos();
}

async function todoClearDone() {
    await api('POST', '/api/todos/clear-done');
    state.todos = state.todos.filter(t => !t.done);
    renderTodos();
}

async function todoCompleteAll() {
    const res = await api('POST', '/api/todos/complete-all');
    state.todos = res.todos;
    renderTodos();
}

// ============================================================
// USER - No Reload Updates
// ============================================================

async function userUpdate() {
    const name = $('user-name').value.trim() || 'Guest';
    const res = await api('PUT', '/api/user', { name });
    state.user = res.user;
    $('user-display').textContent = state.user.name;
    $('user-avatar').textContent = state.user.name.charAt(0).toUpperCase();
    showToast('User updated!');
}

async function userToggleOnline() {
    const res = await api('POST', '/api/user/toggle-online');
    state.user = res.user;
    $('user-status').className = 'status ' + (state.user.online ? 'online' : 'offline');
    $('user-status').textContent = state.user.online ? 'Online' : 'Offline';
}

// ============================================================
// TOAST NOTIFICATIONS
// ============================================================

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// ============================================================
// INITIALIZE
// ============================================================

async function init() {
    // Load initial state from server
    const [counterRes, todosRes, userRes] = await Promise.all([
        api('GET', '/api/counter'),
        api('GET', '/api/todos'),
        api('GET', '/api/user')
    ]);

    state.counter = counterRes.value;
    state.todos = todosRes.todos;
    state.user = userRes.user;

    // Update UI
    $('counter-value').textContent = state.counter;
    $('user-display').textContent = state.user.name;
    $('user-avatar').textContent = state.user.name.charAt(0).toUpperCase();
    $('user-name').value = state.user.name;
    $('user-status').className = 'status ' + (state.user.online ? 'online' : 'offline');
    $('user-status').textContent = state.user.online ? 'Online' : 'Offline';
    renderTodos();

    console.log('App initialized!', state);
}

// Handle Enter key for forms
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        if (e.target.id === 'todo-input') todoAdd();
        if (e.target.id === 'counter-input') counterSet();
        if (e.target.id === 'user-name') userUpdate();
    }
});

// Start app
init();
`;

// ============================================================
// CSS
// ============================================================

const CSS = `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        background: #0f172a;
        color: #e2e8f0;
        min-height: 100vh;
        padding: 20px;
    }
    .container { max-width: 800px; margin: 0 auto; }
    h1 {
        text-align: center;
        margin-bottom: 30px;
        background: linear-gradient(135deg, #667eea, #764ba2);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        font-size: 2.5rem;
    }
    h2 { color: #818cf8; margin-bottom: 15px; font-size: 1.3rem; }
    .card {
        background: #1e293b;
        border-radius: 16px;
        padding: 25px;
        margin: 20px 0;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    }
    .btn {
        padding: 10px 20px;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 600;
        transition: all 0.2s;
        background: #667eea;
        color: white;
    }
    .btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(102,126,234,0.4); }
    .btn:active { transform: translateY(0); }
    .btn-success { background: #10b981; }
    .btn-success:hover { box-shadow: 0 4px 12px rgba(16,185,129,0.4); }
    .btn-danger { background: #ef4444; }
    .btn-danger:hover { box-shadow: 0 4px 12px rgba(239,68,68,0.4); }
    .btn-warning { background: #f59e0b; color: #000; }
    .btn-sm { padding: 6px 12px; font-size: 12px; }
    .btn-group { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
    input {
        padding: 12px 16px;
        border: 2px solid #334155;
        border-radius: 8px;
        background: #0f172a;
        color: #e2e8f0;
        font-size: 14px;
        transition: border-color 0.2s;
    }
    input:focus { outline: none; border-color: #667eea; }

    /* Counter */
    .counter-display {
        font-size: 96px;
        font-weight: bold;
        text-align: center;
        padding: 40px;
        background: linear-gradient(135deg, #667eea, #764ba2);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        transition: transform 0.3s;
    }
    .counter-display.pulse {
        animation: pulse 0.3s ease;
    }
    @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.1); }
    }
    .counter-controls {
        display: flex;
        justify-content: center;
        gap: 10px;
        margin: 20px 0;
    }
    .counter-set {
        display: flex;
        gap: 10px;
        justify-content: center;
        margin-top: 20px;
    }
    .counter-set input { width: 120px; text-align: center; }

    /* Todos */
    .todo-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 15px;
    }
    .todo-stats { color: #94a3b8; font-size: 14px; }
    .todo-input-row {
        display: flex;
        gap: 10px;
        margin-bottom: 20px;
    }
    .todo-input-row input { flex: 1; }
    .todo-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px;
        background: #0f172a;
        border-radius: 8px;
        margin-bottom: 10px;
        transition: all 0.3s;
    }
    .todo-item:hover { background: #1a2744; }
    .todo-item.done .todo-text {
        text-decoration: line-through;
        color: #64748b;
    }
    .todo-actions { display: flex; gap: 8px; }
    .todo-item.slide-in {
        animation: slideIn 0.3s ease;
    }
    @keyframes slideIn {
        from { opacity: 0; transform: translateX(-20px); }
        to { opacity: 1; transform: translateX(0); }
    }
    .empty { color: #64748b; text-align: center; padding: 30px; }
    .todo-bulk { display: flex; gap: 10px; margin-top: 15px; }

    /* User */
    .user-card {
        display: flex;
        align-items: center;
        gap: 20px;
        padding: 20px;
        background: #0f172a;
        border-radius: 12px;
        margin-bottom: 20px;
    }
    .user-avatar {
        width: 60px;
        height: 60px;
        background: linear-gradient(135deg, #667eea, #764ba2);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;
        font-weight: bold;
    }
    .user-info { flex: 1; }
    .user-name-display { font-size: 20px; font-weight: 600; }
    .status {
        display: inline-block;
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 12px;
        margin-top: 5px;
    }
    .status.online { background: #10b981; color: white; }
    .status.offline { background: #64748b; color: white; }
    .user-form {
        display: flex;
        gap: 10px;
        align-items: center;
    }
    .user-form input { flex: 1; }

    /* Toast */
    .toast {
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 15px 25px;
        background: #10b981;
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        transform: translateX(120%);
        transition: transform 0.3s ease;
        z-index: 1000;
    }
    .toast.show { transform: translateX(0); }
    .toast-error { background: #ef4444; }

    /* Info box */
    .info {
        background: rgba(102,126,234,0.1);
        border: 1px solid rgba(102,126,234,0.3);
        border-radius: 8px;
        padding: 15px;
        margin-top: 15px;
        font-size: 13px;
        color: #94a3b8;
    }
    .info code {
        background: #0f172a;
        padding: 2px 6px;
        border-radius: 4px;
        color: #818cf8;
    }
`;

// ============================================================
// HTML PAGE
// ============================================================

function renderPage() {
    return renderToString(
        html(
            head(
                meta({ charset: 'utf-8' }),
                meta({ name: 'viewport', content: 'width=device-width, initial-scale=1' }),
                title('No Reload State Updates'),
                style(CSS)
            ),
            body(
                div({ class: 'container' },
                    h1('State Updates (No Reload)'),

                    // Counter Section
                    div({ class: 'card' },
                        h2('Counter'),
                        div({ class: 'counter-display', id: 'counter-value' }, '0'),
                        div({ class: 'counter-controls' },
                            button({ class: 'btn', onclick: 'counterDecrement(10)' }, '-10'),
                            button({ class: 'btn', onclick: 'counterDecrement(1)' }, '-1'),
                            button({ class: 'btn', onclick: 'counterIncrement(1)' }, '+1'),
                            button({ class: 'btn', onclick: 'counterIncrement(10)' }, '+10')
                        ),
                        div({ class: 'counter-set' },
                            input({ type: 'number', id: 'counter-input', placeholder: 'Enter value' }),
                            button({ class: 'btn', onclick: 'counterSet()' }, 'Set'),
                            button({ class: 'btn btn-danger', onclick: 'counterReset()' }, 'Reset')
                        ),
                        div({ class: 'info' },
                            'Uses ', code('fetch()'), ' to call ', code('/api/counter/*'), ' endpoints. ',
                            'No page reload!'
                        )
                    ),

                    // Todos Section
                    div({ class: 'card' },
                        div({ class: 'todo-header' },
                            h2('Todo List'),
                            span({ class: 'todo-stats', id: 'todo-stats' }, '0/0 completed')
                        ),
                        div({ class: 'todo-input-row' },
                            input({ type: 'text', id: 'todo-input', placeholder: 'What needs to be done?' }),
                            button({ class: 'btn btn-success', onclick: 'todoAdd()' }, 'Add')
                        ),
                        div({ id: 'todo-list' }),
                        div({ class: 'todo-bulk' },
                            button({ class: 'btn btn-success btn-sm', onclick: 'todoCompleteAll()' }, 'Complete All'),
                            button({ class: 'btn btn-sm', onclick: 'todoClearDone()' }, 'Clear Done')
                        ),
                        div({ class: 'info' },
                            'DOM updates instantly via JavaScript. Server stays in sync.'
                        )
                    ),

                    // User Section
                    div({ class: 'card' },
                        h2('User Profile'),
                        div({ class: 'user-card' },
                            div({ class: 'user-avatar', id: 'user-avatar' }, 'G'),
                            div({ class: 'user-info' },
                                div({ class: 'user-name-display', id: 'user-display' }, 'Guest'),
                                div({ class: 'status online', id: 'user-status' }, 'Online')
                            ),
                            button({ class: 'btn btn-sm', onclick: 'userToggleOnline()' }, 'Toggle Status')
                        ),
                        div({ class: 'user-form' },
                            input({ type: 'text', id: 'user-name', placeholder: 'Enter name' }),
                            button({ class: 'btn', onclick: 'userUpdate()' }, 'Update Name')
                        )
                    )
                ),
                script({ dangerouslySetInnerHTML: { __html: clientScript } })
            )
        ),
        { pretty: true }
    );
}

// ============================================================
// ROUTES
// ============================================================

// Page
app.get('/', (req, res) => {
    res.type('html').send('<!DOCTYPE html>\n' + renderPage());
});

// Counter API
app.get('/api/counter', (req, res) => {
    res.json({ value: state.counter.value });
});

app.post('/api/counter/increment', (req, res) => {
    const step = parseInt(req.body.step) || 1;
    state.counter.value += step;
    console.log(`Counter: ${state.counter.value} (+${step})`);
    res.json({ value: state.counter.value });
});

app.post('/api/counter/decrement', (req, res) => {
    const step = parseInt(req.body.step) || 1;
    state.counter.value -= step;
    console.log(`Counter: ${state.counter.value} (-${step})`);
    res.json({ value: state.counter.value });
});

app.put('/api/counter', (req, res) => {
    state.counter.value = parseInt(req.body.value) || 0;
    console.log(`Counter set: ${state.counter.value}`);
    res.json({ value: state.counter.value });
});

app.delete('/api/counter', (req, res) => {
    state.counter.value = 0;
    console.log('Counter reset');
    res.json({ value: 0 });
});

// Todos API
app.get('/api/todos', (req, res) => {
    res.json({ todos: state.todos.value });
});

app.post('/api/todos', (req, res) => {
    const text = req.body.text?.trim();
    if (!text) return res.status(400).json({ error: 'Text required' });

    const id = Math.max(0, ...state.todos.value.map(t => t.id)) + 1;
    const todo = { id, text, done: false };
    state.todos.value = [...state.todos.value, todo];
    console.log(`Todo added: ${text}`);
    res.json({ todo });
});

app.put('/api/todos/:id/toggle', (req, res) => {
    const id = parseInt(req.params.id);
    let todo = null;
    state.todos.value = state.todos.value.map(t => {
        if (t.id === id) {
            todo = { ...t, done: !t.done };
            return todo;
        }
        return t;
    });
    console.log(`Todo ${id} toggled`);
    res.json({ todo });
});

app.delete('/api/todos/:id', (req, res) => {
    const id = parseInt(req.params.id);
    state.todos.value = state.todos.value.filter(t => t.id !== id);
    console.log(`Todo ${id} deleted`);
    res.json({ success: true });
});

app.post('/api/todos/complete-all', (req, res) => {
    state.todos.value = state.todos.value.map(t => ({ ...t, done: true }));
    console.log('All todos completed');
    res.json({ todos: state.todos.value });
});

app.post('/api/todos/clear-done', (req, res) => {
    state.todos.value = state.todos.value.filter(t => !t.done);
    console.log('Done todos cleared');
    res.json({ todos: state.todos.value });
});

// User API
app.get('/api/user', (req, res) => {
    res.json({ user: state.user.value });
});

app.put('/api/user', (req, res) => {
    state.user.value = { ...state.user.value, name: req.body.name || 'Guest' };
    console.log(`User updated: ${state.user.value.name}`);
    res.json({ user: state.user.value });
});

app.post('/api/user/toggle-online', (req, res) => {
    state.user.value = { ...state.user.value, online: !state.user.value.online };
    console.log(`User online: ${state.user.value.online}`);
    res.json({ user: state.user.value });
});

// ============================================================
// START
// ============================================================

app.listen(PORT, () => {
    console.log('\n' + '='.repeat(50));
    console.log('  No Reload State Updates Demo');
    console.log('='.repeat(50));
    console.log(`\n  http://localhost:${PORT}\n`);
    console.log('  - Click buttons to update state');
    console.log('  - No page reload!');
    console.log('  - Watch console for server logs');
    console.log('\n  Press Ctrl+C to stop\n');
});
