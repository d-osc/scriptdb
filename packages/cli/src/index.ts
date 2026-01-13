#!/usr/bin/env node

import { server } from '@scriptdb/server'
import { spawn, execSync } from 'child_process'
import { existsSync, readFileSync, writeFileSync, unlinkSync, mkdirSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import { startShell } from './shell'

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
    await startCommand(isDaemon)
  } else if (command === 'stop') {
    await stopCommand()
  } else if (command === 'restart') {
    await restartCommand(isDaemon)
  } else if (command === 'status') {
    await statusCommand()
  } else if (command === 'logs') {
    showLogs()
  } else if (command === 'shell') {
    await shellCommand()
  } else if (command === 'add') {
    await addCommand(args.slice(1))
  } else if (command === 'remove' || command === 'rm') {
    await removeCommand(args.slice(1))
  } else if (command === 'help' || command === '--help' || command === '-h') {
    printHelp()
  } else if (command === 'version' || command === '--version' || command === '-v') {
    printVersion()
  } else {
    console.error(`Unknown command: ${command}`)
    console.error('Run "scriptdb help" for usage information')
    process.exit(1)
  }
}

async function startCommand(daemon: boolean) {
  // Check if already running
  const running = await isServerRunning()
  if (running) {
    console.error('ScriptDB server is already running')
    console.log('Run "scriptdb status" to check status')
    console.log('Run "scriptdb stop" to stop the server')
    process.exit(1)
  }

  if (daemon) {
    console.log('Starting ScriptDB server in daemon mode...')
    startDaemon()
  } else {
    console.log('Starting ScriptDB server...')
    try {
      await server()
    } catch (err) {
      console.error('Failed to start server:', err)
      process.exit(1)
    }
  }
}

