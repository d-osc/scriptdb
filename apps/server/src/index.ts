#!/usr/bin/env node

// Entry point for ScriptDB Server binary builds
// This imports CLI functionality with all dependencies bundled

import { server } from '../../../packages/server/src/index'
import { spawn, execSync } from 'child_process'
import { existsSync, readFileSync, writeFileSync, unlinkSync, mkdirSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

// Cross-platform process list helper
async function getProcessList(): Promise<Array<{ pid: number; cpu?: number; memory?: number; }>> {
  try {
    if (process.platform === 'win32') {
      // Windows: use PowerShell (more reliable than WMIC)
      const output = execSync(
        'powershell -NoProfile -Command "Get-Process | Select-Object Id,WorkingSet | ConvertTo-CSV"',
        {
          encoding: 'utf8',
          stdio: ['pipe', 'pipe', 'ignore'],
          windowsHide: true
        }
      )
      
      const lines = output.split('\n')
      const processes: Array<{ pid: number; memory: number }> = []
      
      for (const line of lines) {
        const parts = line.split(',').map(p => p.trim().replace(/"/g, ''))
        // Skip header and empty lines
        if (parts.length < 2 || parts[0] === 'Id' || !parts[0] || !parts[1]) continue
        
        const pid = parseInt(parts[0], 10)
        const memory = parseInt(parts[1], 10)
        if (!isNaN(pid) && !isNaN(memory)) {
          processes.push({ pid, memory })
        }
      }
      return processes
    } else if (process.platform === 'darwin') {
      // macOS: use ps
      const output = execSync('ps -eo pid,pcpu,rss', {
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'ignore']
      })
      
      const lines = output.split('\n').slice(1)
      const processes: Array<{ pid: number; cpu: number; memory: number }> = []
      
      for (const line of lines) {
        const match = line.trim().match(/\s*(\d+)\s+([\d.]+)\s+(\d+)/)
        if (match) {
          processes.push({
            pid: parseInt(match[1], 10),
            cpu: parseFloat(match[2]),
            memory: parseInt(match[3], 10) * 1024 // Convert KB to bytes
          })
        }
      }
      return processes
    } else {
      // Linux: use ps
      const output = execSync('ps -eo pid,pcpu,rss', {
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'ignore']
      })
      
      const lines = output.split('\n').slice(1)
      const processes: Array<{ pid: number; cpu: number; memory: number }> = []
      
      for (const line of lines) {
        const match = line.trim().match(/\s*(\d+)\s+([\d.]+)\s+(\d+)/)
        if (match) {
          processes.push({
            pid: parseInt(match[1], 10),
            cpu: parseFloat(match[2]),
            memory: parseInt(match[3], 10) * 1024 // Convert KB to bytes
          })
        }
      }
      return processes
    }
  } catch (error) {
    console.error('Failed to get process list:', error)
    return []
  }
}

const SCRIPTDB_DIR = join(homedir(), '.scriptdb')
const PID_FILE = join(SCRIPTDB_DIR, 'scriptdb.pid')
const LOG_FILE = join(SCRIPTDB_DIR, 'scriptdb.log')
const CONFIG_FILE = join(SCRIPTDB_DIR, 'config.json')
const PACKAGE_JSON = join(SCRIPTDB_DIR, 'package.json')

async function main() {
  const args = process.argv.slice(2)
  const command = args[0]
  const isDaemon = args.includes('-d') || args.includes('--daemon')

  if (!command || command === 'start') {
    // Start server
    if (isDaemon) {
      await startDaemonServer()
    } else {
      await server()
    }
  } else if (command === '_start_server') {
    // Internal command: start server directly (for daemon mode)
    await server()
  } else if (command === 'stop') {
    await stopServer()
  } else if (command === 'status') {
    await checkStatus()
  } else if (command === 'shell') {
    // Shell command not available in compiled binary yet
    console.error('Shell command is not available in this build')
    process.exit(1)
  } else if (command === 'add') {
    await addCommand(args.slice(1))
  } else if (command === 'remove' || command === 'rm') {
    await removeCommand(args.slice(1))
  } else if (command === 'config') {
    manageConfig(args.slice(1))
  } else if (command === 'help' || command === '--help' || command === '-h') {
    showHelp()
  } else if (command === 'version' || command === '--version' || command === '-v') {
    printVersion()
  } else {
    console.error(`Unknown command: ${command}`)
    console.error('Run "scriptdb help" for usage information')
    process.exit(1)
  }
}

async function addCommand(packages: string[]) {
  if (packages.length === 0) {
    console.error('Error: No package specified')
    console.log('Usage: scriptdb add <package> [package2] [package3] ...')
    console.log('')
    console.log('Examples:')
    console.log('  scriptdb add lodash              # Install to ~/.scriptdb/packages')
    console.log('  scriptdb add axios express       # Install multiple packages')
    console.log('  scriptdb add --local lodash      # Install to current directory')
    process.exit(1)
  }

  const isLocal = packages.includes('--local') || packages.includes('-l')
  const pkgs = packages.filter(p => !p.startsWith('-'))

  if (pkgs.length === 0) {
    console.error('Error: No package specified')
    process.exit(1)
  }

  try {
    let cwd: string

    if (isLocal) {
      cwd = process.cwd()
      console.log(`Installing ${pkgs.join(', ')} to current directory...`)
    } else {
      ensureScriptDBDir()
      cwd = SCRIPTDB_DIR
      console.log(`Installing ${pkgs.join(', ')} to ScriptDB packages...`)
    }

    const cmd = 'bun add ' + pkgs.join(' ')
    execSync(cmd, { stdio: 'inherit', cwd })

    if (isLocal) {
      console.log(`✓ Successfully installed ${pkgs.join(', ')} locally`)
    } else {
      console.log(`✓ Successfully installed ${pkgs.join(', ')} to ~/.scriptdb/packages`)
    }
  } catch (error) {
    console.error('Failed to install packages')
    process.exit(1)
  }
}

async function removeCommand(packages: string[]) {
  if (packages.length === 0) {
    console.error('Error: No package specified')
    console.log('Usage: scriptdb remove <package> [package2] [package3] ...')
    console.log('       scriptdb rm <package> [package2] [package3] ...')
    console.log('')
    console.log('Examples:')
    console.log('  scriptdb remove lodash           # Remove from ~/.scriptdb/packages')
    console.log('  scriptdb rm axios express        # Remove multiple packages')
    console.log('  scriptdb remove --local lodash   # Remove from current directory')
    process.exit(1)
  }

  const isLocal = packages.includes('--local') || packages.includes('-l')
  const pkgs = packages.filter(p => !p.startsWith('-'))

  if (pkgs.length === 0) {
    console.error('Error: No package specified')
    process.exit(1)
  }

  try {
    let cwd: string

    if (isLocal) {
      cwd = process.cwd()
      console.log(`Removing ${pkgs.join(', ')} from current directory...`)
    } else {
      if (!existsSync(PACKAGE_JSON)) {
        console.error('No ScriptDB packages found')
        console.log('Run "scriptdb add <package>" first to install packages')
        process.exit(1)
      }
      cwd = SCRIPTDB_DIR
      console.log(`Removing ${pkgs.join(', ')} from ScriptDB packages...`)
    }

    const cmd = 'bun remove ' + pkgs.join(' ')
    execSync(cmd, { stdio: 'inherit', cwd })

    if (isLocal) {
      console.log(`✓ Successfully removed ${pkgs.join(', ')} locally`)
    } else {
      console.log(`✓ Successfully removed ${pkgs.join(', ')} from ~/.scriptdb/packages`)
    }
  } catch (error) {
    console.error('Failed to remove packages')
    process.exit(1)
  }
}

function ensureScriptDBDir() {
  if (!existsSync(SCRIPTDB_DIR)) {
    mkdirSync(SCRIPTDB_DIR, { recursive: true })
  }

  if (!existsSync(PACKAGE_JSON)) {
    const packageJsonContent = {
      "name": "scriptdb-workspace",
      "version": "1.0.7",
      "description": "ScriptDB workspace for custom scripts, services, and databases",
      "private": true,
      "devDependencies": {
        "@types/bun": "^1.3.2",
        "@types/node": "^20.0.0",
        "@typescript-eslint/eslint-plugin": "^6.0.0",
        "@typescript-eslint/parser": "^6.0.0",
        "bun-types": "latest",
        "eslint": "^8.0.0",
        "typescript": "^5.0.0"
      },
      "dependencies": {
        "lodash": "^4.17.21"
      }
    }
    writeFileSync(PACKAGE_JSON, JSON.stringify(packageJsonContent, null, 2))
    console.log('Created ~/.scriptdb/package.json')
  }
}

function loadConfig() {
  if (!existsSync(SCRIPTDB_DIR)) {
    mkdirSync(SCRIPTDB_DIR, { recursive: true })
  }

  if (existsSync(CONFIG_FILE)) {
    return JSON.parse(readFileSync(CONFIG_FILE, 'utf-8'))
  }
  return { port: 3000 }
}

function saveConfig(config: any) {
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2))
}

