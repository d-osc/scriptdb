import { createInterface } from 'readline'
import Client from '../../client/src/index'

interface ShellOptions {
  host: string
  port: number
  secure?: boolean
}

export async function startShell(options: ShellOptions) {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '> '
  })

  console.log('\nScriptDB Shell')
  console.log('==============')
  console.log(`Connecting to ${options.host}:${options.port}...`)

  // Login prompt
  const username = await question(rl, 'Username: ')
  const password = await question(rl, 'Password: ', true)

  let client: Client
  let token: string | undefined

  try {
    // Connect and login
    client = new Client(`scriptdb://${options.host}:${options.port}`, {
      secure: options.secure || false,
      logger: {
        debug: () => {}, // Silent
        info: () => {},
        warn: console.warn,
        error: console.error
      }
    })

    await client.connect()

    // Login
    const loginResult: any = await client.execute({
      action: 'login',
      data: { username, password }
    })

    if (loginResult.error) {
      console.error('\n✗ Login failed:', loginResult.error)
      await client.close()
      rl.close()
      return
    }

    token = loginResult.token
    console.log('\n✓ Connected successfully!')
    console.log('\nType your TypeScript code and press Enter to execute.')
    console.log('Commands: .exit, .quit, .help, .dbs, .use <name>, .create <name>')
    console.log()

    let currentDb: string | undefined

    rl.prompt()

    rl.on('line', async (line) => {
      const trimmed = line.trim()

      if (!trimmed) {
        rl.prompt()
        return
      }

      // Handle shell commands
      if (trimmed === '.exit' || trimmed === '.quit') {
        console.log('Goodbye!')
        await client.close()
        rl.close()
        return
      }

      if (trimmed === '.help') {
        printShellHelp()
        rl.prompt()
        return
      }

      if (trimmed === '.dbs') {
        try {
          const result: any = await client.execute({
            action: 'list-dbs',
            data: { token }
          })
          if (result.error) {
            console.error('Error:', result.error)
          } else {
            console.log('\nDatabases:')
            if (result.databases && result.databases.length > 0) {
              result.databases.forEach((db: string) => {
                const marker = db === currentDb ? ' *' : ''
                console.log(`  - ${db}${marker}`)
              })
            } else {
              console.log('  (no databases)')
            }
            console.log()
          }
        } catch (err) {
          console.error('Error:', err)
        }
        rl.prompt()
        return
      }

      if (trimmed.startsWith('.use ')) {
        currentDb = trimmed.substring(5).trim()
        console.log(`✓ Using database: ${currentDb}`)
        rl.prompt()
        return
      }

      if (trimmed.startsWith('.create ')) {
        const dbName = trimmed.substring(8).trim()
        try {
          const result: any = await client.execute({
            action: 'create-db',
            data: { token, databaseName: dbName }
          })
          if (result.error) {
            console.error('Error:', result.error)
          } else {
            console.log(`✓ Created database: ${dbName}`)
            currentDb = dbName
          }
        } catch (err) {
          console.error('Error:', err)
        }
        rl.prompt()
        return
      }

      // Execute code
      if (!currentDb) {
        console.error('Error: No database selected. Use .use <name> or .create <name>')
        rl.prompt()
        return
      }

      try {
        const result: any = await client.execute({
          action: 'script-code',
          data: {
            token,
            databaseName: currentDb,
            code: trimmed
          }
        })

        if (result.error) {
          console.error('Error:', result.error)
        } else {
          // Pretty print result
          if (result.result !== undefined) {
            console.log(formatResult(result.result))
          }
        }
      } catch (err: any) {
        console.error('Error:', err.message || err)
      }

      rl.prompt()
    })

    rl.on('close', async () => {
      console.log('\nGoodbye!')
      await client.close()
      process.exit(0)
    })

  } catch (err: any) {
    console.error('\n✗ Connection failed:', err.message || err)
    rl.close()
    process.exit(1)
  }
}

function question(rl: any, prompt: string, silent: boolean = false): Promise<string> {
  return new Promise((resolve) => {
    if (silent) {
      // Hide password input
      const stdin = process.stdin as any
      stdin.setRawMode?.(true)
      process.stdout.write(prompt)

      let password = ''
      stdin.on('data', function onData(char: Buffer) {
        const c = char.toString()
        if (c === '\n' || c === '\r' || c === '\u0004') {
          stdin.setRawMode?.(false)
          stdin.removeListener('data', onData)
          process.stdout.write('\n')
          resolve(password)
        } else if (c === '\u0003') {
          // Ctrl+C
          stdin.setRawMode?.(false)
          process.exit(1)
        } else if (c === '\u007f' || c === '\b') {
          // Backspace
          if (password.length > 0) {
            password = password.slice(0, -1)
            process.stdout.write('\b \b')
          }
        } else {
          password += c
          process.stdout.write('*')
        }
      })
    } else {
      rl.question(prompt, (answer: string) => {
        resolve(answer)
      })
    }
  })
}

function formatResult(result: any): string {
  if (result === null) return 'null'
  if (result === undefined) return 'undefined'

  if (typeof result === 'object') {
    try {
      return JSON.stringify(result, null, 2)
    } catch {
      return String(result)
    }
  }

  return String(result)
}

function printShellHelp() {
  console.log(`
Shell Commands:
  .exit, .quit      Exit the shell
  .help             Show this help
  .dbs              List all databases
  .use <name>       Switch to a database
  .create <name>    Create a new database

Execute TypeScript:
  Just type your code and press Enter

Examples:
  .create mydb
  .use mydb
  const x = 1 + 1
  x
  [1,2,3].map(n => n * 2)
`)
}
