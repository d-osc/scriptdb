export interface DatabaseItem {
  name: string
}

export interface PluginItem {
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

export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export const API_METHODS: ApiMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

export const BODY_METHODS: ApiMethod[] = ['POST', 'PUT', 'PATCH']

export type ApiParamType = 'string' | 'number' | 'boolean' | 'uuid' | 'date' | 'email'

export const API_PARAM_TYPES: ApiParamType[] = ['string', 'number', 'boolean', 'uuid', 'date', 'email']

export interface ApiParam {
  name: string
  type: ApiParamType
  required: boolean
  description?: string
}

export interface ApiHandler {
  kind: 'inline'
  code: string
}

export interface ApiDefinition {
  name: string
  description?: string
  method: ApiMethod
  path: string
  inputSchema?: string
  outputSchema?: string
  headers?: string
  queryParams?: ApiParam[]
  pathParams?: ApiParam[]
  handler: ApiHandler
  middleware?: string[]
  createdAt: string
  updatedAt: string
}

export interface ApiItem {
  name: string
  method: ApiMethod
  path: string
  description?: string
}

export interface MiddlewareDefinition {
  name: string
  description?: string
  code: string
  createdAt: string
  updatedAt: string
}

export interface MiddlewareItem {
  name: string
  description?: string
}