async function startDaemonServer() {
  // Find bun executable
  let bunPath = 'bun'
  
  // Try to find bun in common locations
  const possiblePaths = [
    process.env.BUN_INSTALL_HOME ? join(process.env.BUN_INSTALL_HOME, 'bun.exe') : null,
    join(process.env.USERPROFILE || '', '.bun', 'bin', 'bun.exe'),
    join(process.env.LOCALAPPDATA || '', 'Programs', 'bun', 'bin', 'bun.exe'),
    'C:\\Program Files\\bun\\bin\\bun.exe',
    'C:\\Program Files (x86)\\bun\\bin\\bun.exe',
  ]
  
  // Use 'where' command to find bun
  try {
    const whereOutput = execSync('where bun', { encoding: 'utf8' }).trim()
    if (whereOutput) {
      bunPath = whereOutput.split('\n')[0].trim()
    }
  } catch {
    // Fallback to first possible path
    for (const path of possiblePaths) {
      if (path && existsSync(path)) {
        bunPath = path
        break
      }
    }
  }
  
  // Create PID file directory
  if (!existsSync(SCRIPTDB_DIR)) {
    mkdirSync(SCRIPTDB_DIR, { recursive: true })
  }
  
  // Start server with bun
  const serverProcess = spawn(bunPath, [process.argv[1], '_start_server'], {
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  })

  writeFileSync(PID_FILE, String(serverProcess.pid!))

  const logStream = require('fs').createWriteStream(LOG_FILE, { flags: 'a' })
  serverProcess.stdout?.pipe(logStream)
  serverProcess.stderr?.pipe(logStream)

  serverProcess.unref()
  
  console.log(`ScriptDB server started in daemon mode (PID: ${serverProcess.pid})`)
  console.log(`Logs: ${LOG_FILE}`)
}

