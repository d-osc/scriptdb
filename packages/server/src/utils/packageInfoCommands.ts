import * as jwt from 'jsonwebtoken'
import { execFile, exec } from 'node:child_process'
import { promisify } from 'node:util'
import * as path from 'node:path'
import { getHomeDir } from './homeDir'
import { getScriptDbWorkspaceInfo } from './workspaceInfo'

const execFileAsync = promisify(execFile)
const execAsync = promisify(exec)

const getWorkspaceDir = () => path.join(getHomeDir(), '.scriptdb')

type CommandObject = {
  token?: unknown
  data?: {
    token?: unknown
    packageName?: unknown
  }
}

const PACKAGE_NAME_PATTERN = /^[@a-zA-Z0-9][a-zA-Z0-9._/@-]*$/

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

const validatePackageName = (packageName: string) => {
  if (!PACKAGE_NAME_PATTERN.test(packageName)) {
    throw new Error(
      'Invalid package name. Use only alphanumeric characters, dots, hyphens, underscores, slashes (for scoped packages), and @version suffix.'
    )
  }
}

let bunExecutablePath: string | null = null

const resolveBunExecutable = async (): Promise<string> => {
  if (bunExecutablePath) return bunExecutablePath
  if (process.execPath) {
    bunExecutablePath = process.execPath
    return bunExecutablePath
  }
  try {
    const cmd = process.platform === 'win32' ? 'where bun' : 'which bun'
    const { stdout } = await execAsync(cmd)
    const resolved = stdout.trim().split(/\r?\n/)[0]
    if (resolved) {
      bunExecutablePath = resolved
      return resolved
    }
  } catch {
    // fall through
  }
  return 'bun'
}

const runBun = async (args: string[]): Promise<{ stdout: string; stderr: string; code: number }> => {
  try {
    const cwd = getWorkspaceDir()
    const bunExe = await resolveBunExecutable()
    const { stdout, stderr } = await execFileAsync(bunExe, args, {
      cwd,
      maxBuffer: 10 * 1024 * 1024,
      windowsHide: true,
      shell: false
    })
    return { stdout: stdout.toString(), stderr: stderr.toString(), code: 0 }
  } catch (err: any) {
    if (err && typeof err.code === 'number') {
      return {
        stdout: err.stdout?.toString() || '',
        stderr: err.stderr?.toString() || '',
        code: err.code
      }
    }
    return {
      stdout: '',
      stderr: `Failed to spawn bun: ${err?.message || String(err)}`,
      code: -1
    }
  }
}

export async function listPackagesCommand(params: { object: CommandObject; secret: string }) {
  verifyCommandToken(params.object, params.secret)
  const info = await getScriptDbWorkspaceInfo()
  return {
    packages: info.dependencies,
    count: info.dependencies.length
  }
}

export async function installPackageCommand(params: {
  object: CommandObject
  secret: string
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = decoded.username || decoded.role || 'anonymous'
  const packageName = params.object.data?.packageName
  if (typeof packageName !== 'string' || !packageName) {
    throw new Error('Missing packageName')
  }
  validatePackageName(packageName)

  console.log(`Installing package: ${packageName} for user: ${username}`)
  const result = await runBun(['add', packageName])
  console.log(`bun add ${packageName} exited with code ${result.code}`)

  if (result.code !== 0) {
    throw new Error(
      `bun add failed (code ${result.code}): ${result.stderr.trim() || result.stdout.trim() || 'unknown error'}`
    )
  }

  const info = await getScriptDbWorkspaceInfo()
  return {
    success: true,
    packageName,
    output: result.stdout.trim(),
    packages: info.dependencies
  }
}

export async function removePackageCommand(params: {
  object: CommandObject
  secret: string
}) {
  const decoded = verifyCommandToken(params.object, params.secret)
  const username = decoded.username || decoded.role || 'anonymous'
  const packageName = params.object.data?.packageName
  if (typeof packageName !== 'string' || !packageName) {
    throw new Error('Missing packageName')
  }
  validatePackageName(packageName)

  const bareName = packageName.split('@')[0] || packageName
  if (!bareName) {
    throw new Error('Invalid package name')
  }

  console.log(`Removing package: ${bareName} for user: ${username}`)
  const result = await runBun(['remove', bareName])
  console.log(`bun remove ${bareName} exited with code ${result.code}`)

  if (result.code !== 0) {
    throw new Error(
      `bun remove failed (code ${result.code}): ${result.stderr.trim() || result.stdout.trim() || 'unknown error'}`
    )
  }

  const info = await getScriptDbWorkspaceInfo()
  return {
    success: true,
    packageName: bareName,
    output: result.stdout.trim(),
    packages: info.dependencies
  }
}
