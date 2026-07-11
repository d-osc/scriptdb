/**
 * Output Panel Component
 * Displays output and console logs with resize functionality
 */

import { div, button, span, pre } from '@elitjs/el'
import { reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { OutputItem } from '../types'
import type { ConsoleLog } from '../console'
import { renderInlineValue, renderTreeValue } from '../utils'

export interface OutputPanelProps {
  showOutputPanel: State<boolean>
  outputPanelHeight: State<number>
  activeOutputTab: State<'output' | 'console'>
  outputItems: State<OutputItem[]>
  consoleLogs: State<ConsoleLog[]>
  expandedObjects: State<Record<string, boolean>>

  onResizeMouseDown: (e: MouseEvent) => void
  onToggleOutputPanel: () => void
  onClearConsoleLogs: () => void
  onToggleConsoleLog: (logId: string) => void
  onToggleConsoleObjectExpand: (objectId: string, e?: MouseEvent) => void
  onToggleOutputObjectExpand: (objectId: string, e?: MouseEvent) => void
}

export function OutputPanel({
  showOutputPanel,
  outputPanelHeight,
  activeOutputTab,
  outputItems,
  consoleLogs,
  expandedObjects,
  onResizeMouseDown,
  onToggleOutputPanel,
  onClearConsoleLogs,
  onToggleConsoleLog,
  onToggleConsoleObjectExpand,
  onToggleOutputObjectExpand
}: OutputPanelProps) {
  return reactive(showOutputPanel, (show) => show ? div({
      class: 'output-panel',
      style: `height: ${outputPanelHeight.value}px`
    },
    div({
      class: 'resize-bar',
      onmousedown: onResizeMouseDown
    }),
    div({ class: 'output-header' },
      div({ class: 'output-tabs' },
        reactive(activeOutputTab, (activeTab) => button({
          class: activeTab === 'output' ? 'output-tab active' : 'output-tab',
          onclick: () => activeOutputTab.value = 'output'
        }, span('Output'))),
        reactive(activeOutputTab, (activeTab) => button({
          class: activeTab === 'console' ? 'output-tab active' : 'output-tab',
          onclick: () => activeOutputTab.value = 'console'
        }, span('Console')))
      ),
      div({ class: 'output-header-actions' },
        reactive(activeOutputTab, (activeTab) => activeTab === 'console' ? button({
          class: 'clear-shell-btn',
          onclick: onClearConsoleLogs,
          title: 'Clear console'
        }, span('Clear')) : null),
        button({
          class: 'toggle-output-btn',
          onclick: onToggleOutputPanel,
          title: 'Hide Panel (Ctrl+`)'
        }, span('×'))
      )
    ),
    reactive(activeOutputTab, (activeTab) =>
      activeTab === 'output'
        ? div({ class: 'output-container' },
            reactive(outputItems, (items) => {
              if (items.length === 0) {
                return pre({ class: 'output' }, '')
              }

              const item = items[0]
              const data = item.data
              const expanded = item.expanded

              if (data === null || data === undefined) {
                return pre({ class: 'output' }, '')
              }
              if (typeof data === 'string') {
                return pre({ class: 'output' }, data)
              }
              return div({ class: 'tree-view' },
                ...renderTreeValue(data, 'root', expanded, 0, onToggleOutputObjectExpand)
              )
            })
          )
        : div({ class: 'console-container' },
            reactive(consoleLogs, (logs) =>
              reactive(expandedObjects, (expanded) =>
                div({ class: 'console-logs' },
                  ...logs.map(log =>
                    div({
                      class: `console-log console-${log.type}`
                    },
                      div({
                        class: 'console-log-header',
                        onclick: () => onToggleConsoleLog(log.id)
                      },
                        span({ class: 'console-expand-icon' }, log.expanded ? '▼' : '▶'),
                        span({ class: 'console-log-type' }, log.type.toUpperCase()),
                        span({ class: 'console-log-time' }, new Date(log.timestamp).toLocaleTimeString())
                      ),
                      log.expanded ? div({ class: 'console-log-content' },
                        ...log.data.map((item, index) => {
                          const itemId = `${log.id}-item-${index}`
                          const isObject = typeof item === 'object' && item !== null

                          if (isObject) {
                            return div({ class: 'tree-view', style: 'padding: 0.25rem; background: transparent;' },
                              ...renderTreeValue(item, itemId, expanded, 0, onToggleConsoleObjectExpand)
                            )
                          }

                          return div({ class: 'tree-line', style: 'padding: 0.25rem;' },
                            renderInlineValue(item)
                          )
                        })
                      ) : null
                    )
                  )
                )
              )
            )
          )
    )
  ) : null)
}
