# Package Management with ScriptDB CLI

ScriptDB CLI includes built-in package management that installs packages to a central location (`~/.scriptdb`) where they can be used by all your ScriptDB scripts.

## Commands

### `scriptdb add`

Install packages to ScriptDB's central package directory.

#### Syntax

```bash
scriptdb add <package> [package2] [package3] ...
```

#### Options

- `-l, --local` - Install to current directory instead of ~/.scriptdb

#### Examples

```bash
# Install a single package to ScriptDB
scriptdb add lodash

# Install multiple packages to ScriptDB
scriptdb add axios express zod

# Install to current directory (local project)
scriptdb add --local typescript
scriptdb add -l @types/node eslint
```

### `scriptdb remove` / `scriptdb rm`

Remove packages from ScriptDB's central package directory.

#### Syntax

```bash
scriptdb remove <package> [package2] [package3] ...
scriptdb rm <package> [package2] [package3] ...
```

#### Options

- `-l, --local` - Remove from current directory instead of ~/.scriptdb

#### Examples

```bash
# Remove a single package from ScriptDB
scriptdb remove lodash
scriptdb rm lodash

# Remove multiple packages from ScriptDB
scriptdb remove axios express zod
scriptdb rm axios express zod

# Remove from current directory (local project)
scriptdb remove --local typescript
scriptdb rm -l @types/node
```

## How It Works

### Central Package Directory

By default, ScriptDB installs packages to `~/.scriptdb/`. This allows all your ScriptDB scripts to access the same set of packages without duplicating dependencies across multiple projects.

**Directory Structure:**
```
~/.scriptdb/
├── package.json
├── node_modules/
│   ├── lodash/
│   ├── axios/
│   └── ...
├── bun.lockb
├── config.json
├── scriptdb.pid
└── scriptdb.log
```

### Automatic Setup

The first time you run `scriptdb add <package>`, the CLI will:
1. Create the `~/.scriptdb` directory
2. Create a `package.json` file in that directory
3. Install the requested package using Bun

### Commands

- `scriptdb add <package>` - Installs to `~/.scriptdb` (default)
- `scriptdb add --local <package>` - Installs to current directory
- `scriptdb remove <package>` - Removes from `~/.scriptdb` (default)
- `scriptdb remove --local <package>` - Removes from current directory

## Benefits

1. **Centralized Dependencies**: All packages in one location, accessible by all scripts
2. **No Duplication**: Install once, use everywhere in your ScriptDB scripts
3. **Convenience**: Single CLI for both ScriptDB server management and package installation
4. **Flexibility**: Use `--local` flag when you need project-specific dependencies
5. **Simplicity**: No need to manage multiple package.json files for scripts
6. **Integration**: Designed to work seamlessly with ScriptDB's workflow

## Error Handling

The commands will:
- Display clear error messages if no package is specified
- Show usage examples when called without arguments
- Exit with proper error codes on failure
- Forward all Bun output to the console for debugging

## Examples in Context

### Using Central Packages for Scripts

```bash
# Install packages to ScriptDB central location
scriptdb add lodash axios zod

# Now all your scripts can use these packages
# ~/.scriptdb/packages/node_modules will be in the module resolution path

# Start ScriptDB server
scriptdb start -d

# Your scripts can now import lodash, axios, zod
# without needing to install them in each script location

# Later, add more packages as needed
scriptdb add date-fns uuid

# Remove packages you no longer need
scriptdb remove unused-package

# Check server status
scriptdb status
```

### Using Local Packages for a Specific Project

```bash
# For project-specific dependencies, use --local
cd my-specific-project

# Install to current directory
scriptdb add --local typescript @types/node

# This creates package.json in the current directory
# and installs packages locally (not to ~/.scriptdb/packages)
```

## Notes

- These commands require Bun to be installed and available in your PATH
- By default, packages are installed to `~/.scriptdb` for use by all scripts
- Use `--local` flag to install packages to the current directory instead
- The central packages directory is automatically created on first use
- All installed packages are added to the `dependencies` section of package.json
- ScriptDB scripts can automatically access packages in `~/.scriptdb/node_modules`

## Using Installed Packages in Your Scripts

Once packages are installed to `~/.scriptdb`, you can import them in your TypeScript scripts:

```typescript
// Your script running in ScriptDB
import _ from 'lodash'
import axios from 'axios'
import { z } from 'zod'

// Use the packages
const result = _.map([1, 2, 3], n => n * 2)
console.log(result)
```

The ScriptDB VM will automatically resolve these imports from `~/.scriptdb/node_modules`.
