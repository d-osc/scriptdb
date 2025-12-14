/**
 * Express + Client-Side render() Example
 *
 * Server sends HTML shell + JS bundle
 * Client uses domNode.render() for reactive DOM updates
 *
 * Install: npm install express
 * Run: node 10-express-client-render.js
 * Open: http://localhost:3005
 */

const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3005;

app.use(express.json());

// ============================================================
// SERVER STATE (API only)
// ============================================================

let serverState = {
    counter: 0,
    todos: [
        { id: 1, text: 'Learn @script-db/dom', done: true },
        { id: 2, text: 'Use render() on client', done: false },
        { id: 3, text: 'Build reactive UIs', done: false }
    ],
    user: { name: 'Guest', theme: 'dark' }
};

// ============================================================
// API ENDPOINTS
// ============================================================

// Counter
app.get('/api/state', (req, res) => res.json(serverState));
app.post('/api/counter/increment', (req, res) => {
    serverState.counter += req.body.step || 1;
    res.json({ counter: serverState.counter });
});
app.post('/api/counter/decrement', (req, res) => {
    serverState.counter -= req.body.step || 1;
    res.json({ counter: serverState.counter });
});
app.post('/api/counter/set', (req, res) => {
    serverState.counter = req.body.value || 0;
    res.json({ counter: serverState.counter });
});

// Todos
app.post('/api/todos', (req, res) => {
    const id = Math.max(0, ...serverState.todos.map(t => t.id)) + 1;
    const todo = { id, text: req.body.text, done: false };
    serverState.todos.push(todo);
    res.json({ todo });
});
app.post('/api/todos/:id/toggle', (req, res) => {
    const id = parseInt(req.params.id);
    serverState.todos = serverState.todos.map(t =>
        t.id === id ? { ...t, done: !t.done } : t
    );
    res.json({ todos: serverState.todos });
});
app.delete('/api/todos/:id', (req, res) => {
    const id = parseInt(req.params.id);
    serverState.todos = serverState.todos.filter(t => t.id !== id);
    res.json({ todos: serverState.todos });
});

// User
app.post('/api/user', (req, res) => {
    serverState.user = { ...serverState.user, ...req.body };
    res.json({ user: serverState.user });
});

// ============================================================
// Serve the @script-db/dom library
// ============================================================

app.get('/dom.js', (req, res) => {
    // Use IIFE build for browser (index.global.js)
    const libPath = path.join(__dirname, '../dist/index.global.js');
    if (fs.existsSync(libPath)) {
        res.type('js').send(fs.readFileSync(libPath, 'utf-8'));
    } else {
        res.status(404).send('// Library not found. Run: npm run build');
    }
});

