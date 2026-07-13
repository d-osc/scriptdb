import * as jwt from 'jsonwebtoken'

type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

const ALLOWED_METHODS: ApiMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

type ApiHandlerScriptRef = {
  kind: 'script-ref'
  database: string
  function: string
}

type ApiHandlerInline = {
  kind: 'inline'
  code: string
}

type ApiHandler = ApiHandlerScriptRef | ApiHandlerInline

interface ApiDefinition {
  name: string
  description?: string
  method: ApiMethod
  path: string
  inputSchema?: object
  outputSchema?: object
  handler: ApiHandler
  middleware: string[]
  createdAt: string
  updatedAt: string
}

type CommandObject = {
  token?: unknown
  data?: {
    token?: unknown
    name?: unknown
    definition?: unknown
  }
}

type StorageResult = {
  success: boolean
  message?: string
  path?: string
  content?: string
}

type StorageLike = {
  addFile: (filePath: string, content: string) => Promise<StorageResult>
  deleteFile: (filePath: string) => Promise<StorageResult>
  getFile: (filePath: string) => Promise<StorageResult>
  updateFile: (filePath: string, content: string) => Promise<StorageResult>
  listFiles: () => Promise<string[]>
}

const API_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/

const getCommandToken = (object: CommandObject) => object.token || object.data?.token

const verifyCommandToken = (object: CommandObject, secret: string) => {
  const token = getCommandToken(object)
  if (!token || typeof token !== 'string') {
    throw new Error('Missing token')
  }
  const decoded = jwt.verify(token, secret) as any
  if (!decoded) {
    throw new Error('Invalid token')
  }
  return decoded
}

const requireStorage = (storage: unknown): StorageLike => {
  if (!storage) {
    throw new Error('Storage not available')
  }
  return storage as StorageLike
}

const requireStringValue = (value: unknown, fieldName: string): string => {
  if (typeof value !== 'string') {
    throw new Error(`Missing or invalid ${fieldName}`)
  }
  return value
}

const requireNonEmptyString = (value: unknown, fieldName: string): string => {
  const result = requireStringValue(value, fieldName)
  if (!result) {
    throw new Error(`Missing or invalid ${fieldName}`)
  }
  return result
}

const validateApiName = (name: string) => {
  if (!API_NAME_PATTERN.test(name)) {
    throw new Error('Invalid API name. Use only alphanumeric characters, hyphens, and underscores.')
  }
}

