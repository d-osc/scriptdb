/**
 * Client-Side Router SPA Example
 *
 * Dynamic routing without page reload using createRouter()
 *
 * Install: npm install express
 * Run: node 11-router-spa.js
 * Open: http://localhost:3006
 */

const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3006;

app.use(express.json());

// ============================================================
// API ENDPOINTS (for demo)
// ============================================================

const users = [
    { id: 1, name: 'Alice', email: 'alice@example.com', role: 'admin' },
    { id: 2, name: 'Bob', email: 'bob@example.com', role: 'user' },
    { id: 3, name: 'Charlie', email: 'charlie@example.com', role: 'user' }
];

const posts = [
    { id: 1, title: 'Getting Started with @script-db/dom', author: 'Alice', content: 'Learn how to build reactive UIs...' },
    { id: 2, title: 'Client-Side Routing Made Easy', author: 'Bob', content: 'No page reloads needed...' },
    { id: 3, title: 'State Management Tips', author: 'Charlie', content: 'Best practices for managing state...' }
];

app.get('/api/users', (req, res) => res.json(users));
app.get('/api/users/:id', (req, res) => {
    const user = users.find(u => u.id === parseInt(req.params.id));
    res.json(user || { error: 'User not found' });
});
app.get('/api/posts', (req, res) => res.json(posts));
app.get('/api/posts/:id', (req, res) => {
    const post = posts.find(p => p.id === parseInt(req.params.id));
    res.json(post || { error: 'Post not found' });
});

