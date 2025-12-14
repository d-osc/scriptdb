# @script-db/dom

Optimized lightweight library for creating DOM elements with reactive state management.

## Features

- Fast virtual DOM rendering
- Server-Side Rendering (SSR) with `renderToString`
- Reactive state management
- Virtual scrolling for large lists
- Batch and chunked rendering
- SVG and MathML support
- TypeScript support with full type definitions
- Lazy loading components
- Throttle and debounce utilities
- HTML entity escaping for security

## Installation

```bash
npm install @script-db/dom
```

## Usage

### Basic DOM Creation

```typescript
import { div, h1, p, button } from '@script-db/dom';

const app = div({ class: 'container' },
  h1('Hello World'),
  p('This is a paragraph'),
  button({ onclick: () => alert('Clicked!') }, 'Click me')
);

domNode.render('#app', app);
```

### Reactive State

```typescript
import { createState, div, input, p, bindValue } from '@script-db/dom';

const count = createState(0);

const counter = div(
  p(`Count: ${count.value}`),
  button({ onclick: () => count.value++ }, 'Increment')
);

// Subscribe to state changes
count.subscribe(value => {
  console.log('Count changed:', value);
});
```

### Computed State

```typescript
import { createState, computed } from '@script-db/dom';

const firstName = createState('John');
const lastName = createState('Doe');

const fullName = computed([firstName, lastName], (first, last) => `${first} ${last}`);

console.log(fullName.value); // "John Doe"
```

### Virtual Scrolling

```typescript
import { createVirtualList } from '@script-db/dom';

const items = Array.from({ length: 10000 }, (_, i) => ({ id: i, text: `Item ${i}` }));

const container = document.getElementById('list-container');

const virtualList = createVirtualList(
  container,
  items,
  (item) => div({ class: 'item' }, item.text),
  50, // item height
  5   // buffer size
);
```

### Batch Rendering

```typescript
import { batchRender, div } from '@script-db/dom';

const items = Array.from({ length: 1000 }, (_, i) =>
  div({ class: 'item' }, `Item ${i}`)
);

batchRender('#container', items);
```

### Chunked Rendering (for very large lists)

```typescript
import { renderChunked, div } from '@script-db/dom';

const items = Array.from({ length: 1000000 }, (_, i) =>
  div({ class: 'item' }, `Item ${i}`)
);

renderChunked(
  '#container',
  items,
  5000, // chunk size
  (current, total) => {
    console.log(`Rendered ${current} of ${total}`);
  }
);
```

### SVG Support

```typescript
import { svgSvg, svgCircle, svgRect } from '@script-db/dom';

const svg = svgSvg({ width: 100, height: 100 },
  svgCircle({ cx: 50, cy: 50, r: 40, fill: 'blue' }),
  svgRect({ x: 10, y: 10, width: 30, height: 30, fill: 'red' })
);

domNode.render('#svg-container', svg);
```

### Server-Side Rendering (SSR)

Render virtual nodes to HTML strings for server-side rendering:

```typescript
import { renderToString, div, h1, p, button } from '@script-db/dom';

const app = div({ class: 'container' },
  h1('Hello World'),
  p({ style: { color: 'blue', fontSize: '16px' } }, 'This is a paragraph'),
  button({ type: 'button', disabled: false }, 'Click me')
);

// Compact HTML output
const html = renderToString(app);
console.log(html);
// Output: <div class="container"><h1>Hello World</h1><p style="color:blue;font-size:16px">This is a paragraph</p><button type="button">Click me</button></div>

// Pretty-printed HTML output
const prettyHtml = renderToString(app, { pretty: true });
console.log(prettyHtml);
// Output:
// <div class="container">
//   <h1>Hello World</h1>
//   <p style="color:blue;font-size:16px">This is a paragraph</p>
//   <button type="button">Click me</button>
// </div>
```

Features:
- HTML entity escaping for security
- Self-closing tags (br, img, input, etc.)
- Style object to CSS string conversion
- Event handlers are automatically skipped (not rendered)
- Support for `dangerouslySetInnerHTML`
- Pretty printing with indentation
- **Support for reactive State objects** - automatically resolves state values

