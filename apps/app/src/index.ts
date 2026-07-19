import { div, html, head, body, title, link, script, meta } from '@elitjs/el';

export const client = html(
    head(
        title('ScriptDB GUI'),
        link({ rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' }),
        meta({ charset: 'UTF-8' }),
        meta({ name: 'viewport', content: 'width=device-width, initial-scale=1.0' }),
        link({ rel: 'stylesheet','data-name':'vs/editor/editor.main', href: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.0/min/vs/editor/editor.main.css' }),

    ),
    body(
        div({ id: 'root' }),
        script({ dangerouslySetInnerHTML: { __html: "var require = { paths:{ vs:'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.0/min/vs'}};" } }),
        script({ src: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.0/min/vs/loader.min.js' }),
        script({ src: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.0/min/vs/editor/editor.main.js' }),
        script({ type: 'module', src: '/src/main.ts' })
    )
);