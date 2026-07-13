import { Protocal } from "./protocal";
import * as path from "path";
import * as fs from "fs";
import VM from "@scriptdb/vm";
import { Storage } from "@scriptdb/storage";
import { getHomeDir } from "./utils/homeDir";
import { setupDir } from "./utils/setupDir";
import { createWebSocketProxy } from "./wsProxy";
import { startApiHttpServer } from "./utils/apiHttpServer";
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
  apiPort?: number;
  users: User[];
  folder: string;
  secure?: boolean;
}

interface ParsedConfig {
  host?: string;
  port?: number;
  apiPort?: number;
  users?: User[] | string[] | User;
  folder?: string;
  secure?: boolean;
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
    host: "localhost",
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
        config = { ...config, ...allowed };
      } else {
        console.warn("config.json parsed to a non-object, ignoring");
      }
    } catch (err) {
      console.warn("Failed to read/parse config.json, using defaults:", err);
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
}

export default server;