import { div, span } from 'elit/el'
import type { VNode } from 'elit'

/**
 * Sanitize database name to only contain alphanumeric, hyphens, and underscores
 */
export function sanitizeDatabaseName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_')
}

/**
 * Check if a database name needs sanitization and confirm with user
 */
export function confirmSanitizedName(original: string, sanitized: string): boolean {
  if (sanitized === original) return true

  return confirm(
    `Database names can only contain letters, numbers, hyphens, and underscores.\n\n` +
    `Original: "${original}"\n` +
    `Sanitized: "${sanitized}"\n\n` +
    `Continue with sanitized name?`
  )
}

/**
 * Render inline primitive value (no div wrapper)
 */
export function renderInlineValue(value: any): VNode {
  if (value === null) {
    return span({ class: 'tree-null' }, 'null')
  }
  if (value === undefined) {
    return span({ class: 'tree-undefined' }, 'undefined')
  }
  if (typeof value === 'string') {
    return span({ class: 'tree-string' }, `"${value}"`)
  }
  if (typeof value === 'number') {
    return span({ class: 'tree-number' }, String(value))
  }
  if (typeof value === 'boolean') {
    return span({ class: 'tree-boolean' }, String(value))
  }
  return span({}, String(value))
}

/**
 * Render tree view like VSCode editor
 */
export function renderTreeValue(
  value: any,
  path: string,
  expanded: Record<string, boolean>,
  indent: number = 0,
  toggleFn: (objectId: string, e?: MouseEvent) => void
): VNode[] {
  const indentStyle = `padding-left: ${indent * 20}px`

  // Handle primitives
  if (value === null || value === undefined) {
    return [div({ class: 'tree-line', style: indentStyle }, renderInlineValue(value))]
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return [div({ class: 'tree-line', style: indentStyle }, renderInlineValue(value))]
  }

  // Handle arrays
  if (Array.isArray(value)) {
    const itemId = `output-${path}`
    const isExpanded = expanded[itemId] === true
    const result: VNode[] = []

    result.push(
      div({
        class: 'tree-node',
        style: indentStyle,
        onclick: (e: MouseEvent) => toggleFn(itemId, e)
      },
        span({ class: 'tree-expand-icon' }, isExpanded ? '▼' : '▶'),
        span({ class: 'tree-bracket' }, '['),
        span({ class: 'tree-preview' }, isExpanded ? '' : `${value.length} items`),
        span({ class: 'tree-bracket' }, isExpanded ? '' : ']')
      )
    )

    if (isExpanded) {
      value.forEach((item, index) => {
        const itemPath = `${path}-${index}`
        const isComplex = item !== null && typeof item === 'object'

        if (isComplex) {
          result.push(
            div({ class: 'tree-line', style: `padding-left: ${(indent + 1) * 20}px` },
              span({ class: 'tree-key' }, `${index}: `)
            )
          )
          const itemNodes = renderTreeValue(item, itemPath, expanded, indent + 1, toggleFn)
          result.push(...itemNodes)
        } else {
          result.push(
            div({ class: 'tree-line', style: `padding-left: ${(indent + 1) * 20}px` },
              span({ class: 'tree-key' }, `${index}: `),
              renderInlineValue(item)
            )
          )
        }
      })

      result.push(
        div({ class: 'tree-line', style: indentStyle }, span({ class: 'tree-bracket' }, ']'))
      )
    }

    return result
  }

  // Handle objects
  if (typeof value === 'object') {
    const itemId = `output-${path}`
    const isExpanded = expanded[itemId] === true
    const keys = Object.keys(value)
    const result: VNode[] = []

    result.push(
      div({
        class: 'tree-node',
        style: indentStyle,
        onclick: (e: MouseEvent) => toggleFn(itemId, e)
      },
        span({ class: 'tree-expand-icon' }, isExpanded ? '▼' : '▶'),
        span({ class: 'tree-bracket' }, '{'),
        span({ class: 'tree-preview' }, isExpanded ? '' : `${keys.length} properties`),
        span({ class: 'tree-bracket' }, isExpanded ? '' : '}')
      )
    )

    if (isExpanded) {
      keys.forEach((key) => {
        const propValue = value[key]
        const propPath = `${path}-${key}`
        const isComplex = propValue !== null && typeof propValue === 'object'

        if (isComplex) {
          result.push(
            div({ class: 'tree-line', style: `padding-left: ${(indent + 1) * 20}px` },
              span({ class: 'tree-key' }, `${key}: `)
            )
          )
          const nestedNodes = renderTreeValue(propValue, propPath, expanded, indent + 1, toggleFn)
          result.push(...nestedNodes)
        } else {
          result.push(
            div({ class: 'tree-line', style: `padding-left: ${(indent + 1) * 20}px` },
              span({ class: 'tree-key' }, `${key}: `),
              renderInlineValue(propValue)
            )
          )
        }
      })

      result.push(
        div({ class: 'tree-line', style: indentStyle }, span({ class: 'tree-bracket' }, '}'))
      )
    }

    return result
  }

  return [div({ class: 'tree-primitive', style: indentStyle }, String(value))]
}
