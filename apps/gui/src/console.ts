/**
 * Console and Output Panel Functions
 * Handles console logs, output display, and panel management
 */

import type { OutputItem } from './types'
import type { State } from '@elitjs/core'

export interface ConsoleLog {
  id: string
  timestamp: number
  type: 'log' | 'warn' | 'error' | 'info'
  data: any[]
  expanded: boolean
}

export function addConsoleLog(
  consoleLogs: State<ConsoleLog[]>,
  type: 'log' | 'warn' | 'error' | 'info',
  data: any[]
) {
  const newLog: ConsoleLog = {
    id: `log-${Date.now()}-${Math.random()}`,
    timestamp: Date.now(),
    type,
    data,
    expanded: true
  }
  consoleLogs.value = [...consoleLogs.value, newLog]
}

export function toggleConsoleLog(
  logId: string,
  consoleLogs: State<ConsoleLog[]>
) {
  consoleLogs.value = consoleLogs.value.map(log =>
    log.id === logId ? { ...log, expanded: !log.expanded } : log
  )
}

export function clearConsoleLogs(consoleLogs: State<ConsoleLog[]>) {
  consoleLogs.value = []
}

export function toggleConsoleObjectExpand(
  objectId: string,
  expandedObjects: State<Record<string, boolean>>,
  consoleLogs: State<ConsoleLog[]>,
  e?: MouseEvent
) {
  if (e) {
    e.stopPropagation()
  }
  const current = expandedObjects.value[objectId]
  expandedObjects.value = {
    ...expandedObjects.value,
    [objectId]: !current
  }
  // Force re-render by updating consoleLogs
  consoleLogs.value = [...consoleLogs.value]
}

export function toggleOutputObjectExpand(
  objectId: string,
  outputItems: State<OutputItem[]>,
  e?: MouseEvent
) {
  if (e) {
    e.stopPropagation()
  }

  if (outputItems.value.length === 0) return

  const item = outputItems.value[0]
  const current = item.expanded[objectId]

  // Update expanded state and force re-render with array copy
  outputItems.value = [{
    ...item,
    expanded: {
      ...item.expanded,
      [objectId]: !current
    }
  }]
}

export function toggleOutputPanel(showOutputPanel: State<boolean>) {
  showOutputPanel.value = !showOutputPanel.value
}

// Resize output panel
export interface ResizeState {
  startY: number
  startHeight: number
  outputPanelElement: HTMLElement | null
  mouseMoveHandler: ((e: MouseEvent) => void) | null
  mouseUpHandler: (() => void) | null
  isResizing: State<boolean>
  outputPanelHeight: State<number>
}

export function createConsoleController(params: {
  consoleLogs: State<ConsoleLog[]>
  expandedObjects: State<Record<string, boolean>>
  outputItems: State<OutputItem[]>
  showOutputPanel: State<boolean>
  isResizing: State<boolean>
  outputPanelHeight: State<number>
}) {
  const resizeState: ResizeState = {
    startY: 0,
    startHeight: 0,
    outputPanelElement: null,
    mouseMoveHandler: null,
    mouseUpHandler: null,
    isResizing: params.isResizing,
    outputPanelHeight: params.outputPanelHeight
  }

  return {
    addConsoleLog: (type: 'log' | 'warn' | 'error' | 'info', data: any[]) => {
      addConsoleLog(params.consoleLogs, type, data)
    },
    toggleConsoleLog: (logId: string) => {
      toggleConsoleLog(logId, params.consoleLogs)
    },
    clearConsoleLogs: () => {
      clearConsoleLogs(params.consoleLogs)
    },
    toggleConsoleObjectExpand: (objectId: string, event?: MouseEvent) => {
      toggleConsoleObjectExpand(objectId, params.expandedObjects, params.consoleLogs, event)
    },
    toggleOutputObjectExpand: (objectId: string, event?: MouseEvent) => {
      toggleOutputObjectExpand(objectId, params.outputItems, event)
    },
    toggleOutputPanel: () => {
      toggleOutputPanel(params.showOutputPanel)
    },
    handleResizeMouseDown: (event: MouseEvent) => {
      handleResizeMouseDown(resizeState, event)
    }
  }
}

export function handleResizeMouseDown(resizeState: ResizeState, e: MouseEvent) {
  e.preventDefault()
  e.stopPropagation()

  // Find the output panel element
  const target = e.target as HTMLElement
  resizeState.outputPanelElement = target.closest('.output-panel') as HTMLElement

  if (!resizeState.outputPanelElement) return

  resizeState.isResizing.value = true
  resizeState.startY = e.clientY
  resizeState.startHeight = resizeState.outputPanelElement.offsetHeight

  resizeState.mouseMoveHandler = (e: MouseEvent) => {
    if (!resizeState.isResizing.value || !resizeState.outputPanelElement) return
    e.preventDefault()
    const deltaY = resizeState.startY - e.clientY
    const newHeight = Math.max(100, Math.min(600, resizeState.startHeight + deltaY))

    // Update DOM directly
    resizeState.outputPanelElement.style.height = `${newHeight}px`
    resizeState.outputPanelHeight.value = newHeight
  }

  resizeState.mouseUpHandler = () => {
    resizeState.isResizing.value = false
    if (resizeState.mouseMoveHandler) {
      document.removeEventListener('mousemove', resizeState.mouseMoveHandler)
    }
    if (resizeState.mouseUpHandler) {
      document.removeEventListener('mouseup', resizeState.mouseUpHandler)
    }
    resizeState.mouseMoveHandler = null
    resizeState.mouseUpHandler = null
    resizeState.outputPanelElement = null
  }

  document.addEventListener('mousemove', resizeState.mouseMoveHandler)
  document.addEventListener('mouseup', resizeState.mouseUpHandler)
}
