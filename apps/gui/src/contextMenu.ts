/**
 * Context Menu Functions
 * Handles right-click context menu in editor
 */

import type * as Monaco from 'monaco-editor'
import type { State } from 'elit'

export interface ContextMenuState {
  show: State<boolean>
  x: State<number>
  y: State<number>
}

export function openContextMenu(
  state: ContextMenuState,
  e: MouseEvent
) {
  e.preventDefault()
  state.x.value = e.clientX
  state.y.value = e.clientY
  state.show.value = true
}

export function closeContextMenu(state: ContextMenuState) {
  state.show.value = false
}

export function handleExecuteFromMenu(
  state: ContextMenuState,
  executeCode: () => void
) {
  closeContextMenu(state)
  executeCode()
}

export function handleCut(
  state: ContextMenuState,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null
) {
  closeContextMenu(state)
  if (editorInstance) {
    editorInstance.trigger('keyboard', 'editor.action.clipboardCutAction', null)
  }
}

export function handleCopy(
  state: ContextMenuState,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null
) {
  closeContextMenu(state)
  if (editorInstance) {
    editorInstance.trigger('keyboard', 'editor.action.clipboardCopyAction', null)
  }
}

export function handlePaste(
  state: ContextMenuState,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null
) {
  closeContextMenu(state)
  if (editorInstance) {
    editorInstance.trigger('keyboard', 'editor.action.clipboardPasteAction', null)
  }
}

export function handleFind(
  state: ContextMenuState,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null
) {
  closeContextMenu(state)
  if (editorInstance) {
    editorInstance.trigger('keyboard', 'actions.find', null)
  }
}

export function handleReplace(
  state: ContextMenuState,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null
) {
  closeContextMenu(state)
  if (editorInstance) {
    editorInstance.trigger('keyboard', 'editor.action.startFindReplaceAction', null)
  }
}

export function handleFormatDocument(
  state: ContextMenuState,
  editorInstance: Monaco.editor.IStandaloneCodeEditor | null
) {
  closeContextMenu(state)
  if (editorInstance) {
    editorInstance.trigger('keyboard', 'editor.action.formatDocument', null)
  }
}
