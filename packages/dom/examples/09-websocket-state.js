/**
 * WebSocket State Updates (No Fetch API)
 *
 * Real-time state synchronization using WebSocket.
 * State updates are pushed from server to all connected clients instantly.
 *
 * Install: npm install express ws
 * Run: node 09-websocket-state.js
 * Open: http://localhost:3004 (try multiple tabs!)
 */

const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');

// Mock browser globals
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
    div, h1, h2, h3, p, span, button, input, br, code
} = require('../dist/index.js');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
const PORT = 3004;

// ============================================================
// SERVER STATE
// ============================================================

const state = {
    counter: createState(0),
    messages: createState([]),
    users: createState([]),
    typing: createState([])
};

let nextUserId = 1;

// ============================================================
// WEBSOCKET HANDLING
// ============================================================

// Broadcast to all clients
function broadcast(type, data) {
    const message = JSON.stringify({ type, data, timestamp: Date.now() });
    wss.clients.forEach(client => {
        if (client.readyState === 1) { // WebSocket.OPEN
            client.send(message);
        }
    });
}

// Broadcast state to all clients
function broadcastState() {
    broadcast('state', {
        counter: state.counter.value,
        messages: state.messages.value,
        users: state.users.value,
        typing: state.typing.value
    });
}

wss.on('connection', (ws) => {
    // Assign user ID
    const userId = nextUserId++;
    const userName = `User${userId}`;

    // Add user to list
    state.users.value = [...state.users.value, { id: userId, name: userName, joinedAt: Date.now() }];

    console.log(`[+] ${userName} connected (${state.users.value.length} online)`);

    // Send initial state to new client
    ws.send(JSON.stringify({
        type: 'init',
        data: {
            userId,
            userName,
            counter: state.counter.value,
            messages: state.messages.value,
            users: state.users.value
        }
    }));

    // Notify others
    broadcast('user-joined', { userId, userName, users: state.users.value });

    // Handle messages from client
    ws.on('message', (raw) => {
        try {
            const { type, data } = JSON.parse(raw);
            console.log(`[${userName}] ${type}:`, data);

            switch (type) {
                case 'counter-increment':
                    state.counter.value += data.step || 1;
                    broadcast('counter-update', { value: state.counter.value, by: userName });
                    break;

                case 'counter-decrement':
                    state.counter.value -= data.step || 1;
                    broadcast('counter-update', { value: state.counter.value, by: userName });
                    break;

                case 'counter-set':
                    state.counter.value = data.value || 0;
                    broadcast('counter-update', { value: state.counter.value, by: userName });
                    break;

                case 'counter-reset':
                    state.counter.value = 0;
                    broadcast('counter-update', { value: 0, by: userName });
                    break;

                case 'chat-message':
                    const msg = {
                        id: Date.now(),
                        userId,
                        userName,
                        text: data.text,
                        time: new Date().toLocaleTimeString()
                    };
                    state.messages.value = [...state.messages.value.slice(-49), msg]; // Keep last 50
                    broadcast('chat-message', msg);
                    break;

                case 'typing-start':
                    if (!state.typing.value.includes(userName)) {
                        state.typing.value = [...state.typing.value, userName];
                        broadcast('typing-update', { typing: state.typing.value });
                    }
                    break;

                case 'typing-stop':
                    state.typing.value = state.typing.value.filter(n => n !== userName);
                    broadcast('typing-update', { typing: state.typing.value });
                    break;

                case 'rename':
                    const oldName = userName;
                    state.users.value = state.users.value.map(u =>
                        u.id === userId ? { ...u, name: data.name } : u
                    );
                    broadcast('user-renamed', { userId, oldName, newName: data.name, users: state.users.value });
                    break;
            }
        } catch (e) {
            console.error('Message error:', e);
        }
    });

    // Handle disconnect
    ws.on('close', () => {
        state.users.value = state.users.value.filter(u => u.id !== userId);
        state.typing.value = state.typing.value.filter(n => n !== userName);
        console.log(`[-] ${userName} disconnected (${state.users.value.length} online)`);
        broadcast('user-left', { userId, userName, users: state.users.value });
    });
});

// ============================================================
// CLIENT SCRIPT
// ============================================================