async function stopServer() {
  if (!existsSync(PID_FILE)) {
    console.log('Server is not running')
    return
  }

  const pid = parseInt(readFileSync(PID_FILE, 'utf-8'))

  try {
    process.kill(pid, 'SIGTERM')
    unlinkSync(PID_FILE)
    console.log('Server stopped')
  } catch (error: any) {
    if (error.code === 'ESRCH') {
      unlinkSync(PID_FILE)
      console.log('Server was not running (stale PID file removed)')
    } else {
      throw error
    }
  }
}

async function checkStatus() {
  if (!existsSync(PID_FILE)) {
    console.log('Server is not running')
    return
  }

  const pid = parseInt(readFileSync(PID_FILE, 'utf-8'))
  const processes = await getProcessList()
  const running = processes.some(p => p.pid === pid)

  if (running) {
    const config = loadConfig()
    console.log(`Server is running (PID: ${pid})`)
    console.log(`Port: ${config.port || 3000}`)
    console.log(`Logs: ${LOG_FILE}`)
  } else {
    unlinkSync(PID_FILE)
    console.log('Server is not running (stale PID file removed)')
  }
}

function manageConfig(args: string[]) {
  const subcommand = args[0]

  if (subcommand === 'get') {
    const config = loadConfig()
    const key = args[1]
    if (key) {
      console.log(config[key] ?? '')
    } else {
      console.log(JSON.stringify(config, null, 2))
    }
  } else if (subcommand === 'set') {
    const key = args[1]
    const value = args[2]
    if (!key || !value) {
      console.error('Usage: scriptdb config set <key> <value>')
      process.exit(1)
    }
    const config = loadConfig()
    config[key] = value === 'true' ? true : value === 'false' ? false : isNaN(Number(value)) ? value : Number(value)
    saveConfig(config)
    console.log(`Config updated: ${key} = ${config[key]}`)
  } else {
    console.log('Usage: scriptdb config <get|set> [key] [value]')
  }
}

function showHelp() {
  console.log(`
ScriptDB Server - Database with JavaScript/TypeScript scripting

Usage:
  scriptdb [command] [options]

Commands:
  start              Start the server (default)
    -d, --daemon     Run as daemon in background
  stop               Stop the daemon server
  status             Show server status
  add                Install packages to ~/.scriptdb/packages
  remove, rm         Remove packages from ~/.scriptdb/packages
  config get [key]   Get configuration value(s)
  config set <k> <v> Set configuration value
  help               Show this help message
  version            Show version information

Examples:
  scriptdb start              Start server in foreground
  scriptdb start -d           Start server as daemon
  scriptdb stop               Stop daemon server
  scriptdb status             Check if server is running
  scriptdb add lodash         Install package to ScriptDB
  scriptdb add axios express  Install multiple packages
  scriptdb add --local lodash Install to current directory
  scriptdb remove lodash      Remove package from ScriptDB
  scriptdb config set port 3000
`)
}

function printVersion() {
  const version = '1.0.7'
  console.log(`ScriptDB Server v${version}`)
}

main().catch(console.error)
