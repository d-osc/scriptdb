/**
 * DomNode - Optimized lightweight library for creating DOM elements with reactive state
 */

export interface VNode {
    tagName: string;
    props: Props;
    children: Children;
}

export type Child = VNode | string | number | boolean | null | undefined;
export type Children = Child[];

export interface Props {
    [key: string]: any;
    className?: string | string[];
    class?: string | string[];
    style?: Partial<CSSStyleDeclaration> | string;
    dangerouslySetInnerHTML?: { __html: string };
    ref?: RefCallback | RefObject;
    onClick?: (event: MouseEvent) => void;
    onChange?: (event: Event) => void;
    onInput?: (event: Event) => void;
    onSubmit?: (event: Event) => void;
    value?: string | number;
    checked?: boolean;
}

export type RefCallback = (element: HTMLElement | SVGElement) => void;
export interface RefObject {
    current: HTMLElement | SVGElement | null;
}

export interface State<T> {
    value: T;
    subscribe(fn: (value: T) => void): () => void;
    destroy(): void;
}

export interface StateOptions {
    throttle?: number;
    deep?: boolean;
}

export interface VirtualListController {
    render: () => void;
    destroy: () => void;
}

export class DomNode {
    private elementCache = new WeakMap<Element, boolean>();

    createElement(tagName: string, props: Props = {}, children: Children = []): VNode {
        return { tagName, props, children };
    }

    renderToDOM(vNode: Child, parent: HTMLElement | SVGElement | DocumentFragment): void {
        // Skip null, undefined, and false values
        if (vNode == null || vNode === false) {
            return;
        }
        if (typeof vNode !== 'object') {
            parent.appendChild(document.createTextNode(String(vNode)));
            return;
        }

        const tagName = vNode.tagName;
        const isSVG = tagName === 'svg' || tagName[0] === 's' && tagName[1] === 'v' && tagName[2] === 'g' ||
            (parent as any).namespaceURI === 'http://www.w3.org/2000/svg';

        const el = isSVG
            ? document.createElementNS('http://www.w3.org/2000/svg', tagName.replace('svg', '').toLowerCase() || tagName)
            : document.createElement(tagName);

        const props = vNode.props;
        for (const key in props) {
            const value = props[key];
            if (value == null || value === false) continue;

            const c = key.charCodeAt(0);
            // 'c' = 99, 's' = 115, 'o' = 111, 'd' = 100, 'r' = 114
            if (c === 99) {
                if (key.length < 6 || key[5] === 'N') {
                    (el as HTMLElement).className = Array.isArray(value) ? value.join(' ') : value;
                    continue;
                }
            } else if (c === 115 && key.length === 5) {
                const s = (el as HTMLElement).style;
                for (const k in value) (s as any)[k] = value[k];
                continue;
            } else if (c === 111 && key.charCodeAt(1) === 110) {
                (el as any)[key.toLowerCase()] = value;
                continue;
            } else if (c === 100 && key.length > 20) {
                (el as HTMLElement).innerHTML = value.__html;
                continue;
            } else if (c === 114 && key.length === 3) {
                setTimeout(() => {
                    if (typeof value === 'function') {
                        value(el as HTMLElement);
                    } else if (value && 'current' in value) {
                        value.current = el as HTMLElement;
                    }
                }, 0);
                continue;
            }

            isSVG ? (el as SVGElement).setAttributeNS(null, key, value === true ? '' : String(value))
                : el.setAttribute(key, value === true ? '' : String(value));
        }

        const children = vNode.children;
        const len = children.length;

        if (len === 0) {
            parent.appendChild(el);
            return;
        }

        // Always use fragment for better performance with many children
        if (len > 30) {
            const fragment = document.createDocumentFragment();
            for (let i = 0; i < len; i++) {
                const child = children[i];
                if (child == null || child === false) continue;

                if (Array.isArray(child)) {
                    const childLen = child.length;
                    for (let j = 0; j < childLen; j++) {
                        const c = child[j];
                        if (c != null && c !== false) {
                            this.renderToDOM(c, fragment);
                        }
                    }
                } else {
                    this.renderToDOM(child, fragment);
                }
            }
            el.appendChild(fragment);
        } else {
            for (let i = 0; i < len; i++) {
                const child = children[i];
                if (child == null || child === false) continue;

                if (Array.isArray(child)) {
                    const childLen = child.length;
                    for (let j = 0; j < childLen; j++) {
                        const c = child[j];
                        if (c != null && c !== false) {
                            this.renderToDOM(c, el);
                        }
                    }
                } else {
                    this.renderToDOM(child, el);
                }
            }
        }

        parent.appendChild(el);
    }

    render(rootElement: string | HTMLElement, vNode: VNode): HTMLElement {
        const el = typeof rootElement === 'string'
            ? document.getElementById(rootElement.replace('#', ''))
            : rootElement;

        if (!el) {
            throw new Error(`Element not found: ${rootElement}`);
        }

        // Check if we need to use optimized rendering for large lists
        if (vNode.children && vNode.children.length > 500) {
            const fragment = document.createDocumentFragment();
            this.renderToDOM(vNode, fragment);
            el.appendChild(fragment);
        } else {
            this.renderToDOM(vNode, el);
        }
        return el;
    }

