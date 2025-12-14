/**
 * Simple Dev Server (Vite-like)
 *
 * A lightweight development server using Node.js HTTP
 * Features:
 * - Static file serving
 * - Auto-reload on file changes
 * - SPA routing support
 * - Serves @script-db/dom library
 *
 * Run: node 12-dev-server.js
 * Open: http://localhost:3007
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = 3007;
const PUBLIC_DIR = path.join(__dirname, 'public');

// ============================================================
// MIME Types
// ============================================================

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.eot': 'application/vnd.ms-fontobject'
};

// ============================================================
// Live Reload Script (injected into HTML)
// ============================================================

const LIVE_RELOAD_SCRIPT = `
<script>
(function() {
    const ws = new WebSocket('ws://' + location.host + '/__reload');
    ws.onmessage = function(e) {
        if (e.data === 'reload') {
            console.log('[dev-server] Reloading...');
            location.reload();
        }
    };
    ws.onclose = function() {
        console.log('[dev-server] Connection lost. Reconnecting...');
        setTimeout(() => location.reload(), 1000);
    };
    console.log('[dev-server] Live reload enabled');
})();
</script>
`;

// ============================================================
// Create public directory with example files
// ============================================================

function setupPublicDir() {
    if (!fs.existsSync(PUBLIC_DIR)) {
        fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    }

    // Create index.html
    const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dev Server Demo</title>
    <link rel="stylesheet" href="/styles.css">
</head>
<body>
    <div id="app"></div>
    <script src="/@script-db/dom"></script>
    <script src="/app.js"></script>
</body>
</html>
`;

    // Create styles.css
    const stylesCss = `* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    color: #e2e8f0;
    min-height: 100vh;
}

.app {
    max-width: 800px;
    margin: 0 auto;
    padding: 40px 20px;
}

h1 {
    font-size: 2.5rem;
    margin-bottom: 30px;
    background: linear-gradient(135deg, #00d9ff, #00ff88);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
}

.card {
    background: rgba(30, 41, 59, 0.8);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    padding: 25px;
    margin: 20px 0;
}

.card h2 {
    color: #00d9ff;
    margin-bottom: 15px;
}

.counter-display {
    font-size: 72px;
    font-weight: bold;
    text-align: center;
    padding: 30px;
    background: linear-gradient(135deg, #00d9ff, #00ff88);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
}

.btn-group {
    display: flex;
    gap: 10px;
    justify-content: center;
    flex-wrap: wrap;
}

.btn {
    padding: 12px 24px;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-size: 16px;
    font-weight: 600;
    background: linear-gradient(135deg, #00d9ff, #00ff88);
    color: #1a1a2e;
    transition: all 0.2s;
}

.btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(0, 217, 255, 0.3);
}

.btn-danger {
    background: linear-gradient(135deg, #ef4444, #dc2626);
    color: white;
}

.todo-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px;
    background: rgba(15, 23, 42, 0.5);
    border-radius: 8px;
    margin: 10px 0;
}

.todo-item.done .todo-text {
    text-decoration: line-through;
    opacity: 0.5;
}

input {
    padding: 12px 16px;
    border: 2px solid rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    background: rgba(15, 23, 42, 0.8);
    color: #e2e8f0;
    font-size: 16px;
    width: 100%;
    margin-bottom: 10px;
}

input:focus {
    outline: none;
    border-color: #00d9ff;
}

.nav {
    display: flex;
    gap: 15px;
    margin-bottom: 30px;
    padding: 15px;
    background: rgba(30, 41, 59, 0.5);
    border-radius: 8px;
}

.nav a {
    color: #94a3b8;
    text-decoration: none;
    padding: 8px 16px;
    border-radius: 6px;
    transition: all 0.2s;
}

.nav a:hover,
.nav a.active {
    background: rgba(0, 217, 255, 0.2);
    color: #00d9ff;
}

.info {
    background: rgba(0, 217, 255, 0.1);
    border: 1px solid rgba(0, 217, 255, 0.3);
    border-radius: 8px;
    padding: 15px;
    margin-top: 20px;
    font-size: 14px;
}

.info code {
    background: rgba(0, 0, 0, 0.3);
    padding: 2px 6px;
    border-radius: 4px;
    color: #00ff88;
}
`;

    // Create app.js
    const appJs = `// ============================================================
// App using @script-db/dom with Router
// ============================================================

const {
    domNode,
    createState,
    createRouter,
    reactive,
    div, h1, h2, h3, p, span, a, button, input, br, nav
} = window;

// ============================================================
// State
// ============================================================

const counter = createState(0);
const todos = createState([
    { id: 1, text: 'Learn @script-db/dom', done: true },
    { id: 2, text: 'Build awesome apps', done: false }
]);
const newTodo = createState('');

// ============================================================
// Components
// ============================================================

function HomePage() {
    return div({ class: 'page' },
        h1('Welcome!'),
        div({ class: 'card' },
            h2('Dev Server Demo'),
            p('This page is served by a simple Node.js HTTP server.'),
            p('Edit files in the public/ folder and see live reload!'),
            div({ class: 'info' },
                p('Try editing:'),
                p({ style: { marginTop: '10px' } },
                    '• ', { tagName: 'code', props: {}, children: ['public/styles.css'] }, ' - Change styles'),
                p('• ', { tagName: 'code', props: {}, children: ['public/app.js'] }, ' - Change logic')
            )
        )
    );
}

function CounterPage() {
    return div({ class: 'page' },
        h1('Counter'),
        div({ class: 'card' },
            reactive(counter, (value) =>
                div({ class: 'counter-display' }, String(value))
            ),
            div({ class: 'btn-group' },
                button({ class: 'btn', onclick: () => counter.value -= 10 }, '-10'),
                button({ class: 'btn', onclick: () => counter.value-- }, '-1'),
                button({ class: 'btn', onclick: () => counter.value++ }, '+1'),
                button({ class: 'btn', onclick: () => counter.value += 10 }, '+10')
            ),
            br(),
            div({ class: 'btn-group' },
                button({ class: 'btn btn-danger', onclick: () => counter.value = 0 }, 'Reset')
            )
        )
    );
}

function TodosPage() {
    function addTodo() {
        const text = newTodo.value.trim();
        if (text) {
            const id = Math.max(0, ...todos.value.map(t => t.id)) + 1;
            todos.value = [...todos.value, { id, text, done: false }];
            newTodo.value = '';
        }
    }

    function toggleTodo(id) {
        todos.value = todos.value.map(t =>
            t.id === id ? { ...t, done: !t.done } : t
        );
    }

    function deleteTodo(id) {
        todos.value = todos.value.filter(t => t.id !== id);
    }

    return div({ class: 'page' },
        h1('Todos'),
        div({ class: 'card' },
            input({
                type: 'text',
                placeholder: 'What needs to be done?',
                value: newTodo.value,
                oninput: (e) => newTodo.value = e.target.value,
                onkeypress: (e) => e.key === 'Enter' && addTodo()
            }),
            button({ class: 'btn', onclick: addTodo, style: { width: '100%' } }, 'Add Todo'),
            br(),
            reactive(todos, (items) =>
                div(
                    items.length === 0
                        ? p({ style: { color: '#64748b', textAlign: 'center', padding: '20px' } }, 'No todos yet!')
                        : items.map(todo =>
                            div({ class: 'todo-item' + (todo.done ? ' done' : '') },
                                span({
                                    class: 'todo-text',
                                    onclick: () => toggleTodo(todo.id),
                                    style: { cursor: 'pointer', flex: 1 }
                                }, todo.text),
                                button({
                                    class: 'btn btn-danger',
                                    style: { padding: '6px 12px', fontSize: '12px' },
                                    onclick: () => deleteTodo(todo.id)
                                }, 'Delete')
                            )
                        )
                )
            )
        )
    );
}

function AboutPage() {
    return div({ class: 'page' },
        h1('About'),
        div({ class: 'card' },
            h2('Dev Server Features'),
            p('• Static file serving'),
            p('• Live reload on file changes'),
            p('• SPA routing support'),
            p('• Serves @script-db/dom library'),
            br(),
            h2('How It Works'),
            p('1. Node.js HTTP server serves files from public/'),
            p('2. WebSocket connection for live reload'),
            p('3. File watcher triggers reload on changes'),
            p('4. Client-side router handles navigation')
        )
    );
}

// ============================================================
// Router
// ============================================================

const routes = [
    { path: '/', component: HomePage },
    { path: '/counter', component: CounterPage },
    { path: '/todos', component: TodosPage },
    { path: '/about', component: AboutPage }
];

const router = createRouter({
    mode: 'history',
    routes
});

// ============================================================
// App Layout
// ============================================================

function NavLink(to, label) {
    const isActive = router.currentRoute.value.path === to;
    return a({
        href: to,
        class: isActive ? 'active' : '',
        onclick: (e) => {
            e.preventDefault();
            router.push(to);
        }
    }, label);
}

function App() {
    const route = routes.find(r => r.path === router.currentRoute.value.path);
    const page = route ? route.component() : div('404 - Not Found');

    return div({ class: 'app' },
        nav({ class: 'nav' },
            NavLink('/', 'Home'),
            NavLink('/counter', 'Counter'),
            NavLink('/todos', 'Todos'),
            NavLink('/about', 'About')
        ),
        page
    );
}

function render() {
    const appEl = document.getElementById('app');
    appEl.innerHTML = '';
    domNode.render(appEl, App());
}

// Subscribe to route changes
router.currentRoute.subscribe(render);

// Initial render
render();

console.log('[app] Loaded! Try: counter.value = 100');
window.counter = counter;
window.todos = todos;
window.router = router;
`;

    // Write files if they don't exist
    const files = {
        'index.html': indexHtml,
        'styles.css': stylesCss,
        'app.js': appJs
    };

    for (const [name, content] of Object.entries(files)) {
        const filePath = path.join(PUBLIC_DIR, name);
        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, content);
            console.log(`  Created: public/${name}`);
        }
    }
}

// ============================================================
// WebSocket for Live Reload
// ============================================================

const clients = new Set();

function broadcast(message) {
    clients.forEach(client => {
        if (client.readyState === 1) {
            client.send(message);
        }
    });
}

function handleWebSocket(req, socket, head) {
    // Simple WebSocket handshake
    const key = req.headers['sec-websocket-key'];
    const acceptKey = require('crypto')
        .createHash('sha1')
        .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
        .digest('base64');

    socket.write(
        'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        'Sec-WebSocket-Accept: ' + acceptKey + '\r\n\r\n'
    );

    clients.add(socket);
    console.log(`  [ws] Client connected (${clients.size} total)`);

    socket.on('close', () => {
        clients.delete(socket);
        console.log(`  [ws] Client disconnected (${clients.size} total)`);
    });

    socket.on('error', () => {
        clients.delete(socket);
    });
}

function sendWsMessage(socket, message) {
    const payload = Buffer.from(message);
    const frame = Buffer.alloc(2 + payload.length);
    frame[0] = 0x81; // text frame
    frame[1] = payload.length;
    payload.copy(frame, 2);
    socket.write(frame);
}

// ============================================================
// File Watcher
// ============================================================

function watchFiles() {
    let debounceTimer = null;

    fs.watch(PUBLIC_DIR, { recursive: true }, (eventType, filename) => {
        if (debounceTimer) clearTimeout(debounceTimer);

        debounceTimer = setTimeout(() => {
            console.log(`  [watch] ${filename} changed`);

            // Send reload message to all clients
            clients.forEach(socket => {
                try {
                    sendWsMessage(socket, 'reload');
                } catch (e) {
                    clients.delete(socket);
                }
            });
        }, 100);
    });

    console.log(`  [watch] Watching public/ for changes`);
}

// ============================================================
// HTTP Server
// ============================================================

const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    let pathname = url.pathname;

    // Log request
    console.log(`  ${req.method} ${pathname}`);

    // Serve @script-db/dom library
    if (pathname === '/@script-db/dom' || pathname === '/@script-db/dom.js') {
        const libPath = path.join(__dirname, '../dist/index.global.js');
        if (fs.existsSync(libPath)) {
            res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
            res.end(fs.readFileSync(libPath));
            return;
        } else {
            res.writeHead(404);
            res.end('// Library not found. Run: npm run build');
            return;
        }
    }

    // Determine file path
    let filePath = path.join(PUBLIC_DIR, pathname);

    // Handle directory (serve index.html)
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
    }

    // Check if file exists
    if (!fs.existsSync(filePath)) {
        // SPA fallback - serve index.html for all routes
        filePath = path.join(PUBLIC_DIR, 'index.html');
    }

    // Get file extension and MIME type
    const ext = path.extname(filePath).toLowerCase();
    const mimeType = MIME_TYPES[ext] || 'application/octet-stream';

    // Read and serve file
    try {
        let content = fs.readFileSync(filePath);

        // Inject live reload script into HTML
        if (ext === '.html') {
            content = content.toString().replace('</body>', LIVE_RELOAD_SCRIPT + '</body>');
        }

        res.writeHead(200, {
            'Content-Type': mimeType,
            'Cache-Control': 'no-cache'
        });
        res.end(content);
    } catch (err) {
        res.writeHead(500);
        res.end('Internal Server Error');
    }
});

// Handle WebSocket upgrade
server.on('upgrade', (req, socket, head) => {
    if (req.url === '/__reload') {
        handleWebSocket(req, socket, head);
    } else {
        socket.destroy();
    }
});

// ============================================================
// Start Server
// ============================================================

console.log('\n' + '='.repeat(50));
console.log('  Dev Server (Vite-like)');
console.log('='.repeat(50) + '\n');

setupPublicDir();

server.listen(PORT, () => {
    console.log(`\n  Server: http://localhost:${PORT}\n`);
    console.log('  Features:');
    console.log('  • Static file serving from public/');
    console.log('  • Live reload on file changes');
    console.log('  • SPA routing (history mode)');
    console.log('  • @script-db/dom library at /@script-db/dom');
    console.log('\n  Press Ctrl+C to stop\n');

    watchFiles();
});
