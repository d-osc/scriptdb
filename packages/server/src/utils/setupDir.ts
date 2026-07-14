import path from "node:path";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { getHomeDir } from "./homeDir";
import Storage from "@scriptdb/storage";

const pkgData: string = `{
  "name": "scriptdb-workspace",
  "version": "1.1.4",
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
`;
const tsconfigData: string = `
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM"],
    "module": "ESNext",
    "moduleResolution": "node",
    "allowSyntheticDefaultImports": true,
    "esModuleInterop": true,
    "allowJs": true,
    "strict": true,
    "noEmit": false,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "removeComments": false,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "incremental": true,
    "composite": true,
    "types": ["node"],
    "baseUrl": ".",
    "paths": {
      "@db/*": ["databases/*"],
      "@plugins/*": ["plugins/*"]
    }
  }
}
`;

const dotGitignoreData: string = `
# Ignore all files in this directory
node_modules/
bin/
`;

const ecosystemData: string = `
module.exports = {
  apps: [{
    name: 'scriptdb',
    script: process.platform === 'win32'
      ? require('path').join(require('os').homedir(), '.scriptdb', 'bin', 'scriptdb.exe')
      : 'scriptdb',
    args: 'start --force',
    cwd: require('path').join(require('os').homedir(), '.scriptdb'),
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production'
    },
    error_file: require('path').join(require('os').homedir(), '.scriptdb', 'pm2-error.log'),
    out_file: require('path').join(require('os').homedir(), '.scriptdb', 'pm2-out.log'),
    log_file: require('path').join(require('os').homedir(), '.scriptdb', 'pm2-combined.log'),
    time: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true
  }]
};
`;

const configDefault = {
    PORT: 3800,
    HOST: "127.0.0.1",
    secure: false,
    jwtSecret: "scriptdb_secret_key",
    maxConnections: 100,
    logLevel: "info",
    DB_USERNAME: "admin",
    DB_PASSWORD: "password",
    GITHUB_USERNAME: "",
    GITHUB_EMAIL: "",
    GITHUB_URL: "",
    GITHUB_TOKEN: "",
    GITHUB_BRANCH: "main",
    enableIpLockout: true,
    ipFailWindowMs: 900000,
    maxLoginAttempts: 5,
    lockDurationMs: 900000,
    users: [
        {
            username: "admin",
            password: "password",
            hash: false,
            algorithm: "bcrypt"
        }
    ]
};

function isGitUrl(url: string) {
    const regex = /^(git@[\w.-]+:[\w./-]+\.git|https?:\/\/[\w.-]+\/[\w./-]+\.git)$/;
    return regex.test(url);
}

function injectGitToken(url: string, token: string) {
    const newUrl = url.replace(
        "https://",
        `https://${token}@`
    );
    return newUrl;
}

function installPackage(scriptdbDir?: string): Promise<void> {
    return new Promise((resolve, reject) => {
        console.log("Installing plugins in:", scriptdbDir);

        const proc = spawn("bun", ["i"], {
            cwd: scriptdbDir,
            stdio: "inherit",
            shell: true
        });

        proc.on("close", (code) => {
            if (code === 0) {
                console.log("bun i finished successfully");
                resolve();
            } else {
                console.error("bun i failed with code:", code);
                reject(new Error(`bun install failed with code ${code}`));
            }
        });

        proc.on("error", (err) => {
            console.error("Failed to spawn bun install:", err);
            reject(err);
        });
    });
}

async function setupStorage(scriptdbDir: string) {
    try {
        console.log("Initializing storage...");
        const storage = new Storage(scriptdbDir)

        const configStr = fs.readFileSync(path.join(scriptdbDir, "config.json"), "utf8");
        const config = JSON.parse(configStr);

        await storage.initialize(scriptdbDir)
        console.log("Storage initialized");

        // Only set git config if username and email are provided
        if (config.GITHUB_USERNAME && config.GITHUB_EMAIL) {
            const gitConfig = {
                userName: config.GITHUB_USERNAME,
                userEmail: config.GITHUB_EMAIL
            }
            await storage.setConfig(gitConfig);
            console.log("Git config set");
        } else {
            console.log("Git config not set (configure later with 'scriptdb config')");
        }

        // Only setup remote if URL is provided and valid
        if (config.GITHUB_URL && isGitUrl(config.GITHUB_URL)) {
            const remoteUrl = injectGitToken(config.GITHUB_URL, config.GITHUB_TOKEN);
            await storage.addRemote("origin", config.GITHUB_TOKEN ? remoteUrl : config.GITHUB_URL);
            await storage.pull("origin", config.GITHUB_BRANCH || "main");
            console.log("Remote repository configured");
        } else {
            console.log("Remote repository not configured (configure later with 'scriptdb config')");
        }

        console.log("Storage setup complete");
    } catch (err) {
        console.warn("Storage setup failed (non-critical):", err);
    }
}

