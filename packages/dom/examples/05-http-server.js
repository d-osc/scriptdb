/**
 * HTTP Server Example with Server-Side Rendering
 *
 * This example demonstrates how to use @script-db/dom with Node.js HTTP server
 * for server-side rendering of dynamic pages.
 *
 * Run with: node 05-http-server.js
 * Then open: http://localhost:3000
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
    reactive,
    text,
    html, head, title, meta, link, body, style,
    div, h1, h2, h3, p, ul, li, a, button, input, form, label, br, span,
    nav, header, main, footer, section, article
} = require('../dist/index.js');

const PORT = 3000;

// Shared CSS styles
const CSS = `
    * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
    }
    body {
        font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        line-height: 1.6;
        color: #333;
    }
    .container {
        max-width: 1200px;
        margin: 0 auto;
        padding: 0 20px;
    }
    header {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 20px 0;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    header h1 {
        margin-bottom: 10px;
    }
    nav {
        margin-top: 15px;
    }
    nav a {
        color: white;
        text-decoration: none;
        padding: 8px 16px;
        margin-right: 10px;
        background: rgba(255,255,255,0.2);
        border-radius: 4px;
        display: inline-block;
        transition: background 0.3s;
    }
    nav a:hover {
        background: rgba(255,255,255,0.3);
    }
    main {
        min-height: 60vh;
        padding: 40px 0;
    }
    .card {
        background: white;
        border-radius: 8px;
        padding: 30px;
        margin: 20px 0;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    .card h2 {
        color: #667eea;
        margin-bottom: 15px;
    }
    .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 20px;
        margin: 20px 0;
    }
    .stat-card {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 20px;
        border-radius: 8px;
        text-align: center;
    }
    .stat-card h3 {
        font-size: 14px;
        opacity: 0.9;
        margin-bottom: 10px;
    }
    .stat-card .value {
        font-size: 36px;
        font-weight: bold;
    }
    footer {
        background: #f8f9fa;
        padding: 20px 0;
        margin-top: 40px;
        text-align: center;
        color: #666;
    }
    .product-list {
        list-style: none;
    }
    .product-item {
        padding: 15px;
        border-bottom: 1px solid #eee;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .product-item:hover {
        background: #f8f9fa;
    }
    .price {
        color: #28a745;
        font-weight: bold;
        font-size: 18px;
    }
    button {
        background: #667eea;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
    }
    button:hover {
        background: #5568d3;
    }
    .info {
        background: #d1ecf1;
        color: #0c5460;
        padding: 15px;
        border-radius: 4px;
        border-left: 4px solid #17a2b8;
        margin: 20px 0;
    }
`;

// Layout component
function createLayout(pageTitle, content) {
    return html(
        head(
            meta({ charset: 'utf-8' }),
            meta({ name: 'viewport', content: 'width=device-width, initial-scale=1' }),
            meta({ name: 'description', content: 'SSR Example with @script-db/dom' }),
            title(pageTitle),
            style(CSS)
        ),
        body(
            header(
                div({ class: 'container' },
                    h1('🚀 @script-db/dom SSR Demo'),
                    p('Server-Side Rendering with Node.js HTTP Server'),
                    nav(
                        a({ href: '/' }, 'Home'),
                        a({ href: '/products' }, 'Products'),
                        a({ href: '/dashboard' }, 'Dashboard'),
                        a({ href: '/about' }, 'About')
                    )
                )
            ),
            main(
                div({ class: 'container' },
                    content
                )
            ),
            footer(
                div({ class: 'container' },
                    p('Powered by @script-db/dom • Server-Side Rendered at ' + new Date().toLocaleString())
                )
            )
        )
    );
}

// Route handlers
const routes = {
    '/': () => {
        const visitorCount = createState(Math.floor(Math.random() * 10000));
        const pageViews = createState(Math.floor(Math.random() * 50000));
        const activeUsers = createState(Math.floor(Math.random() * 500));

        return createLayout('Home - SSR Demo', [
            div({ class: 'card' },
                h2('Welcome to SSR Demo'),
                p('This page is rendered on the server using @script-db/dom and sent as HTML to your browser.'),
                div({ class: 'info' },
                    p('✨ No JavaScript framework needed on the client side!'),
                    p('🚀 Fast initial page load'),
                    p('🔍 SEO-friendly content')
                )
            ),
            div({ class: 'card' },
                h2('Live Statistics'),
                div({ class: 'grid' },
                    div({ class: 'stat-card' },
                        h3('Total Visitors'),
                        div({ class: 'value' }, text(visitorCount))
                    ),
                    div({ class: 'stat-card' },
                        h3('Page Views'),
                        div({ class: 'value' }, text(pageViews))
                    ),
                    div({ class: 'stat-card' },
                        h3('Active Users'),
                        div({ class: 'value' }, text(activeUsers))
                    )
                )
            ),
            div({ class: 'card' },
                h2('Features'),
                ul(
                    li('✅ Server-Side Rendering'),
                    li('✅ Reactive State Management'),
                    li('✅ Type-Safe with TypeScript'),
                    li('✅ No Build Step Required'),
                    li('✅ Lightweight (~30KB)'),
                    li('✅ SEO Optimized')
                )
            )
        ]);
    },

    '/products': () => {
        const products = createState([
            { id: 1, name: 'Laptop Pro', price: 1299, stock: 5 },
            { id: 2, name: 'Wireless Mouse', price: 29, stock: 150 },
            { id: 3, name: 'Mechanical Keyboard', price: 89, stock: 45 },
            { id: 4, name: '4K Monitor', price: 399, stock: 12 },
            { id: 5, name: 'USB-C Hub', price: 49, stock: 89 },
            { id: 6, name: 'Webcam HD', price: 79, stock: 23 },
            { id: 7, name: 'Headphones', price: 199, stock: 34 },
            { id: 8, name: 'Desk Lamp', price: 45, stock: 67 }
        ]);

        const totalProducts = createState(products.value.length);
        const totalValue = computed(
            [products],
            (prods) => prods.reduce((sum, p) => sum + (p.price * p.stock), 0)
        );

        return createLayout('Products - SSR Demo', [
            div({ class: 'card' },
                h2('Product Catalog'),
                p(`Showing ${text(totalProducts)} products • Total inventory value: $${reactive(totalValue, v => v.toLocaleString())}`)
            ),
            div({ class: 'card' },
                h2('Available Products'),
                reactive(products, prods =>
                    ul({ class: 'product-list' },
                        prods.map(product =>
                            li({ class: 'product-item' },
                                div(
                                    h3(product.name),
                                    p({ style: { color: '#666', fontSize: '14px' } },
                                        `Stock: ${product.stock} units`
                                    )
                                ),
                                div(
                                    span({ class: 'price' }, `$${product.price}`),
                                    ' ',
                                    button('Add to Cart')
                                )
                            )
                        )
                    )
                )
            )
        ]);
    },

    '/dashboard': () => {
        const currentTime = createState(new Date().toLocaleString());
        const serverUptime = createState('2 hours 34 minutes');
        const memoryUsage = createState(Math.floor(Math.random() * 100));
        const requestsPerMin = createState(Math.floor(Math.random() * 1000));

        return createLayout('Dashboard - SSR Demo', [
            div({ class: 'card' },
                h2('Server Dashboard'),
                p('Real-time server statistics rendered on the server')
            ),
            div({ class: 'grid' },
                div({ class: 'stat-card' },
                    h3('Current Time'),
                    div({ class: 'value', style: { fontSize: '20px' } }, text(currentTime))
                ),
                div({ class: 'stat-card' },
                    h3('Server Uptime'),
                    div({ class: 'value', style: { fontSize: '20px' } }, text(serverUptime))
                ),
                div({ class: 'stat-card' },
                    h3('Memory Usage'),
                    div({ class: 'value' }, reactive(memoryUsage, v => `${v}%`))
                ),
                div({ class: 'stat-card' },
                    h3('Requests/Min'),
                    div({ class: 'value' }, text(requestsPerMin))
                )
            ),
            div({ class: 'card' },
                h2('System Information'),
                p(`Node.js Version: ${process.version}`),
                p(`Platform: ${process.platform}`),
                p(`Architecture: ${process.arch}`),
                p(`PID: ${process.pid}`)
            )
        ]);
    },

    '/about': () => {
        return createLayout('About - SSR Demo', [
            div({ class: 'card' },
                h2('About This Demo'),
                p('This is a demonstration of server-side rendering using @script-db/dom with Node.js HTTP server.'),
                br(),
                h3('How It Works'),
                p('1. The server receives an HTTP request'),
                p('2. A virtual DOM is created using @script-db/dom'),
                p('3. The virtual DOM is rendered to an HTML string using renderToString()'),
                p('4. The HTML is sent to the client'),
                p('5. The browser displays the fully-rendered page immediately'),
                br(),
                h3('Benefits'),
                ul(
                    li('⚡ Faster initial page load'),
                    li('🔍 Better SEO (search engines can crawl the content)'),
                    li('📱 Works without JavaScript enabled'),
                    li('♿ Improved accessibility'),
                    li('🎯 Better performance on slow networks')
                )
            ),
            div({ class: 'card' },
                h2('Technology Stack'),
                p('• @script-db/dom - Lightweight DOM library'),
                p('• Node.js HTTP Server'),
                p('• Server-Side Rendering (SSR)'),
                p('• Reactive State Management')
            )
        ]);
    }
};

// 404 handler
function notFoundPage() {
    return createLayout('404 - Page Not Found', [
        div({ class: 'card', style: { textAlign: 'center', padding: '60px 20px' } },
            h1({ style: { fontSize: '72px', color: '#dc3545' } }, '404'),
            h2('Page Not Found'),
            p('The page you are looking for does not exist.'),
            br(),
            a({ href: '/', style: { color: '#667eea', textDecoration: 'none', fontSize: '18px' } },
                '← Go back to home'
            )
        )
    ]);
}

// Create HTTP server
const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url);
    const pathname = parsedUrl.pathname;

    console.log(`[${new Date().toISOString()}] ${req.method} ${pathname}`);

    // Route handling
    const routeHandler = routes[pathname];

    let pageVNode;
    if (routeHandler) {
        pageVNode = routeHandler();
    } else {
        pageVNode = notFoundPage();
        res.statusCode = 404;
    }

    // Render to HTML string
    const startTime = Date.now();
    const htmlString = renderToString(pageVNode, { pretty: true });
    const renderTime = Date.now() - startTime;

    // Send response
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Render-Time', `${renderTime}ms`);
    res.end('<!DOCTYPE html>\n' + htmlString);

    console.log(`  ✓ Rendered in ${renderTime}ms`);
});

// Start server
server.listen(PORT, () => {
    console.log('\n🚀 Server started successfully!\n');
    console.log(`📡 Server running at: http://localhost:${PORT}`);
    console.log(`\nAvailable routes:`);
    console.log(`  • http://localhost:${PORT}/`);
    console.log(`  • http://localhost:${PORT}/products`);
    console.log(`  • http://localhost:${PORT}/dashboard`);
    console.log(`  • http://localhost:${PORT}/about`);
    console.log(`\nPress Ctrl+C to stop the server\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n👋 Shutting down server...');
    server.close(() => {
        console.log('✅ Server closed successfully');
        process.exit(0);
    });
});
