# @script-db/dom Examples

This directory contains examples demonstrating the features of @script-db/dom.

## Prerequisites

Before running the examples, make sure to build the package:

```bash
cd packages/dom
bun run build
```

## Examples

### 1. Basic DOM Creation (`01-basic.html`)

Learn the fundamentals of creating DOM elements with @script-db/dom.

**Features demonstrated:**
- Creating simple elements
- Elements with props and classes
- Nested elements
- Interactive buttons with event handlers
- Form elements and input handling
- Rendering arrays of children

**How to run:**
```bash
# Open in browser
open examples/01-basic.html
# or
start examples/01-basic.html  # Windows
```

Or use a local server:
```bash
npx serve examples
# Then open http://localhost:3000/01-basic.html
```

### 2. Reactive State Management (`02-reactive-state.html`)

Explore reactive state management with automatic UI updates.

**Features demonstrated:**
- Creating and using reactive state
- Two-way data binding with `bindValue`
- Computed state from multiple sources
- `reactive()` function for dynamic content
- `text()` helper for reactive text
- Building a todo list application
- Throttled state updates for performance

**How to run:**
```bash
open examples/02-reactive-state.html
```

### 3. Server-Side Rendering (`03-ssr-example.js`)

Learn how to use @script-db/dom for server-side rendering.

**Features demonstrated:**
- Rendering HTML to string
- Using state with SSR
- `reactive()` and `text()` in SSR context
- Generating complete HTML pages
- Dynamic content rendering
- Pretty-printed HTML output

**How to run:**
```bash
node examples/03-ssr-example.js
```

**Expected output:**
```
🚀 Server-Side Rendering Examples

Example 1: Basic HTML
──────────────────────────────────────────────────
<!DOCTYPE html>
<html>
  <head>
    <title>My App</title>
    ...
```

### 5. HTTP Server with SSR (`05-http-server.js`)

Full-featured HTTP server demonstrating real-world SSR usage.

**Features demonstrated:**
- Complete HTTP server with routing
- Multiple pages with different layouts
- Shared CSS styles
- Dynamic data rendering
- Computed states
- Real-time statistics
- Product catalog
- Dashboard with metrics
- 404 error handling
- Performance metrics

**How to run:**
```bash
node examples/05-http-server.js
```

**Then open in browser:**
- http://localhost:3000/ - Home page with statistics
- http://localhost:3000/products - Product catalog
- http://localhost:3000/dashboard - Server dashboard
- http://localhost:3000/about - About page

**What you'll see:**
- Fully server-rendered HTML pages
- No client-side JavaScript required
- Fast page loads
- SEO-friendly content
- Render time in response headers

**Console output:**
```
🚀 Server started successfully!

📡 Server running at: http://localhost:3000

Available routes:
  • http://localhost:3000/
  • http://localhost:3000/products
  • http://localhost:3000/dashboard
  • http://localhost:3000/about

[2025-12-15T...] GET /
  ✓ Rendered in 5ms
```

### 4. Virtual Scrolling (`04-virtual-list.html`)

See the performance benefits of virtual scrolling for large lists.

**Features demonstrated:**
- `createVirtualList()` for efficient rendering
- Comparison with standard rendering
- Performance metrics
- Handling 10,000+ items smoothly
- Custom item rendering

**How to run:**
```bash
open examples/04-virtual-list.html
```

**What to expect:**
- Side-by-side comparison of standard vs virtual rendering
- Performance metrics showing render times
- Smooth scrolling with thousands of items
- Significant memory savings with virtual scrolling

## Running All HTML Examples

You can run all HTML examples using a simple HTTP server:

```bash
# Using Node.js
npx serve examples

# Using Python
python -m http.server 8000 --directory examples

# Using Bun
bun --hot examples/server.js  # (if you create one)
```

Then open your browser to the provided URL.

## Example Output

### Browser Examples
All browser examples (`.html` files) will:
- Display a working UI in your browser
- Log messages to the browser console
- Demonstrate interactive features

### Node.js Example
The SSR example (`03-ssr-example.js`) will:
- Print HTML to the console
- Show performance metrics
- Demonstrate state resolution in SSR

## Tips

1. **Check the browser console** - Examples log useful information there
2. **Inspect the DOM** - Use browser DevTools to see the generated HTML
3. **Modify the code** - Examples are self-contained and easy to experiment with
4. **Compare approaches** - The virtual list example shows performance differences

## Common Issues

### Examples don't work
Make sure you've built the package first:
```bash
cd packages/dom
bun run build
```

### Can't open HTML files directly
Some browsers restrict local file access. Use a local server instead:
```bash
npx serve examples
```

### SSR example fails
Make sure you're in the correct directory:
```bash
cd packages/dom
node examples/03-ssr-example.js
```

## Learn More

- [Main Documentation](../README.md)
- [API Reference](../README.md#api-reference)
- [GitHub Repository](https://github.com/your-repo/script-db)

## Contributing

Found an issue or want to add an example? Please:
1. Create an issue describing the problem or feature
2. Submit a pull request with your changes
3. Ensure your example follows the existing style

## License

MIT