    batchRender(rootElement: string | HTMLElement, vNodes: VNode[]): HTMLElement {
        const el = typeof rootElement === 'string'
            ? document.getElementById(rootElement.replace('#', ''))
            : rootElement;

        if (!el) {
            throw new Error(`Element not found: ${rootElement}`);
        }

        const len = vNodes.length;

        // For very large batches, render in chunks with RAF
        if (len > 3000) {
            const fragment = document.createDocumentFragment();
            let processed = 0;
            const chunkSize = 1500;

            const processChunk = (): void => {
                const end = Math.min(processed + chunkSize, len);
                for (let i = processed; i < end; i++) {
                    this.renderToDOM(vNodes[i], fragment);
                }
                processed = end;

                if (processed >= len) {
                    el.appendChild(fragment);
                } else {
                    requestAnimationFrame(processChunk);
                }
            };

            processChunk();
        } else {
            const fragment = document.createDocumentFragment();
            for (let i = 0; i < len; i++) {
                this.renderToDOM(vNodes[i], fragment);
            }
            el.appendChild(fragment);
        }
        return el;
    }

    // Chunked rendering for very large arrays (1M+ items)
    renderChunked(
        rootElement: string | HTMLElement,
        vNodes: VNode[],
        chunkSize = 5000,
        onProgress?: (current: number, total: number) => void
    ): HTMLElement {
        const el = typeof rootElement === 'string'
            ? document.getElementById(rootElement.replace('#', ''))
            : rootElement;

        if (!el) {
            throw new Error(`Element not found: ${rootElement}`);
        }

        const len = vNodes.length;
        let index = 0;

        const renderChunk = (): void => {
            const end = Math.min(index + chunkSize, len);
            const fragment = document.createDocumentFragment();

            for (let i = index; i < end; i++) {
                this.renderToDOM(vNodes[i], fragment);
            }

            el.appendChild(fragment);
            index = end;

            if (onProgress) onProgress(index, len);

            if (index < len) {
                requestAnimationFrame(renderChunk);
            }
        };

        requestAnimationFrame(renderChunk);
        return el;
    }

    renderToHead(...vNodes: Array<VNode | VNode[]>): HTMLHeadElement | null {
        const head = document.head;
        if (head) {
            for (const vNode of vNodes.flat()) {
                vNode && this.renderToDOM(vNode, head);
            }
        }
        return head;
    }

    addStyle(cssText: string): HTMLStyleElement {
        const el = document.createElement('style');
        el.textContent = cssText;
        return document.head.appendChild(el);
    }

    addMeta(attrs: Record<string, string>): HTMLMetaElement {
        const el = document.createElement('meta');
        for (const k in attrs) el.setAttribute(k, attrs[k]);
        return document.head.appendChild(el);
    }

    addLink(attrs: Record<string, string>): HTMLLinkElement {
        const el = document.createElement('link');
        for (const k in attrs) el.setAttribute(k, attrs[k]);
        return document.head.appendChild(el);
    }

    setTitle(text: string): string {
        return document.title = text;
    }

    // Reactive State Management
    createState<T>(initialValue: T, options: StateOptions = {}): State<T> {
        let value = initialValue;
        const listeners = new Set<(value: T) => void>();
        let updateTimer: NodeJS.Timeout | null = null;
        const { throttle = 0, deep = false } = options;

        const notify = (): void => {
            listeners.forEach(fn => fn(value));
        };

        const scheduleUpdate = (): void => {
            if (throttle > 0) {
                if (!updateTimer) {
                    updateTimer = setTimeout(() => {
                        updateTimer = null;
                        notify();
                    }, throttle);
                }
            } else {
                notify();
            }
        };

        return {
            get value() { return value; },
            set value(newValue: T) {
                const changed = deep
                    ? JSON.stringify(value) !== JSON.stringify(newValue)
                    : value !== newValue;

                if (changed) {
                    value = newValue;
                    scheduleUpdate();
                }
            },
            subscribe(fn: (value: T) => void): () => void {
                listeners.add(fn);
                return () => { listeners.delete(fn); };
            },
            destroy(): void {
                listeners.clear();
                if (updateTimer) clearTimeout(updateTimer);
            }
        };
    }

    computed<T extends any[], R>(states: { [K in keyof T]: State<T[K]> }, computeFn: (...values: T) => R): State<R> {
        const values = states.map(s => s.value) as unknown as T;
        const result = this.createState(computeFn(...values));

        states.forEach((state, index) => {
            state.subscribe((newValue: any) => {
                values[index] = newValue;
                result.value = computeFn(...values);
            });
        });

        return result;
    }

    effect(stateFn: () => void): void {
        stateFn();
    }

