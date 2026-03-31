import * as jwt from 'jsonwebtoken'
import { getScriptDbWorkspaceInfo } from './workspaceInfo'

type CommandObject = {
  token?: unknown
  data?: {
    token?: unknown
    databaseName?: unknown
    newName?: unknown
    code?: unknown
    content?: unknown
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

type MetricsSnapshot = {
  activeConnections: number
  bcryptPending: () => number
  vmPending: () => number
  validatorPending: () => number
  vmWorkers: () => number
  validatorWorkers: () => number
}

const DATABASE_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/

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

const getUsername = (decoded: any) => decoded.username || decoded.role || 'anonymous'

const requireStorage = (storage: unknown): StorageLike => {
  if (!storage) {
    throw new Error('Storage not available')
  }

  return storage as StorageLike
}

const requireStringValue = (value: unknown, fieldName: string) => {
  if (typeof value !== 'string') {
    throw new Error(`Missing or invalid ${fieldName}`)
  }

  return value
}

const requireNonEmptyString = (value: unknown, fieldName: string) => {
  const result = requireStringValue(value, fieldName)
  if (!result) {
    throw new Error(`Missing or invalid ${fieldName}`)
  }

  return result
}

const validateDatabaseName = (databaseName: string, message: string) => {
  if (!DATABASE_NAME_PATTERN.test(databaseName)) {
    throw new Error(message)
  }
}

export async function createDatabaseCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = getUsername(decoded)
  const databaseName = requireNonEmptyString(params.object.data?.databaseName, 'databaseName')
  validateDatabaseName(
    databaseName,
    'Invalid database name. Use only alphanumeric characters, hyphens, and underscores.'
  )

  const storage = requireStorage(params.storage)
  console.log(`Creating database: ${databaseName} for user: ${username}`)

  const initialContent = `// Database: ${databaseName}\n// Created: ${new Date().toISOString()}\n// Author: ${username}\n\nexport const ${databaseName} = {};\n`
  const result = await storage.addFile(`${databaseName}.ts`, initialContent)

  console.log('Storage addFile result:', result)
  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    databaseName,
    path: result.path,
    message: `Database '${databaseName}' created successfully`
  }
}

export async function listDatabasesCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const storage = requireStorage(params.storage)

  console.log('list-dbs: listing files...')
  const files = await storage.listFiles()
  console.log('list-dbs: found files:', files)

  const databases = files
    .filter((file) => file.endsWith('.ts'))
    .map((file) => ({
      name: file.replace(/\.ts$/, ''),
      path: file
    }))

  return {
    databases,
    count: databases.length
  }
}

export async function removeDatabaseCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = getUsername(decoded)
  const databaseName = requireNonEmptyString(params.object.data?.databaseName, 'databaseName')
  const storage = requireStorage(params.storage)

  console.log(`Removing database: ${databaseName} by user: ${username}`)
  const result = await storage.deleteFile(`${databaseName}.ts`)

  console.log('Storage deleteFile result:', result)
  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    databaseName,
    message: `Database '${databaseName}' removed successfully`
  }
}

export async function renameDatabaseCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = getUsername(decoded)
  const databaseName = requireNonEmptyString(params.object.data?.databaseName, 'databaseName')
  const newName = requireNonEmptyString(params.object.data?.newName, 'newName')
  validateDatabaseName(
    newName,
    'Invalid new database name. Use only alphanumeric characters, hyphens, and underscores.'
  )

  const storage = requireStorage(params.storage)
  console.log(`Renaming database: ${databaseName} to ${newName} by user: ${username}`)

  const getResult = await storage.getFile(`${databaseName}.ts`)
  if (!getResult.success) {
    throw new Error(getResult.message || `Database '${databaseName}' not found`)
  }

  let content = getResult.content || ''
  content = content
    .replace(new RegExp(`// Database: ${databaseName}`, 'g'), `// Database: ${newName}`)
    .replace(new RegExp(`export const ${databaseName}`, 'g'), `export const ${newName}`)

  const addResult = await storage.addFile(`${newName}.ts`, content)
  if (!addResult.success) {
    throw new Error(addResult.message)
  }

  const deleteResult = await storage.deleteFile(`${databaseName}.ts`)
  if (!deleteResult.success) {
    await storage.deleteFile(`${newName}.ts`)
    throw new Error(deleteResult.message)
  }

  console.log('Database renamed successfully')
  return {
    success: true,
    oldName: databaseName,
    newName,
    message: `Database '${databaseName}' renamed to '${newName}' successfully`
  }
}

export async function getDatabaseCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const databaseName = requireNonEmptyString(params.object.data?.databaseName, 'databaseName')
  const storage = requireStorage(params.storage)

  console.log(`Getting database: ${databaseName}`)
  const result = await storage.getFile(`${databaseName}.ts`)

  console.log('Storage getFile result:', result)
  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    databaseName,
    content: result.content || '',
    path: result.path
  }
}

export async function saveDatabaseCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
  updateOnly: boolean
}) {
  verifyCommandToken(params.object, params.secret)
  const databaseName = requireNonEmptyString(params.object.data?.databaseName, 'databaseName')
  validateDatabaseName(
    databaseName,
    'Invalid database name. Use only alphanumeric characters, hyphens, and underscores.'
  )

  const code = requireStringValue(params.object.data?.code ?? params.object.data?.content, 'code')
  const storage = requireStorage(params.storage)
  const filePath = `${databaseName}.ts`

  let result: StorageResult
  if (params.updateOnly) {
    result = await storage.updateFile(filePath, code)
  } else {
    const existing = await storage.getFile(filePath)
    result = existing.success
      ? await storage.updateFile(filePath, code)
      : await storage.addFile(filePath, code)
  }

  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    databaseName,
    path: result.path,
    message: `Database '${databaseName}' saved successfully`
  }
}

export async function getInfoCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
  host: string
  port: number
  secure: boolean
  metrics: MetricsSnapshot
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const storage = params.storage as StorageLike | null
  const files = storage ? await storage.listFiles() : []
  const databaseCount = files.filter((file) => file.endsWith('.ts')).length
  const workspace = await getScriptDbWorkspaceInfo()

  return {
    success: true,
    server: {
      host: params.host,
      port: params.port,
      secure: params.secure,
      authRequired: params.secure
    },
    user: {
      username: getUsername(decoded)
    },
    databases: {
      count: databaseCount
    },
    workspace,
    metrics: {
      activeConnections: params.metrics.activeConnections,
      bcryptPending: params.metrics.bcryptPending(),
      vmPending: params.metrics.vmPending(),
      validatorPending: params.metrics.validatorPending(),
      vmWorkers: params.metrics.vmWorkers(),
      validatorWorkers: params.metrics.validatorWorkers()
    }
  }
}