import { Protocal } from "./protocal";
import * as path from "path";
import * as fs from "fs";
import VM from "@scriptdb/vm";
import { Storage } from "@scriptdb/storage";
import { getHomeDir } from "./utils/homeDir";
import { setupDir } from "./utils/setupDir";
import { createWebSocketProxy } from "./wsProxy";
import { startApiHttpServer } from "./utils/apiHttpServer";
import { startDockerApiHttpServer } from "@scriptdb/app-docker-api";
import { startOAuthHttpServer } from "./utils/oauthHttpServer";
import { createOAuthServerConfig, type OAuthServerConfig } from "./utils/oauthAuth";
import SystemModuleResolver from "@scriptdb/system-modules";

// Type definitions
interface User {
  username: string;
  password?: string;
  hash?: boolean;
  algorithm?: 'bcrypt' | 'sha256' | 'sha512';
}

interface Config {
  host: string;
  port: number;
  wsPort?: number;
  apiPort?: number;
  dockerApiPort?: number;
  oauthPort?: number;
  users: User[];
  folder: string;
  secure?: boolean;
  serverSecret?: string;
}

interface ParsedConfig {
  host?: string;
  port?: number;
  wsPort?: number;
  apiPort?: number;
  dockerApiPort?: number;
  oauthPort?: number;
  users?: User[] | string[] | User;
  folder?: string;
  secure?: boolean;
  serverSecret?: string;
}

// Helper to print error and exit
function exitWithError(message: string, err?: Error | unknown): void {
  console.error(message);
  if (err) console.error(err);
  process.exit(1);
}

