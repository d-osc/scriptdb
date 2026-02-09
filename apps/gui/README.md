# ScriptDB GUI

Browser-based GUI application for ScriptDB built with Electron and the Elit framework.

## Version

**Current Version:** 1.1.2

## Features

### Code Editor
- **Monaco Editor Integration**: Full-featured TypeScript/JavaScript editor
- **Type Definitions**: Auto-generated types for `@db/` imports
- **Syntax Highlighting**: TypeScript syntax with proper coloring
- **Minimap**: Code overview for easy navigation
- **IntelliSense**: Auto-completion for TypeScript code

### Tab Management
- **Multiple Tabs**: Create and manage multiple editor tabs
- **Dirty State Tracking**: Visual indicator for unsaved changes
- **Tab Reordering**: Drag and drop to reorder tabs
- **Recently Closed**: Reopen recently closed tabs

### Database Management
- **Database Browser**: Sidebar with searchable database list
- **Content Loading**: Load database content directly into editor tabs
- **Create/Delete/Rename**: Full database management operations
- **Name Sanitization**: Automatic sanitization with confirmation

### Connection Management
- **URI Format**: `scriptdb://[username:password@]host:port/`
- **Host Field**: Quick input for `localhost:1234` format
- **Auth Support**: Username/password authentication
- **Anonymous Mode**: Connect without authentication
- **Password Masking**: Secure password display in URI

### User Interface
- **Custom Dialogs**: Beautiful animated dialogs for confirmations and input
- **Context Menu**: Right-click menu with common operations
- **Output Panel**: Console output with expandable objects
- **Keyboard Shortcuts**:
  - `Ctrl+T` - New tab
  - `Ctrl+W` - Close tab
  - `Ctrl+Tab` - Next tab
  - `Ctrl+Shift+Tab` - Previous tab
  - `Ctrl+S` - Save to database
  - `Ctrl+Enter` - Execute code
  - `Ctrl+`` - Toggle output panel

## Development

### Prerequisites

- Bun v1.0.0 or later
- Node.js v18 or later (for Electron)

### Install Dependencies

```bash
cd apps/gui
bun install
```

### Development Mode

Run the Electron app in development mode:

```bash
bun run electron:dev
```

This will:
1. Start the Elit dev server on http://localhost:5173
2. Wait for the server to be ready
3. Launch Electron with the development build

### Web Development (No Electron)

```bash
bun run dev              # Start dev server
bun run build            # Build for production
bun run preview          # Preview production build
```

### Build for Production

#### Build Web Assets

```bash
bun run build
```

#### Build Electron Main Process

```bash
bun run build:electron:main
```

#### Build Complete Electron App

```bash
bun run build:electron
```

This will build both the web assets and the Electron main process.

### Package as Desktop App

#### Package (without installer)

```bash
bun run pack
```

#### Create Distribution Package

All platforms:
```bash
bun run dist
```

Platform-specific:
```bash
# Windows
bun run dist:win

# macOS
bun run dist:mac

# Linux
bun run dist:linux
```

The packaged applications will be in the `release/` directory.

## Project Structure

```
apps/gui/
├── electron/
│   ├── main.ts          # Electron main process
│   └── preload.ts       # Preload script for IPC
├── src/
│   ├── main.ts          # Application entry point
│   ├── App.ts           # Main app component
│   ├── components/      # React-like components
│   │   ├── Dialog.ts           # Confirmation dialogs
│   │   ├── InputDialog.ts      # Input dialogs
│   │   ├── EditorContainer.ts  # Editor tabs and area
│   │   ├── Header.ts           # App header
│   │   ├── Sidebar.ts          # Database browser
│   │   ├── OutputPanel.ts      # Console/output panel
│   │   └── ContextMenu.ts      # Right-click menu
│   ├── connection.ts     # Connection modal logic
│   ├── database.ts       # Database operations
│   ├── tabs.ts           # Tab management
│   ├── console.ts        # Console output handling
│   ├── contextMenu.ts    # Context menu handlers
│   └── utils.ts          # Utility functions
├── dist/                # Built web assets
├── release/             # Packaged Electron apps
├── assets/              # Icons and images
├── index.html           # HTML entry point
└── package.json
```

## Connection URI Format

ScriptDB GUI uses a URI format for connections:

```
scriptdb://[username:password@]host:port/
```

Examples:
- `scriptdb://localhost:1234/` - Anonymous connection
- `scriptdb://admin:admin123@localhost:1234/` - Authenticated connection

The GUI provides both:
- **Host Field**: Quick input for `localhost:1234` format
- **URI Field**: Full URI with optional authentication

## Configuration

The Electron configuration in `package.json` includes:

- **Windows**: NSIS installer and portable executable
- **macOS**: DMG and ZIP packages
- **Linux**: AppImage, DEB, and RPM packages

Icons should be placed in `assets/` directory:
- `icon.ico` - Windows icon
- `icon.icns` - macOS icon
- `icon.png` - Linux icon (512x512 recommended)

## Scripts Reference

| Command | Description |
|---------|-------------|
| `dev` | Start Elit dev server |
| `build` | Build web assets |
| `build:electron` | Build complete Electron app |
| `build:electron:main` | Build Electron main process only |
| `electron` | Run Electron with built files |
| `electron:dev` | Run Electron in development mode |
| `pack` | Package app without creating installer |
| `dist` | Create distribution packages for all platforms |
| `dist:win` | Create Windows distribution |
| `dist:mac` | Create macOS distribution |
| `dist:linux` | Create Linux distribution |
| `preview` | Preview built web assets |
| `clean` | Remove dist directory |

## IPC Communication

The app uses Electron's IPC for communication between the main and renderer processes. Available APIs:

```typescript
// In renderer process
window.electronAPI.getAppPath()      // Get user data directory
window.electronAPI.getAppVersion()   // Get app version
window.electronAPI.platform          // Current platform
window.electronAPI.isElectron        // Check if running in Electron
```

## Security

- The app uses `contextIsolation: true` and `nodeIntegration: false` for security
- IPC communication is handled through a secure preload script
- Passwords are masked in URI display
- Development mode uses the Elit dev server at http://localhost:5173
- Production mode loads from built files in the `dist/` directory

## License

MIT