export async function setupDir() {
    const scriptdbDir = path.join(getHomeDir(), ".scriptdb");
    const databasesDir = path.join(scriptdbDir, "databases");
    const servicesDir = path.join(scriptdbDir, "services");
    const clientsDir = path.join(scriptdbDir, "clients");
    const binDir = path.join(scriptdbDir, "bin");
    const apisDir = path.join(scriptdbDir, "apis");
    const middlewareDir = path.join(scriptdbDir, "middleware");
    const pluginsDir = path.join(scriptdbDir, "plugins");
    const configFile = path.join(scriptdbDir, "config.json");
    const gitignoreFile = path.join(scriptdbDir, ".gitignore");
    const packageJsonFile = path.join(scriptdbDir, "package.json");
    const tsconfigFile = path.join(scriptdbDir, "tsconfig.json");
    const ecosystemFile = path.join(scriptdbDir, "ecosystem.config.js");

    // Always ensure the apis directory exists (added after initial setup logic);
    // older installs won't have it but isFullySetup check would otherwise short-circuit.
    if (fs.existsSync(scriptdbDir) && !fs.existsSync(apisDir)) {
        fs.mkdirSync(apisDir, { recursive: true });
    }

    // Same defensive mkdir for middleware (added when middleware feature landed).
    if (fs.existsSync(scriptdbDir) && !fs.existsSync(middlewareDir)) {
        fs.mkdirSync(middlewareDir, { recursive: true });
    }

    // Same defensive mkdir for plugins (added when plugins feature landed).
    if (fs.existsSync(scriptdbDir) && !fs.existsSync(pluginsDir)) {
        fs.mkdirSync(pluginsDir, { recursive: true });
    }

    // Check if all required files and directories exist
    const isFullySetup = fs.existsSync(scriptdbDir) &&
        fs.existsSync(databasesDir) &&
        fs.existsSync(servicesDir) &&
        fs.existsSync(clientsDir) &&
        fs.existsSync(binDir) &&
        fs.existsSync(apisDir) &&
        fs.existsSync(configFile) &&
        fs.existsSync(gitignoreFile) &&
        fs.existsSync(packageJsonFile) &&
        fs.existsSync(tsconfigFile) &&
        fs.existsSync(ecosystemFile);

    if (isFullySetup) {
        console.log("ScriptDB directory already fully configured:", scriptdbDir);
        return;
    }

    console.log("Setting up scriptdb directory...");

    if (!fs.existsSync(scriptdbDir)) {
        fs.mkdirSync(scriptdbDir, { recursive: true });
        fs.mkdirSync(databasesDir, { recursive: true });
        fs.mkdirSync(servicesDir, { recursive: true });
        fs.mkdirSync(clientsDir, { recursive: true });
        fs.mkdirSync(binDir, { recursive: true });
        fs.mkdirSync(apisDir, { recursive: true });
        fs.mkdirSync(middlewareDir, { recursive: true });
        fs.mkdirSync(pluginsDir, { recursive: true });
        fs.writeFileSync(configFile, JSON.stringify(configDefault, null, 2), "utf8");
        fs.writeFileSync(gitignoreFile, dotGitignoreData, "utf8");
        fs.writeFileSync(packageJsonFile, pkgData, "utf8");
        fs.writeFileSync(tsconfigFile, tsconfigData, "utf8");
        fs.writeFileSync(ecosystemFile, ecosystemData, "utf8");
        console.log("Created:", scriptdbDir);
        await installPackage(scriptdbDir);
        await setupStorage(scriptdbDir);
    } else {
        // Ensure all required directories exist
        if (!fs.existsSync(databasesDir)) {
            fs.mkdirSync(databasesDir, { recursive: true });
        }

        if (!fs.existsSync(servicesDir)) {
            fs.mkdirSync(servicesDir, { recursive: true });
        }

        if (!fs.existsSync(clientsDir)) {
            fs.mkdirSync(clientsDir, { recursive: true });
        }

        if (!fs.existsSync(binDir)) {
            fs.mkdirSync(binDir, { recursive: true });
        }

        if (!fs.existsSync(apisDir)) {
            fs.mkdirSync(apisDir, { recursive: true });
        }

        if (!fs.existsSync(middlewareDir)) {
            fs.mkdirSync(middlewareDir, { recursive: true });
        }

        if (!fs.existsSync(pluginsDir)) {
            fs.mkdirSync(pluginsDir, { recursive: true });
        }

        // Ensure all required files exist
        if (!fs.existsSync(configFile)) {
            fs.writeFileSync(configFile, JSON.stringify(configDefault, null, 2), "utf8");
        }

        if (!fs.existsSync(gitignoreFile)) {
            fs.writeFileSync(gitignoreFile, dotGitignoreData, "utf8");
        }

        if (!fs.existsSync(packageJsonFile)) {
            fs.writeFileSync(packageJsonFile, pkgData, "utf8");
        }

        if (!fs.existsSync(tsconfigFile)) {
            fs.writeFileSync(tsconfigFile, tsconfigData, "utf8");
        }

        if (!fs.existsSync(ecosystemFile)) {
            fs.writeFileSync(ecosystemFile, ecosystemData, "utf8");
        }

        // Check if node_modules exists, if not run install
        if (!fs.existsSync(path.join(scriptdbDir, "node_modules"))) {
            await installPackage(scriptdbDir);
        }

        console.log("Setup complete");
        await setupStorage(scriptdbDir);
    }
}