// ============================================================
// HTML Page (Shell only - no SSR)
// ============================================================

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Client-Side render() Demo</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
            color: #e2e8f0;
            min-height: 100vh;
        }
        #app { padding: 20px; max-width: 800px; margin: 0 auto; }
        .loading {
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            font-size: 1.5rem;
            color: #818cf8;
        }
        h1 {
            text-align: center;
            margin-bottom: 30px;
            background: linear-gradient(135deg, #f093fb, #f5576c);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        h2 { color: #f093fb; margin-bottom: 15px; }
        .card {
            background: rgba(30, 27, 75, 0.8);
            border: 1px solid rgba(129, 140, 248, 0.2);
            border-radius: 16px;
            padding: 25px;
            margin: 20px 0;
            backdrop-filter: blur(10px);
        }
        .btn {
            padding: 10px 20px;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 600;
            background: linear-gradient(135deg, #f093fb, #f5576c);
            color: white;
            transition: all 0.2s;
        }
        .btn:hover { transform: translateY(-2px); opacity: 0.9; }
        .btn-success { background: linear-gradient(135deg, #11998e, #38ef7d); }
        .btn-danger { background: linear-gradient(135deg, #cb2d3e, #ef473a); }
        .btn-sm { padding: 6px 12px; font-size: 12px; }
        .btn-group { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
        input {
            padding: 12px 16px;
            border: 2px solid rgba(129, 140, 248, 0.3);
            border-radius: 8px;
            background: rgba(15, 12, 41, 0.8);
            color: #e2e8f0;
            font-size: 14px;
            width: 100%;
        }
        input:focus { outline: none; border-color: #f093fb; }
        .counter-display {
            font-size: 96px;
            font-weight: bold;
            text-align: center;
            padding: 30px;
            background: linear-gradient(135deg, #f093fb, #f5576c);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .todo-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px;
            background: rgba(15, 12, 41, 0.5);
            border-radius: 8px;
            margin: 10px 0;
        }
        .todo-item.done .todo-text { text-decoration: line-through; opacity: 0.5; }
        .todo-actions { display: flex; gap: 8px; }
        .input-row { display: flex; gap: 10px; margin: 15px 0; }
        .input-row input { flex: 1; }
        .stats { display: flex; gap: 20px; justify-content: center; margin: 15px 0; }
        .stat { text-align: center; }
        .stat-value { font-size: 24px; font-weight: bold; color: #f093fb; }
        .stat-label { font-size: 12px; color: #94a3b8; }
        .info {
            background: rgba(240, 147, 251, 0.1);
            border: 1px solid rgba(240, 147, 251, 0.3);
            border-radius: 8px;
            padding: 15px;
            margin-top: 20px;
            font-size: 13px;
        }
        .info code {
            background: rgba(15, 12, 41, 0.8);
            padding: 2px 6px;
            border-radius: 4px;
            color: #38ef7d;
        }
    </style>
</head>
<body>
    <div id="app">
        <div class="loading">Loading @script-db/dom...</div>
    </div>

    <!-- Load the library -->
    <script src="/dom.js"></script>

    <script>
    // ============================================================
    // Wait for library to load
    // ============================================================

    (async function() {
        // Get exports from window (browser build exposes to window)
        const {
            domNode,
            createState,
            computed,
            reactive,
            text,
            div, h1, h2, p, span, button, input, ul, li, br
        } = window;

        // ============================================================
        // CLIENT STATE (reactive)
        // ============================================================

        const counter = createState(0);
        const todos = createState([]);
        const user = createState({ name: 'Guest', theme: 'dark' });
        const newTodoText = createState('');
        const loading = createState(true);

        // Computed values
        const todoStats = computed([todos], (t) => ({
            total: t.length,
            done: t.filter(x => x.done).length,
            pending: t.filter(x => !x.done).length
        }));

        // ============================================================
        // API HELPERS
        // ============================================================

        async function api(method, url, data = null) {
            const opts = {
                method,
                headers: { 'Content-Type': 'application/json' }
            };
            if (data) opts.body = JSON.stringify(data);
            const res = await fetch(url, opts);
            return res.json();
        }

        // ============================================================
        // ACTIONS (update state + sync to server)
        // ============================================================

        async function incrementCounter(step = 1) {
            counter.value += step; // Optimistic update
            await api('POST', '/api/counter/increment', { step });
        }

        async function decrementCounter(step = 1) {
            counter.value -= step;
            await api('POST', '/api/counter/decrement', { step });
        }

        async function setCounter(value) {
            counter.value = value;
            await api('POST', '/api/counter/set', { value });
        }

        async function addTodo() {
            const text = newTodoText.value.trim();
            if (!text) return;

            const { todo } = await api('POST', '/api/todos', { text });
            todos.value = [...todos.value, todo];
            newTodoText.value = '';
        }

        async function toggleTodo(id) {
            todos.value = todos.value.map(t =>
                t.id === id ? { ...t, done: !t.done } : t
            );
            await api('POST', '/api/todos/' + id + '/toggle');
        }

        async function deleteTodo(id) {
            todos.value = todos.value.filter(t => t.id !== id);
            await api('DELETE', '/api/todos/' + id);
        }

        async function updateUser(data) {
            user.value = { ...user.value, ...data };
            await api('POST', '/api/user', data);
        }

        // Expose to window for onclick handlers
        window.incrementCounter = incrementCounter;
        window.decrementCounter = decrementCounter;
        window.setCounter = setCounter;
        window.addTodo = addTodo;
        window.toggleTodo = toggleTodo;
        window.deleteTodo = deleteTodo;
        window.updateUser = updateUser;

        // ============================================================
        // BUILD UI (using domNode.render)
        // ============================================================

        function App() {
            return div({ class: 'app' },
                h1('Client-Side render() Demo'),

                // Counter Card
                div({ class: 'card' },
                    h2('Counter'),
                    // Reactive counter display - auto updates!
                    reactive(counter, (value) =>
                        div({ class: 'counter-display' }, String(value))
                    ),
                    div({ class: 'btn-group' },
                        button({ class: 'btn', onclick: 'decrementCounter(10)' }, '-10'),
                        button({ class: 'btn', onclick: 'decrementCounter(1)' }, '-1'),
                        button({ class: 'btn', onclick: 'incrementCounter(1)' }, '+1'),
                        button({ class: 'btn', onclick: 'incrementCounter(10)' }, '+10')
                    ),
                    div({ class: 'input-row' },
                        input({
                            type: 'number',
                            id: 'counter-input',
                            placeholder: 'Set value...',
                            onkeypress: "if(event.key==='Enter') setCounter(parseInt(this.value)||0)"
                        }),
                        button({
                            class: 'btn',
                            onclick: "setCounter(parseInt(document.getElementById('counter-input').value)||0)"
                        }, 'Set')
                    ),
                    div({ class: 'info' },
                        'Uses ', { tagName: 'code', props: {}, children: ['reactive(counter, fn)'] },
                        ' - DOM updates automatically when ', { tagName: 'code', props: {}, children: ['counter.value'] }, ' changes!'
                    )
                ),

                // Todos Card
                div({ class: 'card' },
                    h2('Todo List'),
                    // Reactive stats
                    reactive(todoStats, (stats) =>
                        div({ class: 'stats' },
                            div({ class: 'stat' },
                                div({ class: 'stat-value' }, String(stats.total)),
                                div({ class: 'stat-label' }, 'Total')
                            ),
                            div({ class: 'stat' },
                                div({ class: 'stat-value' }, String(stats.done)),
                                div({ class: 'stat-label' }, 'Done')
                            ),
                            div({ class: 'stat' },
                                div({ class: 'stat-value' }, String(stats.pending)),
                                div({ class: 'stat-label' }, 'Pending')
                            )
                        )
                    ),
                    // Add todo input
                    div({ class: 'input-row' },
                        input({
                            type: 'text',
                            id: 'todo-input',
                            placeholder: 'What needs to be done?',
                            onkeypress: "if(event.key==='Enter') addTodo()"
                        }),
                        button({ class: 'btn btn-success', onclick: 'addTodo()' }, 'Add')
                    ),
                    // Reactive todo list
                    reactive(todos, (items) =>
                        div({ class: 'todo-list' },
                            items.length === 0
                                ? p({ style: { color: '#64748b', textAlign: 'center', padding: '20px' } }, 'No todos yet!')
                                : items.map(todo =>
                                    div({ class: 'todo-item' + (todo.done ? ' done' : '') },
                                        span({ class: 'todo-text' }, todo.text),
                                        div({ class: 'todo-actions' },
                                            button({
                                                class: 'btn btn-sm ' + (todo.done ? '' : 'btn-success'),
                                                onclick: 'toggleTodo(' + todo.id + ')'
                                            }, todo.done ? 'Undo' : 'Done'),
                                            button({
                                                class: 'btn btn-sm btn-danger',
                                                onclick: 'deleteTodo(' + todo.id + ')'
                                            }, 'Delete')
                                        )
                                    )
                                )
                        )
                    ),
                    div({ class: 'info' },
                        'Uses ', { tagName: 'code', props: {}, children: ['reactive(todos, fn)'] },
                        ' - List re-renders when ', { tagName: 'code', props: {}, children: ['todos.value'] }, ' changes!'
                    )
                ),

                // User Card
                div({ class: 'card' },
                    h2('User Profile'),
                    reactive(user, (u) =>
                        div(
                            p('Name: ', { tagName: 'strong', props: {}, children: [u.name] }),
                            p('Theme: ', { tagName: 'strong', props: {}, children: [u.theme] })
                        )
                    ),
                    div({ class: 'input-row' },
                        input({
                            type: 'text',
                            id: 'user-name',
                            placeholder: 'Your name...',
                            onkeypress: "if(event.key==='Enter') updateUser({name:this.value})"
                        }),
                        button({
                            class: 'btn',
                            onclick: "updateUser({name:document.getElementById('user-name').value})"
                        }, 'Update Name')
                    ),
                    div({ class: 'info' },
                        'Uses ', { tagName: 'code', props: {}, children: ['reactive(user, fn)'] },
                        ' for automatic UI updates'
                    )
                ),

                // How it works
                div({ class: 'card' },
                    h2('How It Works'),
                    div({ class: 'info' },
                        p('1. Server sends HTML shell (no SSR)'),
                        br(),
                        p('2. Client loads ', { tagName: 'code', props: {}, children: ['@script-db/dom'] }, ' library'),
                        br(),
                        p('3. ', { tagName: 'code', props: {}, children: ['domNode.render("#app", vnode)'] }, ' renders to real DOM'),
                        br(),
                        p('4. ', { tagName: 'code', props: {}, children: ['reactive(state, fn)'] }, ' auto-updates when state changes'),
                        br(),
                        p('5. No page reload needed!')
                    )
                )
            );
        }

        // ============================================================
        // LOAD INITIAL STATE & RENDER
        // ============================================================

        // Load state from server
        const initialState = await api('GET', '/api/state');
        counter.value = initialState.counter;
        todos.value = initialState.todos;
        user.value = initialState.user;
        loading.value = false;

        // Clear loading and render app
        const appEl = document.getElementById('app');
        appEl.innerHTML = '';

        // Use domNode.render() to render to actual DOM!
        domNode.render(appEl, App());

        // Update input value after render
        document.getElementById('user-name').value = user.value.name;

        console.log('App rendered with domNode.render()!');
        console.log('State:', { counter: counter.value, todos: todos.value, user: user.value });

    })();
    </script>
</body>
</html>
`;

app.get('/', (req, res) => {
    res.type('html').send(HTML);
});

// ============================================================
// START
// ============================================================

app.listen(PORT, () => {
    console.log('\n' + '='.repeat(50));
    console.log('  Client-Side render() Demo');
    console.log('='.repeat(50));
    console.log(`\n  http://localhost:${PORT}\n`);
    console.log('  - Uses domNode.render() on client');
    console.log('  - reactive() for auto DOM updates');
    console.log('  - No SSR (renderToString)');
    console.log('\n  Press Ctrl+C to stop\n');
});