    // Virtual scrolling helper for large lists
    createVirtualList<T>(
        container: HTMLElement,
        items: T[],
        renderItem: (item: T, index: number) => VNode,
        itemHeight = 50,
        bufferSize = 5
    ): VirtualListController {
        const viewportHeight = container.clientHeight;
        const totalHeight = items.length * itemHeight;
        let scrollTop = 0;

        const getVisibleRange = (): { start: number; end: number } => {
            const start = Math.max(0, Math.floor(scrollTop / itemHeight) - bufferSize);
            const end = Math.min(items.length, Math.ceil((scrollTop + viewportHeight) / itemHeight) + bufferSize);
            return { start, end };
        };

        const render = (): void => {
            const { start, end } = getVisibleRange();
            const wrapper = document.createElement('div');
            wrapper.style.cssText = `height:${totalHeight}px;position:relative`;

            for (let i = start; i < end; i++) {
                const itemEl = document.createElement('div');
                itemEl.style.cssText = `position:absolute;top:${i * itemHeight}px;height:${itemHeight}px;width:100%`;
                this.renderToDOM(renderItem(items[i], i), itemEl);
                wrapper.appendChild(itemEl);
            }

            container.innerHTML = '';
            container.appendChild(wrapper);
        };

        const scrollHandler = (): void => {
            scrollTop = container.scrollTop;
            requestAnimationFrame(render);
        };

        container.addEventListener('scroll', scrollHandler);

        render();
        return {
            render,
            destroy: () => {
                container.removeEventListener('scroll', scrollHandler);
                container.innerHTML = '';
            }
        };
    }

    // Lazy load components
    lazy<T extends any[], R>(loadFn: () => Promise<(...args: T) => R>): (...args: T) => Promise<R | VNode> {
        let component: ((...args: T) => R) | null = null;
        let loading = false;

        return async (...args: T): Promise<R | VNode> => {
            if (!component && !loading) {
                loading = true;
                component = await loadFn();
                loading = false;
            }
            return component ? component(...args) : { tagName: 'div', props: { class: 'loading' }, children: ['Loading...'] };
        };
    }

    // Memory management - cleanup unused elements
    cleanupUnusedElements(root: HTMLElement): number {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
        const toRemove: Element[] = [];

        while (walker.nextNode()) {
            const node = walker.currentNode as Element;
            if (node.id && node.id.startsWith('r') && !this.elementCache.has(node)) {
                toRemove.push(node);
            }
        }

        toRemove.forEach(el => el.remove());
        return toRemove.length;
    }

    // Server-Side Rendering - convert VNode to HTML string
    renderToString(vNode: Child, options: { pretty?: boolean; indent?: number } = {}): string {
        const { pretty = false, indent = 0 } = options;
        const indentStr = pretty ? '  '.repeat(indent) : '';
        const newLine = pretty ? '\n' : '';

        // Resolve State object if passed
        let resolvedVNode = this.resolveStateValue(vNode);

        // Unwrap reactive wrappers (from reactive() or text() functions)
        resolvedVNode = this.unwrapReactive(resolvedVNode);

        // Handle array (from unwrapping multiple children)
        if (Array.isArray(resolvedVNode)) {
            return resolvedVNode.map(child => this.renderToString(child, options)).join('');
        }

        // Handle primitive values
        if (typeof resolvedVNode !== 'object' || resolvedVNode === null) {
            if (resolvedVNode === null || resolvedVNode === undefined || resolvedVNode === false) {
                return '';
            }
            return this.escapeHtml(String(resolvedVNode));
        }

        const { tagName, props, children } = resolvedVNode;
        const isSelfClosing = this.isSelfClosingTag(tagName);

        // Build opening tag
        let html = `${indentStr}<${tagName}`;

        // Add attributes
        const attrs = this.propsToAttributes(props);
        if (attrs) {
            html += ` ${attrs}`;
        }

        if (isSelfClosing) {
            html += ` />${newLine}`;
            return html;
        }

        html += '>';

        // Handle dangerouslySetInnerHTML
        if (props.dangerouslySetInnerHTML) {
            html += props.dangerouslySetInnerHTML.__html;
            html += `</${tagName}>${newLine}`;
            return html;
        }

        // Render children
        if (children && children.length > 0) {
            // Resolve State objects and unwrap reactive wrappers in children
            const resolvedChildren = children.map((c: Child) => {
                const resolved = this.resolveStateValue(c);
                return this.unwrapReactive(resolved);
            });

            const hasComplexChildren = resolvedChildren.some(
                (c: any) => typeof c === 'object' && c !== null && !Array.isArray(c) && 'tagName' in c
            );

            if (pretty && hasComplexChildren) {
                html += newLine;
                for (const child of resolvedChildren) {
                    if (child == null || child === false) continue;

                    if (Array.isArray(child)) {
                        for (const c of child) {
                            if (c != null && c !== false) {
                                html += this.renderToString(c, { pretty, indent: indent + 1 });
                            }
                        }
                    } else {
                        html += this.renderToString(child, { pretty, indent: indent + 1 });
                    }
                }
                html += indentStr;
            } else {
                for (const child of resolvedChildren) {
                    if (child == null || child === false) continue;

                    if (Array.isArray(child)) {
                        for (const c of child) {
                            if (c != null && c !== false) {
                                html += this.renderToString(c, { pretty: false, indent: 0 });
                            }
                        }
                    } else {
                        html += this.renderToString(child, { pretty: false, indent: 0 });
                    }
                }
            }
        }

        html += `</${tagName}>${newLine}`;
        return html;
    }

    // Helper: Check if value is a State object and resolve it
    private resolveStateValue(value: any): any {
        if (value && typeof value === 'object' && 'value' in value && 'subscribe' in value) {
            return value.value;
        }
        return value;
    }

