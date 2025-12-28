#!/usr/bin/env node

import { server } from '@scriptdb/server'
import { spawn } from 'child_process'
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import psList from 'ps-list'
import { startShell } from './shell'

const PID_FILE = join(homedir(), '.scriptdb', 'scriptdb.pid')
const LOG_FILE = join(homedir(), '.scriptdb', 'scriptdb.log')
const CONFIG_FILE = join(homedir(), '.scriptdb', 'config.json')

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
  const child = spawn(process.execPath, [process.argv[1], '_run_server'], {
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
      const processes = await psList()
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
  help            Show this help message
  version         Show version information

Examples:
  scriptdb start -d       Start server in background
  scriptdb status         Check if server is running
  scriptdb shell          Start interactive shell
  scriptdb stop           Stop the server
  scriptdb restart -d     Restart in background
  scriptdb logs           View server logs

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
