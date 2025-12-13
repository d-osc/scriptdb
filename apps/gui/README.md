# ScriptDB GUI

A modern web-based GUI for ScriptDB, built with React, TypeScript, and Vite.

## Features

- 🔌 Connect to ScriptDB server
- 📊 Manage databases (create, delete, list)
- ✏️ Code editor with syntax highlighting (Monaco Editor)
- ▶️ Execute scripts on selected databases
- 📤 View execution results
- ⚙️ Configurable connection settings

## Installation

```bash
bun install
```

## Development

Run the development server:

```bash
bun run dev
```

The GUI will be available at `http://localhost:5173`

## Building

Build for production:

```bash
bun run build
```

## Usage

1. Start the ScriptDB server first
2. Open the GUI in your browser
3. Click the Settings icon to configure connection details
4. Click "Connect" to establish connection
5. Create or select a database from the sidebar
6. Write your script in the editor
7. Click "Execute" to run the script

## Connection Settings

Default settings:
- Host: `localhost`
- Port: `1234`
- Username: (empty)
- Password: (empty)

## Tech Stack

- React 18
- TypeScript
- Vite
- Monaco Editor
- @scriptdb/client
