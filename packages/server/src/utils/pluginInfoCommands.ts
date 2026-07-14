import * as jwt from 'jsonwebtoken'

type CommandObject = {
  token?: unknown
  data?: {
    token?: unknown
    pluginName?: unknown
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

const PLUGIN_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/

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

const validatePluginName = (pluginName: string, message: string) => {
  if (!PLUGIN_NAME_PATTERN.test(pluginName)) {
    throw new Error(message)
  }
}

export async function createPluginCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = getUsername(decoded)
  const pluginName = requireNonEmptyString(params.object.data?.pluginName, 'pluginName')
  validatePluginName(
    pluginName,
    'Invalid plugin name. Use only alphanumeric characters, hyphens, and underscores.'
  )

  const storage = requireStorage(params.storage)
  console.log(`Creating plugin: ${pluginName} for user: ${username}`)

  const initialContent = `// Plugin: ${pluginName}\n// Created: ${new Date().toISOString()}\n// Author: ${username}\n\nexport const ${pluginName} = async () => {\n  // your code here\n};\n`
  const result = await storage.addFile(`${pluginName}.ts`, initialContent)

  console.log('Storage addFile result:', result)
  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    pluginName,
    path: result.path,
    message: `Plugin '${pluginName}' created successfully`
  }
}

export async function listPluginsCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const storage = requireStorage(params.storage)

  console.log('list-plugins: listing files...')
  const files = await storage.listFiles()
  console.log('list-plugins: found files:', files)

  const plugins = files
    .filter((file) => file.endsWith('.ts'))
    .map((file) => ({
      name: file.replace(/\.ts$/, ''),
      path: file
    }))

  return {
    plugins,
    count: plugins.length
  }
}

export async function removePluginCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = getUsername(decoded)
  const pluginName = requireNonEmptyString(params.object.data?.pluginName, 'pluginName')
  const storage = requireStorage(params.storage)

  console.log(`Removing plugin: ${pluginName} by user: ${username}`)
  const result = await storage.deleteFile(`${pluginName}.ts`)

  console.log('Storage deleteFile result:', result)
  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    pluginName,
    message: `Plugin '${pluginName}' removed successfully`
  }
}

export async function renamePluginCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = getUsername(decoded)
  const pluginName = requireNonEmptyString(params.object.data?.pluginName, 'pluginName')
  const newName = requireNonEmptyString(params.object.data?.newName, 'newName')
  validatePluginName(
    newName,
    'Invalid new plugin name. Use only alphanumeric characters, hyphens, and underscores.'
  )

  const storage = requireStorage(params.storage)
  console.log(`Renaming plugin: ${pluginName} to ${newName} by user: ${username}`)

  const getResult = await storage.getFile(`${pluginName}.ts`)
  if (!getResult.success) {
    throw new Error(getResult.message || `Plugin '${pluginName}' not found`)
  }

  let content = getResult.content || ''
  content = content
    .replace(new RegExp(`// Plugin: ${pluginName}`, 'g'), `// Plugin: ${newName}`)
    .replace(new RegExp(`export const ${pluginName}`, 'g'), `export const ${newName}`)

  const addResult = await storage.addFile(`${newName}.ts`, content)
  if (!addResult.success) {
    throw new Error(addResult.message)
  }

  const deleteResult = await storage.deleteFile(`${pluginName}.ts`)
  if (!deleteResult.success) {
    await storage.deleteFile(`${newName}.ts`)
    throw new Error(deleteResult.message)
  }

  console.log('Plugin renamed successfully')
  return {
    success: true,
    oldName: pluginName,
    newName,
    message: `Plugin '${pluginName}' renamed to '${newName}' successfully`
  }
}

export async function getPluginCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
}) {
  verifyCommandToken(params.object, params.secret)
  const pluginName = requireNonEmptyString(params.object.data?.pluginName, 'pluginName')
  const storage = requireStorage(params.storage)

  console.log(`Getting plugin: ${pluginName}`)
  const result = await storage.getFile(`${pluginName}.ts`)

  console.log('Storage getFile result:', result)
  if (!result.success) {
    throw new Error(result.message)
  }

  return {
    success: true,
    pluginName,
    content: result.content || '',
    path: result.path
  }
}

export async function savePluginCommand(params: {
  object: CommandObject
  secret: string
  storage: unknown
  updateOnly: boolean
}) {
  verifyCommandToken(params.object, params.secret)
  const pluginName = requireNonEmptyString(params.object.data?.pluginName, 'pluginName')
  validatePluginName(
    pluginName,
    'Invalid plugin name. Use only alphanumeric characters, hyphens, and underscores.'
  )

  const code = requireStringValue(params.object.data?.code ?? params.object.data?.content, 'code')
  const storage = requireStorage(params.storage)
  const filePath = `${pluginName}.ts`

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
    pluginName,
    path: result.path,
    message: `Plugin '${pluginName}' saved successfully`
  }
}