### Using renderToString with State

```typescript
import { renderToString, createState, div, h1, p, input } from '@script-db/dom';

// Create reactive states
const title = createState('My App');
const count = createState(42);
const isActive = createState(true);

// Use states directly in virtual nodes
const app = div({ class: 'container' },
  h1(title),  // State will be resolved to "My App"
  p(`Count: ${count.value}`),  // Can use .value explicitly
  p(count),  // Or pass state directly
  input({ value: count, disabled: isActive })  // States in props work too
);

// Render to string - states are automatically resolved
const html = renderToString(app);
// <div class="container"><h1>My App</h1><p>Count: 42</p><p>42</p><input value="42" disabled /></div>

// If you update the state before rendering
count.value = 100;
const updatedHtml = renderToString(app);
// <div class="container"><h1>My App</h1><p>Count: 42</p><p>100</p><input value="100" disabled /></div>
```

Example with Node.js/Express:

```typescript
import express from 'express';
import { renderToString, createState, html, head, body, div, h1, p } from '@script-db/dom';

const app = express();

app.get('/', (req, res) => {
  // Create states for dynamic content
  const pageTitle = createState('My App');
  const userName = createState(req.query.name || 'Guest');
  const visitCount = createState(Math.floor(Math.random() * 1000));

  const page = html(
    head(
      title(pageTitle)
    ),
    body(
      div({ class: 'app' },
        h1('Welcome to ', pageTitle),
        p('Hello, ', userName, '!'),
        p('You are visitor #', visitCount)
      )
    )
  );

  const htmlString = renderToString(page, { pretty: true });
  res.send('<!DOCTYPE html>' + htmlString);
});

app.listen(3000);
```

## API Reference

### Element Factories

All HTML, SVG, and MathML elements are available as functions:

- HTML: `div`, `span`, `p`, `h1`-`h6`, `a`, `button`, `input`, etc.
- SVG: `svgSvg`, `svgCircle`, `svgRect`, `svgPath`, etc.
- MathML: `mathMath`, `mathMi`, `mathMn`, etc.

### State Management

- `createState<T>(initialValue, options?)`: Create a reactive state
- `computed(states, computeFn)`: Create computed state from multiple states
- `effect(fn)`: Run side effects
- `reactive(state, renderFn)`: Create reactive DOM element
- `text(state)`: Create reactive text node
- `bindValue(state)`: Bind input value to state
- `bindChecked(state)`: Bind checkbox checked to state

### Rendering

- `domNode.render(element, vNode)`: Render virtual node to DOM
- `batchRender(element, vNodes)`: Batch render multiple nodes
- `renderChunked(element, vNodes, chunkSize?, onProgress?)`: Chunked rendering for large lists
- `createVirtualList(container, items, renderFn, itemHeight?, bufferSize?)`: Virtual scrolling
- `renderToString(vNode, options?)`: Render virtual node to HTML string (SSR)

### Utilities

- `throttle(fn, delay)`: Throttle function execution
- `debounce(fn, delay)`: Debounce function execution
- `lazy(loadFn)`: Lazy load components
- `cleanupUnused(root)`: Cleanup unused DOM elements

### Head Manipulation

- `renderToHead(...vNodes)`: Render to document head
- `addStyle(css)`: Add style tag
- `addMeta(attrs)`: Add meta tag
- `addLink(attrs)`: Add link tag
- `setTitle(text)`: Set document title

## TypeScript Support

Full TypeScript support with type definitions for all functions and interfaces:

```typescript
import type { VNode, Props, State, StateOptions } from '@script-db/dom';
```

## Performance Tips

1. Use `batchRender` for rendering multiple elements at once
2. Use `renderChunked` for very large lists (1M+ items)
3. Use `createVirtualList` for scrollable lists
4. Use `throttle` or `debounce` for frequent state updates
5. Set `throttle` option in `createState` for performance-critical states

## License

MIT