    // Helper: Check if VNode is a reactive wrapper (created by reactive() or text())
    private isReactiveWrapper(vNode: any): boolean {
        if (!vNode || typeof vNode !== 'object' || !vNode.tagName) {
            return false;
        }
        // Reactive wrappers are spans with ids starting with 'r' and random characters
        return vNode.tagName === 'span' &&
               vNode.props?.id &&
               typeof vNode.props.id === 'string' &&
               vNode.props.id.match(/^r[a-z0-9]{9}$/);
    }

    // Helper: Unwrap reactive wrapper and return its children
    private unwrapReactive(vNode: any): Child {
        if (!this.isReactiveWrapper(vNode)) {
            return vNode;
        }

        const children = vNode.children;
        if (!children || children.length === 0) {
            return '';
        }

        // If single child, unwrap and check if it needs further unwrapping
        if (children.length === 1) {
            const child = children[0];

            // After unwrapping reactive wrapper, check if child is also a plain span from text()
            // text() creates: <span id="r..."><span>value</span></span>
            // We want to unwrap both to get just "value"
            if (child && typeof child === 'object' && child.tagName === 'span') {
                const props = child.props;
                const hasNoProps = !props || Object.keys(props).length === 0;
                const hasSingleStringChild = child.children &&
                                             child.children.length === 1 &&
                                             typeof child.children[0] === 'string';

                if (hasNoProps && hasSingleStringChild) {
                    // This is the inner span from text(), unwrap it
                    return child.children[0];
                }
            }

            // Recursively unwrap in case of nested reactive wrappers
            return this.unwrapReactive(child);
        }

        // Multiple children - unwrap each and return array
        return children.map((c: Child) => this.unwrapReactive(c));
    }

