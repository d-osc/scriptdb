import * as fs from 'node:fs'
import * as path from 'node:path'
import type * as tls from 'node:tls'
import { getHomeDir } from './homeDir'

export interface FileConfigUser {
  username: string
  password?: string
  hash?: boolean
  algorithm?: 'bcrypt' | 'sha256' | 'sha512'
}

export interface FileConfig {
  host?: string
  port?: number
  secure?: boolean
  users?: FileConfigUser[]
  serverSecret?: string
  folder?: string
  connectionTimeoutMs?: number
  tlsOptions?: tls.TlsOptions
  payloadSchema?: Record<string, string>
  ipFailWindowMs?: number
  maxLoginAttempts?: number
  lockDurationMs?: number
  enableIpLockout?: boolean
}

export const loadFileConfig = (): FileConfig => {
  const configPath = path.join(getHomeDir(), '.scriptdb', 'config.json')

  try {
    if (!fs.existsSync(configPath)) {
      console.log('No config file found at:', configPath, '- using defaults')
      return {}
    }

    return JSON.parse(fs.readFileSync(configPath, 'utf8')) as FileConfig
  } catch (error) {
    console.error('Failed to load config:', error)
    return {}
  }
}