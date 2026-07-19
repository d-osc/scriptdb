/**
 * Context Menu Functions
 * Handles right-click context menu in editor
 */

import type * as Monaco from 'monaco-editor'
import type { State } from '@elitjs/core'

export interface ContextMenuState {
  show: State<boolean>
  x: State<number>
  y: State<number>
}

export function createContextMenuController(params: {
  state: ContextMenuState
  getEditor: () => Monaco.editor.IStandaloneCodeEditor | null
  executeCode: () => void
  saveToDatabase: () => void | Promise<void>
}) {
  return {
    closeContextMenu: () => {
      closeContextMenu(params.state)
    },
    handleExecuteFromMenu: () => {
      handleExecuteFromMenu(params.state, params.executeCode)
    },
    handleCut: () => {
      handleCut(params.state, params.getEditor())
    },
    handleCopy: () => {
      handleCopy(params.state, params.getEditor())
    },
    handlePaste: () => {
      handlePaste(params.state, params.getEditor())
    },
    handleFind: () => {
      handleFind(params.state, params.getEditor())
    },
    handleReplace: () => {
      handleReplace(params.state, params.getEditor())
    },
    handleFormatDocument: () => {
      handleFormatDocument(params.state, params.getEditor())
    },
    handleSaveToDatabase: () => {
      closeContextMenu(params.state)
      void params.saveToDatabase()
    }
  }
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
