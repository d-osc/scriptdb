/**
 * Context Menu Component
 * Right-click menu with editor actions
 */

import { div, button, span } from '@elitjs/el'
import { reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type BrowserClient from '@scriptdb/browser-client'
import { PlayIcon } from '../icons'

export interface ContextMenuProps {
  showContextMenu: State<boolean>
  contextMenuX: State<number>
  contextMenuY: State<number>
  client: State<BrowserClient | null>

  onExecuteFromMenu: () => void
  onSaveToDatabase: () => void
  onCut: () => void
  onCopy: () => void
  onPaste: () => void
  onFind: () => void
  onReplace: () => void
  onFormatDocument: () => void
}

export function ContextMenu({
  showContextMenu,
  contextMenuX,
  contextMenuY,
  client,
  onExecuteFromMenu,
  onSaveToDatabase,
  onCut,
  onCopy,
  onPaste,
  onFind,
  onReplace,
  onFormatDocument
}: ContextMenuProps) {
  return reactive(showContextMenu, (show) => show ? div({
    class: 'context-menu',
    style: {
      position: 'fixed',
      left: `${contextMenuX.value}px`,
      top: `${contextMenuY.value}px`
    },
    onclick: (e: Event) => e.stopPropagation()
  },
    button({
      class: 'context-menu-item',
      disabled: !client.value,
      onclick: onExecuteFromMenu
    },
      PlayIcon(14),
      span('Execute')
    ),
    button({
      class: 'context-menu-item',
      disabled: !client.value,
      onclick: onSaveToDatabase
    }, span('Save to Database')),
    div({ class: 'context-menu-separator' }),
    button({
      class: 'context-menu-item',
      onclick: onCut
    }, span('Cut')),
    button({
      class: 'context-menu-item',
      onclick: onCopy
    }, span('Copy')),
    button({
      class: 'context-menu-item',
      onclick: onPaste
    }, span('Paste')),
    div({ class: 'context-menu-separator' }),
    button({
      class: 'context-menu-item',
      onclick: onFind
    }, span('Find')),
    button({
      class: 'context-menu-item',
      onclick: onReplace
    }, span('Replace')),
    div({ class: 'context-menu-separator' }),
    button({
      class: 'context-menu-item',
      onclick: onFormatDocument
    }, span('Format Document'))
  ) : null)
}
