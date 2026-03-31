export interface DatabaseItem {
  name: string
}

export interface EditorTab {
  id: string
  label: string
  content: string
  database?: string
  isDirty: boolean
  modelUri?: string
}

export interface ConsoleLog {
  id: string
  timestamp: number
  type: 'log' | 'warn' | 'error' | 'info'
  data: any[]
  expanded: boolean
}

export interface OutputItem {
  id: string
  data: any
  expanded: Record<string, boolean>
}

export interface ShellHistoryEntry {
  command: string
  output: string
}

export type OutputTabType = 'output' | 'shell' | 'console'
