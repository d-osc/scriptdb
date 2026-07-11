# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.4] - 2026-07-11

### Added
- **WebSocket transport for `@scriptdb/client`**
  - Added `scriptdb+ws://` and `scriptdb+wss://` URI schemes for connecting through reverse proxies (Cloudflare Tunnel, nginx, Caddy)
  - Lazy-loads the `ws` package so TCP-only users don't pay the dependency cost
  - Transport-aware send/recv dispatch — existing TCP path stays byte-for-byte identical
- Added `wsPath` option to `@scriptdb/browser-client` and unified its URI parser with the Node client

### Fixed
- Fixed CLI bundle inlining `ws` under Bun, which broke WebSocket handshake on the server-side proxy
- Fixed `@scriptdb/browser-client` ignoring `secure: true` (was hardcoded to `ws://` instead of `wss://`)

## [1.1.3] - 2026-03-31

### Added
- **Monaco editor manager and generated type support in GUI**
  - Added centralized Monaco model management for editor tabs
  - Added generated type definitions for workspace databases and package dependencies
  - Added focused GUI controller modules for connection, editor, console, dialog, and workspace flows
- **Modular server protocol command utilities**
  - Added dedicated handlers for login and script execution commands
  - Added shared socket protocol, command response, workspace info, and config utilities
  - Added extracted database/info command dispatch helpers to reduce protocol complexity

### Changed
- Refactored the GUI app into smaller modules to separate editor actions, workspace control, dialogs, and context menu behavior
- Refactored the server protocol layer to use dedicated dispatch and utility modules instead of a single large implementation
- Improved workspace dependency handling and generated typings so external packages from the ScriptDB workspace are easier to use in the GUI editor
- Enhanced system module save/update flows to better preserve existing exports and declaration shapes when rewriting database files
- Updated documentation for browser GUI usage, connection management, and system module behavior

### Fixed
- Fixed `save-db` WebSocket forwarding so edited code is included in the payload sent to the server
- Fixed database save behavior for more code patterns, including files with existing exports and typed declarations
- Fixed update behavior in system modules so declarations are replaced in place instead of corrupting source structure
- Fixed Monaco/editor state issues that caused incorrect diagnostics, stale context, and missing type information across tabs

## [1.1.2] - 2025-01-18

### Added
- **`execute()` method in BrowserClient** - Added low-level `execute()` method to browser-client
  - Provides consistent API with ScriptDBClient for executing commands
  - Supports concurrent requests via request ID mapping
  - Public `sendRequest()` helper now delegates to `execute()`
  - Internal `_sendRequest()` method handles the actual WebSocket communication

### Changed
- Refactored browser-client request handling to align with ScriptDBClient architecture
  - `execute(message)` - Main public API for command execution
  - `sendRequest(action, data)` - Convenience wrapper that calls `execute()`
  - `_sendRequest(action, data)` - Private implementation

## [1.1.1] - 2025-01-17

### Added
- **Database Content Loading** - Added `get-db` action to retrieve database content
  - `getDatabase()` method in browser-client for fetching database data
  - Helper functions in GUI for loading and rendering database content
  - `get-db` command handler in server protocol and WebSocket proxy

### Changed
- **Migrated Build System to tsup** - Replaced bun build + tsc with tsup for all packages
  - Unified build process across all packages (browser-client, client, server, storage, system-modules, vm, cli)
  - All packages now generate .js (CJS), .mjs (ESM), .d.ts (CJS types), .d.mts (ESM types) files
  - Disabled incremental and composite compilation in tsconfig to work with tsup
  - Added shebang fix script for CLI package to remove duplicate shebang lines

### Fixed
- Fixed duplicate shebang issue in CLI build by adding post-build script
- Fixed missing `get-db` action type in client package
- Fixed missing `get-db` case handler in WebSocket proxy
- Fixed GUI dev server to use dist files instead of source files via alias config

## [1.1.0] - 2025-01-17

### Added
- **IP Lockout Configuration** - Added configurable IP lockout system for failed login attempts
  - `enableIpLockout` - Toggle IP lockout on/off (default: true)
  - `ipFailWindowMs` - Time window for tracking failed attempts (default: 900000ms = 15 minutes)
  - `maxLoginAttempts` - Maximum failed attempts before lockout (default: 5)
  - `lockDurationMs` - How long to lock the IP/user (default: 900000ms = 15 minutes)