export async function server(): Promise<void> {
  // กำหนดค่า base path สำหรับ VM
  let basePath = path.join(getHomeDir(), '.scriptdb');

  // Setup directory structure (จะตรวจสอบและสร้างไฟล์ที่จำเป็นถ้ายังไม่มี)
  try {
    console.log("Setting up scriptdb directory...");
    await setupDir();
    console.log("Setup complete");
  } catch (err) {
    exitWithError("Failed to setup scriptdb directory", err);
  }

  console.log("Loading configuration...");
  let config: Config = {
    host: "0.0.0.0",
    port: 9243,
    users: [
      {
        username: "",
        password: undefined,
      },
    ],
    folder: "databases",
    secure: false,
  };

  // Read config file if present (safely)
  const configPath: string = path.join(basePath, "config.json");
  if (fs.existsSync(configPath)) {
    try {
      const fileContent: string = fs.readFileSync(configPath, "utf8");
      const parsed: unknown = JSON.parse(fileContent);
      if (parsed && typeof parsed === "object") {
        const parsedConfig = parsed as ParsedConfig;
        // Only merge known top-level keys to avoid injecting unexpected values
        const allowed: Partial<Config> = {};
        if (typeof parsedConfig.host === 'string') allowed.host = parsedConfig.host;
        if (parsedConfig.port !== undefined) allowed.port = parsedConfig.port;
        if (parsedConfig.apiPort !== undefined) allowed.apiPort = parsedConfig.apiPort;
        if (parsedConfig.dockerApiPort !== undefined) allowed.dockerApiPort = parsedConfig.dockerApiPort;
        if (parsedConfig.oauthPort !== undefined) allowed.oauthPort = parsedConfig.oauthPort;
        if (parsedConfig.users !== undefined) {
          // Normalize users to User[] format
          if (Array.isArray(parsedConfig.users)) {
            if (parsedConfig.users.length === 0) {
              allowed.users = [];
            } else if (typeof parsedConfig.users[0] === 'string') {
              // string[] format: convert to User[] with hash=false
              allowed.users = (parsedConfig.users as string[]).map((username: string) => ({
                username,
                password: '',
                hash: false
              }));
            } else {
              // Already User[] format
              allowed.users = parsedConfig.users as User[];
            }
          } else {
            // Single User object, wrap in array
            allowed.users = [parsedConfig.users as User];
          }
        }
        if (typeof parsedConfig.folder === 'string') allowed.folder = parsedConfig.folder;
        if (typeof parsedConfig.secure === 'boolean') allowed.secure = parsedConfig.secure;
        if (typeof parsedConfig.serverSecret === 'string') allowed.serverSecret = parsedConfig.serverSecret;
        config = { ...config, ...allowed };
      } else {
        console.warn("config.json parsed to a non-object, ignoring");
      }
    } catch (err) {
      console.warn("Failed to read/parse config.json, using defaults:", err);
    }
  }

  // Environment overrides are especially useful in containers, where the
  // server must bind to all interfaces for published Docker ports to work.
  if (process.env.SCRIPTDB_HOST) config.host = process.env.SCRIPTDB_HOST;
  if (process.env.SCRIPTDB_PORT) {
    const envPort = Number.parseInt(process.env.SCRIPTDB_PORT, 10);
    if (Number.isFinite(envPort)) config.port = envPort;
  }
  if (process.env.SCRIPTDB_WS_PORT) {
    const envWsPort = Number.parseInt(process.env.SCRIPTDB_WS_PORT, 10);
    if (Number.isFinite(envWsPort)) config.wsPort = envWsPort;
  }
  if (process.env.SCRIPTDB_API_PORT) {
    const envApiPort = Number.parseInt(process.env.SCRIPTDB_API_PORT, 10);
    if (Number.isFinite(envApiPort)) config.apiPort = envApiPort;
  }
  if (process.env.SCRIPTDB_DOCKER_API_PORT) {
    const envDockerApiPort = Number.parseInt(process.env.SCRIPTDB_DOCKER_API_PORT, 10);
    if (Number.isFinite(envDockerApiPort)) config.dockerApiPort = envDockerApiPort;
  }
  if (process.env.SCRIPTDB_OAUTH_PORT) {
    const envOauthPort = Number.parseInt(process.env.SCRIPTDB_OAUTH_PORT, 10);
    if (Number.isFinite(envOauthPort)) config.oauthPort = envOauthPort;
  }
  if (process.env.SCRIPTDB_JWT_SECRET) config.serverSecret = process.env.SCRIPTDB_JWT_SECRET;
  if (process.env.SCRIPTDB_SECURE) {
    config.secure = /^(1|true|yes)$/i.test(process.env.SCRIPTDB_SECURE);
  }
  const authMode = String(process.env.SCRIPTDB_AUTH_MODE || '').trim().toLowerCase();
  if (authMode === 'none') {
    config.secure = false;
    config.users = [{ username: '', password: undefined }];
  } else if (authMode === 'users') {
    try {
      const users = JSON.parse(String(process.env.SCRIPTDB_USERS_JSON || '[]'));
      if (!Array.isArray(users) || users.length === 0) {
        throw new Error('at least one user is required');
      }
      config.secure = true;
      config.users = users.map((user: any) => ({
        username: String(user?.username || '').trim(),
        password: String(user?.password || ''),
        hash: false,
      }));
    } catch (err) {
      exitWithError('Invalid SCRIPTDB_USERS_JSON', err);
    }
  }

  // Normalize and validate config values
  if (typeof config.port === "string") {
    const p = parseInt(config.port, 10);
    if (!Number.isNaN(p)) config.port = p;
  }
  if (!Number.isFinite(config.port)) config.port = 9243;
  // validate port range
  if (config.port < 1 || config.port > 65535) {
    console.warn('Configured port out of range, falling back to 9243');
    config.port = 9243;
  }
  // API HTTP server defaults to port + 2 (database on N, WS proxy on N+1, APIs on N+2)
  if (config.apiPort === undefined) config.apiPort = config.port + 2;
  if (config.apiPort < 1 || config.apiPort > 65535) {
    console.warn('Configured apiPort out of range, falling back to', config.port + 2);
    config.apiPort = config.port + 2;
  }
  // Docker management API is isolated on port + 3 (9346 in Docker images).
  if (config.dockerApiPort === undefined) config.dockerApiPort = config.port + 3;
  if (config.dockerApiPort < 1 || config.dockerApiPort > 65535) {
    console.warn('Configured dockerApiPort out of range, falling back to', config.port + 3);
    config.dockerApiPort = config.port + 3;
  }
  // OAuth redirect API (login flow) is isolated on port + 4 so it never shares
  // routing with user-defined APIs.
  if (config.oauthPort === undefined) config.oauthPort = config.port + 4;
  if (config.oauthPort < 1 || config.oauthPort > 65535) {
    console.warn('Configured oauthPort out of range, falling back to', config.port + 4);
    config.oauthPort = config.port + 4;
  }
  // Normalize users: allow a single object, array of objects, or array of strings
  if (!Array.isArray(config.users)) {
    if (config.users && typeof config.users === "object") config.users = [config.users];
    else config.users = [{ username: "", password: undefined }];
  }
  config.users = config.users.map((u: any): User => {
    if (!u) return { username: "", password: undefined };
    if (typeof u === 'string') return { username: u, password: undefined };
    if (typeof u === 'object') {
      return {
        username: typeof u.username === 'string' ? u.username : "",
        password: typeof u.password === 'string' ? u.password : undefined,
        hash: typeof u.hash === 'boolean' ? u.hash : undefined,
        algorithm: (u.algorithm === 'bcrypt' || u.algorithm === 'sha256' || u.algorithm === 'sha512') ? u.algorithm : undefined,
      };
    }
    return { username: "", password: undefined };
  });

  // Ensure the configured folder exists and is a directory
  const baseDir: string = path.resolve(basePath, String(config.folder || "databases")); // โฟลเดอร์ที่อนุญาต
  const pluginDir: string = path.resolve(basePath, "plugins"); // โฟลเดอร์ที่อนุญาตสำหรับปลั๊กอิน
  const apisDir: string = path.resolve(basePath, "apis"); // โฟลเดอร์เก็บ API definitions
  const middlewareDir: string = path.resolve(basePath, "middleware"); // โฟลเดอร์เก็บ middleware definitions
  try {
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
      console.log(`Created folder for databases at ${baseDir}`);
    } else if (!fs.statSync(baseDir).isDirectory()) {
      exitWithError(`Configured folder exists but is not a directory: ${baseDir}`);
    }
    if (!fs.existsSync(apisDir)) {
      fs.mkdirSync(apisDir, { recursive: true });
      console.log(`Created folder for APIs at ${apisDir}`);
    } else if (!fs.statSync(apisDir).isDirectory()) {
      exitWithError(`Configured folder exists but is not a directory: ${apisDir}`);
    }
    if (!fs.existsSync(middlewareDir)) {
      fs.mkdirSync(middlewareDir, { recursive: true });
      console.log(`Created folder for middleware at ${middlewareDir}`);
    } else if (!fs.statSync(middlewareDir).isDirectory()) {
      exitWithError(`Configured folder exists but is not a directory: ${middlewareDir}`);
    }
    if (!fs.existsSync(pluginDir)) {
      fs.mkdirSync(pluginDir, { recursive: true });
      console.log(`Created folder for plugins at ${pluginDir}`);
    } else if (!fs.statSync(pluginDir).isDirectory()) {
      exitWithError(`Configured folder exists but is not a directory: ${pluginDir}`);
    }
  } catch (err) {
    exitWithError("Failed to ensure database folder exists", err);
  }

  // Initialize VM and server with defensive checks
  let vm: any;
  try {
    // VM constructor expects an options object with a `language` and `registerModules` properties.
    vm = new VM({ language: 'ts', registerModules: {} });

    // DatabaseManager and PluginManager are async, must await them
    console.log("Loading databases and plugins into VM...");
    const systemModules = await SystemModuleResolver();
    // vm.register(databases);
    vm.register(systemModules);
    // vm.register(plugins);
    console.log("VM initialized with databases and plugins");
  } catch (err) {
    exitWithError("Failed to initialize VM", err);
  }

  // Initialize Storage with git at basePath (not baseDir)
  let storage: Storage | null = null;
  let apisStorage: Storage | null = null;
  let middlewareStorage: Storage | null = null;
  let pluginsStorage: Storage | null = null;
  try {
    storage = new Storage(baseDir, basePath); // Pass basePath as gitRoot
    await storage.initialize();
    console.log(`Storage initialized at ${baseDir} (git at ${basePath})`);

    apisStorage = new Storage(apisDir, basePath);
    await apisStorage.initialize();
    console.log(`APIs storage initialized at ${apisDir} (git at ${basePath})`);

    middlewareStorage = new Storage(middlewareDir, basePath);
    await middlewareStorage.initialize();
    console.log(`Middleware storage initialized at ${middlewareDir} (git at ${basePath})`);

    pluginsStorage = new Storage(pluginDir, basePath);
    await pluginsStorage.initialize();
    console.log(`Plugins storage initialized at ${pluginDir} (git at ${basePath})`);
  } catch (err) {
    exitWithError("Failed to initialize Storage", err);
  }

  // Ensure storage was initialized
  if (!storage) {
    exitWithError("Storage was not initialized");
  }
  if (!apisStorage) {
    exitWithError("APIs storage was not initialized");
  }
  if (!middlewareStorage) {
    exitWithError("Middleware storage was not initialized");
  }
  if (!pluginsStorage) {
    exitWithError("Plugins storage was not initialized");
  }

  let scriptDBServer: any;
  try {
    scriptDBServer = new Protocal({
      host: config.host,
      port: config.port,
      users: config.users,
      vm: vm,
      storage: storage,
      apisStorage: apisStorage,
      middlewareStorage: middlewareStorage,
      pluginsStorage: pluginsStorage,
      serverSecret: config.serverSecret,
    });
    if (typeof scriptDBServer.start !== "function") {
      exitWithError("Protocal.start is not a function");
    }
    scriptDBServer.start();
    console.log(`ScriptDB server started on ${config.host}:${config.port}`);
  } catch (err) {
    exitWithError("Failed to start Protocal", err);
  }

  // Start WebSocket proxy for browser clients
  try {
    const wsPort = config.port + 1;
    await createWebSocketProxy({
      wsPort,
      scriptdbHost: config.host,
      scriptdbPort: config.port,
      secure: config.secure !== undefined ? config.secure : false,
      logger: {
        debug: console.log,
        info: console.log,
        warn: console.warn,
        error: console.error,
      },
    });
    console.log(`WebSocket proxy started on port ${wsPort}`);
  } catch (err) {
    console.warn("Failed to start WebSocket proxy (browser support disabled)", err);
  }

  const oauthConfig = createOAuthServerConfig({
    host: config.host,
    oauthPort: config.oauthPort as number,
    jwtSecret: config.serverSecret || 'default-dev-secret-change-in-production',
    secure: config.secure === true,
  });

  // Start HTTP server for user-defined APIs (separate port from the database protocol)
  try {
    if (!apisStorage) {
      exitWithError("APIs storage was not initialized");
    }
    const apisStorageReady = apisStorage as NonNullable<typeof apisStorage>;
    startApiHttpServer({
      host: config.host,
      port: config.apiPort as number,
      vm,
      apisStorage: apisStorageReady,
    });
    console.log(`API HTTP server started on ${config.host}:${config.apiPort}`);
  } catch (err) {
    console.warn("Failed to start API HTTP server (API support disabled)", err);
  }

  // OAuth redirect API (login flow) is isolated on its own port so auth never
  // shares routing with user-defined APIs.
  try {
    startOAuthHttpServer({
      host: config.host,
      port: config.oauthPort as number,
      oauth: oauthConfig,
    });
    console.log(`OAuth HTTP server started on ${config.host}:${config.oauthPort}`);
  } catch (err) {
    console.warn("Failed to start OAuth HTTP server (OAuth disabled)", err);
  }

  // Docker management API stays on a dedicated port because it controls the
  // Docker daemon and must never share user-defined API routing.
  try {
    startDockerApiHttpServer({
      host: config.host,
      port: config.dockerApiPort as number,
      oauth: oauthConfig,
    });
    console.log(`Docker API HTTP server started on ${config.host}:${config.dockerApiPort}`);
  } catch (err) {
    console.warn("Failed to start Docker API HTTP server (Docker API disabled)", err);
  }
}

export default server;
export { startOAuthHttpServer } from "./utils/oauthHttpServer";
export { createOAuthServerConfig, type OAuthServerConfig } from "./utils/oauthAuth";
export { verifyOAuthAccessToken } from "./utils/oauthAuth";
export { getHomeDir, getHomePath } from "./utils/homeDir";
export type { SocketCommandSender, CriticalSocketCommandSender } from "./utils/socketProtocol";