function startDaemon() {
  // When running as compiled binary, use bun to spawn the server
  const execPath = process.versions.bun ? process.execPath : 'bun'
  
  const child = spawn(execPath, [process.argv[1], '_run_server'], {
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  // Write logs
  const logStream = require('fs').createWriteStream(LOG_FILE, { flags: 'a' })
  child.stdout?.pipe(logStream)
  child.stderr?.pipe(logStream)

  // Save PID
  writeFileSync(PID_FILE, String(child.pid))

  child.unref()
  console.log(`ScriptDB server started with PID: ${child.pid}`)
  console.log(`Logs: ${LOG_FILE}`)
  console.log('Run "scriptdb status" to check status')
  process.exit(0)
}

async function stopCommand() {
  const running = await isServerRunning()
  if (!running) {
    console.log('ScriptDB server is not running')
    return
  }

  const pid = getPid()
  if (!pid) {
    console.error('Could not read PID file')
    return
  }

  try {
    process.kill(pid, 'SIGTERM')
    console.log(`Stopping ScriptDB server (PID: ${pid})...`)

    // Wait for process to stop
    let attempts = 0
    while (attempts < 30) {
      await new Promise(resolve => setTimeout(resolve, 100))
      try {
        process.kill(pid, 0)
        attempts++
      } catch {
        // Process stopped
        break
      }
    }

    if (existsSync(PID_FILE)) {
      unlinkSync(PID_FILE)
    }
    console.log('ScriptDB server stopped')
  } catch (err: any) {
    if (err.code === 'ESRCH') {
      console.log('ScriptDB server is not running')
      if (existsSync(PID_FILE)) {
        unlinkSync(PID_FILE)
      }
    } else {
      console.error('Failed to stop server:', err)
      process.exit(1)
    }
  }
}

async function restartCommand(daemon: boolean) {
  console.log('Restarting ScriptDB server...')
  await stopCommand()
  await new Promise(resolve => setTimeout(resolve, 1000))
  await startCommand(daemon)
}

async function statusCommand() {
  const running = await isServerRunning()
  const pid = getPid()

  if (running && pid) {
    console.log('✓ ScriptDB server is running')
    console.log(`  PID: ${pid}`)
    console.log(`  Logs: ${LOG_FILE}`)

    // Get process info
    try {
      const processes = await getProcessList()
      const proc = processes.find((p: any) => p.pid === pid)
      if (proc) {
        if (proc.cpu !== undefined) {
          console.log(`  CPU: ${proc.cpu.toFixed(1)}%`)
        }
        if (proc.memory !== undefined) {
          console.log(`  Memory: ${(proc.memory / 1024 / 1024).toFixed(1)} MB`)
        }
      }
    } catch {
      // Ignore if can't get process info
    }
  } else {
    console.log('✗ ScriptDB server is not running')
  }
}

function showLogs() {
  if (!existsSync(LOG_FILE)) {
    console.log('No logs found')
    return
  }

  const logs = readFileSync(LOG_FILE, 'utf-8')
  console.log(logs)
}

async function shellCommand() {
  // Check if server is running
  const running = await isServerRunning()
  if (!running) {
    console.error('✗ ScriptDB server is not running')
    console.log('Start the server first with: scriptdb start -d')
    process.exit(1)
  }

  // Read config to get host and port
  let host = 'localhost'
  let port = 1234
  let secure = false

  if (existsSync(CONFIG_FILE)) {
    try {
      const config = JSON.parse(readFileSync(CONFIG_FILE, 'utf-8'))
      if (config.host) host = config.host
      if (config.port) port = config.port
      if (config.secure) secure = config.secure
    } catch {
      // Use defaults
    }
  }

  await startShell({ host, port, secure })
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

  // Check for --local flag (install to current directory instead of ~/.scriptdb)
  const isLocal = packages.includes('--local') || packages.includes('-l')

  // Remove flags from packages list
  const pkgs = packages.filter(p => !p.startsWith('-'))

  if (pkgs.length === 0) {
    console.error('Error: No package specified')
    process.exit(1)
  }

  try {
    let cwd: string

    if (isLocal) {
      // Install to current directory
      cwd = process.cwd()
      console.log(`Installing ${pkgs.join(', ')} to current directory...`)
    } else {
      // Install to ~/.scriptdb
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

  // Check for --local flag (remove from current directory instead of ~/.scriptdb)
  const isLocal = packages.includes('--local') || packages.includes('-l')

  // Remove flags from packages list
  const pkgs = packages.filter(p => !p.startsWith('-'))

  if (pkgs.length === 0) {
    console.error('Error: No package specified')
    process.exit(1)
  }

  try {
    let cwd: string

    if (isLocal) {
      // Remove from current directory
      cwd = process.cwd()
      console.log(`Removing ${pkgs.join(', ')} from current directory...`)
    } else {
      // Remove from ~/.scriptdb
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
  // Create ~/.scriptdb directory if it doesn't exist
  if (!existsSync(SCRIPTDB_DIR)) {
    mkdirSync(SCRIPTDB_DIR, { recursive: true })
  }

  // Create package.json if it doesn't exist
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

async function isServerRunning(): Promise<boolean> {
  const pid = getPid()
  if (!pid) return false

  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function getPid(): number | null {
  if (!existsSync(PID_FILE)) return null
  try {
    const pid = parseInt(readFileSync(PID_FILE, 'utf-8').trim())
    return isNaN(pid) ? null : pid
  } catch {
    return null
  }
}

// Internal command to run server (called by daemon)
if (process.argv[2] === '_run_server') {
  server().catch((err) => {
    console.error('Server error:', err)
    process.exit(1)
  })
  // Don't call main() when running server
} else {
  main().catch((err) => {
    console.error('Unexpected error:', err)
    process.exit(1)
  })
}

function printHelp() {
  console.log(`
ScriptDB CLI - Database management with TypeScript scripting

Usage:
  scriptdb [command] [options]

Commands:
  start           Start the ScriptDB server
    -d, --daemon  Run in background (daemon mode)
  stop            Stop the running server
  restart         Restart the server
    -d, --daemon  Run in background after restart
  status          Check server status
  logs            Show server logs
  shell           Start interactive shell (requires server running)
  add             Install packages to ~/.scriptdb/packages
  remove, rm      Remove packages from ~/.scriptdb/packages
  help            Show this help message
  version         Show version information

Examples:
  scriptdb start -d           Start server in background
  scriptdb status             Check if server is running
  scriptdb shell              Start interactive shell
  scriptdb stop               Stop the server
  scriptdb restart -d         Restart in background
  scriptdb logs               View server logs
  scriptdb add lodash         Install package to ScriptDB
  scriptdb add axios express  Install multiple packages
  scriptdb add --local lodash Install to current directory
  scriptdb remove lodash      Remove package from ScriptDB

Configuration:
  Configuration file: ~/.scriptdb/config.json

  Example config.json:
  {
    "host": "localhost",
    "port": 1234,
    "users": [
      {
        "username": "admin",
        "password": "your-password",
        "hash": false
      }
    ],
    "folder": "databases",
    "secure": false
  }

Process Management:
  - PID file: ~/.scriptdb/scriptdb.pid
  - Log file: ~/.scriptdb/scriptdb.log
`)
}

function printVersion() {
  // Read version from package.json
  const version = '1.0.0'
  console.log(`ScriptDB CLI v${version}`)
}

main().catch((err) => {
  console.error('Unexpected error:', err)
  process.exit(1)
})