- **Configurable Login Security** - All IP lockout settings can be configured in `~/.scriptdb/config.json`
- **Default Config** - Added IP lockout settings to default config template

### Changed
- Bumped version to 1.1.0 across all packages

## [1.0.10] - 2025-01-17

### Added
- **Custom Dialog System** - Replaced all native `alert()`, `confirm()`, and `prompt()` dialogs with custom components
  - `Dialog` component for confirmations and alerts with 4 types: error, warning, info, success
  - `InputDialog` component for user input with keyboard support (Enter to confirm)
  - Smooth animations with bounce effects, backdrop blur, and slide transitions
  - Button hover/click animations with lift effect and dynamic shadows
  - Input field focus animations with glow effects in InputDialog
- **Monaco Editor Minimap** - Enabled minimap for better code navigation
- **Enhanced Dialog Animations**
  - Overlay fade-in/out with backdrop blur effect (0-4px)
  - Container scale animation (0.85→1) with spring easing
  - Slide-up animation (20px→0) for smooth entrance
  - Button lift effect on hover (-1px translateY)
  - Dynamic box shadows on button hover/click
  - Input focus ring with 3px glow and background color change
- **Dialog Callback System** - Created `DialogCallbacks` interface for showing dialogs from utility functions
- **Helper Functions** - Added `showPrompt()`, `confirmSanitizedName()`, and dialog state helpers

### Changed
- **Password Security** - Masked passwords in connection URIs using regex replacement
- **Tab Close Confirmation** - Replaced native confirm with custom dialog for unsaved changes
- **Database Name Sanitization** - All confirmation dialogs now use custom dialogs
- **Enter Key Support** - Added Enter key to trigger Connect button in connection modal
- **Context Menu Behavior** - Fixed "Save to Database" menu item to properly close menu after clicking

### Fixed
- Fixed dialog overlay not disappearing after closing (CSS-based show/hide instead of conditional rendering)
- Fixed type import errors by using `import type { State } from '@elitjs/core'`
- Fixed context menu persistence when clicking "Save to Database"

## [1.0.9] - 2025-01-17

### Changed
- Reverted split editor feature in GUI, returning to simple single-editor design
- Simplified editor architecture by removing EditorGroup component
- Removed `EditorGroup` and `EditorLayout` types from types.ts
- Updated EditorContainer to use simple tabs instead of editor groups

### Fixed
- Fixed type mismatches caused by partial split editor revert
- Cleaned up unused imports and variables across components
- Fixed bcrypt worker ModuleNotFound error by copying worker files from server package to CLI dist directory during build
- Added copy-workers.cjs script to handle worker file copying across platforms
- Updated CLI build script to automatically include worker files in bundled output
- Masked passwords in connection URIs displayed in server console and GUI header for security

## [1.0.8] - 2025-01-16

### Added
- Native `scriptdb logs` command to view real-time logs (replaces `pm2 logs scriptdb`)
- Native `scriptdb monit` command to monitor performance (replaces `pm2 monit`)
- Native `scriptdb restart` command to restart the server (replaces `pm2 restart scriptdb`)
- Native `scriptdb stop` command to stop the server (replaces `pm2 stop scriptdb`)
- Dynamic version reading from package.json (no longer hardcoded)
- ESLint configuration for TypeScript linting across all packages

### Changed
- Improved log streaming with `tail -f` for real-time log viewing
- Updated help text to reference native scriptdb commands instead of PM2 commands
- Updated status output to show scriptdb commands
- Fixed `logsCommand` to properly stream log files without PM2 API issues

### Fixed
- Fixed `pm2.logs is not a function` error by implementing native log streaming
- Fixed TypeScript error in client package (undefined `normalized` variable)
- Fixed TypeScript type mismatch in server package (users config normalization)
- Fixed TypeScript "used before assigned" error for storage variable
- Fixed TypeScript "possibly null" errors for client socket
- Fixed TypeScript module resolution errors in CLI package by adding workspace paths mappings
- Fixed test command to continue gracefully when packages have no tests
- Improved error handling for missing log files
- Better Windows compatibility with fallback for missing `tail` command

## [1.0.7] - Previous Release

### Added
- PM2 daemon mode support with `-d` flag
- Automatic PM2 installation if not available
- Ecosystem config generation in `~/.scriptdb/ecosystem.config.js`
- Package management with `scriptdb add` and `scriptdb remove`
- Local package installation with `--local` flag
- Interactive shell with `scriptdb shell`
- Status monitoring with `scriptdb status`