    // Helper: Escape HTML special characters
    private escapeHtml(text: string): string {
        const htmlEscapes: Record<string, string> = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#x27;'
        };
        return text.replace(/[&<>"']/g, char => htmlEscapes[char]);
    }

    // Helper: Check if tag is self-closing
    private isSelfClosingTag(tagName: string): boolean {
        const selfClosingTags = new Set([
            'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
            'link', 'meta', 'param', 'source', 'track', 'wbr'
        ]);
        return selfClosingTags.has(tagName.toLowerCase());
    }

    // Helper: Convert props object to HTML attributes string
    private propsToAttributes(props: Props): string {
        const attrs: string[] = [];

        for (const key in props) {
            if (key === 'children' || key === 'dangerouslySetInnerHTML' || key === 'ref') {
                continue;
            }

            let value = props[key];

            // Resolve State objects in props
            value = this.resolveStateValue(value);

            if (value == null || value === false) continue;

            // Handle event handlers - skip them in SSR
            if (key.startsWith('on') && typeof value === 'function') {
                continue;
            }

            // Handle className and class
            if (key === 'className' || key === 'class') {
                const className = Array.isArray(value) ? value.join(' ') : value;
                if (className) {
                    attrs.push(`class="${this.escapeHtml(String(className))}"`);
                }
                continue;
            }

            // Handle style
            if (key === 'style') {
                const styleStr = this.styleToString(value);
                if (styleStr) {
                    attrs.push(`style="${this.escapeHtml(styleStr)}"`);
                }
                continue;
            }

            // Handle boolean attributes
            if (value === true) {
                attrs.push(key);
                continue;
            }

            // Handle regular attributes
            attrs.push(`${key}="${this.escapeHtml(String(value))}"`);
        }

        return attrs.join(' ');
    }

    // Helper: Convert style object to CSS string
    private styleToString(style: any): string {
        if (typeof style === 'string') {
            return style;
        }

        if (typeof style === 'object' && style !== null) {
            const styles: string[] = [];
            for (const key in style) {
                const cssKey = key.replace(/([A-Z])/g, '-$1').toLowerCase();
                styles.push(`${cssKey}:${style[key]}`);
            }
            return styles.join(';');
        }

        return '';
    }
}

export const domNode = new DomNode();

type ElementFactory = {
    (...children: Child[]): VNode;
    (props: Props | null, ...children: Child[]): VNode;
};

export const createElementFactory = (tag: string): ElementFactory => {
    return function(this: any, props?: Props | Child | null, ...rest: Child[]): VNode {
        // Fast path - no props
        if (arguments.length === 0) {
            return { tagName: tag, props: {}, children: [] };
        }

        // Handle case where props is not actually props
        let actualProps: Props = {};
        let startIndex = 1;

        // Check if first argument is actually a child (not props)
        const isState = props && typeof props === 'object' && 'value' in props && 'subscribe' in props;
        const isVNode = props && typeof props === 'object' && 'tagName' in props;
        const isChild = typeof props !== 'object' || Array.isArray(props) || props === null || isState || isVNode;

        if (isChild) {
            actualProps = {};
            startIndex = 0;
        } else {
            actualProps = props as Props;
        }

        const args: Child[] = startIndex === 0 ? [props as Child, ...rest] : rest;

        // Fast path - no children
        if (args.length === 0) {
            return { tagName: tag, props: actualProps, children: [] };
        }

        // Fast path - single child
        if (args.length === 1) {
            const child = args[0];
            if (child == null || child === false) {
                return { tagName: tag, props: actualProps, children: [] };
            }
            if (Array.isArray(child)) {
                // Single array argument - flatten it
                const flatChildren: Child[] = [];
                const len = child.length;
                for (let j = 0; j < len; j++) {
                    const c = child[j];
                    if (c != null && c !== false) {
                        flatChildren.push(c);
                    }
                }
                return { tagName: tag, props: actualProps, children: flatChildren };
            }
            return { tagName: tag, props: actualProps, children: [child] };
        }

        // Multiple children - collect them
        const flatChildren: Child[] = [];
        for (let i = 0; i < args.length; i++) {
            const child: Child = args[i];
            if (child == null || child === false) continue;

            if (Array.isArray(child)) {
                // Handle large arrays efficiently
                const len = child.length;
                for (let j = 0; j < len; j++) {
                    const c = child[j];
                    if (c != null && c !== false) {
                        flatChildren.push(c);
                    }
                }
            } else {
                flatChildren.push(child);
            }
        }

        return { tagName: tag, props: actualProps, children: flatChildren };
    } as ElementFactory;
};

// Helper functions
export const renderToHead = (...vNodes: Array<VNode | VNode[]>): HTMLHeadElement | null =>
    domNode.renderToHead(...vNodes);

export const addStyle = (css: string): HTMLStyleElement => domNode.addStyle(css);

export const addMeta = (attrs: Record<string, string>): HTMLMetaElement => domNode.addMeta(attrs);

export const addLink = (attrs: Record<string, string>): HTMLLinkElement => domNode.addLink(attrs);

export const setTitle = (text: string): string => domNode.setTitle(text);

// State management helpers
export const createState = <T>(initial: T, options?: StateOptions): State<T> =>
    domNode.createState(initial, options);

export const computed = <T extends any[], R>(
    states: { [K in keyof T]: State<T[K]> },
    fn: (...values: T) => R
): State<R> => domNode.computed(states, fn);

export const effect = (fn: () => void): void => domNode.effect(fn);

// Performance helpers
export const batchRender = (container: string | HTMLElement, vNodes: VNode[]): HTMLElement =>
    domNode.batchRender(container, vNodes);

export const renderChunked = (
    container: string | HTMLElement,
    vNodes: VNode[],
    chunkSize?: number,
    onProgress?: (current: number, total: number) => void
): HTMLElement => domNode.renderChunked(container, vNodes, chunkSize, onProgress);

export const createVirtualList = <T>(
    container: HTMLElement,
    items: T[],
    renderItem: (item: T, index: number) => VNode,
    itemHeight?: number,
    bufferSize?: number
): VirtualListController => domNode.createVirtualList(container, items, renderItem, itemHeight, bufferSize);

export const lazy = <T extends any[], R>(loadFn: () => Promise<(...args: T) => R>) =>
    domNode.lazy(loadFn);

export const cleanupUnused = (root: HTMLElement): number =>
    domNode.cleanupUnusedElements(root);

export const renderToString = (vNode: Child, options?: { pretty?: boolean; indent?: number }): string =>
    domNode.renderToString(vNode, options);

// Throttle helper
export const throttle = <T extends any[]>(fn: (...args: T) => void, delay: number): (...args: T) => void => {
    let timer: NodeJS.Timeout | null = null;
    return (...args: T): void => {
        if (!timer) {
            timer = setTimeout(() => {
                timer = null;
                fn(...args);
            }, delay);
        }
    };
};

// Debounce helper
export const debounce = <T extends any[]>(fn: (...args: T) => void, delay: number): (...args: T) => void => {
    let timer: NodeJS.Timeout | null = null;
    return (...args: T): void => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
};

// Reactive element helpers
export const reactive = <T>(state: State<T>, renderFn: (value: T) => VNode | Child): VNode => {
    let rafId: number | null = null;
    let elementRef: HTMLElement | SVGElement | null = null;
    let placeholder: Comment | null = null;
    let isInDOM = true;

    // Get initial render result to determine wrapper type
    const initialResult = renderFn(state.value);

    // Check if result is a VNode (object with tagName)
    const isVNodeResult = initialResult && typeof initialResult === 'object' && 'tagName' in initialResult;

    // Check if initial result is null
    const initialIsNull = initialResult == null || initialResult === false;

    state.subscribe(() => {
        if (rafId) cancelAnimationFrame(rafId);

        rafId = requestAnimationFrame(() => {
            if (!elementRef && !placeholder) return;

            const newResult = renderFn(state.value);
            const resultIsNull = newResult == null || newResult === false;

            if (resultIsNull) {
                // Remove element, insert placeholder
                if (isInDOM && elementRef) {
                    placeholder = document.createComment('reactive');
                    elementRef.parentNode?.replaceChild(placeholder, elementRef);
                    isInDOM = false;
                }
            } else {
                // Re-insert element if it was removed
                if (!isInDOM && placeholder && elementRef) {
                    placeholder.parentNode?.replaceChild(elementRef, placeholder);
                    placeholder = null;
                    isInDOM = true;
                }

                if (elementRef) {
                    const fragment = document.createDocumentFragment();

                    if (isVNodeResult && newResult && typeof newResult === 'object' && 'tagName' in newResult) {
                        const vnode = newResult as VNode;

                        // Update props/attributes on the element
                        const props = vnode.props;
                        for (const key in props) {
                            const value = props[key];
                            if (key === 'ref') continue; // Skip ref

                            if (key === 'class' || key === 'className') {
                                (elementRef as HTMLElement).className = Array.isArray(value) ? value.join(' ') : (value || '');
                            } else if (key === 'style' && typeof value === 'object') {
                                const s = (elementRef as HTMLElement).style;
                                for (const k in value) (s as any)[k] = value[k];
                            } else if (key.startsWith('on')) {
                                (elementRef as any)[key.toLowerCase()] = value;
                            } else if (value != null && value !== false) {
                                elementRef.setAttribute(key, String(value === true ? '' : value));
                            } else {
                                elementRef.removeAttribute(key);
                            }
                        }

                        // Render children
                        for (const child of vnode.children) {
                            domNode.renderToDOM(child, fragment);
                        }
                    } else {
                        domNode.renderToDOM(newResult, fragment);
                    }

                    elementRef.textContent = '';
                    elementRef.appendChild(fragment);
                    domNode['elementCache'].set(elementRef, true);
                }
            }
            rafId = null;
        });
    });

    // Ref callback to capture the element
    const refCallback = (el: HTMLElement | SVGElement) => {
        elementRef = el;
        // If initial result was null, remove immediately after render
        if (initialIsNull && el.parentNode) {
            placeholder = document.createComment('reactive');
            el.parentNode.replaceChild(placeholder, el);
            isInDOM = false;
        }
    };

    // If result is a VNode, use its tagName and props
    if (isVNodeResult) {
        const vnode = initialResult as VNode;
        return {
            tagName: vnode.tagName,
            props: { ...vnode.props, ref: refCallback },
            children: vnode.children
        };
    }

    // For primitives (string, number, null, etc.), use span wrapper
    return { tagName: 'span', props: { ref: refCallback }, children: [initialResult] };
};

// Reactive element with custom wrapper tag
export const reactiveAs = <T>(
    tagName: string,
    state: State<T>,
    renderFn: (value: T) => VNode | Child,
    props: Props = {}
): VNode => {
    let rafId: number | null = null;
    let elementRef: HTMLElement | SVGElement | null = null;

    state.subscribe(() => {
        if (rafId) cancelAnimationFrame(rafId);

        rafId = requestAnimationFrame(() => {
            if (elementRef) {
                const fragment = document.createDocumentFragment();
                const newResult = renderFn(state.value);

                if (newResult == null || newResult === false) {
                    (elementRef as HTMLElement).style.display = 'none';
                    elementRef.textContent = '';
                } else {
                    (elementRef as HTMLElement).style.display = '';
                    domNode.renderToDOM(newResult, fragment);
                    elementRef.textContent = '';
                    elementRef.appendChild(fragment);
                }
                domNode['elementCache'].set(elementRef, true);
            }
            rafId = null;
        });
    });

    const refCallback = (el: HTMLElement | SVGElement) => {
        elementRef = el;
    };

    return { tagName, props: { ...props, ref: refCallback }, children: [renderFn(state.value)] };
};

export const text = (state: State<any> | any): VNode | string =>
    (state && state.value !== undefined)
        ? reactive(state, v => ({ tagName: 'span', props: {}, children: [String(v)] }))
        : String(state);

export const bindValue = <T extends string | number>(state: State<T>): Props => ({
    value: state.value,
    oninput: (e: Event) => { state.value = (e.target as HTMLInputElement).value as T; }
});

export const bindChecked = (state: State<boolean>): Props => ({
    checked: state.value,
    onchange: (e: Event) => { state.value = (e.target as HTMLInputElement).checked; }
});

// ============================================================
// Router - Client-side routing without page reload
// ============================================================

export interface Route {
    path: string;
    component: (params: RouteParams) => VNode | Child;
    beforeEnter?: (to: RouteLocation, from: RouteLocation | null) => boolean | string | void;
}

export interface RouteParams {
    [key: string]: string;
}

export interface RouteLocation {
    path: string;
    params: RouteParams;
    query: Record<string, string>;
    hash: string;
}

export interface RouterOptions {
    mode?: 'history' | 'hash';
    base?: string;
    routes: Route[];
    notFound?: (params: RouteParams) => VNode | Child;
}

export interface Router {
    currentRoute: State<RouteLocation>;
    push: (path: string) => void;
    replace: (path: string) => void;
    back: () => void;
    forward: () => void;
    go: (delta: number) => void;
    beforeEach: (guard: (to: RouteLocation, from: RouteLocation | null) => boolean | string | void) => void;
    destroy: () => void;
}

export function createRouter(options: RouterOptions): Router {
    const { mode = 'history', base = '', routes } = options;
    const globalGuards: Array<(to: RouteLocation, from: RouteLocation | null) => boolean | string | void> = [];

    // Parse query string
    const parseQuery = (search: string): Record<string, string> => {
        const query: Record<string, string> = {};
        const params = new URLSearchParams(search);
        params.forEach((value, key) => { query[key] = value; });
        return query;
    };

    // Get current path based on mode
    const getCurrentPath = (): string => {
        if (mode === 'hash') {
            return window.location.hash.slice(1) || '/';
        }
        return window.location.pathname.replace(base, '') || '/';
    };

    // Parse path to RouteLocation
    const parseLocation = (path: string): RouteLocation => {
        const [pathPart, queryPart = ''] = path.split('?');
        const [cleanPath, hash = ''] = pathPart.split('#');
        return {
            path: cleanPath || '/',
            params: {},
            query: parseQuery(queryPart),
            hash: hash ? '#' + hash : ''
        };
    };

    // Match route pattern (supports :param and *)
    const matchRoute = (pattern: string, path: string): RouteParams | null => {
        const patternParts = pattern.split('/').filter(Boolean);
        const pathParts = path.split('/').filter(Boolean);

        // Handle wildcard
        if (pattern.endsWith('*')) {
            const basePattern = pattern.slice(0, -1);
            if (path.startsWith(basePattern) || basePattern === '/') {
                return { '*': path.slice(basePattern.length) };
            }
        }

        if (patternParts.length !== pathParts.length) return null;

        const params: RouteParams = {};
        for (let i = 0; i < patternParts.length; i++) {
            const patternPart = patternParts[i];
            const pathPart = pathParts[i];

            if (patternPart.startsWith(':')) {
                params[patternPart.slice(1)] = decodeURIComponent(pathPart);
            } else if (patternPart !== pathPart) {
                return null;
            }
        }
        return params;
    };

    // Find matching route
    const findRoute = (path: string): { route: Route; params: RouteParams } | null => {
        for (const route of routes) {
            const params = matchRoute(route.path, path);
            if (params !== null) {
                return { route, params };
            }
        }
        return null;
    };

    // Current route state
    const currentRoute = domNode.createState<RouteLocation>(parseLocation(getCurrentPath()));

    // Navigate to path
    const navigate = (path: string, replace = false): void => {
        const location = parseLocation(path);
        const match = findRoute(location.path);

        if (match) {
            location.params = match.params;
        }

        // Run global guards
        for (const guard of globalGuards) {
            const result = guard(location, currentRoute.value);
            if (result === false) return;
            if (typeof result === 'string') {
                navigate(result, replace);
                return;
            }
        }

        // Run route-specific guard
        if (match?.route.beforeEnter) {
            const result = match.route.beforeEnter(location, currentRoute.value);
            if (result === false) return;
            if (typeof result === 'string') {
                navigate(result, replace);
                return;
            }
        }

        // Update URL
        const url = mode === 'hash' ? '#' + path : base + path;
        if (replace) {
            window.history.replaceState({ path }, '', url);
        } else {
            window.history.pushState({ path }, '', url);
        }

        // Update state
        currentRoute.value = location;
    };

    // Handle popstate (back/forward)
    const handlePopState = (): void => {
        const path = getCurrentPath();
        const location = parseLocation(path);
        const match = findRoute(location.path);
        if (match) {
            location.params = match.params;
        }
        currentRoute.value = location;
    };

    // Listen to popstate
    if (typeof window !== 'undefined') {
        window.addEventListener('popstate', handlePopState);
    }

    return {
        currentRoute,
        push: (path: string) => navigate(path, false),
        replace: (path: string) => navigate(path, true),
        back: () => window.history.back(),
        forward: () => window.history.forward(),
        go: (delta: number) => window.history.go(delta),
        beforeEach: (guard) => { globalGuards.push(guard); },
        destroy: () => {
            if (typeof window !== 'undefined') {
                window.removeEventListener('popstate', handlePopState);
            }
            currentRoute.destroy();
        }
    };
}

// RouterView component - renders current route
export function createRouterView(router: Router, options: RouterOptions): () => VNode {
    const { routes, notFound } = options;

    return (): VNode => {
        const location = router.currentRoute.value;
        const match = routes.find(r => matchRoute(r.path, location.path) !== null);

        if (match) {
            const params = matchRoute(match.path, location.path) || {};
            const component = match.component({ ...params, ...location.query });
            if (typeof component === 'object' && component !== null && 'tagName' in component) {
                return component as VNode;
            }
            return { tagName: 'span', props: {}, children: [component] };
        }

        if (notFound) {
            const component = notFound(location.params);
            if (typeof component === 'object' && component !== null && 'tagName' in component) {
                return component as VNode;
            }
            return { tagName: 'span', props: {}, children: [component] };
        }

        return { tagName: 'div', props: {}, children: ['404 - Not Found'] };
    };
}

// Helper to match route (exported for createRouterView)
function matchRoute(pattern: string, path: string): RouteParams | null {
    const patternParts = pattern.split('/').filter(Boolean);
    const pathParts = path.split('/').filter(Boolean);

    if (pattern.endsWith('*')) {
        const basePattern = pattern.slice(0, -1);
        if (path.startsWith(basePattern) || basePattern === '/' || pattern === '*') {
            return { '*': path.slice(basePattern.length) };
        }
    }

    if (patternParts.length !== pathParts.length) return null;

    const params: RouteParams = {};
    for (let i = 0; i < patternParts.length; i++) {
        const patternPart = patternParts[i];
        const pathPart = pathParts[i];

        if (patternPart.startsWith(':')) {
            params[patternPart.slice(1)] = decodeURIComponent(pathPart);
        } else if (patternPart !== pathPart) {
            return null;
        }
    }
    return params;
}

// Link component - prevents default and uses router
export const routerLink = (router: Router, props: Props & { to: string }, ...children: Child[]): VNode => {
    return {
        tagName: 'a',
        props: {
            ...props,
            href: props.to,
            onclick: (e: MouseEvent) => {
                e.preventDefault();
                router.push(props.to);
            }
        },
        children
    };
};

// Create all elements - optimized with array
const tags = [
    'html', 'head', 'body', 'title', 'base', 'link', 'meta', 'style',
    'address', 'article', 'aside', 'footer', 'header', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'main', 'nav', 'section',
    'blockquote', 'dd', 'div', 'dl', 'dt', 'figcaption', 'figure', 'hr', 'li', 'ol', 'p', 'pre', 'ul',
    'a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'mark', 'q',
    'rp', 'rt', 'ruby', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'wbr',
    'area', 'audio', 'img', 'map', 'track', 'video',
    'embed', 'iframe', 'object', 'param', 'picture', 'portal', 'source',
    'canvas', 'noscript', 'script',
    'del', 'ins',
    'caption', 'col', 'colgroup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr',
    'button', 'datalist', 'fieldset', 'form', 'input', 'label', 'legend', 'meter',
    'optgroup', 'option', 'output', 'progress', 'select', 'textarea',
    'details', 'dialog', 'menu', 'summary',
    'slot', 'template'
] as const;

const svgTags = [
    'svg', 'circle', 'rect', 'path', 'line', 'polyline', 'polygon', 'ellipse', 'g', 'text', 'tspan',
    'defs', 'linearGradient', 'radialGradient', 'stop', 'pattern', 'mask', 'clipPath', 'use', 'symbol',
    'marker', 'image', 'foreignObject', 'animate', 'animateTransform', 'animateMotion', 'set', 'filter',
    'feBlend', 'feColorMatrix', 'feComponentTransfer', 'feComposite', 'feConvolveMatrix', 'feDiffuseLighting',
    'feDisplacementMap', 'feFlood', 'feGaussianBlur', 'feMorphology', 'feOffset', 'feSpecularLighting',
    'feTile', 'feTurbulence'
] as const;

const mathTags = [
    'math', 'mi', 'mn', 'mo', 'ms', 'mtext', 'mrow', 'mfrac', 'msqrt', 'mroot', 'msub', 'msup'
] as const;

type Elements = {
    [K in typeof tags[number]]: ElementFactory;
} & {
    [K in typeof svgTags[number] as `svg${Capitalize<K>}`]: ElementFactory;
} & {
    [K in typeof mathTags[number] as `math${Capitalize<K>}`]: ElementFactory;
} & {
    varElement: ElementFactory;
};

const elements: Partial<Elements> = {};

tags.forEach(tag => {
    (elements as any)[tag] = createElementFactory(tag);
});

svgTags.forEach(tag => {
    const name = 'svg' + tag.charAt(0).toUpperCase() + tag.slice(1);
    (elements as any)[name] = createElementFactory(tag);
});

mathTags.forEach(tag => {
    const name = 'math' + tag.charAt(0).toUpperCase() + tag.slice(1);
    (elements as any)[name] = createElementFactory(tag);
});

(elements as any).varElement = createElementFactory('var');

// Export all element factories
export const {
    html, head, body, title, base, link, meta, style,
    address, article, aside, footer, header, h1, h2, h3, h4, h5, h6, main, nav, section,
    blockquote, dd, div, dl, dt, figcaption, figure, hr, li, ol, p, pre, ul,
    a, abbr, b, bdi, bdo, br, cite, code, data, dfn, em, i, kbd, mark, q,
    rp, rt, ruby, s, samp, small, span, strong, sub, sup, time, u, wbr,
    area, audio, img, map, track, video,
    embed, iframe, object, param, picture, portal, source,
    canvas, noscript, script,
    del, ins,
    caption, col, colgroup, table, tbody, td, tfoot, th, thead, tr,
    button, datalist, fieldset, form, input, label, legend, meter,
    optgroup, option, output, progress, select, textarea,
    details, dialog, menu, summary,
    slot, template,
    svgSvg, svgCircle, svgRect, svgPath, svgLine, svgPolyline, svgPolygon, svgEllipse, svgG, svgText, svgTspan,
    svgDefs, svgLinearGradient, svgRadialGradient, svgStop, svgPattern, svgMask, svgClipPath, svgUse, svgSymbol,
    svgMarker, svgImage, svgForeignObject, svgAnimate, svgAnimateTransform, svgAnimateMotion, svgSet, svgFilter,
    svgFeBlend, svgFeColorMatrix, svgFeComponentTransfer, svgFeComposite, svgFeConvolveMatrix, svgFeDiffuseLighting,
    svgFeDisplacementMap, svgFeFlood, svgFeGaussianBlur, svgFeMorphology, svgFeOffset, svgFeSpecularLighting,
    svgFeTile, svgFeTurbulence,
    mathMath, mathMi, mathMn, mathMo, mathMs, mathMtext, mathMrow, mathMfrac, mathMsqrt, mathMroot, mathMsub, mathMsup,
    varElement
} = elements as Elements;

// Browser export
if (typeof window !== 'undefined') {
    Object.assign(window, {
        domNode,
        createElementFactory,
        renderToHead,
        addStyle,
        addMeta,
        addLink,
        setTitle,
        createState,
        computed,
        effect,
        reactive,
        reactiveAs,
        text,
        bindValue,
        bindChecked,
        batchRender,
        renderChunked,
        createVirtualList,
        lazy,
        cleanupUnused,
        renderToString,
        throttle,
        debounce,
        // Router
        createRouter,
        createRouterView,
        routerLink,
        ...elements
    });
}
