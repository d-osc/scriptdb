import { div, span } from '@elitjs/el'
import type { VNode } from '@elitjs/core'

/**
 * Sanitize database name to only contain alphanumeric, hyphens, and underscores
 */
export function sanitizeDatabaseName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_')
}

/**
 * Show prompt dialog using custom dialog or native prompt as fallback
 */
export function showPrompt(
  message: string,
  defaultValue: string,
  onConfirm: (value: string) => void,
  dialogCallbacks?: DialogCallbacks
): void {
  if (dialogCallbacks) {
    dialogCallbacks.showInput({
      title: 'Input',
      message,
      value: defaultValue,
      onConfirm
    })
  } else {
    // Fallback to native prompt
    const result = prompt(message, defaultValue)
    if (result !== null) {
      onConfirm(result)
    }
  }
}

/**
 * Dialog callbacks for showing confirmation and input dialogs
 */
export interface DialogCallbacks {
  showConfirm: (params: {
    title: string
    message: string
    onConfirm: () => void
    onCancel?: () => void
  }) => void
  showInput: (params: {
    title: string
    message: string
    value: string
    placeholder?: string
    onConfirm: (value: string) => void
    onCancel?: () => void
  }) => void
}

/**
 * Check if a database name needs sanitization and confirm with user
 * Returns true if sanitized name matches original, otherwise shows dialog
 * Returns false if dialog was shown (caller should wait for callback)
 */
export function confirmSanitizedName(
  original: string,
  sanitized: string,
  onConfirm: () => void,
  onCancel?: () => void,
  dialogCallbacks?: DialogCallbacks
): boolean {
  if (sanitized === original) {
    onConfirm()
    return true
  }

  if (dialogCallbacks) {
    dialogCallbacks.showConfirm({
      title: 'Sanitize Database Name?',
      message: `Database names can only contain letters, numbers, hyphens, and underscores.\n\nOriginal: "${original}"\nSanitized: "${sanitized}"\n\nContinue with sanitized name?`,
      onConfirm,
      onCancel
    })
    return false // Dialog was shown, don't proceed yet
  }

  // Fallback to native confirm if no dialog callbacks provided
  const confirmed = confirm(
    `Database names can only contain letters, numbers, hyphens, and underscores.\n\n` +
    `Original: "${original}"\n` +
    `Sanitized: "${sanitized}"\n\n` +
    `Continue with sanitized name?`
  )
  if (confirmed) {
    onConfirm()
  }
  return confirmed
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
