import * as jwt from 'jsonwebtoken'

interface MiddlewareDefinition {
  name: string
  description?: string
  code: string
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

const MIDDLEWARE_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/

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

const validateMiddlewareName = (name: string) => {
  if (!MIDDLEWARE_NAME_PATTERN.test(name)) {
    throw new Error('Invalid middleware name. Use only alphanumeric characters, hyphens, and underscores.')
  }
}

const validateDefinition = (def: any): MiddlewareDefinition => {
  if (!def || typeof def !== 'object') {
    throw new Error('Invalid definition: expected an object')
  }

  const name = requireNonEmptyString(def.name, 'definition.name')
  validateMiddlewareName(name)

  if (def.description !== undefined && typeof def.description !== 'string') {
    throw new Error('definition.description must be a string')
  }

  const code = requireStringValue(def.code, 'definition.code')

  return {
    name,
    description: typeof def.description === 'string' ? def.description : undefined,
    code,
    createdAt: typeof def.createdAt === 'string' ? def.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
}

const buildInitialDefinition = (name: string): MiddlewareDefinition => {
  const now = new Date().toISOString()
  return {
    name,
    description: '',
    code: `// Middleware: ${name}\n// Signature will be defined by the HTTP runtime task.\n// Today this is storage-only — nothing executes it yet.\nexport default function middleware(ctx) {\n  // call next() to proceed, or throw to abort\n}\n`,
    createdAt: now,
    updatedAt: now
  }
}

const fileFor = (name: string) => `${name}.json`

export async function createMiddlewareCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = (decoded.username || decoded.role || 'anonymous') as string
  const name = requireNonEmptyString(params.object.data?.name, 'name')
  validateMiddlewareName(name)

  const storage = requireStorage(params.storage)
  console.log(`Creating middleware: ${name} for user: ${username}`)

  const existing = await storage.getFile(fileFor(name))
  if (existing.success) {
    throw new Error(`Middleware '${name}' already exists`)
  }

  const definition = buildInitialDefinition(name)
  const result = await storage.addFile(fileFor(name), JSON.stringify(definition, null, 2))

  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    name,
    definition,
    path: result.path,
    message: `Middleware '${name}' created successfully`
  }
}

export async function listMiddlewareCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const storage = requireStorage(params.storage)

  const files = await storage.listFiles()
  const middleware: Array<{ name: string; description?: string }> = []

  for (const file of files) {
    if (!file.endsWith('.json')) continue
    const name = file.replace(/\.json$/, '')
    if (!MIDDLEWARE_NAME_PATTERN.test(name)) continue

    const result = await storage.getFile(file)
    if (!result.success || !result.content) continue

    try {
      const def = JSON.parse(result.content)
      middleware.push({
        name: def.name,
        description: typeof def.description === 'string' ? def.description : undefined
      })
    } catch {
      // skip malformed file
    }
  }

  return {
    middleware,
    count: middleware.length
  }
}

export async function getMiddlewareCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const name = requireNonEmptyString(params.object.data?.name, 'name')
  validateMiddlewareName(name)
  const storage = requireStorage(params.storage)

  const result = await storage.getFile(fileFor(name))
  if (!result.success || !result.content) {
    throw new Error(result.message || `Middleware '${name}' not found`)
  }

  const definition = JSON.parse(result.content)
  return {
    success: true,
    name,
    definition,
    path: result.path
  }
}

export async function saveMiddlewareCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const name = requireNonEmptyString(params.object.data?.name, 'name')
  validateMiddlewareName(name)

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
    message: `Middleware '${name}' saved successfully`
  }
}

export async function removeMiddlewareCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const name = requireNonEmptyString(params.object.data?.name, 'name')
  validateMiddlewareName(name)
  const storage = requireStorage(params.storage)

  console.log(`Removing middleware: ${name}`)
  const result = await storage.deleteFile(fileFor(name))

  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    name,
    message: `Middleware '${name}' removed successfully`
  }
}