const clientScript = `
let ws;
let myUserId;
let myUserName;
let typingTimeout;

const $ = id => document.getElementById(id);

// ============================================================
// WEBSOCKET CONNECTION
// ============================================================

function connect() {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(protocol + '//' + location.host);

    ws.onopen = () => {
        console.log('WebSocket connected');
        $('status').className = 'status online';
        $('status').textContent = 'Connected';
    };

    ws.onclose = () => {
        console.log('WebSocket disconnected');
        $('status').className = 'status offline';
        $('status').textContent = 'Disconnected';
        // Reconnect after 2 seconds
        setTimeout(connect, 2000);
    };

    ws.onerror = (err) => {
        console.error('WebSocket error:', err);
    };

    ws.onmessage = (event) => {
        const { type, data, timestamp } = JSON.parse(event.data);
        handleMessage(type, data);
    };
}

// ============================================================
// MESSAGE HANDLERS
// ============================================================

function handleMessage(type, data) {
    console.log('Received:', type, data);

    switch (type) {
        case 'init':
            myUserId = data.userId;
            myUserName = data.userName;
            $('counter-value').textContent = data.counter;
            $('my-name').textContent = myUserName;
            $('name-input').value = myUserName;
            renderMessages(data.messages);
            renderUsers(data.users);
            break;

        case 'counter-update':
            $('counter-value').textContent = data.value;
            $('counter-value').classList.add('pulse');
            setTimeout(() => $('counter-value').classList.remove('pulse'), 300);
            showToast(data.by + ' changed counter to ' + data.value);
            break;

        case 'chat-message':
            appendMessage(data);
            break;

        case 'user-joined':
            renderUsers(data.users);
            showToast(data.userName + ' joined', 'info');
            break;

        case 'user-left':
            renderUsers(data.users);
            showToast(data.userName + ' left', 'warning');
            break;

        case 'user-renamed':
            if (data.userId === myUserId) myUserName = data.newName;
            renderUsers(data.users);
            showToast(data.oldName + ' renamed to ' + data.newName, 'info');
            break;

        case 'typing-update':
            renderTyping(data.typing);
            break;
    }
}

// ============================================================
// SEND MESSAGES (No Fetch!)
// ============================================================

function send(type, data = {}) {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type, data }));
    }
}

// Counter actions
function counterIncrement(step = 1) {
    send('counter-increment', { step });
}

function counterDecrement(step = 1) {
    send('counter-decrement', { step });
}

function counterSet() {
    const value = parseInt($('counter-input').value) || 0;
    send('counter-set', { value });
}

function counterReset() {
    send('counter-reset');
}

// Chat actions
function sendMessage() {
    const input = $('chat-input');
    const text = input.value.trim();
    if (text) {
        send('chat-message', { text });
        input.value = '';
        send('typing-stop');
    }
}

function onTyping() {
    send('typing-start');
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => send('typing-stop'), 1000);
}

// Rename
function rename() {
    const name = $('name-input').value.trim();
    if (name && name !== myUserName) {
        send('rename', { name });
    }
}

// ============================================================
// RENDER FUNCTIONS
// ============================================================

function renderMessages(messages) {
    const container = $('messages');
    container.innerHTML = messages.map(m => formatMessage(m)).join('');
    container.scrollTop = container.scrollHeight;
}

function appendMessage(msg) {
    const container = $('messages');
    container.innerHTML += formatMessage(msg);
    container.scrollTop = container.scrollHeight;
}

function formatMessage(m) {
    const isMe = m.userId === myUserId;
    return '<div class="message ' + (isMe ? 'me' : '') + '">' +
        '<span class="msg-user">' + escapeHtml(m.userName) + '</span>' +
        '<span class="msg-text">' + escapeHtml(m.text) + '</span>' +
        '<span class="msg-time">' + m.time + '</span>' +
    '</div>';
}

function renderUsers(users) {
    $('users').innerHTML = users.map(u =>
        '<div class="user ' + (u.id === myUserId ? 'me' : '') + '">' +
            '<span class="user-avatar">' + u.name.charAt(0).toUpperCase() + '</span>' +
            '<span>' + escapeHtml(u.name) + (u.id === myUserId ? ' (you)' : '') + '</span>' +
        '</div>'
    ).join('');
    $('user-count').textContent = users.length;
}

function renderTyping(typing) {
    const others = typing.filter(n => n !== myUserName);
    if (others.length === 0) {
        $('typing').textContent = '';
    } else if (others.length === 1) {
        $('typing').textContent = others[0] + ' is typing...';
    } else {
        $('typing').textContent = others.length + ' people are typing...';
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================================
// TOAST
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
// EVENT LISTENERS
// ============================================================

document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        if (e.target.id === 'chat-input') sendMessage();
        if (e.target.id === 'counter-input') counterSet();
        if (e.target.id === 'name-input') rename();
    }
});

// Start connection
connect();
`;

