// ============================================================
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
