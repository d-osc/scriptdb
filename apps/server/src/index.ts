#!/usr/bin/env node

// Entry point for ScriptDB Server binary builds
// This imports CLI functionality with all dependencies bundled

import { server } from '../../../packages/server/src/index'
import { spawn } from 'child_process'
import { existsSync, readFileSync, writeFileSync, unlinkSync, mkdirSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import psList from 'ps-list'

// Import shell functionality from CLI
const PID_FILE = join(homedir(), '.scriptdb', 'scriptdb.pid')
const LOG_FILE = join(homedir(), '.scriptdb', 'scriptdb.log')
const CONFIG_FILE = join(homedir(), '.scriptdb', 'config.json')

async function main() {
  const args = process.argv.slice(2)
  const command = args[0]
  const isDaemon = args.includes('-d') || args.includes('--daemon')

  if (!command || command === 'start') {
    // Start server
    if (isDaemon) {
      startDaemon()
    } else {
      await server()
    }
  } else if (command === 'stop') {
    await stopServer()
  } else if (command === 'status') {
    await checkStatus()
  } else if (command === 'shell') {
    const { startShell } = await import('../../../packages/cli/src/shell')
    const config = loadConfig()
    await startShell({
      host: config.host || 'localhost',
      port: config.port || 3000,
      secure: config.secure || false
    })
  } else if (command === 'config') {
    manageConfig(args.slice(1))
  } else {
    showHelp()
  }
}

function loadConfig() {
  const configDir = join(homedir(), '.scriptdb')
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true })
  }

  if (existsSync(CONFIG_FILE)) {
    return JSON.parse(readFileSync(CONFIG_FILE, 'utf-8'))
  }
  return { port: 3000 }
}

function saveConfig(config: any) {
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2))
}

function startDaemon() {
  const child = spawn(process.execPath, [process.argv[1], 'start'], {
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe']
  })

  const configDir = join(homedir(), '.scriptdb')
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true })
  }

  writeFileSync(PID_FILE, child.pid!.toString())

  const logStream = require('fs').createWriteStream(LOG_FILE, { flags: 'a' })
  child.stdout?.pipe(logStream)
  child.stderr?.pipe(logStream)

  child.unref()
  console.log(`ScriptDB server started in daemon mode (PID: ${child.pid})`)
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
  const processes = await psList()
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
  shell              Open interactive shell
  config get [key]   Get configuration value(s)
  config set <k> <v> Set configuration value

Examples:
  scriptdb start           Start server in foreground
  scriptdb start -d        Start server as daemon
  scriptdb stop            Stop daemon server
  scriptdb status          Check if server is running
  scriptdb shell           Open interactive shell
  scriptdb config set port 3000
`)
}

main().catch(console.error)
