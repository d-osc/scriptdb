import path from "node:path";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { getHomeDir } from "./homeDir";
import Storage from "@scriptdb/storage";

const pkgData: string = `{
  "name": "plugins",
  "version": "1.0.0",
  "description": "",
  "devDependencies": {
    "@types/bun": "^1.3.2",
    "@types/node": "^20.0.0",
    "@typescript-eslint/eslint-plugin": "^6.0.0",
    "@typescript-eslint/parser": "^6.0.0",
    "bun-types": "latest",
    "eslint": "^8.0.0",
    "typescript": "^5.0.0"
  },
  "peerDependencies": {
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
    "types": ["node"]
  }
}
`;

const indexTsData: string = `
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function plugins() {
      const pkgPath = path.join(__dirname, "package.json");

    // 1. อ่านไฟล์
    const raw = fs.readFileSync(pkgPath, "utf8");
    const pkg = JSON.parse(raw);

    const moduleRegistry = new Map<string, any>();

    const namePackages = Object.keys(pkg.dependencies)

    for (const name of namePackages) {
        moduleRegistry.set(name, await import(name));
    }


    const context: Record<string, any> = {
        // Add require-like functionality
        require: (moduleName: string) => {
            const module = moduleRegistry.get(moduleName);
            if (!module) {
                throw new Error('Module '+moduleName+' not found');
            }
            // Return the default export if available, otherwise the module itself
            return module.default || module;
        },

        // Add import functionality (simulated)
        import: async (moduleName: string) => {
            const module = moduleRegistry.get(moduleName);
            if (!module) {
                throw new Error('Module '+moduleName+' not found');
            }
            return {
                default: module.default || module
            };
        }
    };

    for (const [name, moduleExports] of moduleRegistry) {
        context[name] = moduleExports.default || moduleExports;
    }

    return context;
}

export default plugins;
`;

const dotGitignoreData: string = `
# Ignore all files in this directory
node_modules/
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
    GITHUB_USERNAME: "scriptdb",
    GITHUB_EMAIL: "scriptdb@example.com",
    GITHUB_URL: "https://github.com/org-name/repo-name.git",
    GITHUB_TOKEN: "ghp_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    GITHUB_BRANCH: "main",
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

function installPlugins(pluginDir?: string) {


    console.log("Installing plugins in:", pluginDir);

    const proc = spawn("bun", ["i"], {
        cwd: pluginDir,
        stdio: "inherit", // ให้โชว์ output แบบสด
        shell: true       // เพื่อรองรับ Windows
    });

    proc.on("close", (code) => {
        console.log("bun i finished with code:", code);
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
        
        const gitConfig = {
            userName: config.GITHUB_USERNAME || "scriptdb",
            userEmail: config.GITHUB_EMAIL || "scriptdb@example.com"
        }

        await storage.setConfig(gitConfig);
        console.log("Git config set");

        if (config.GITHUB_URL && isGitUrl(config.GITHUB_URL)) {
            const remoteUrl = injectGitToken(config.GITHUB_URL, config.GITHUB_TOKEN);
            await storage.addRemote("origin", config.GITHUB_TOKEN ? remoteUrl : config.GITHUB_URL);
            await storage.pull("origin", config.GITHUB_BRANCH || "main");
        }
        console.log("Storage setup complete");
    } catch (err) {
        console.warn("Storage setup failed (non-critical):", err);
    }
}

export async function setupDir() {
    const scriptdbDir = path.join(getHomeDir(), ".scriptdb");
    const databasesDir = path.join(scriptdbDir, "databases");
    const pluginsDir = path.join(scriptdbDir, "plugins");
    const servicesDir = path.join(scriptdbDir, "services");
    const clientsDir = path.join(scriptdbDir, "clients");
    const configFile = path.join(scriptdbDir, "config.json");
    const gitignoreFile = path.join(scriptdbDir, ".gitignore");

    // Check if all required files and directories exist
    const isFullySetup = fs.existsSync(scriptdbDir) &&
        fs.existsSync(databasesDir) &&
        fs.existsSync(pluginsDir) &&
        fs.existsSync(servicesDir) &&
        fs.existsSync(clientsDir) &&
        fs.existsSync(configFile) &&
        fs.existsSync(gitignoreFile) &&
        fs.existsSync(path.join(pluginsDir, "package.json")) &&
        fs.existsSync(path.join(pluginsDir, "tsconfig.json")) &&
        fs.existsSync(path.join(pluginsDir, "index.ts"));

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
        fs.mkdirSync(pluginsDir, { recursive: true });
        fs.writeFileSync(configFile, JSON.stringify(configDefault), "utf8");
        fs.writeFileSync(gitignoreFile, dotGitignoreData, "utf8");
        fs.writeFileSync(path.join(pluginsDir, "package.json"), pkgData, "utf8");
        fs.writeFileSync(path.join(pluginsDir, "tsconfig.json"), tsconfigData, "utf8");
        fs.writeFileSync(path.join(pluginsDir, "index.ts"), indexTsData, "utf8");
        console.log("Created:", scriptdbDir);
        await setupStorage(scriptdbDir);
    } else {
        if (!fs.existsSync(configFile)) {
            fs.writeFileSync(configFile, JSON.stringify(configDefault), "utf8");
        }

        if (!fs.existsSync(gitignoreFile)) {
            fs.writeFileSync(gitignoreFile, dotGitignoreData, "utf8");
        }

        if (!fs.existsSync(databasesDir)) {
            fs.mkdirSync(databasesDir, { recursive: true });

        }

        if (!fs.existsSync(servicesDir)) {
            fs.mkdirSync(servicesDir, { recursive: true });

        }

        if (!fs.existsSync(clientsDir)) {
            fs.mkdirSync(clientsDir, { recursive: true });
        }

        if (!fs.existsSync(pluginsDir)) {
            fs.mkdirSync(pluginsDir, { recursive: true });
            fs.writeFileSync(path.join(pluginsDir, "package.json"), pkgData, "utf8");
            fs.writeFileSync(path.join(pluginsDir, "tsconfig.json"), tsconfigData, "utf8");
            fs.writeFileSync(path.join(pluginsDir, "index.ts"), indexTsData, "utf8");
        } else {
            if (!fs.existsSync(path.join(pluginsDir, "package.json"))) {
                fs.writeFileSync(path.join(pluginsDir, "package.json"), pkgData, "utf8");
            }
            if (!fs.existsSync(path.join(pluginsDir, "tsconfig.json"))) {
                fs.writeFileSync(path.join(pluginsDir, "tsconfig.json"), tsconfigData, "utf8");
            }
            if (!fs.existsSync(path.join(pluginsDir, "index.ts"))) {
                fs.writeFileSync(path.join(pluginsDir, "index.ts"), indexTsData, "utf8");
            }
        }

        console.log("Setup complete");
        await setupStorage(scriptdbDir);
    }
}