// ============================================================
// CSS
// ============================================================

const CSS = `
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    color: #e2e8f0;
    min-height: 100vh;
    padding: 20px;
}
.container { max-width: 900px; margin: 0 auto; }
h1 {
    text-align: center;
    margin-bottom: 10px;
    background: linear-gradient(135deg, #00d9ff, #00ff88);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
}
.subtitle { text-align: center; color: #64748b; margin-bottom: 20px; }
h2 { color: #00d9ff; margin-bottom: 15px; font-size: 1.2rem; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
@media (max-width: 768px) { .grid { grid-template-columns: 1fr; } }
.card {
    background: rgba(30, 41, 59, 0.8);
    border: 1px solid rgba(100, 116, 139, 0.2);
    border-radius: 16px;
    padding: 20px;
    backdrop-filter: blur(10px);
}
.btn {
    padding: 10px 20px;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    transition: all 0.2s;
    background: linear-gradient(135deg, #00d9ff, #00ff88);
    color: #1a1a2e;
}
.btn:hover { transform: translateY(-2px); box-shadow: 0 4px 15px rgba(0,217,255,0.3); }
.btn-danger { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; }
.btn-sm { padding: 6px 12px; font-size: 12px; }
.btn-group { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
input {
    padding: 10px 14px;
    border: 2px solid #334155;
    border-radius: 8px;
    background: rgba(15, 23, 42, 0.8);
    color: #e2e8f0;
    font-size: 14px;
    width: 100%;
}
input:focus { outline: none; border-color: #00d9ff; }

/* Status */
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.status {
    padding: 6px 14px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
}
.status.online { background: #10b981; color: white; }
.status.offline { background: #ef4444; color: white; }

/* Counter */
.counter-value {
    font-size: 80px;
    font-weight: bold;
    text-align: center;
    padding: 30px;
    background: linear-gradient(135deg, #00d9ff, #00ff88);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    transition: transform 0.3s;
}
.counter-value.pulse { animation: pulse 0.3s ease; }
@keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.1); }
}
.counter-controls { display: flex; gap: 10px; justify-content: center; margin: 15px 0; }
.counter-set { display: flex; gap: 10px; margin-top: 15px; }
.counter-set input { flex: 1; text-align: center; }

/* Chat */
.messages {
    height: 250px;
    overflow-y: auto;
    background: rgba(15, 23, 42, 0.5);
    border-radius: 8px;
    padding: 10px;
    margin-bottom: 10px;
}
.message {
    padding: 8px 12px;
    margin: 5px 0;
    background: rgba(51, 65, 85, 0.5);
    border-radius: 8px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: baseline;
}
.message.me { background: rgba(0, 217, 255, 0.2); }
.msg-user { font-weight: 600; color: #00d9ff; }
.msg-text { flex: 1; }
.msg-time { font-size: 11px; color: #64748b; }
.chat-input-row { display: flex; gap: 10px; }
.chat-input-row input { flex: 1; }
#typing { height: 20px; font-size: 12px; color: #64748b; font-style: italic; }

/* Users */
.user-header { display: flex; justify-content: space-between; align-items: center; }
.user-count { background: #00d9ff; color: #1a1a2e; padding: 2px 8px; border-radius: 10px; font-size: 12px; }
.users { margin: 15px 0; }
.user {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px;
    border-radius: 8px;
    margin: 5px 0;
    background: rgba(51, 65, 85, 0.3);
}
.user.me { background: rgba(0, 217, 255, 0.2); }
.user-avatar {
    width: 32px;
    height: 32px;
    background: linear-gradient(135deg, #00d9ff, #00ff88);
    color: #1a1a2e;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
}
.my-profile { display: flex; gap: 10px; margin-top: 15px; }
.my-profile input { flex: 1; }

/* Info */
.info {
    background: rgba(0, 217, 255, 0.1);
    border: 1px solid rgba(0, 217, 255, 0.3);
    border-radius: 8px;
    padding: 12px;
    margin-top: 15px;
    font-size: 13px;
    color: #94a3b8;
}
.info code {
    background: rgba(15, 23, 42, 0.8);
    padding: 2px 6px;
    border-radius: 4px;
    color: #00ff88;
}

/* Toast */
.toast {
    position: fixed;
    bottom: 20px;
    right: 20px;
    padding: 12px 20px;
    background: linear-gradient(135deg, #00d9ff, #00ff88);
    color: #1a1a2e;
    border-radius: 8px;
    font-weight: 600;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    transform: translateX(120%);
    transition: transform 0.3s ease;
    z-index: 1000;
}
.toast.show { transform: translateX(0); }
.toast-warning { background: linear-gradient(135deg, #f59e0b, #d97706); }
.toast-info { background: linear-gradient(135deg, #3b82f6, #2563eb); color: white; }
`;