// ============================================================
// Serve library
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
// SPA HTML
// ============================================================

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Router SPA Demo</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: #0a0a0f;
            color: #e2e8f0;
            min-height: 100vh;
        }
        .app-container { display: flex; min-height: 100vh; }

        /* Sidebar */
        .sidebar {
            width: 250px;
            background: linear-gradient(180deg, #1a1a2e 0%, #16213e 100%);
            padding: 20px;
            border-right: 1px solid rgba(255,255,255,0.1);
        }
        .logo {
            font-size: 1.5rem;
            font-weight: bold;
            margin-bottom: 30px;
            background: linear-gradient(135deg, #00d9ff, #00ff88);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .nav-link {
            display: block;
            padding: 12px 16px;
            color: #94a3b8;
            text-decoration: none;
            border-radius: 8px;
            margin: 5px 0;
            transition: all 0.2s;
        }
        .nav-link:hover { background: rgba(255,255,255,0.1); color: #fff; }
        .nav-link.active { background: linear-gradient(135deg, #00d9ff33, #00ff8833); color: #00d9ff; }

        /* Main content */
        .main-content { flex: 1; padding: 30px; overflow-y: auto; }
        .page-title {
            font-size: 2rem;
            margin-bottom: 20px;
            background: linear-gradient(135deg, #00d9ff, #00ff88);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .card {
            background: rgba(30, 41, 59, 0.5);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 12px;
            padding: 20px;
            margin: 15px 0;
        }
        .card h3 { color: #00d9ff; margin-bottom: 10px; }
        .btn {
            display: inline-block;
            padding: 10px 20px;
            background: linear-gradient(135deg, #00d9ff, #00ff88);
            color: #0a0a0f;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            cursor: pointer;
            border: none;
            transition: all 0.2s;
        }
        .btn:hover { transform: translateY(-2px); opacity: 0.9; }
        .btn-sm { padding: 6px 12px; font-size: 12px; }
        .btn-outline {
            background: transparent;
            border: 2px solid #00d9ff;
            color: #00d9ff;
        }

        /* Lists */
        .list-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px;
            background: rgba(15, 23, 42, 0.5);
            border-radius: 8px;
            margin: 10px 0;
            transition: all 0.2s;
        }
        .list-item:hover { background: rgba(15, 23, 42, 0.8); }

        /* User avatar */
        .avatar {
            width: 40px;
            height: 40px;
            background: linear-gradient(135deg, #00d9ff, #00ff88);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            color: #0a0a0f;
            margin-right: 15px;
        }
        .user-info { display: flex; align-items: center; }

        /* Breadcrumb */
        .breadcrumb {
            display: flex;
            gap: 10px;
            margin-bottom: 20px;
            font-size: 14px;
            color: #64748b;
        }
        .breadcrumb a { color: #00d9ff; text-decoration: none; }
        .breadcrumb a:hover { text-decoration: underline; }

        /* Grid */
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }

        /* Route info */
        .route-info {
            background: rgba(0, 217, 255, 0.1);
            border: 1px solid rgba(0, 217, 255, 0.3);
            border-radius: 8px;
            padding: 15px;
            margin: 20px 0;
            font-family: monospace;
        }
        .route-info code {
            background: rgba(0, 0, 0, 0.3);
            padding: 2px 6px;
            border-radius: 4px;
            color: #00ff88;
        }

        /* Back button */
        .back-btn {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            color: #00d9ff;
            text-decoration: none;
            margin-bottom: 20px;
            cursor: pointer;
        }
        .back-btn:hover { text-decoration: underline; }

        /* Loading */
        .loading { text-align: center; padding: 50px; color: #64748b; }

        /* 404 */
        .not-found {
            text-align: center;
            padding: 100px 20px;
        }
        .not-found h1 {
            font-size: 120px;
            background: linear-gradient(135deg, #ef4444, #dc2626);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
    </style>
</head>
<body>
    <div id="app">
        <div class="loading">Loading...</div>
    </div>

    <script src="/dom.js"></script>
    <script>
    (async function() {
        const {
            domNode,
            createState,
            createRouter,
            createRouterView,
            routerLink,
            reactive,
            div, h1, h2, h3, p, span, a, button, ul, li, nav, br
        } = window;

        // ============================================================
        // API Helper
        // ============================================================

        async function api(url) {
            const res = await fetch(url);
            return res.json();
        }

        // ============================================================
        // Route Components
        // ============================================================

        // Home Page
        function HomePage() {
            return div({ class: 'page' },
                h1({ class: 'page-title' }, 'Welcome to Router Demo'),
                div({ class: 'card' },
                    h3('Client-Side Routing'),
                    p('Navigate without page reloads using History API'),
                    br(),
                    p('Try clicking the links in the sidebar!')
                ),
                div({ class: 'grid' },
                    div({ class: 'card' },
                        h3('Dynamic Routes'),
                        p('Support for route parameters like /users/:id'),
                        br(),
                        button({ class: 'btn', onclick: () => router.push('/users/1') }, 'View User #1')
                    ),
                    div({ class: 'card' },
                        h3('Query Strings'),
                        p('Parse and use query parameters'),
                        br(),
                        button({ class: 'btn', onclick: () => router.push('/posts?sort=newest') }, 'Posts (sorted)')
                    ),
                    div({ class: 'card' },
                        h3('Navigation Guards'),
                        p('Protect routes with beforeEnter'),
                        br(),
                        button({ class: 'btn', onclick: () => router.push('/admin') }, 'Try Admin (guarded)')
                    ),
                    div({ class: 'card' },
                        h3('Programmatic Navigation'),
                        p('Use router.push(), back(), forward()'),
                        br(),
                        button({ class: 'btn btn-outline', onclick: () => router.back() }, 'Go Back')
                    )
                ),
                div({ class: 'route-info' },
                    p('Current route: ', { tagName: 'code', props: {}, children: [router.currentRoute.value.path] })
                )
            );
        }

        // Users List Page
        async function UsersPage() {
            const usersData = await api('/api/users');

            return div({ class: 'page' },
                h1({ class: 'page-title' }, 'Users'),
                div({ class: 'card' },
                    usersData.map(user =>
                        div({ class: 'list-item' },
                            div({ class: 'user-info' },
                                div({ class: 'avatar' }, user.name.charAt(0)),
                                div(
                                    h3(user.name),
                                    p({ style: { color: '#64748b', fontSize: '14px' } }, user.email)
                                )
                            ),
                            button({
                                class: 'btn btn-sm',
                                onclick: () => router.push('/users/' + user.id)
                            }, 'View Profile')
                        )
                    )
                ),
                div({ class: 'route-info' },
                    p('Route: ', { tagName: 'code', props: {}, children: ['/users'] }),
                    p('This page fetches data from ', { tagName: 'code', props: {}, children: ['/api/users'] })
                )
            );
        }

        // User Detail Page
        async function UserDetailPage(params) {
            const user = await api('/api/users/' + params.id);

            if (user.error) {
                return div({ class: 'page' },
                    div({ class: 'not-found' },
                        h1('404'),
                        h2('User not found'),
                        br(),
                        button({ class: 'btn', onclick: () => router.push('/users') }, 'Back to Users')
                    )
                );
            }

            return div({ class: 'page' },
                div({ class: 'breadcrumb' },
                    a({ href: '#', onclick: (e) => { e.preventDefault(); router.push('/'); } }, 'Home'),
                    span('/'),
                    a({ href: '#', onclick: (e) => { e.preventDefault(); router.push('/users'); } }, 'Users'),
                    span('/'),
                    span(user.name)
                ),
                h1({ class: 'page-title' }, user.name),
                div({ class: 'card' },
                    div({ style: { display: 'flex', alignItems: 'center', marginBottom: '20px' } },
                        div({ class: 'avatar', style: { width: '80px', height: '80px', fontSize: '32px' } },
                            user.name.charAt(0)
                        ),
                        div({ style: { marginLeft: '20px' } },
                            h2(user.name),
                            p({ style: { color: '#64748b' } }, user.email),
                            p({ style: { color: '#00d9ff' } }, 'Role: ' + user.role)
                        )
                    ),
                    button({ class: 'btn btn-outline', onclick: () => router.back() }, 'Back')
                ),
                div({ class: 'route-info' },
                    p('Route pattern: ', { tagName: 'code', props: {}, children: ['/users/:id'] }),
                    p('Params: ', { tagName: 'code', props: {}, children: ['{ id: "' + params.id + '" }'] })
                )
            );
        }

        // Posts Page
        async function PostsPage(params) {
            const postsData = await api('/api/posts');
            const sort = params.sort || 'default';

            return div({ class: 'page' },
                h1({ class: 'page-title' }, 'Blog Posts'),
                p({ style: { color: '#64748b', marginBottom: '20px' } },
                    'Sort: ' + sort,
                    ' | ',
                    a({
                        href: '#',
                        style: { color: '#00d9ff' },
                        onclick: (e) => { e.preventDefault(); router.push('/posts?sort=newest'); }
                    }, 'Newest'),
                    ' | ',
                    a({
                        href: '#',
                        style: { color: '#00d9ff' },
                        onclick: (e) => { e.preventDefault(); router.push('/posts?sort=oldest'); }
                    }, 'Oldest')
                ),
                div({ class: 'grid' },
                    postsData.map(post =>
                        div({ class: 'card' },
                            h3(post.title),
                            p({ style: { color: '#64748b', fontSize: '14px' } }, 'By ' + post.author),
                            p({ style: { marginTop: '10px' } }, post.content),
                            br(),
                            button({
                                class: 'btn btn-sm',
                                onclick: () => router.push('/posts/' + post.id)
                            }, 'Read More')
                        )
                    )
                ),
                div({ class: 'route-info' },
                    p('Route: ', { tagName: 'code', props: {}, children: ['/posts'] }),
                    p('Query: ', { tagName: 'code', props: {}, children: ['{ sort: "' + sort + '" }'] })
                )
            );
        }

        // Post Detail Page
        async function PostDetailPage(params) {
            const post = await api('/api/posts/' + params.id);

            if (post.error) {
                return div({ class: 'page' },
                    div({ class: 'not-found' },
                        h1('404'),
                        h2('Post not found')
                    )
                );
            }

            return div({ class: 'page' },
                div({ class: 'breadcrumb' },
                    a({ href: '#', onclick: (e) => { e.preventDefault(); router.push('/'); } }, 'Home'),
                    span('/'),
                    a({ href: '#', onclick: (e) => { e.preventDefault(); router.push('/posts'); } }, 'Posts'),
                    span('/'),
                    span(post.title)
                ),
                h1({ class: 'page-title' }, post.title),
                div({ class: 'card' },
                    p({ style: { color: '#64748b', marginBottom: '20px' } }, 'By ' + post.author),
                    p({ style: { lineHeight: '1.8' } }, post.content),
                    br(),
                    button({ class: 'btn btn-outline', onclick: () => router.back() }, 'Back')
                )
            );
        }

        // Admin Page (guarded)
        function AdminPage() {
            return div({ class: 'page' },
                h1({ class: 'page-title' }, 'Admin Dashboard'),
                div({ class: 'card' },
                    h3('Welcome Admin!'),
                    p('This page is protected by a navigation guard.'),
                    p('Only accessible when isAdmin = true')
                )
            );
        }

        // Settings Page
        function SettingsPage() {
            return div({ class: 'page' },
                h1({ class: 'page-title' }, 'Settings'),
                div({ class: 'card' },
                    h3('Application Settings'),
                    p('Configure your preferences here.')
                )
            );
        }

        // 404 Page
        function NotFoundPage() {
            return div({ class: 'page' },
                div({ class: 'not-found' },
                    h1('404'),
                    h2('Page Not Found'),
                    p({ style: { color: '#64748b', margin: '20px 0' } },
                        'The page you are looking for does not exist.'
                    ),
                    button({ class: 'btn', onclick: () => router.push('/') }, 'Go Home')
                )
            );
        }

        // ============================================================
        // Router Setup
        // ============================================================

        const isAdmin = createState(false); // Toggle this to test guard

        const routes = [
            { path: '/', component: HomePage },
            { path: '/users', component: UsersPage },
            { path: '/users/:id', component: UserDetailPage },
            { path: '/posts', component: PostsPage },
            { path: '/posts/:id', component: PostDetailPage },
            { path: '/settings', component: SettingsPage },
            {
                path: '/admin',
                component: AdminPage,
                beforeEnter: (to, from) => {
                    if (!isAdmin.value) {
                        alert('Access denied! Set isAdmin = true in console to access.');
                        return '/'; // Redirect to home
                    }
                }
            }
        ];

        const router = createRouter({
            mode: 'history',
            routes,
            notFound: NotFoundPage
        });

        // Expose for console testing
        window.router = router;
        window.isAdmin = isAdmin;

        // ============================================================
        // App Layout
        // ============================================================

        function NavLink(to, label) {
            const isActive = router.currentRoute.value.path === to ||
                            (to !== '/' && router.currentRoute.value.path.startsWith(to));

            return a({
                class: 'nav-link' + (isActive ? ' active' : ''),
                href: to,
                onclick: (e) => {
                    e.preventDefault();
                    router.push(to);
                }
            }, label);
        }

        async function renderApp() {
            const location = router.currentRoute.value;

            // Find and render current route
            const route = routes.find(r => {
                const pattern = r.path;
                const path = location.path;

                if (pattern === path) return true;
                if (pattern.includes(':')) {
                    const patternParts = pattern.split('/');
                    const pathParts = path.split('/');
                    if (patternParts.length !== pathParts.length) return false;
                    return patternParts.every((p, i) => p.startsWith(':') || p === pathParts[i]);
                }
                return false;
            });

            let pageContent;
            if (route) {
                // Extract params
                const params = { ...location.query };
                const patternParts = route.path.split('/');
                const pathParts = location.path.split('/');
                patternParts.forEach((p, i) => {
                    if (p.startsWith(':')) {
                        params[p.slice(1)] = pathParts[i];
                    }
                });

                const result = route.component(params);
                pageContent = result instanceof Promise ? await result : result;
            } else {
                pageContent = NotFoundPage();
            }

            const app = div({ class: 'app-container' },
                // Sidebar
                nav({ class: 'sidebar' },
                    div({ class: 'logo' }, '@script-db/dom'),
                    NavLink('/', 'Home'),
                    NavLink('/users', 'Users'),
                    NavLink('/posts', 'Posts'),
                    NavLink('/settings', 'Settings'),
                    NavLink('/admin', 'Admin'),
                    div({ style: { marginTop: '30px', padding: '15px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' } },
                        p({ style: { fontSize: '12px', color: '#64748b' } }, 'Try in console:'),
                        p({ style: { fontSize: '11px', color: '#00ff88', fontFamily: 'monospace' } }, "router.push('/users/2')"),
                        p({ style: { fontSize: '11px', color: '#00ff88', fontFamily: 'monospace' } }, "isAdmin.value = true")
                    )
                ),
                // Main content
                div({ class: 'main-content' }, pageContent)
            );

            const appEl = document.getElementById('app');
            appEl.innerHTML = '';
            domNode.render(appEl, app);
        }

        // ============================================================
        // Initialize
        // ============================================================

        // Subscribe to route changes
        router.currentRoute.subscribe(() => {
            renderApp();
        });

        // Initial render
        await renderApp();

        console.log('Router SPA initialized!');
        console.log('Available routes:', routes.map(r => r.path));
        console.log('Try: router.push("/users/1")');
        console.log('Try: isAdmin.value = true; router.push("/admin")');

    })();
    </script>
</body>
</html>
`;

// Serve SPA - all routes return same HTML (client handles routing)
app.use((req, res, next) => {
    // Skip API routes and static files
    if (req.path.startsWith('/api/') || req.path === '/dom.js') {
        return next();
    }
    res.type('html').send(HTML);
});

// ============================================================
// START
// ============================================================

app.listen(PORT, () => {
    console.log('\\n' + '='.repeat(50));
    console.log('  Router SPA Demo');
    console.log('='.repeat(50));
    console.log('\\n  http://localhost:' + PORT + '\\n');
    console.log('  Features:');
    console.log('  - Client-side routing (no page reload)');
    console.log('  - Dynamic route params (/users/:id)');
    console.log('  - Query string parsing');
    console.log('  - Navigation guards');
    console.log('  - Programmatic navigation');
    console.log('\\n  Press Ctrl+C to stop\\n');
});