const validateDefinition = (def: any): ApiDefinition => {
  if (!def || typeof def !== 'object') {
    throw new Error('Invalid definition: expected an object')
  }

  const name = requireNonEmptyString(def.name, 'definition.name')
  validateApiName(name)

  const method = requireNonEmptyString(def.method, 'definition.method').toUpperCase() as ApiMethod
  if (!ALLOWED_METHODS.includes(method)) {
    throw new Error(`Invalid method. Allowed: ${ALLOWED_METHODS.join(', ')}`)
  }

  const path = requireNonEmptyString(def.path, 'definition.path')
  if (!path.startsWith('/')) {
    throw new Error('definition.path must start with "/"')
  }

  if (def.description !== undefined && typeof def.description !== 'string') {
    throw new Error('definition.description must be a string')
  }

  if (def.inputSchema !== undefined && (typeof def.inputSchema !== 'object' || def.inputSchema === null)) {
    throw new Error('definition.inputSchema must be an object')
  }

  if (def.outputSchema !== undefined && (typeof def.outputSchema !== 'object' || def.outputSchema === null)) {
    throw new Error('definition.outputSchema must be an object')
  }

  const handler = def.handler
  if (!handler || typeof handler !== 'object') {
    throw new Error('definition.handler is required')
  }

  if (handler.kind === 'script-ref') {
    if (typeof handler.database !== 'string' || !handler.database) {
      throw new Error('handler.database is required for script-ref')
    }
    if (typeof handler.function !== 'string' || !handler.function) {
      throw new Error('handler.function is required for script-ref')
    }
  } else if (handler.kind === 'inline') {
    if (typeof handler.code !== 'string') {
      throw new Error('handler.code must be a string for inline')
    }
  } else {
    throw new Error(`Invalid handler.kind: ${String(handler.kind)}`)
  }

  let middleware: string[] = []
  if (def.middleware !== undefined) {
    if (!Array.isArray(def.middleware)) {
      throw new Error('definition.middleware must be an array of strings')
    }
    for (const entry of def.middleware) {
      if (typeof entry !== 'string' || !API_NAME_PATTERN.test(entry)) {
        throw new Error('definition.middleware entries must be valid names')
      }
    }
    middleware = def.middleware
  }

  return {
    name,
    description: typeof def.description === 'string' ? def.description : undefined,
    method,
    path,
    inputSchema: def.inputSchema,
    outputSchema: def.outputSchema,
    handler,
    middleware,
    createdAt: typeof def.createdAt === 'string' ? def.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
}

const buildInitialDefinition = (name: string, username: string): ApiDefinition => {
  const now = new Date().toISOString()
  return {
    name,
    description: '',
    method: 'GET',
    path: `/api/${name}`,
    handler: {
      kind: 'inline',
      code: `// Handler for ${name}\n// Available bindings: input, db, request\nexport default function handler(input) {\n  return { ok: true }\n}\n`
    },
    middleware: [],
    createdAt: now,
    updatedAt: now
  }
}

const fileFor = (name: string) => `${name}.json`

export async function createApiCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = (decoded.username || decoded.role || 'anonymous') as string
  const name = requireNonEmptyString(params.object.data?.name, 'name')
  validateApiName(name)

  const storage = requireStorage(params.storage)
  console.log(`Creating API: ${name} for user: ${username}`)

  const existing = await storage.getFile(fileFor(name))
  if (existing.success) {
    throw new Error(`API '${name}' already exists`)
  }

  const definition = buildInitialDefinition(name, username)
  const result = await storage.addFile(fileFor(name), JSON.stringify(definition, null, 2))

  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    name,
    definition,
    path: result.path,
    message: `API '${name}' created successfully`
  }
}

export async function listApisCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const storage = requireStorage(params.storage)

  const files = await storage.listFiles()
  const apis: Array<{ name: string; method: string; path: string; description?: string }> = []

  for (const file of files) {
    if (!file.endsWith('.json')) continue
    const name = file.replace(/\.json$/, '')
    if (!API_NAME_PATTERN.test(name)) continue

    const result = await storage.getFile(file)
    if (!result.success || !result.content) continue

    try {
      const def = JSON.parse(result.content)
      apis.push({
        name: def.name,
        method: def.method,
        path: def.path,
        description: typeof def.description === 'string' ? def.description : undefined
      })
    } catch {
      // skip malformed file
    }
  }

  return {
    apis,
    count: apis.length
  }
}

export async function getApiCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const name = requireNonEmptyString(params.object.data?.name, 'name')
  validateApiName(name)
  const storage = requireStorage(params.storage)

  const result = await storage.getFile(fileFor(name))
  if (!result.success || !result.content) {
    throw new Error(result.message || `API '${name}' not found`)
  }

  const definition = JSON.parse(result.content)
  return {
    success: true,
    name,
    definition,
    path: result.path
  }
}

export async function saveApiCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const name = requireNonEmptyString(params.object.data?.name, 'name')
  validateApiName(name)

  const rawDefinition = params.object.data?.definition
  const validated = validateDefinition({ ...rawDefinition, name })

  const storage = requireStorage(params.storage)
  const filePath = fileFor(name)

  const existing = await storage.getFile(filePath)
  const content = JSON.stringify(validated, null, 2)
  const result = existing.success
    ? await storage.updateFile(filePath, content)
    : await storage.addFile(filePath, content)

  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    name,
    definition: validated,
    path: result.path,
    message: `API '${name}' saved successfully`
  }
}

export async function removeApiCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const name = requireNonEmptyString(params.object.data?.name, 'name')
  validateApiName(name)
  const storage = requireStorage(params.storage)

  console.log(`Removing API: ${name}`)
  const result = await storage.deleteFile(fileFor(name))

  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    name,
    message: `API '${name}' removed successfully`
  }
}
