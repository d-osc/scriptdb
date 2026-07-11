#!/usr/bin/env node

import { server } from '../../server/src/index'
import { execSync } from 'child_process'
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync, openSync, readSync, closeSync } from 'fs'
import { join, resolve } from 'path'
import { homedir } from 'os'
import { startShell } from './shell'

// PM2 API import
let pm2: any = null
try {
  pm2 = require('pm2')
} catch {
  // PM2 not installed, will install automatically
}

const SCRIPTDB_DIR = join(homedir(), '.scriptdb')
const CONFIG_FILE = join(SCRIPTDB_DIR, 'config.json')
const PACKAGE_JSON = join(SCRIPTDB_DIR, 'package.json')
const ECOSYSTEM_FILE = join(SCRIPTDB_DIR, 'ecosystem.config.js')

async function main() {
  const args = process.argv.slice(2)
  const command = args[0]
  const isDaemon = args.includes('-d') || args.includes('--daemon')
  const isForce = args.includes('--force')

  if (!command || command === 'start') {
    await startCommand(isDaemon, isForce)
  } else if (command === 'stop') {
    await stopCommand()
  } else if (command === 'restart') {
    await restartCommand(isDaemon)
  } else if (command === 'status') {
    await statusCommand()
  } else if (command === 'logs') {
    await logsCommand()
  } else if (command === 'monit') {
    await monitCommand()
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

async function startCommand(daemon: boolean, force: boolean = false) {
  // Check if already running (skip if --force flag is set)
  if (!force) {
    const running = await isServerRunning()
    if (running) {
      console.error('ScriptDB server is already running')
      console.log('Run "scriptdb status" to check status')
      console.log('Run "scriptdb stop" to stop the server')
      process.exit(1)
    }
  }

  if (daemon) {
    console.log('Starting ScriptDB server in daemon mode...')
    await startDaemonWithPM2()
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

async function isServerRunning(): Promise<boolean> {
  if (!pm2) return false

  return new Promise((resolve) => {
    pm2.describe('scriptdb', (err: any, processDescription: any) => {
      if (err || !processDescription || processDescription.length === 0) {
        resolve(false)
      } else {
        const isOnline = processDescription[0]?.pm2_env?.status === 'online'
        resolve(isOnline)
      }
    })
  })
}

async function startDaemonWithPM2() {
  if (!pm2) {
    console.error('PM2 is not installed. Installing PM2...')
    try {
      execSync('npm install -g pm2', { stdio: 'inherit' })
      console.log('✓ PM2 installed successfully')

      // Clear require cache and try loading PM2 again
      delete require.cache[require.resolve('pm2')]
      try {
        pm2 = require('pm2')
      } catch {
        // If still fails, the user may need to restart their terminal
        console.error('Failed to load PM2 after installation')
        console.log('Please restart your terminal and run again, or run:')
        console.log('  npm install -g pm2')
        process.exit(1)
      }
    } catch (err) {
      console.error('Failed to install PM2:', err)
      console.log('Please install PM2 manually: npm install -g pm2')
      process.exit(1)
    }
  }

  // Ensure ecosystem config exists in ~/.scriptdb/
  ensureEcosystemConfig()

  // Use ecosystem config from ~/.scriptdb/
  const ecosystemPath = ECOSYSTEM_FILE

  // Use PM2 API to start
  return new Promise<void>((resolve, reject) => {
    pm2.start(ecosystemPath, (err: any) => {
      if (err) {
        console.error('Failed to start server:', err)
        pm2.disconnect(() => process.exit(1))
        return reject(err)
      }

      console.log('✓ ScriptDB server started in daemon mode')
      console.log(`Config: ${ecosystemPath}`)
      console.log('Run "scriptdb status" to check status')
      console.log('Run "scriptdb logs" to view logs')
      console.log('Run "scriptdb monit" to monitor performance')

      // Disconnect from PM2 daemon
      pm2.disconnect(() => {
        resolve()
      })
    })
  })
}

async function stopCommand() {
  if (!pm2) {
    console.error('PM2 is not available')
    process.exit(1)
  }

  return new Promise<void>((resolve, reject) => {
    // Use PM2 API to stop
    pm2.describe('scriptdb', (err: any, processDescription: any) => {
      if (err || !processDescription || processDescription.length === 0) {
        console.log('ScriptDB server is not running')
        pm2.disconnect(() => resolve())
        return
      }

      // Stop with PM2
      console.log('Stopping ScriptDB server...')
      pm2.stop('scriptdb', (err: any) => {
        if (err) {
          console.error('Failed to stop server:', err)
          pm2.disconnect(() => process.exit(1))
          return reject(err)
        }

        // Delete from PM2
        pm2.delete('scriptdb', (err: any) => {
          if (err) {
            console.error('Failed to delete process:', err)
          } else {
            console.log('✓ ScriptDB server stopped')
          }
          pm2.disconnect(() => resolve())
        })
      })
    })
  })
}

async function restartCommand(daemon: boolean) {
  console.log('Restarting ScriptDB server...')
  await stopCommand()
  await new Promise(resolve => setTimeout(resolve, 1000))
  await startCommand(daemon, daemon) // force=true when restarting as daemon
}

async function statusCommand() {
  if (!pm2) {
    console.error('PM2 is not available')
    process.exit(1)
  }

  return new Promise<void>((resolve) => {
    // Use PM2 API to get status
    pm2.list((err: any, list: any) => {
      if (err) {
        console.error('Failed to get status:', err)
        pm2.disconnect(() => resolve())
        return
      }

      const scriptdbProcess = list.find((p: any) => p.name === 'scriptdb')

      if (scriptdbProcess && scriptdbProcess.pm2_env.status === 'online') {
        console.log('✓ ScriptDB server is running')
        console.log(`  PID: ${scriptdbProcess.pid}`)
        console.log(`  Memory: ${(scriptdbProcess.monit.memory / 1024 / 1024).toFixed(1)} MB`)
        console.log(`  CPU: ${scriptdbProcess.monit.cpu.toFixed(1)}%`)
        console.log(`  Uptime: ${Math.floor(scriptdbProcess.pm2_env.uptime / 1000)}s`)
        console.log(`  Restarts: ${scriptdbProcess.pm2_env.restart_time}`)
        console.log('\nAdditional Commands:')
        console.log('  scriptdb logs         - View real-time logs')
        console.log('  scriptdb monit        - Monitor performance')
        console.log('  scriptdb restart     - Restart server')
        console.log('  scriptdb stop        - Stop server')
      } else {
        console.log('✗ ScriptDB server is not running')
      }

      pm2.disconnect(() => resolve())
    })
  })
}

async function logsCommand() {
  // Show log file location and stream logs in pure Node (no `tail` dependency)
  const logFile = join(SCRIPTDB_DIR, 'pm2-combined.log')

  if (!existsSync(logFile)) {
    console.log('No log file found. The server might not have started yet.')
    console.log('Start the server first with: scriptdb start -d')
    return
  }

  console.log('Showing logs for ScriptDB server (Ctrl+C to exit)...')
  console.log(`Log file: ${logFile}`)
  console.log('')

  await streamLogs(logFile)
}

// Follow a log file across all platforms without relying on the `tail`
// command. Prints the trailing portion of the current file, then polls
// for appended content. Handles truncation/rotation gracefully.
async function streamLogs(filePath: string): Promise<void> {
  // Start by showing the tail of the current file content.
  const TAIL_BYTES = 4096
  let size = statSync(filePath).size
  let fd = openSync(filePath, 'r')
  let pos = Math.max(0, size - TAIL_BYTES)
  const tailBuf = Buffer.alloc(size - pos)
  if (tailBuf.length > 0) {
    readSync(fd, tailBuf, 0, tailBuf.length, pos)
    // Drop a leading partial line so output starts on a line boundary.
    const firstNewline = tailBuf.indexOf('\n')
    const start = firstNewline === -1 ? 0 : firstNewline + 1
    if (start < tailBuf.length) {
      process.stdout.write(tailBuf.slice(start).toString('utf-8'))
    }
  }

  let stopped = false
  const stop = () => {
    if (stopped) return
    stopped = true
    closeSync(fd)
    process.exit(0)
  }
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)

  // Poll for appended content. Polling is more reliable than fs.watch
  // across platforms (especially Windows and network drives).
  const POLL_MS = 500
  while (!stopped) {
    await new Promise((r) => setTimeout(r, POLL_MS))
    try {
      const newSize = statSync(filePath).size
      if (newSize < size) {
        // File was truncated/rotated; reopen from the start.
        closeSync(fd)
        fd = openSync(filePath, 'r')
        size = 0
        pos = 0
      } else if (newSize > size) {
        const chunk = Buffer.alloc(newSize - pos)
        readSync(fd, chunk, 0, chunk.length, pos)
        process.stdout.write(chunk.toString('utf-8'))
        size = newSize
        pos = newSize
      }
    } catch {
      // File disappeared (e.g. removed during rotation); stop gracefully.
      stop()
    }
  }
}

async function monitCommand() {
  if (!pm2) {
    console.error('PM2 is not available')
    process.exit(1)
  }

  return new Promise<void>((resolve) => {
    // Use PM2 API to get detailed monitoring info
    pm2.list((err: any, list: any) => {
      if (err) {
        console.error('Failed to get status:', err)
        pm2.disconnect(() => resolve())
        return
      }

      const scriptdbProcess = list.find((p: any) => p.name === 'scriptdb')

      if (scriptdbProcess && scriptdbProcess.pm2_env.status === 'online') {
        console.log('ScriptDB Server Monitoring')
        console.log('=======================')
        console.log(`Status: ${scriptdbProcess.pm2_env.status}`)
        console.log(`PID: ${scriptdbProcess.pid}`)
        console.log(`Memory: ${(scriptdbProcess.monit.memory / 1024 / 1024).toFixed(1)} MB`)
        console.log(`CPU: ${scriptdbProcess.monit.cpu.toFixed(1)}%`)
        console.log(`Uptime: ${Math.floor(scriptdbProcess.pm2_env.uptime / 1000)}s`)
        console.log(`Restarts: ${scriptdbProcess.pm2_env.restart_time}`)
        console.log(`Restart Time: ${new Date(scriptdbProcess.pm2_env.created_at).toISOString()}`)
        console.log(`Mode: ${scriptdbProcess.pm2_env.exec_mode === 'fork' ? 'fork' : 'cluster'}`)
        console.log(`Watching: ${scriptdbProcess.pm2_env.watch ? 'Yes' : 'No'}`)
        console.log(`Script: ${scriptdbProcess.pm2_env.script || scriptdbProcess.pm2_env.pm_cwd}`)
      } else {
        console.log('✗ ScriptDB server is not running')
      }

      pm2.disconnect(() => resolve())
    })
  })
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
  let port = 9243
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
      "version": "1.1.3",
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

// Normalize a path to forward slashes so it is safe to embed in a JS
// template string (Windows backslashes would otherwise become escape
// sequences). Node and PM2 accept forward slashes on every platform.
function fp(p: string): string {
  return p.replace(/\\/g, '/')
}

// Create or update ecosystem config in ~/.scriptdb/
function ensureEcosystemConfig() {
  ensureScriptDBDir()

  if (!existsSync(ECOSYSTEM_FILE)) {
    // Point PM2 at the entry point that is actually running right now
    // (dist/index.js, resolved through the npm/bun bin shim) and launch it
    // via the same runtime. This works on every OS without relying on a
    // platform-specific compiled binary or a shebang.
    const entryPath = resolve(process.argv[1])
    const interpreter = process.execPath
    const template = `module.exports = {
  apps: [{
    name: 'scriptdb',
    script: '${fp(entryPath)}',
    interpreter: '${fp(interpreter)}',
    args: 'start --force',
    cwd: '${fp(SCRIPTDB_DIR)}',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production'
    },
    error_file: '${fp(join(SCRIPTDB_DIR, 'pm2-error.log'))}',
    out_file: '${fp(join(SCRIPTDB_DIR, 'pm2-out.log'))}',
    log_file: '${fp(join(SCRIPTDB_DIR, 'pm2-combined.log'))}',
    time: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true
  }]
};`

    writeFileSync(ECOSYSTEM_FILE, template)
    console.log(`Created ecosystem config: ${ECOSYSTEM_FILE}`)
  }
}

main().catch((err: Error) => {
  console.error('Unexpected error:', err)
  process.exit(1)
})

function printHelp() {
  console.log(`
ScriptDB CLI - Database management with TypeScript scripting

Usage:
  scriptdb [command] [options]

Commands:
  start           Start the ScriptDB server
    -d, --daemon  Run in background (PM2 daemon mode)
    --force       Skip duplicate check (used internally by PM2)
  stop            Stop the running server
  restart         Restart the server
    -d, --daemon  Run in background after restart
  status          Check server status
  logs            View real-time logs
  monit           Monitor performance (CPU, memory, etc.)
  shell           Start interactive shell (requires server running)
  add             Install packages to ~/.scriptdb/packages
    --local, -l   Install to current directory instead of ~/.scriptdb
  remove, rm      Remove packages from ~/.scriptdb/packages
    --local, -l   Remove from current directory instead of ~/.scriptdb
  help            Show this help message
  version         Show version information

Examples:
  scriptdb start -d           Start server in background
  scriptdb status             Check if server is running
  scriptdb logs               View real-time logs
  scriptdb monit              Monitor performance
  scriptdb shell              Start interactive shell
  scriptdb stop               Stop the server
  scriptdb restart -d         Restart in background
  scriptdb add lodash         Install package to ScriptDB
  scriptdb add axios express  Install multiple packages
  scriptdb add --local lodash Install to current directory
  scriptdb remove lodash      Remove package from ScriptDB

Configuration:
  Configuration file: ~/.scriptdb/config.json

  Example config.json:
  {
    "host": "localhost",
    "port": 9243,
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
  - PM2 ecosystem file: ~/.scriptdb/ecosystem.config.js
  - PM2 logs: ~/.scriptdb/pm2-*.log
`)
}

function printVersion() {
  // Read version from package.json
  const packageJson = readFileSync(join(__dirname, '../package.json'), 'utf-8')
  const { version } = JSON.parse(packageJson)
  console.log(`ScriptDB CLI v${version}`)
}