// ============================================================
// PAGE
// ============================================================

function renderPage() {
    return renderToString(
        html(
            head(
                meta({ charset: 'utf-8' }),
                meta({ name: 'viewport', content: 'width=device-width, initial-scale=1' }),
                title('WebSocket State Updates'),
                style(CSS)
            ),
            body(
                div({ class: 'container' },
                    h1('WebSocket Real-time State'),
                    p({ class: 'subtitle' }, 'No fetch API - Pure WebSocket communication'),

                    div({ class: 'header' },
                        span({ id: 'my-name' }, 'Connecting...'),
                        span({ class: 'status offline', id: 'status' }, 'Connecting...')
                    ),

                    div({ class: 'grid' },
                        // Counter
                        div({ class: 'card' },
                            h2('Shared Counter'),
                            div({ class: 'counter-value', id: 'counter-value' }, '0'),
                            div({ class: 'counter-controls' },
                                button({ class: 'btn', onclick: 'counterDecrement(10)' }, '-10'),
                                button({ class: 'btn', onclick: 'counterDecrement(1)' }, '-1'),
                                button({ class: 'btn', onclick: 'counterIncrement(1)' }, '+1'),
                                button({ class: 'btn', onclick: 'counterIncrement(10)' }, '+10')
                            ),
                            div({ class: 'counter-set' },
                                input({ type: 'number', id: 'counter-input', placeholder: 'Set value' }),
                                button({ class: 'btn', onclick: 'counterSet()' }, 'Set'),
                                button({ class: 'btn btn-danger', onclick: 'counterReset()' }, 'Reset')
                            ),
                            div({ class: 'info' },
                                'Uses ', code('ws.send()'), ' instead of ', code('fetch()'), '. ',
                                'All connected clients update instantly!'
                            )
                        ),

                        // Users
                        div({ class: 'card' },
                            div({ class: 'user-header' },
                                h2('Online Users'),
                                span({ class: 'user-count', id: 'user-count' }, '0')
                            ),
                            div({ class: 'users', id: 'users' }),
                            div({ class: 'my-profile' },
                                input({ type: 'text', id: 'name-input', placeholder: 'Your name' }),
                                button({ class: 'btn', onclick: 'rename()' }, 'Rename')
                            ),
                            div({ class: 'info' },
                                'Open multiple tabs to see real-time sync!'
                            )
                        )
                    ),

                    // Chat
                    div({ class: 'card', style: { marginTop: '20px' } },
                        h2('Live Chat'),
                        div({ class: 'messages', id: 'messages' }),
                        div({ id: 'typing' }),
                        div({ class: 'chat-input-row' },
                            input({
                                type: 'text',
                                id: 'chat-input',
                                placeholder: 'Type a message...',
                                oninput: 'onTyping()'
                            }),
                            button({ class: 'btn', onclick: 'sendMessage()' }, 'Send')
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

app.get('/', (req, res) => {
    res.type('html').send('<!DOCTYPE html>\n' + renderPage());
});

// ============================================================
// START
// ============================================================

server.listen(PORT, () => {
    console.log('\n' + '='.repeat(50));
    console.log('  WebSocket Real-time State Demo');
    console.log('='.repeat(50));
    console.log(`\n  http://localhost:${PORT}\n`);
    console.log('  - Open multiple browser tabs');
    console.log('  - State syncs in real-time');
    console.log('  - No fetch API used!');
    console.log('\n  Press Ctrl+C to stop\n');
});
