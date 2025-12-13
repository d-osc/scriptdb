import { useState } from 'react'
import { Database, Play, Trash2, Plus, Edit } from 'lucide-react'
import Editor from '@monaco-editor/react'
import BrowserClient from './browserClient'
import './App.css'

interface ConnectionConfig {
  host: string
  port: number
  username: string
  password: string
  anonymous: boolean
}

interface DatabaseItem {
  name: string
}

function App() {
  const [connected, setConnected] = useState(false)
  const [showConnectionModal, setShowConnectionModal] = useState(true)
  const [connectionConfig, setConnectionConfig] = useState<ConnectionConfig>({
    host: 'localhost',
    port: 1234,
    username: '',
    password: '',
    anonymous: true
  })
  const [databases, setDatabases] = useState<DatabaseItem[]>([])
  const [selectedDb, setSelectedDb] = useState<string>('')
  const [code, setCode] = useState<string>('// Write your script here\n')
  const [output, setOutput] = useState<string>('')
  const [client, setClient] = useState<any>(null)
  const [connecting, setConnecting] = useState(false)

  const connect = async () => {
    try {
      setConnecting(true)
      setOutput('Connecting...')
      
      const newClient = new BrowserClient({
        host: connectionConfig.host,
        port: connectionConfig.port,
        username: connectionConfig.anonymous ? '' : connectionConfig.username,
        password: connectionConfig.anonymous ? '' : connectionConfig.password,
        secure: !connectionConfig.anonymous, // secure = true when not anonymous
        logger: {
          debug: console.log,
          info: console.log,
          warn: console.warn,
          error: console.error
        }
      })

      await newClient.connect()
      setClient(newClient)
      setConnected(true)
      setShowConnectionModal(false)
      setOutput('Connected successfully!')
      // Load databases after connection
      await loadDatabases(newClient)
    } catch (error: any) {
      let errorMessage = error.message;
      
      // Check if it's a secure mode error
      if (errorMessage.includes('required') || errorMessage.includes('Disconnected')) {
        errorMessage = 'Connection failed. Server may be in secure mode and requires username/password. Please uncheck "Anonymous Connection" and provide credentials, or set "secure": false in server config.';
      }
      
      setOutput(`Connection failed: ${errorMessage}`)
      console.error('Connection error:', error)
      alert(`Connection failed: ${errorMessage}`)
    } finally {
      setConnecting(false)
    }
  }

  const disconnect = async () => {
    if (client) {
      try {
        await client.disconnect()
        setClient(null)
        setConnected(false)
        setDatabases([])
        setSelectedDb('')
        setOutput('Disconnected')
        setShowConnectionModal(true)
      } catch (error: any) {
        setOutput(`Disconnect error: ${error.message}`)
      }
    }
  }

  const loadDatabases = async (clientInstance: any) => {
    try {
      const result = await clientInstance.listDatabases()
      console.log('List databases result:', result)
      if (result && result.databases && Array.isArray(result.databases)) {
        // result.databases is array of { name, path }
        setDatabases(result.databases)
      } else {
        setDatabases([])
      }
    } catch (error: any) {
      console.error('Load databases error:', error)
      setOutput(`Failed to load databases: ${error.message}`)
    }
  }

  const createDatabase = async () => {
    const name = prompt('Enter database name:')
    if (!name || !client) return

    try {
      console.log('Creating database:', name)
      const result = await client.createDatabase(name)
      console.log('Create database result:', result)
      setOutput(`Database "${name}" created successfully`)
      await loadDatabases(client)
    } catch (error: any) {
      console.error('Create database error:', error)
      setOutput(`Failed to create database: ${error.message}`)
      alert(`Failed to create database: ${error.message}`)
    }
  }

  const deleteDatabase = async (name: string) => {
    if (!confirm(`Delete database "${name}"?`)) return
    if (!client) return

    try {
      console.log('Deleting database:', name)
      const result = await client.removeDatabase(name)
      console.log('Delete database result:', result)
      setOutput(`Database "${name}" deleted successfully`)
      if (selectedDb === name) setSelectedDb('')
      await loadDatabases(client)
    } catch (error: any) {
      console.error('Delete database error:', error)
      setOutput(`Failed to delete database: ${error.message}`)
      alert(`Failed to delete database: ${error.message}`)
    }
  }

  const renameDatabase = async (oldName: string) => {
    const newName = prompt(`Rename database "${oldName}" to:`, oldName)
    if (!newName || newName === oldName || !client) return

    try {
      console.log('Renaming database:', oldName, 'to', newName)
      const result = await client.renameDatabase(oldName, newName)
      console.log('Rename database result:', result)
      setOutput(`Database "${oldName}" renamed to "${newName}" successfully`)
      if (selectedDb === oldName) setSelectedDb(newName)
      await loadDatabases(client)
    } catch (error: any) {
      console.error('Rename database error:', error)
      setOutput(`Failed to rename database: ${error.message}`)
      alert(`Failed to rename database: ${error.message}`)
    }
  }

  const executeCode = async () => {
    if (!client || !selectedDb) {
      setOutput('Please select a database first')
      return
    }

    try {
      setOutput('Executing...')
      const result = await client.run(code, selectedDb)
      setOutput(JSON.stringify(result, null, 2))
    } catch (error: any) {
      setOutput(`Execution error: ${error.message}`)
    }
  }

  return (
    <div className="app">
      {/* Connection Modal */}
      {showConnectionModal && (
        <div className="modal-overlay">
          <div className="connection-modal">
            <div className="modal-header">
              <Database size={32} />
              <h1>Connect to ScriptDB</h1>
              <p>Enter your connection details below</p>
            </div>

            <div className="connection-form">
              <div className="form-section">
                <label>Connection String</label>
                <div className="connection-string">
                  <span className="protocol">scriptdb://</span>
                  <input
                    type="text"
                    placeholder="localhost:1234"
                    value={`${connectionConfig.host}:${connectionConfig.port}`}
                    onChange={(e) => {
                      const [host, port] = e.target.value.split(':')
                      setConnectionConfig({
                        ...connectionConfig,
                        host: host || 'localhost',
                        port: port ? parseInt(port) : 1234
                      })
                    }}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-section">
                  <label>Host</label>
                  <input
                    type="text"
                    value={connectionConfig.host}
                    onChange={(e) => setConnectionConfig({ ...connectionConfig, host: e.target.value })}
                    placeholder="localhost"
                  />
                </div>
                <div className="form-section">
                  <label>Port</label>
                  <input
                    type="number"
                    value={connectionConfig.port}
                    onChange={(e) => setConnectionConfig({ ...connectionConfig, port: parseInt(e.target.value) || 1234 })}
                    placeholder="1234"
                  />
                </div>
              </div>

              <div className="form-section">
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={connectionConfig.anonymous}
                    onChange={(e) => setConnectionConfig({ ...connectionConfig, anonymous: e.target.checked })}
                    style={{ cursor: 'pointer' }}
                  />
                  Anonymous Connection (No authentication)
                </label>
              </div>

              {!connectionConfig.anonymous && (
                <>
                  <div className="form-section">
                    <label>Username</label>
                    <input
                      type="text"
                      value={connectionConfig.username}
                      onChange={(e) => setConnectionConfig({ ...connectionConfig, username: e.target.value })}
                      placeholder="Enter username"
                    />
                  </div>
                  <div className="form-section">
                    <label>Password</label>
                    <input
                      type="password"
                      value={connectionConfig.password}
                      onChange={(e) => setConnectionConfig({ ...connectionConfig, password: e.target.value })}
                      placeholder="Enter password"
                    />
                  </div>
                </>
              )}

              <div className="form-actions">
                <button 
                  onClick={connect} 
                  disabled={connecting}
                  className="btn-primary"
                >
                  {connecting ? 'Connecting...' : 'Connect'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="header">
        <div className="header-left">
          <Database size={24} />
          <h1>ScriptDB</h1>
          {connected && (
            <span className="connection-info">
              {connectionConfig.host}:{connectionConfig.port}
            </span>
          )}
        </div>
        <div className="header-right">
          {connected && (
            <button onClick={disconnect} className="disconnect-btn">
              Disconnect
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      {connected && (
        <div className="main-content">
          {/* Sidebar */}
          <aside className="sidebar">
            <div className="sidebar-header">
              <h3>Databases</h3>
              <button onClick={createDatabase} title="Create Database">
                <Plus size={16} />
              </button>
            </div>
            <ul className="database-list">
              {databases.map((db) => (
                <li
                  key={db.name}
                  className={selectedDb === db.name ? 'active' : ''}
                  onClick={() => setSelectedDb(db.name)}
                >
                  <Database size={16} />
                  <span>{db.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      renameDatabase(db.name)
                    }}
                    title="Rename Database"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteDatabase(db.name)
                    }}
                    title="Delete Database"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          {/* Editor and Output */}
          <div className="editor-container">
            <div className="editor-header">
              <span>Script Editor {selectedDb && `- ${selectedDb}`}</span>
              <button onClick={executeCode} disabled={!selectedDb}>
                <Play size={16} />
                Execute
              </button>
            </div>
            <div className="editor">
              <Editor
                height="100%"
                defaultLanguage="typescript"
                value={code}
                onChange={(value) => setCode(value || '')}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: 'on',
                  automaticLayout: true,
                }}
              />
            </div>
            <div className="output-panel">
              <div className="output-header">
                <span>Output</span>
              </div>
              <pre className="output">{output}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
