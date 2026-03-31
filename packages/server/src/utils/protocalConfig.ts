import type { FileConfig, FileConfigUser } from './fileConfig'

export type ProtocalUser = FileConfigUser

export const resolveHost = (host: string | undefined, fileConfig: FileConfig) =>
  host || fileConfig.host || 'localhost'

export const resolvePort = (port: number | undefined, fileConfig: FileConfig) =>
  Number.isFinite(Number(port)) ? Number(port) : fileConfig.port || 1234

export const resolveSecure = (secure: boolean | undefined, fileConfig: FileConfig) =>
  secure !== undefined ? secure : (fileConfig.secure !== undefined ? fileConfig.secure : true)

export const resolveUsers = (
  users: ProtocalUser[] | ProtocalUser | undefined,
  fileConfig: FileConfig
): ProtocalUser[] => {
  if (Array.isArray(users)) {
    console.log('Using users from options:', users.length, 'users')
    return users
  }

  if (users && typeof users === 'object') {
    console.log('Using single user from options')
    return [users]
  }

  if (Array.isArray(fileConfig.users)) {
    console.log('Using users from fileConfig:', fileConfig.users.length, 'users')
    return fileConfig.users
  }

  console.log('No users configured!')
  return []
}

export const logConfiguredUsers = (users: ProtocalUser[]) => {
  if (users.length === 0) {
    return
  }

  console.log('First user config:', {
    username: users[0].username,
    hasPassword: !!users[0].password,
    hash: users[0].hash,
    algorithm: users[0].algorithm
  })
}

export const resolveConnectionTimeoutMs = (
  connectionTimeoutMs: number | undefined,
  fileConfig: FileConfig
) => {
  if (typeof connectionTimeoutMs === 'number') {
    return connectionTimeoutMs
  }

  if (typeof fileConfig.connectionTimeoutMs === 'number') {
    return fileConfig.connectionTimeoutMs
  }

  return 0
}

export const resolvePayloadSchema = (
  payloadSchema: Record<string, string> | undefined,
  fileConfig: FileConfig
) => payloadSchema || fileConfig.payloadSchema || {
  command: 'string',
  args: 'object',
  code: 'string',
  databaseName: 'string'
}