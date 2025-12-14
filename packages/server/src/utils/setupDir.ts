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
        fs.writeFileSync(path.join(scriptdbDir, "package.json"), pkgData, "utf8");
        fs.writeFileSync(path.join(scriptdbDir, "tsconfig.json"), tsconfigData, "utf8");
        console.log("Created:", scriptdbDir);
        await installPackage(scriptdbDir);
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
            fs.writeFileSync(path.join(scriptdbDir, "package.json"), pkgData, "utf8");
            fs.writeFileSync(path.join(scriptdbDir, "tsconfig.json"), tsconfigData, "utf8");
            await installPackage(scriptdbDir);
        } else {
            if (!fs.existsSync(path.join(scriptdbDir, "package.json"))) {
                fs.writeFileSync(path.join(scriptdbDir, "package.json"), pkgData, "utf8");
            }
            if (!fs.existsSync(path.join(scriptdbDir, "tsconfig.json"))) {
                fs.writeFileSync(path.join(scriptdbDir, "tsconfig.json"), tsconfigData, "utf8");
            }
          
            // Check if node_modules exists, if not run install
            if (!fs.existsSync(path.join(scriptdbDir, "node_modules"))) {
                await installPackage(scriptdbDir);
            }
        }

        console.log("Setup complete");
        await setupStorage(scriptdbDir);
    }
}