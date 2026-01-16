import type { BrowserWindow as BrowserWindowType } from 'electron'
const electron = require('electron')
const app = electron.app
const BrowserWindow = electron.BrowserWindow
const ipcMain = electron.ipcMain
const path = require('path')
const url = require('url')

let mainWindow: BrowserWindowType | null = null

// Check if running in development or production
// electron-builder sets process.env.NODE_ENV='production' during build
const isDevelopment = process.defaultApp || /[\\/]electron/.test(process.execPath || '')

function createWindow() {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true
    },
    icon: path.join(__dirname, '../assets/icon.png'), // This will be resolved during build
    title: 'ScriptDB',
    backgroundColor: '#1e1e1e',
    autoHideMenuBar: true
  })

  mainWindow = window

  // ตั้งค่า CSP
  window.webContents.session.webRequest.onHeadersReceived((details: any, callback: (options: any) => void) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; " +
          "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com; " +
          "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; " +
          "connect-src 'self' ws://localhost:* wss://localhost:* ws://127.0.0.1:* wss://127.0.0.1:* https://cdnjs.cloudflare.com; " +
          "img-src 'self' data: https:; " +
          "font-src 'self' data: https://cdnjs.cloudflare.com; " +
          "worker-src 'self' blob:;"
        ]
      }
    });
  });

  if (isDevelopment) {
    // Development mode: load from dev server
    window.loadURL('http://localhost:3000')
    window.webContents.openDevTools()
  } else {
    // Production mode: load from built files
    window.loadURL(
      url.format({
        pathname: path.join(__dirname, '../index.html'),
        protocol: 'file:',
        slashes: true
      })
    )
  }

  window.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC handlers for communication between renderer and main process
ipcMain.handle('get-app-path', () => {
  return app.getPath('userData')
})

ipcMain.handle('get-app-version', () => {
  return app.getVersion()
})
