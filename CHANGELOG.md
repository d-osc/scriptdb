# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
