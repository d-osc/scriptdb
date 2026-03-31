import * as net from "net";
import * as tls from "tls";
import * as fs from "fs";
import * as jwt from "jsonwebtoken";
import * as crypto from "crypto";
// import * as bcrypt from "bcryptjs";
import Bottleneck from "bottleneck";
import * as path from "path";
import * as os from "os";
import { Worker } from "worker_threads";
import { LRUCache } from "lru-cache";
import getBasePath from "./utils/basePath";
import { getHomeDir } from "./utils/homeDir";
// import VM from "@scriptdb/vm";
// Try to import getBasePath, but provide a fallback if it doesn't exist
// let getBasePath: (() => string) | undefined;
// try {
//   const basePathModule = require("../basePath.js");
//   getBasePath = basePathModule.getBasePath;
// } catch (e) {
//   // Fallback implementation
//   getBasePath = () => process.cwd();
// }

// Try to import VM, but provide a fallback if it doesn't exist
// let VM: any;
// try {
//   const vmModule = require("@scriptdb/vm");
//   VM = vmModule && vmModule.VM ? vmModule.VM : vmModule;
// } catch (e) {
//   VM = null;
// }

// Types definition
interface User {
  username: string;
  password?: string;
  hash?: boolean;
  algorithm?: 'bcrypt' | 'sha256' | 'sha512';
}

interface FileConfig {
  host?: string;
  port?: number;
  secure?: boolean;
  users?: User[];
  serverSecret?: string;
  folder?: string;
  connectionTimeoutMs?: number;
  tlsOptions?: tls.TlsOptions;
  payloadSchema?: Record<string, string>;
  ipFailWindowMs?: number;
  maxLoginAttempts?: number;
  lockDurationMs?: number;
  enableIpLockout?: boolean;
}

interface LoginAttemptRecord {
  attempts: number;
  lockedUntil: number;
  expiresAt: number;
}

interface PendingRequest {
  resolve: (value: any) => void;
  reject: (reason: any) => void;
  timer: NodeJS.Timeout;
  start?: number;
}

interface Metrics {
  bcryptPending: () => number;
  vmPending: () => number;
  vmWorkers: () => number;
  activeConnections: number;
  validatorPending: () => number;
  validatorWorkers: () => number;
  bcryptAvgLatency: () => number;
  vmAvgLatency: () => number;
  validatorAvgLatency: () => number;
  compactActive: () => number;
  compactTripped: () => boolean;
}

interface ProtocalOptions {
  host?: string;
  port?: number;
  secure?: boolean;
  users?: User[] | User;
  vm?: any;
  serverSecret?: string;
  folder?: string;
  validatorPoolSize?: number;
  ipFailWindowMs?: number;
  maxLoginAttempts?: number;
  lockDurationMs?: number;
  enableIpLockout?: boolean;
  maxMessageBytes?: number;
  maxMessagesPerConnection?: number;
  connectionTimeoutMs?: number;
  tlsOptions?: tls.TlsOptions;
  requireTlsInProduction?: boolean;
  payloadSchema?: Record<string, string>;
  allowPerUserSigning?: boolean;
  payloadMaxDepth?: number;
  payloadMaxNodes?: number;
  payloadMaxBytes?: number;
  sanitizeMaxDepth?: number;
  sanitizeMaxNodes?: number;
  sanitizeMaxString?: number;
  attemptCacheTTL?: number;
  alertPendingThreshold?: number;
  bcryptPoolSize?: number;
  bcryptMaxPoolSize?: number;
  bcryptLatencyWindow?: number;
  bcryptFailureWindowMs?: number;
  bcryptFailureThreshold?: number;
  bcryptCircuitCooldownMs?: number;
  bcryptWorkerTimeoutMs?: number;
  vmWorkerPoolSize?: number;
  vmMaxPoolSize?: number;
  vmLatencyWindow?: number;
  vmFailureWindowMs?: number;
  vmFailureThreshold?: number;
  vmCircuitCooldownMs?: number;
  vmWorkerTimeoutMs?: number;
  validatorTimeoutMs?: number;
  validatorLatencyWindow?: number;
  validatorFailureWindowMs?: number;
  validatorFailureThreshold?: number;
  validatorCircuitCooldownMs?: number;
  maxConnections?: number;
  backlog?: number;
  runTimeoutMs?: number;
  autoscaleIntervalMs?: number;
  storage?: any;
}

// Load optional file config safely (don't throw if missing)
let fileConfig: FileConfig = {};
try {
  const configPath = path.join(getHomeDir(), ".scriptdb", "config.json");
  if (fs.existsSync(configPath)) {
    const configContent = fs.readFileSync(configPath, 'utf8');
    fileConfig = JSON.parse(configContent);
    // console.log('Loaded config from:', configPath);
    // console.log('Config users:', fileConfig.users);
  } else {
    console.log('No config file found at:', configPath, '- using defaults');
  }
} catch (e) {
  console.error('Failed to load config:', e);
  fileConfig = {};
}

export class Protocal {
  // Server configuration
  host: string;
  port: number;
  secure: boolean;
  users: User[];
  vm: any;
  serverSecret: string | null;
  validatorPoolSize: number;
  
  // Rate limiting and security
  ipLimiterGroup: Bottleneck.Group;
  loginAttemptCache: Map<string, LoginAttemptRecord>;
  ipAttemptCache: Map<string, LoginAttemptRecord>;
  IP_FAIL_WINDOW_MS: number;
  MAX_LOGIN_ATTEMPTS: number;
  LOCK_DURATION_MS: number;
  ENABLE_IP_LOCKOUT: boolean;
  MAX_MESSAGE_BYTES: number;
  MAX_MESSAGES_PER_CONNECTION: number;
  CONNECTION_TIMEOUT_MS: number;
  tlsOptions: tls.TlsOptions | null;
  requireTlsInProduction: boolean;
  payloadSchema: Record<string, string>;
  allowPerUserSigning: boolean;
  
  // Validation limits
  _payloadMaxDepth: number;
  _payloadMaxNodes: number;
  _payloadMaxBytes: number;
  _sanitizeMaxDepth: number;
  _sanitizeMaxNodes: number;
  _sanitizeMaxString: number;
  _attemptCacheTTL: number;
  _attemptCacheCleanupInterval: NodeJS.Timeout;
  
  // Worker pools
  _bcryptWorkers: Worker[];
  _bcryptNext: number;
  _bcryptPending: Map<string, PendingRequest>;
  bcryptPoolSize: number;
  bcryptMaxPoolSize: number;
  _bcryptLatencies: number[];
  _bcryptLatencyWindow: number;
  _bcryptFailures: number[];
  _bcryptFailureWindowMs: number;
  _bcryptFailureThreshold: number;
  _bcryptCircuitCooldownMs: number;
  _bcryptTrippedUntil: number;
  bcryptWorkerTimeoutMs: number;
  
  // Token verification
  _tokenVerifyCache: any;
  
  // Storage
  storage: any;
  
  // Alerting
  alertPendingThreshold: number;
  
  // VM Worker pool
  _vmWorkers: Worker[];
  _vmNext: number;
  _vmPending: Map<string, PendingRequest>;
  vmMaxPoolSize?: number;
  _vmLatencies: number[];
  _vmLatencyWindow: number;
  _vmFailures: number[];
  _vmFailureWindowMs: number;
  _vmFailureThreshold: number;
  _vmCircuitCooldownMs: number;
  _vmTrippedUntil: number;
  vmWorkerTimeoutMs: number;
  
  // Validator worker pool
  _validatorWorkers: Worker[];
  _validatorNext: number;
  _validatorPending: Map<string, PendingRequest>;
  _validatorLatencies: number[];
  _validatorLatencyWindow: number;
  _validatorFailures: number[];
  _validatorFailureWindowMs: number;
  _validatorFailureThreshold: number;
  _validatorCircuitCooldownMs: number;
  _validatorTrippedUntil: number;
  _validatorTimeoutMs?: number;
  
  // Metrics
  metrics: Metrics;
  
  // Connection limits
  maxConnections: number;
  backlog: number;
  
  // Autoscale
  _autoscaleIntervalMs: number;
  _autoscaleTimer: NodeJS.Timeout | null;
  
  // Server instance
  server?: net.Server | tls.Server;
  audit: (event: string, meta?: any) => void;

  // Helper to get the effective secret for JWT operations
  private getEffectiveSecret(): string {
    return this.serverSecret || 'default-dev-secret-change-in-production';
  }

  constructor(options: ProtocalOptions = {}) {
    this.host = options.host || fileConfig.host || "localhost";
    this.port = Number.isFinite(Number(options.port))
      ? Number(options.port)
      : fileConfig.port || 1234;
    
    // Get secure setting from options or config file
    this.secure = options.secure !== undefined ? options.secure : (fileConfig.secure !== undefined ? fileConfig.secure : true);
    
    // normalize users to array
    if (Array.isArray(options.users)) {
      this.users = options.users;
      console.log('Using users from options:', this.users.length, 'users');
    } else if (options.users && typeof options.users === "object") {
      this.users = [options.users];
      console.log('Using single user from options');
    } else if (Array.isArray(fileConfig.users)) {
      this.users = fileConfig.users;
      console.log('Using users from fileConfig:', this.users.length, 'users');
    } else {
      this.users = [];
      console.log('No users configured!');
    }
    
    // Log first user for debugging
    if (this.users.length > 0) {
      console.log('First user config:', {
        username: this.users[0].username,
        hasPassword: !!this.users[0].password,
        hash: this.users[0].hash,
        algorithm: this.users[0].algorithm
      });
    }

    // prefer injected vm, otherwise try to create one lazily
    if (options.vm) {
      this.vm = options.vm;
    } else {
      try {
        const basePath = getBasePath ? getBasePath() : process.cwd();
        const folder = options.folder || fileConfig.folder || "databases";
      } catch (err) {
        // don't throw during construction; log and allow server to start
        console.error(
          "Failed to create internal VM:",
          (err && (err as Error).message) ? (err as Error).message : err
        );
        this.vm = null;
      }
    }

    // server-side secret for signing JWTs. Prefer an explicit env or file-based secret
    this.serverSecret =
      options.serverSecret ||
      process.env.SCRIPTDB_JWT_SECRET ||
      fileConfig.serverSecret ||
      null;
    if (!this.serverSecret) {
      console.warn(
        "Protocal: No serverSecret configured. In production a serverSecret is required."
      );
    }

    // In production require a server-wide signing secret (do not allow fallback)
    const cpuCount = os.cpus && os.cpus().length ? os.cpus().length : 1;
    const defaultValidatorPool = Math.max(
      0,
      Math.min(2, Math.floor(cpuCount / 4))
    );
    this.validatorPoolSize =
      typeof options.validatorPoolSize === "number"
        ? options.validatorPoolSize
        : defaultValidatorPool;

    // rate limiting: per-IP and per-username login attempts
    // Use a Bottleneck.Group to create per-IP limiters (enforced with await)
    this.ipLimiterGroup = new Bottleneck.Group({
      maxConcurrent: 1,
      minTime: 50,
    });
    
    // per-username attempts: { attempts, lockedUntil, expiresAt }
    this.loginAttemptCache = new Map(); // username -> { attempts, lockedUntil, expiresAt }
    // per-IP attempts tracking to detect abusive IPs
    this.ipAttemptCache = new Map(); // ip -> { attempts, lockedUntil, expiresAt }
    this.IP_FAIL_WINDOW_MS = options.ipFailWindowMs || fileConfig.ipFailWindowMs || 15 * 60 * 1000; // 15 minutes sliding window
    this.MAX_LOGIN_ATTEMPTS = options.maxLoginAttempts || fileConfig.maxLoginAttempts || 5;
    this.LOCK_DURATION_MS = options.lockDurationMs || fileConfig.lockDurationMs || 15 * 60 * 1000; // 15 minutes lockout
    this.ENABLE_IP_LOCKOUT = options.enableIpLockout !== undefined ? options.enableIpLockout : (fileConfig.enableIpLockout !== undefined ? fileConfig.enableIpLockout : true);
    this.MAX_MESSAGE_BYTES = options.maxMessageBytes || 64 * 1024; // 64 KB per NDJSON message
    this.MAX_MESSAGES_PER_CONNECTION = options.maxMessagesPerConnection || 1000;
    
    // By default do not set a server-side connection timeout (0 = disabled).
    // Prefer explicit option, then fileConfig, otherwise 0.
    this.CONNECTION_TIMEOUT_MS =
      typeof options.connectionTimeoutMs === "number"
        ? options.connectionTimeoutMs
        : typeof fileConfig.connectionTimeoutMs === "number"
        ? fileConfig.connectionTimeoutMs
        : 0;
    this.tlsOptions = options.tlsOptions || fileConfig.tlsOptions || null;
    this.requireTlsInProduction =
      options.requireTlsInProduction !== undefined
        ? options.requireTlsInProduction
        : true;

    // optional payload schema (simple white-listing). If provided, it should be an object
    // mapping allowed top-level fields to expected types: { command: 'string', args: 'object' }
    this.payloadSchema = options.payloadSchema ||
      fileConfig.payloadSchema || { 
        command: "string", 
        args: "object",
        code: "string",
        databaseName: "string"
      };

    // controls whether per-user signingSecret is allowed as a fallback
    this.allowPerUserSigning = options.allowPerUserSigning || false;

    // sanitizer and payload validation limits
    this._payloadMaxDepth = options.payloadMaxDepth || 4;
    this._payloadMaxNodes = options.payloadMaxNodes || 1000;
    this._payloadMaxBytes = options.payloadMaxBytes || 16 * 1024; // 16KB
    this._sanitizeMaxDepth = options.sanitizeMaxDepth || 6;
    this._sanitizeMaxNodes = options.sanitizeMaxNodes || 2000;
    this._sanitizeMaxString = options.sanitizeMaxString || 1000; // chars

    // cleanup timer to evict expired attempt records and prevent unbounded growth
    this._attemptCacheTTL = options.attemptCacheTTL || 60 * 60 * 1000; // 1 hour default
    this._attemptCacheCleanupInterval = setInterval(() => {
      const now = Date.now();
      this.loginAttemptCache.forEach((v, k) => {
        if (v.expiresAt && v.expiresAt <= now) this.loginAttemptCache.delete(k);
      });
      this.ipAttemptCache.forEach((v, k) => {
        if (v.expiresAt && v.expiresAt <= now) this.ipAttemptCache.delete(k);
      });
    }, Math.max(30 * 1000, this._attemptCacheTTL / 4));

    // simple audit logger (avoid writing secrets). Use structured object for later integration with logging systems.
    this.audit = function (event: string, meta?: any) {
      try {
        const safeMeta = Object.assign({}, meta || {});
        // redact sensitive keys if present
        if (safeMeta.token) safeMeta.token = "[REDACTED]";
        if (safeMeta.password) safeMeta.password = "[REDACTED]";
        if (safeMeta.passwordHash) safeMeta.passwordHash = "[REDACTED]";
        if (safeMeta.signingSecret) safeMeta.signingSecret = "[REDACTED]";
        console.warn(
          JSON.stringify({
            ts: new Date().toISOString(),
            event,
            meta: safeMeta,
          })
        );
      } catch (e) {}
    };

    // worker pools
    this._bcryptWorkers = [];
    this._bcryptNext = 0;
    this._bcryptPending = new Map();
    const defaultBcrypt = Math.max(1, Math.min(4, Math.floor(cpuCount / 2)));
    this.bcryptPoolSize =
      typeof options.bcryptPoolSize === "number"
        ? options.bcryptPoolSize
        : defaultBcrypt;
    this.bcryptMaxPoolSize =
      options.bcryptMaxPoolSize || Math.max(4, this.bcryptPoolSize * 4);
    
    for (let i = 0; i < this.bcryptPoolSize; i++) {
      const w = new Worker(path.join(__dirname, "workers", "bcrypt-worker.js"));
      w.on("message", (m) => {
        const p = this._bcryptPending.get(m.id);
        if (p) {
          const start = p.start || 0;
          const lat = start ? Date.now() - start : 0;
          if (lat > 0)
            this._recordLatency(
              this._bcryptLatencies,
              lat,
              this._bcryptLatencyWindow
            );
          clearTimeout(p.timer);
          this._bcryptPending.delete(m.id);
          if (m.error) {
            this._bcryptFailures.push(Date.now());
            p.reject(new Error(m.error));
          } else {
            p.resolve(m.ok);
          }
        }
        // opportunistic autoscale
        try {
          this._autoscalePools();
        } catch (e) {}
      });
      w.on("error", (e) => {
        console.error("bcrypt worker error", (e && (e as Error).message));
        this._bcryptFailures.push(Date.now());
        try {
          this._autoscalePools();
        } catch (e) {}
      });
      this._bcryptWorkers.push(w);
    }

    // bcrypt metrics and simple latency window
    this._bcryptLatencies = [];
    this._bcryptLatencyWindow = options.bcryptLatencyWindow || 100; // keep last N latencies

    // bcrypt circuit-breaker
    this._bcryptFailures = [];
    this._bcryptFailureWindowMs = options.bcryptFailureWindowMs || 60 * 1000; // 1min
    this._bcryptFailureThreshold = options.bcryptFailureThreshold || 5; // trips after N failures in window
    this._bcryptCircuitCooldownMs =
      options.bcryptCircuitCooldownMs || 2 * 60 * 1000; // 2min
    this._bcryptTrippedUntil = 0;

    // token verification cache (LRU) to reduce jwt.verify calls
    this._tokenVerifyCache = new LRUCache({ max: 1000, ttl: 1000 * 60 * 5 }); // 5m default

    // attach optional storage instance if provided (so server.metrics can reference compact state)
    this.storage = options.storage || null;

    // alerting thresholds
    this.alertPendingThreshold =
      typeof options.alertPendingThreshold === "number"
        ? options.alertPendingThreshold
        : 50;

    // optional VM worker pool
    this._vmWorkers = [];
    this._vmNext = 0;
    this._vmPending = new Map();
    this._vmLatencies = [];
    this._vmLatencyWindow = options.vmLatencyWindow || 100;
    this._vmFailures = [];
    this._vmFailureWindowMs = options.vmFailureWindowMs || 60 * 1000;
    this._vmFailureThreshold = options.vmFailureThreshold || 3;
    this._vmCircuitCooldownMs = options.vmCircuitCooldownMs || 2 * 60 * 1000;
    this._vmTrippedUntil = 0;
    
    if (options.vmWorkerPoolSize && options.vmWorkerPoolSize > 0) {
      const defaultVmPool = Math.max(
        0,
        Math.min(2, Math.max(1, Math.floor(cpuCount / 2)) - 1)
      );
      const vmPool =
        typeof options.vmWorkerPoolSize === "number"
          ? options.vmWorkerPoolSize
          : defaultVmPool;
      
      for (let i = 0; i < vmPool; i++) {
        const w = new Worker(path.join(__dirname, "vm-worker.js"));
        // init VM worker
        w.postMessage({
          id: `init-${i}`,
          action: "init",
          options: {
            baseDir: options.folder
              ? path.join(getBasePath ? getBasePath() : process.cwd(), options.folder)
              : undefined,
          },
        });
        
        w.on("message", (m) => {
          const p = this._vmPending.get(m.id);
          if (p) {
            const start = p.start || 0;
            const lat = start ? Date.now() - start : 0;
            if (lat > 0)
              this._recordLatency(
                this._vmLatencies,
                lat,
                this._vmLatencyWindow
              );
            clearTimeout(p.timer);
            this._vmPending.delete(m.id);
            if (m.error) {
              this._vmFailures.push(Date.now());
              p.reject(new Error(m.error));
            } else {
              p.resolve(m.res);
            }
          }
          try {
            this._autoscalePools();
          } catch (e) {}
        });
        
        w.on("error", (e) => {
          console.error("vm worker error", (e && (e as Error).message));
          this._vmFailures.push(Date.now());
          try {
            this._autoscalePools();
          } catch (e) {}
        });
        this._vmWorkers.push(w);
      }
    }

    // validator worker pool (offload heavy validate/sanitize)
    this._validatorWorkers = [];
    this._validatorNext = 0;
    this._validatorPending = new Map();
    const validatorPoolSize = options.validatorPoolSize || 0;
    this.validatorPoolSize = validatorPoolSize;
    this._validatorLatencies = [];
    this._validatorLatencyWindow = options.validatorLatencyWindow || 100;
    this._validatorFailures = [];
    this._validatorFailureWindowMs =
      options.validatorFailureWindowMs || 60 * 1000;
    this._validatorFailureThreshold = options.validatorFailureThreshold || 5;
    this._validatorCircuitCooldownMs =
      options.validatorCircuitCooldownMs || 2 * 60 * 1000;
    this._validatorTrippedUntil = 0;
    
    if (validatorPoolSize > 0) {
      for (let i = 0; i < validatorPoolSize; i++) {
        const vw = new Worker(path.join(__dirname, "validator-worker.js"));
        vw.on("message", (m) => {
          const p = this._validatorPending.get(m.id);
          if (p) {
            const start = p.start || 0;
            const lat = start ? Date.now() - start : 0;
            if (lat > 0)
              this._recordLatency(
                this._validatorLatencies,
                lat,
                this._validatorLatencyWindow
              );
            clearTimeout(p.timer);
            this._validatorPending.delete(m.id);
            if (m.error) {
              this._validatorFailures.push(Date.now());
              p.reject(new Error(m.error));
            } else {
              p.resolve(m.res);
            }
          }
        });
        vw.on("error", (e) => {
          console.error("validator worker error", (e && (e as Error).message));
          this._validatorFailures.push(Date.now());
        });
        this._validatorWorkers.push(vw);
      }
    }

    // metrics
    this.metrics = {
      bcryptPending: () => this._bcryptPending.size,
      vmPending: () => this._vmPending.size,
      vmWorkers: () => this._vmWorkers.length,
      activeConnections: 0,
      validatorPending: () => this._validatorPending.size,
      validatorWorkers: () => this._validatorWorkers.length,
      bcryptAvgLatency: () => {
        const a = this._bcryptLatencies;
        return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
      },
      vmAvgLatency: () => {
        const a = this._vmLatencies;
        return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
      },
      validatorAvgLatency: () => {
        const a = this._validatorLatencies;
        return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
      },
      compactActive: () =>
        this.storage && this.storage._compactActive
          ? this.storage._compactActive
          : 0,
      compactTripped: () =>
        this.storage &&
        this.storage._compactTrippedUntil &&
        Date.now() < this.storage._compactTrippedUntil
          ? true
          : false,
    };

    // connection limits
    this.maxConnections = options.maxConnections || 1000;
    this.backlog = options.backlog || 128;

    // worker timeouts
    this.bcryptWorkerTimeoutMs = options.bcryptWorkerTimeoutMs || 5000;
    this.vmWorkerTimeoutMs =
      options.vmWorkerTimeoutMs ||
      (options.runTimeoutMs ? options.runTimeoutMs + 500 : 5000);

    // autoscale check interval (for bcrypt & vm pools)
    this._autoscaleIntervalMs = options.autoscaleIntervalMs || 2000;
    this._autoscaleTimer = null;
  }

  // simple helper to record latency into a fixed window
  _recordLatency(arr: number[], val: number, cap: number) {
    try {
      arr.push(val);
      if (arr.length > cap) arr.shift();
    } catch (e) {}
  }

  // check and perform simple autoscaling for bcrypt pool
  _autoscalePools() {
    try {
      // bcrypt: scale up if pending queue depth is large
      const pending = this._bcryptPending.size;
      const workers = this._bcryptWorkers.length;
      if (pending > workers * 2 && workers < this.bcryptMaxPoolSize) {
        // spawn one worker
        const w = new Worker(path.join(__dirname, "workers", "bcrypt-worker.js"));
        w.on("message", (m) => {
          const p = this._bcryptPending.get(m.id);
          if (p) {
            clearTimeout(p.timer);
            this._bcryptPending.delete(m.id);
            if (m.error) p.reject(new Error(m.error));
            else p.resolve(m.ok);
          }
        });
        w.on("error", (e) => {
          console.error("bcrypt worker error (autoscale)", (e && (e as Error).message));
        });
        this._bcryptWorkers.push(w);
      }
      // alert if exceptionally high backlog
      if (pending > Math.max(this.alertPendingThreshold, workers * 5)) {
        try {
          this.audit("queue.high", { type: "bcrypt", pending, workers });
        } catch (e) {}
      }
      
      // vm: scale up similarly (only if configured to allow dynamic expansion)
      const vmPending = this._vmPending.size;
      const vmWorkers = this._vmWorkers.length;
      const vmMax = Math.max(
        this._vmWorkers.length,
        this.vmMaxPoolSize || this._vmWorkers.length + 4
      );
      
      if (vmPending > vmWorkers * 2 && vmWorkers < vmMax) {
        const w = new Worker(path.join(__dirname, "vm-worker.js"));
        w.postMessage({
          id: `init-auto-${Date.now()}`,
          action: "init",
          options: { baseDir: undefined },
        });
        
        w.on("message", (m) => {
          const p = this._vmPending.get(m.id);
          if (p) {
            clearTimeout(p.timer);
            this._vmPending.delete(m.id);
            if (m.error) p.reject(new Error(m.error));
            else p.resolve(m.res);
          }
        });
        
        w.on("error", (e) => {
          console.error("vm worker error (autoscale)", (e && (e as Error).message));
        });
        this._vmWorkers.push(w);
      }
      
      if (vmPending > Math.max(this.alertPendingThreshold, vmWorkers * 5)) {
        try {
          this.audit("queue.high", {
            type: "vm",
            pending: vmPending,
            workers: vmWorkers,
          });
        } catch (e) {}
      }
    } catch (e) {}
  }

  start() {
    const createListener = async (socket: net.Socket | tls.TLSSocket) => {
      // enforce connection limit
      if (this.metrics.activeConnections >= this.maxConnections) {
        try {
          socket.end();
        } catch (e) {}
        return;
      }
      this.metrics.activeConnections++;
      console.log("Client connected");
      
      // do not store the socket on the server instance (multiple clients)
      // handle socket errors to avoid crashing the server when clients disconnect abruptly
      socket.on("error", (err) => {
        console.error("Socket error:", (err && (err as Error).message) ? (err as Error).message : err);
      });
      
      socket.on("close", (hadError: boolean) => {
        // informative log; don't throw
        console.log("Socket closed", hadError ? "(due to error)" : "");
        this.metrics.activeConnections = Math.max(
          0,
          this.metrics.activeConnections - 1
        );
      });
      
      // support multiple JSON messages over the same socket by using newline-delimited JSON (NDJSON)
      let recvBuf = "";
      let messagesReceived = 0;
      socket.setTimeout(this.CONNECTION_TIMEOUT_MS);
      
      socket.on("timeout", () => {
        try {
          sendWithBackpressure({ command: "error", message: "TIMEOUT" });
        } catch (e) {}
        socket.end();
      });

      // helper to write JSON respecting backpressure
      const sendWithBackpressure = (obj: any) => {
        try {
          const s = JSON.stringify(obj) + "\n";
          console.log('sendWithBackpressure: sending message to socket:', socket.remoteAddress, socket.remotePort, ':', s.trim());
          const ok = socket.write(s);
          console.log('sendWithBackpressure: write returned:', ok);
          if (!ok) {
            socket.pause();
            socket.once("drain", () => socket.resume());
          }
        } catch (e) {
          console.error('sendWithBackpressure error:', e);
        }
      };

      // Async version for critical messages that need to be delivered
      const sendCritical = (obj: any): Promise<void> => {
        return new Promise((resolve, reject) => {
          try {
            const s = JSON.stringify(obj) + "\n";
            console.log('sendCritical writing:', s.trim());
            socket.write(s, (err) => {
              if (err) {
                console.error('sendCritical write error:', err);
                return reject(err);
              }
              console.log('sendCritical write callback called, waiting 50ms...');
              // Give time for OS to flush the write buffer
              setTimeout(() => {
                console.log('sendCritical resolved after 50ms');
                resolve();
              }, 50);
            });
          } catch (e) {
            console.error('sendCritical exception:', e);
            reject(e);
          }
        });
      };

      socket.on("data", async (data: Buffer) => {
        // enforce per-message size limit
        if (data.length > this.MAX_MESSAGE_BYTES) {
          try {
            sendWithBackpressure({
              command: "error",
              message: "MSG_TOO_LARGE",
            });
          } catch (e) {}
          socket.end();
          return;
        }
        
        recvBuf += data.toString();
        let idx;
        while ((idx = recvBuf.indexOf("\n")) !== -1) {
          if (++messagesReceived > this.MAX_MESSAGES_PER_CONNECTION) {
            try {
              sendWithBackpressure({
                command: "error",
                message: "TOO_MANY_MESSAGES",
              });
            } catch (e) {}
            socket.end();
            return;
          }
          
          const line = recvBuf.slice(0, idx).trim();
          recvBuf = recvBuf.slice(idx + 1);
          if (!line) continue;
          
          let object: any;
          try {
            object = JSON.parse(line);
          } catch (err) {
            console.error(
              "Invalid JSON from client:",
              (err && (err as Error).message) ? (err as Error).message : err
            );
            try {
              sendWithBackpressure({
                command: "error",
                message: "INVALID_JSON",
              });
            } catch (e) {}
            // do not close immediately; continue to next message
            continue;
          }

          // Support both 'command' and 'action' fields for compatibility
          const commandOrAction = object.command || object.action;

          switch (commandOrAction) {
            case "login":
              // Check secure mode
              const username = object.data?.username || '';
              const password = object.data?.password || '';
              
              console.log('Login attempt:', { username, hasPassword: !!password, objectId: object.id, secure: this.secure });
              
              // If secure mode is false, allow anonymous access automatically
              if (!this.secure) {
                console.log('Secure mode disabled - allowing anonymous access');
                const secretToUse = this.getEffectiveSecret();
                const token = jwt.sign(
                  { username: username || '', role: 'anonymous' },
                  secretToUse,
                  { expiresIn: '24h' }
                );
                
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: "login",
                    command: "login",
                    message: "AUTH OK",
                    data: { token },
                  });
                  console.log('Anonymous AUTH OK sent (secure=false)');
                } catch (e) {
                  console.error('Error sending AUTH OK:', e);
                }
                break;
              }
              
              // Secure mode is true - username and password are REQUIRED
              if (!username || !password) {
                console.log('Secure mode enabled - credentials required but not provided');
                try {
                  await sendCritical({
                    id: object.id,
                    action: "login",
                    command: "login",
                    message: "AUTH FAIL",
                    data: "Username and password are required in secure mode",
                  });
                  console.log('AUTH FAIL message sent and flushed, now closing socket...');
                  // Close socket after message is sent
                  socket.end();
                  console.log('Socket closed after AUTH FAIL');
                } catch (e) {
                  console.error('Error sending AUTH FAIL:', e);
                  socket.end();
                }
                return;
              }

              // rate-limit per-IP (enforced). Use a per-IP limiter and await schedule.
              const remoteIP =
                (socket as any).remoteAddress || (socket as any).remoteAddress || "unknown";
              try {
                const ipLimiter = this.ipLimiterGroup.key(remoteIP);
                await ipLimiter.schedule(() => Promise.resolve());
              } catch (e) {
                // If limiter scheduling fails, audit and continue
                this.audit("limiter.schedule.error", {
                  ip: remoteIP,
                  err: ((e as Error) && (e as Error).message) || String(e),
                });
              }

              // bump per-IP counter (only if IP lockout is enabled)
              if (this.ENABLE_IP_LOCKOUT) {
                const nowTs = Date.now();
                const ipRec = this.ipAttemptCache.get(remoteIP) || {
                  attempts: 0,
                  lockedUntil: 0,
                  expiresAt: nowTs + this._attemptCacheTTL,
                };
                ipRec.attempts = (ipRec.attempts || 0) + 1;
                ipRec.expiresAt = nowTs + this._attemptCacheTTL;
                // if IP exceeds attempts threshold, lock it
                if (ipRec.attempts >= this.MAX_LOGIN_ATTEMPTS) {
                  ipRec.lockedUntil = nowTs + this.LOCK_DURATION_MS;
                  this.audit("ip.lockout", {
                    ip: remoteIP,
                    attempts: ipRec.attempts,
                  });
                }
                this.ipAttemptCache.set(remoteIP, ipRec);
                if (ipRec.lockedUntil && ipRec.lockedUntil > nowTs) {
                  this.audit("ip.locked", { ip: remoteIP });
                  try {
                    sendWithBackpressure({
                      command: "login",
                      message: "LOCKED_IP",
                      data: null,
                    });
                  } catch (e) {}
                  break;
                }
              }

              // simple account lockout
              const now = Date.now();
              const record = this.loginAttemptCache.get(username) || {
                attempts: 0,
                lockedUntil: 0,
                expiresAt: now + this._attemptCacheTTL,
              };
              if (record.lockedUntil && record.lockedUntil > now) {
                try {
                  sendWithBackpressure({
                    command: "login",
                    message: "LOCKED",
                    data: null,
                  });
                } catch (e) {}
                break;
              }

              // find user record
              const user = this.users.find((u) => u.username === username);
              if (!user) {
                // increment attempts and set expiry
                record.attempts = (record.attempts || 0) + 1;
                record.expiresAt = Date.now() + this._attemptCacheTTL;
                if (record.attempts >= this.MAX_LOGIN_ATTEMPTS) {
                  record.lockedUntil = now + this.LOCK_DURATION_MS;
                  // observe failed auth
                  this.audit("login.lockout", { user: username, ip: remoteIP });
                }
                this.loginAttemptCache.set(username, record);
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: "login",
                    command: "login",
                    message: "AUTH FAIL",
                    data: null,
                  });
                } catch (e) {}
                break;
              }

              // Debug: log user found and password received
              console.log('User found:', {
                username: user.username,
                hasPassword: !!user.password,
                passwordValue: user.password,
                hash: user.hash,
                algorithm: user.algorithm
              });
              console.log('Password received:', password);

              // Check if using plain password or hashed password
              let matches = false;
              const doBcryptCompare = (password: string, hash: string): Promise<boolean> =>
                new Promise((resolve, reject) => {
                  if (!this._bcryptWorkers || this._bcryptWorkers.length === 0)
                    return resolve(false);

                  const id = Math.random().toString(36).slice(2);
                  const wIndex =
                    this._bcryptNext++ % this._bcryptWorkers.length;
                  const start = Date.now();
                  const timer = setTimeout(() => {
                    const p = this._bcryptPending.get(id);
                    if (p) {
                      this._bcryptPending.delete(id);
                      p.reject(new Error("bcrypt worker timeout"));
                    }
                    try {
                      this._bcryptWorkers[wIndex].terminate();
                    } catch (e) {}
                    const nw = new Worker(
                      path.join(__dirname, "workers", "bcrypt-worker.js")
                    );
                    this._bcryptWorkers[wIndex] = nw;
                  }, this.bcryptWorkerTimeoutMs);

                  this._bcryptPending.set(id, {
                    resolve,
                    reject,
                    timer,
                    start,
                  });

                  try {
                    this._bcryptWorkers[wIndex].postMessage({
                      id,
                      password,
                      hash,
                    });
                  } catch (e) {
                    clearTimeout(timer);
                    this._bcryptPending.delete(id);
                    return resolve(false);
                  }
                });

              // Determine authentication method based on user config.
              // Any user without hash=true is treated as using a plain password.
              if (user.password) {
                if (user.hash === true) {
                  console.log('Using password hashing with algorithm:', user.algorithm || 'bcrypt');
                  const algorithm = user.algorithm || 'bcrypt';

                  if (algorithm === 'bcrypt') {
                    try {
                      matches = await doBcryptCompare(password, user.password);
                    } catch (e) {
                      matches = false;
                    }
                  } else if (algorithm === 'sha256' || algorithm === 'sha512') {
                    const hashedPassword = crypto.createHash(algorithm).update(password).digest('hex');
                    matches = user.password === hashedPassword;
                  }
                } else {
                  console.log('Using plain password authentication');
                  matches = user.password === password;
                }
              }
              
              if (!matches) {
                record.attempts = (record.attempts || 0) + 1;
                record.expiresAt = Date.now() + this._attemptCacheTTL;
                if (record.attempts >= this.MAX_LOGIN_ATTEMPTS) {
                  record.lockedUntil = now + this.LOCK_DURATION_MS;
                  this.audit("login.lockout", { user: username, ip: remoteIP });
                }
                this.loginAttemptCache.set(username, record);
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: "login",
                    command: "login",
                    message: "AUTH FAIL",
                    data: null,
                  });
                } catch (e) {}
                break;
              }

              // reset attempts on success
              this.loginAttemptCache.delete(username);

              // sign token using serverSecret (with fallback for dev mode)
              let token: string;
              try {
                token = jwt.sign({ username: user.username }, this.getEffectiveSecret(), {
                  expiresIn: "1d",
                });
              } catch (e) {
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: "login",
                    command: "login",
                    message: "ERROR",
                    data: { error: ((e as Error) && (e as Error).message) || String(e) },
                  });
                } catch (e) {}
                break;
              }
              
              try {
                sendWithBackpressure({
                  id: object.id,
                  action: "login",
                  command: "login",
                  message: "AUTH OK",
                  data: { token },
                });
              } catch (e) {}
              break;
              
            case "script-code":
              console.log("script-code command", object);
              
              try {
                // accept token either at top-level or inside data
                const token =
                  object.token || (object.data && object.data.token);
                if (!token) throw new Error("Missing token");

                // guard: token size cap (avoid huge tokens)
                if (
                  typeof token === "string" &&
                  Buffer.byteLength(token, "utf8") > 4096
                )
                  throw new Error("Token too large");
                
                const decodedUnverified = jwt.decode(token) as any;
                if (!decodedUnverified)
                  throw new Error("Invalid token payload");
                
                // For anonymous users, username might be empty but role should be "anonymous"
                const username = decodedUnverified.username || (decodedUnverified.role === 'anonymous' ? '' : null);
                if (username === null)
                  throw new Error("Invalid token payload");

                // Find user record, allow anonymous if secure is disabled
                const userRecord = this.users.find(
                  (u) => u.username === username
                );
                if (!userRecord) {
                  // Allow anonymous access if secure mode is disabled
                  if (username === '' && !this.secure) {
                    // Continue with anonymous user
                  } else {
                    throw new Error("Unknown user");
                  }
                }

                // Verify token using serverSecret
                let decoded: any;
                // check cache first
                const cacheKey = `${token}:${this.serverSecret}`;
                const cached = this._tokenVerifyCache.get(cacheKey);
                if (cached) {
                  decoded = cached;
                } else {
                  try {
                    decoded = jwt.verify(token, this.getEffectiveSecret());
                    this._tokenVerifyCache.set(cacheKey, decoded);
                  } catch (eServer) {
                    this.audit("jwt.verify.failed", {
                      user: username,
                    });
                    throw new Error("Invalid token after verify");
                  }
                }
                if (!decoded)
                  throw new Error("Invalid token after verify");

                console.log('script-code: token verified, checking VM...');
                
                // now run the vm command
                if (!this.vm || typeof this.vm.run !== "function") {
                  console.error('script-code: VM not available');
                  sendWithBackpressure({
                    command: "script-code",
                    message: "ERROR",
                    data: "VM_NOT_AVAILABLE",
                  });
                  break;
                }
                
                console.log('script-code: VM available, preparing data...');
                
                // Validate and sanitize payload before passing to VM. Only allow a constrained shape.
                const data =
                  object.data && typeof object.data === "object"
                    ? object.data
                    : {};
                
                // offload heavy validation to validator worker when available to avoid blocking
                const validateViaWorker = (payload: any): Promise<any> =>
                  new Promise((resolve, reject) => {
                    try {
                      if (
                        !this._validatorWorkers ||
                        this._validatorWorkers.length === 0
                      )
                        return resolve(null);
                      // circuit-breaker: if validator tripped, refuse
                      if (Date.now() < (this._validatorTrippedUntil || 0))
                        return resolve(null);
                      const wIndex =
                        this._validatorNext++ % this._validatorWorkers.length;
                      const w = this._validatorWorkers[wIndex];
                      const id = Math.random().toString(36).slice(2);
                      const timer = setTimeout(
                        () => {
                          const p = this._validatorPending.get(id);
                          if (p) {
                            this._validatorPending.delete(id);
                            p.reject(new Error("validator worker timeout"));
                          }
                          try {
                            w.terminate();
                          } catch (e) {}
                          // mark failure
                          this._validatorFailures.push(Date.now());
                          // if failures exceed threshold in window, trip
                          const recent = this._validatorFailures.filter(
                            (t) =>
                              t > Date.now() - this._validatorFailureWindowMs
                          );
                          if (recent.length >= this._validatorFailureThreshold)
                            this._validatorTrippedUntil =
                              Date.now() + this._validatorCircuitCooldownMs;
                        },
                        this._validatorTimeoutMs || 3000
                      );
                      this._validatorPending.set(id, {
                        resolve,
                        reject,
                        timer,
                        start: Date.now(),
                      });
                      w.postMessage({
                        id,
                        action: "validate",
                        payload,
                        options: {
                          schema: this.payloadSchema,
                          maxDepth: this._payloadMaxDepth,
                          maxNodes: this._payloadMaxNodes,
                        },
                      });
                    } catch (e) {
                      return resolve(null);
                    }
                  });

                const sanitizeViaWorker = (payload: any): Promise<any> =>
                  new Promise((resolve, reject) => {
                    try {
                      if (
                        !this._validatorWorkers ||
                        this._validatorWorkers.length === 0
                      )
                        return resolve(null);
                      if (Date.now() < (this._validatorTrippedUntil || 0))
                        return resolve(null);
                      const wIndex =
                        this._validatorNext++ % this._validatorWorkers.length;
                      const w = this._validatorWorkers[wIndex];
                      const id = Math.random().toString(36).slice(2);
                      const timer = setTimeout(
                        () => {
                          const p = this._validatorPending.get(id);
                          if (p) {
                            this._validatorPending.delete(id);
                            p.reject(new Error("validator worker timeout"));
                          }
                          try {
                            w.terminate();
                          } catch (e) {}
                          this._validatorFailures.push(Date.now());
                          const recent = this._validatorFailures.filter(
                            (t) =>
                              t > Date.now() - this._validatorFailureWindowMs
                          );
                          if (recent.length >= this._validatorFailureThreshold)
                            this._validatorTrippedUntil =
                              Date.now() + this._validatorCircuitCooldownMs;
                        },
                        this._validatorTimeoutMs || 3000
                      );
                      this._validatorPending.set(id, {
                        resolve,
                        reject,
                        timer,
                        start: Date.now(),
                      });
                      w.postMessage({
                        id,
                        action: "sanitize",
                        payload,
                        options: {
                          allowedKeys: [
                            "result",
                            "value",
                            "items",
                            "length",
                            "status",
                            "message",
                          ],
                          maxNodes: this._sanitizeMaxNodes,
                          maxDepth: this._sanitizeMaxDepth,
                          maxString: this._sanitizeMaxString,
                        },
                      });
                    } catch (e) {
                      return resolve(null);
                    }
                  });

                const localValidate = (payload: any) => {
                  const out: any = {};
                  let nodes = 0;
                  const checkDepth = (obj: any, depth: number): boolean => {
                    if (depth > this._payloadMaxDepth) return false;
                    if (nodes++ > this._payloadMaxNodes) return false;
                    if (obj && typeof obj === "object") {
                      for (const k of Object.keys(obj)) {
                        const expected = (this.payloadSchema || {})[k];
                        if (!expected) continue; // not allowed
                        const val = obj[k];
                        if (expected === "string" && typeof val === "string")
                          out[k] = val;
                        else if (
                          expected === "number" &&
                          typeof val === "number"
                        )
                          out[k] = val;
                        else if (
                          expected === "object" &&
                          val &&
                          typeof val === "object"
                        ) {
                          if (depth + 1 <= this._payloadMaxDepth) {
                            out[k] = {};
                            for (const nk of Object.keys(val)) {
                              if ((this.payloadSchema || {})[nk])
                                out[k][nk] = val[nk];
                            }
                          }
                        }
                      }
                      return true;
                    }
                    return false;
                  };
                  if (!checkDepth(payload, 0)) return {};
                  return out;
                };

                // Try validator worker first (if present), otherwise fallback to local validate
                let allowed: any = {};
                try {
                  if (
                    this._validatorWorkers &&
                    this._validatorWorkers.length > 0
                  ) {
                    const res = await Promise.race([
                      validateViaWorker(data).catch(() => null),
                      new Promise((r) => setTimeout(() => r(null), 1500)),
                    ]);
                    if (res && typeof res === "object") allowed = res;
                    else allowed = localValidate(data);
                  } else {
                    allowed = localValidate(data);
                  }
                } catch (e) {
                  allowed = localValidate(data);
                }
                
                console.log('script-code: validation complete, allowed keys:', Object.keys(allowed));
                
                // if no allowed fields and schema required, reject
                if (Object.keys(allowed).length === 0) {
                  console.error('script-code: empty payload after validation');
                  try {
                    sendWithBackpressure({
                      id: object.id,
                      command: "script-code",
                      message: "ERROR",
                      data: "INVALID_PAYLOAD",
                    });
                  } catch (e) {}
                  break;
                }

                // Ensure the VM runs in a promise. If VM worker pool exists, dispatch to a worker.
                const runInVmWorker = (payload: any): Promise<any> =>
                  new Promise((resolve, reject) => {
                    if (!this._vmWorkers || this._vmWorkers.length === 0)
                      return resolve(null);
                    const wIndex = this._vmNext++ % this._vmWorkers.length;
                    const w = this._vmWorkers[wIndex];
                    const id = Math.random().toString(36).slice(2);
                    const timer = setTimeout(() => {
                      const p = this._vmPending.get(id);
                      if (p) {
                        this._vmPending.delete(id);
                        p.reject(new Error("vm worker timeout"));
                      }
                      try {
                        w.terminate();
                      } catch (e) {}
                      // replace worker
                      const nw = new Worker(
                        path.join(__dirname, "vm-worker.js")
                      );
                      nw.on("message", (m) => {
                        const p = this._vmPending.get(m.id);
                        if (p) {
                          clearTimeout(p.timer);
                          this._vmPending.delete(m.id);
                          if (m.error) p.reject(new Error(m.error));
                          else p.resolve(m.res);
                        }
                      });
                      this._vmWorkers[wIndex] = nw;
                    }, this.vmWorkerTimeoutMs);
                    this._vmPending.set(id, {
                      resolve,
                      reject,
                      timer,
                      start: Date.now(),
                    });
                    try {
                      w.postMessage({ id, action: "run", payload });
                    } catch (e) {
                      clearTimeout(timer);
                      this._vmPending.delete(id);
                      return resolve(null);
                    }
                  });

                // Extract code and databaseName from allowed object
                const code = allowed.code;
                const databaseName = allowed.databaseName;
                
                if (!code || typeof code !== 'string') {
                  console.error('script-code: invalid code type');
                  try {
                    sendWithBackpressure({
                      id: object.id,
                      command: "script-code",
                      message: "ERROR",
                      data: "Missing or invalid code",
                    });
                  } catch (e) {}
                  break;
                }

                console.log('script-code: running code for database:', databaseName);
                
                const runPromise =
                  this._vmWorkers && this._vmWorkers.length > 0
                    ? runInVmWorker(code)
                    : Promise.resolve(this.vm.run(code, databaseName));

                console.log('script-code: calling VM...');
                
                // handle runPromise resolution and sanitize via validator worker when possible
                Promise.resolve(runPromise)
                  .then(async (res) => {
                    console.log('script-code: VM returned result:', typeof res);
                    try {
                      let out: any;
                      if (
                        this._validatorWorkers &&
                        this._validatorWorkers.length > 0
                      ) {
                        try {
                          const wres = await Promise.race([
                            sanitizeViaWorker(res).catch(() => null),
                            new Promise((r) => setTimeout(() => r(null), 1500)),
                          ]);
                          out = wres && typeof wres === "object" ? wres : null;
                        } catch (e) {
                          out = null;
                        }
                      }
                      if (!out) {
                        // fallback local sanitize
                        const allowedKeys = [
                          "result",
                          "value",
                          "items",
                          "length",
                          "status",
                          "message",
                          "namespace",
                          "logs",
                          // Log object properties
                          "type",
                          "args",
                          // Database properties
                          "name",
                          "id",
                          "data",
                          "properties",
                          "fields",
                          "records",
                          "rows",
                          "columns",
                          // Allow database name from request
                          databaseName,
                        ];
                        let nodes = 0;
                        const rec = (input: any, depth = 0, isTopLevel = false, path: string[] = []): any => {
                          if (nodes++ > this._sanitizeMaxNodes)
                            return "[REDACTED_NODES]";
                          if (depth > this._sanitizeMaxDepth)
                            return "[REDACTED_DEPTH]";
                          if (input === null || input === undefined)
                            return input;
                          if (typeof input === "string") {
                            if (input.length > this._sanitizeMaxString)
                              return (
                                input.slice(0, this._sanitizeMaxString) +
                                "...[TRUNC]"
                              );
                            return input;
                          }
                          if (
                            typeof input === "number" ||
                            typeof input === "boolean"
                          )
                            return input;
                          if (typeof input === "function") {
                            // Allow functions inside namespace (user exports)
                            const isInsideNamespace = path.includes('namespace');
                            if (isInsideNamespace) {
                              return `[Function: ${input.name || 'anonymous'}]`;
                            }
                            return "[REDACTED]";
                          }
                          if (Array.isArray(input))
                            return input.map((v) => rec(v, depth + 1, false, path));
                          if (typeof input === "object") {
                            const out2: any = {};
                            // Check if we're inside namespace or logs
                            const isInsideNamespace = path.includes('namespace');
                            const isInsideLogs = path.includes('logs');
                            for (const k of Object.keys(input)) {
                              // At top level, allow all keys for maximum flexibility
                              // Also allow all keys inside 'namespace' and 'logs' objects
                              if (isTopLevel || allowedKeys.includes(k) || isInsideNamespace || isInsideLogs) {
                                out2[k] = rec(input[k], depth + 1, false, [...path, k]);
                              } else {
                                out2[k] = "[REDACTED]";
                              }
                            }
                            return out2;
                          }
                          return "[REDACTED]";
                        };
                        out = rec(res, 0, true, []);
                      }
                      console.log('script-code: sanitized result:', typeof out, out);
                      try {
                        console.log('script-code: sending OK response with id:', object.id);
                        sendWithBackpressure({
                          id: object.id,
                          command: "script-code",
                          message: "OK",
                          data: out,
                        });
                      } catch (e) {
                        console.error('script-code: failed to send OK response:', e);
                      }
                    } catch (e) {
                      console.error('script-code: error during sanitize:', e);
                      try {
                        sendWithBackpressure({
                          id: object.id,
                          command: "script-code",
                          message: "ERROR",
                          data: ((e as Error) && (e as Error).message) || String(e),
                        });
                      } catch (ee) {}
                    }
                  })
                  .catch((err) => {
                    console.error('script-code: VM error:', err);
                    try {
                      sendWithBackpressure({
                        id: object.id,
                        command: "script-code",
                        message: "ERROR",
                        data: ((err as Error) && (err as Error).message) || String(err),
                      });
                    } catch (e) {
                      console.error('script-code: failed to send ERROR response:', e);
                    }
                  });
              } catch (err) {
                try {
                  await sendCritical({
                    command: "script-code",
                    message: "AUTH FAIL",
                    data: ((err as Error) && (err as Error).message) || null,
                  });
                  console.log('Token verification AUTH FAIL sent and flushed - client will close');
                  // Don't close socket - let client handle it after receiving message
                } catch (e) {
                  console.error('Error sending token AUTH FAIL:', e);
                }
                return;
              }
              // Handle script-code command
              break;
              
            case "create-db":
              console.log("create-db command", object);
              try {
                // Verify token first
                const token = object.token || (object.data && object.data.token);
                if (!token) throw new Error("Missing token");
                
                // Verify token
                const decoded = jwt.verify(token, this.getEffectiveSecret()) as any;
                if (!decoded) throw new Error("Invalid token");
                
                const username = decoded.username || decoded.role || 'anonymous';
                
                // Get database name
                const databaseName = object.data?.databaseName;
                if (!databaseName || typeof databaseName !== 'string') {
                  throw new Error("Missing or invalid databaseName");
                }
                
                // Validate database name
                if (!/^[a-zA-Z0-9_-]+$/.test(databaseName)) {
                  throw new Error("Invalid database name. Use only alphanumeric characters, hyphens, and underscores.");
                }
                
                // Create database file using storage
                if (!this.storage) {
                  throw new Error("Storage not available");
                }
                
                console.log(`Creating database: ${databaseName} for user: ${username}`);
                
                // Create initial database content
                const initialContent = `// Database: ${databaseName}\n// Created: ${new Date().toISOString()}\n// Author: ${username}\n\nexport const ${databaseName} = {};\n`;
                
                const result = await this.storage.addFile(`${databaseName}.ts`, initialContent);
                
                console.log('Storage addFile result:', result);
                
                if (!result.success) {
                  throw new Error(result.message);
                }
                
                sendWithBackpressure({
                  id: object.id,
                  action: commandOrAction,
                  command: commandOrAction,
                  message: "SUCCESS",
                  data: {
                    success: true,
                    databaseName,
                    path: result.path,
                    message: `Database '${databaseName}' created successfully`
                  },
                });
              } catch (err) {
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: commandOrAction,
                    command: commandOrAction,
                    message: "ERROR",
                    data: ((err as Error) && (err as Error).message) || String(err),
                  });
                } catch (e) {}
              }
              break;
              
            case "list-dbs":
              console.log("list-dbs command", object);
              try {
                // Verify token first
                const token = object.token || (object.data && object.data.token);
                if (!token) throw new Error("Missing token");
                
                console.log("list-dbs: verifying token...");
                // Verify token
                const decoded = jwt.verify(token, this.getEffectiveSecret()) as any;
                if (!decoded) throw new Error("Invalid token");
                
                console.log("list-dbs: token verified, listing files...");
                // Get list of database files
                if (!this.storage) {
                  throw new Error("Storage not available");
                }
                
                const files = await this.storage.listFiles();
                console.log("list-dbs: found files:", files);
                
                // Filter only .ts files and remove extension
                const databases = files
                  .filter((file: string) => file.endsWith('.ts'))
                  .map((file: string) => {
                    const name = file.replace(/\.ts$/, '');
                    return { name, path: file };
                  });
                
                console.log("list-dbs: sending response with", databases.length, "databases");
                sendWithBackpressure({
                  id: object.id,
                  action: commandOrAction,
                  command: commandOrAction,
                  message: "SUCCESS",
                  data: {
                    databases,
                    count: databases.length
                  },
                });
              } catch (err) {
                console.error("list-dbs ERROR:", err);
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: commandOrAction,
                    command: commandOrAction,
                    message: "ERROR",
                    data: ((err as Error) && (err as Error).message) || String(err),
                  });
                } catch (e) {
                  console.error("Failed to send error response:", e);
                }
              }
              break;
              
            case "remove-db":
              console.log("remove-db command", object);
              try {
                // Verify token first
                const token = object.token || (object.data && object.data.token);
                if (!token) throw new Error("Missing token");
                
                // Verify token
                const decoded = jwt.verify(token, this.getEffectiveSecret()) as any;
                if (!decoded) throw new Error("Invalid token");
                
                const username = decoded.username || decoded.role || 'anonymous';
                
                // Get database name
                const databaseName = object.data?.databaseName;
                if (!databaseName || typeof databaseName !== 'string') {
                  throw new Error("Missing or invalid databaseName");
                }
                
                // Delete database file using storage
                if (!this.storage) {
                  throw new Error("Storage not available");
                }
                
                console.log(`Removing database: ${databaseName} by user: ${username}`);
                
                const result = await this.storage.deleteFile(`${databaseName}.ts`);
                
                console.log('Storage deleteFile result:', result);
                
                if (!result.success) {
                  throw new Error(result.message);
                }
                
                sendWithBackpressure({
                  id: object.id,
                  action: commandOrAction,
                  command: commandOrAction,
                  message: "SUCCESS",
                  data: {
                    success: true,
                    databaseName,
                    message: `Database '${databaseName}' removed successfully`
                  },
                });
              } catch (err) {
                console.error("remove-db ERROR:", err);
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: commandOrAction,
                    command: commandOrAction,
                    message: "ERROR",
                    data: ((err as Error) && (err as Error).message) || String(err),
                  });
                } catch (e) {
                  console.error("Failed to send error response:", e);
                }
              }
              break;
              
            case "rename-db":
              console.log("rename-db command", object);
              try {
                // Verify token first
                const token = object.token || (object.data && object.data.token);
                if (!token) throw new Error("Missing token");
                
                // Verify token
                const decoded = jwt.verify(token, this.getEffectiveSecret()) as any;
                if (!decoded) throw new Error("Invalid token");
                
                const username = decoded.username || decoded.role || 'anonymous';
                
                // Get database names
                const databaseName = object.data?.databaseName;
                const newName = object.data?.newName;
                
                if (!databaseName || typeof databaseName !== 'string') {
                  throw new Error("Missing or invalid databaseName");
                }
                if (!newName || typeof newName !== 'string') {
                  throw new Error("Missing or invalid newName");
                }
                
                // Validate new database name
                if (!/^[a-zA-Z0-9_-]+$/.test(newName)) {
                  throw new Error("Invalid new database name. Use only alphanumeric characters, hyphens, and underscores.");
                }
                
                // Rename database file using storage
                if (!this.storage) {
                  throw new Error("Storage not available");
                }
                
                console.log(`Renaming database: ${databaseName} to ${newName} by user: ${username}`);
                
                // Read old file content
                const getResult = await this.storage.getFile(`${databaseName}.ts`);
                if (!getResult.success) {
                  throw new Error(getResult.message || `Database '${databaseName}' not found`);
                }
                
                // Update content with new name in comments and exports
                let content = getResult.content || '';
                content = content
                  .replace(new RegExp(`// Database: ${databaseName}`, 'g'), `// Database: ${newName}`)
                  .replace(new RegExp(`export const ${databaseName}`, 'g'), `export const ${newName}`);
                
                // Create new file
                const addResult = await this.storage.addFile(`${newName}.ts`, content);
                if (!addResult.success) {
                  throw new Error(addResult.message);
                }
                
                // Delete old file
                const deleteResult = await this.storage.deleteFile(`${databaseName}.ts`);
                if (!deleteResult.success) {
                  // Rollback: delete the new file
                  await this.storage.deleteFile(`${newName}.ts`);
                  throw new Error(deleteResult.message);
                }
                
                console.log('Database renamed successfully');
                
                sendWithBackpressure({
                  id: object.id,
                  action: commandOrAction,
                  command: commandOrAction,
                  message: "SUCCESS",
                  data: {
                    success: true,
                    oldName: databaseName,
                    newName: newName,
                    message: `Database '${databaseName}' renamed to '${newName}' successfully`
                  },
                });
              } catch (err) {
                console.error("rename-db ERROR:", err);
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: commandOrAction,
                    command: commandOrAction,
                    message: "ERROR",
                    data: ((err as Error) && (err as Error).message) || String(err),
                  });
                } catch (e) {
                  console.error("Failed to send error response:", e);
                }
              }
              break;
              
            case "get-db":
              console.log("get-db command", object);
              try {
                // Verify token first
                const token = object.token || (object.data && object.data.token);
                if (!token) throw new Error("Missing token");

                // Verify token
                const decoded = jwt.verify(token, this.getEffectiveSecret()) as any;
                if (!decoded) throw new Error("Invalid token");

                // Get database name
                const databaseName = object.data?.databaseName;
                if (!databaseName || typeof databaseName !== 'string') {
                  throw new Error("Missing or invalid databaseName");
                }

                // Get database file content using storage
                if (!this.storage) {
                  throw new Error("Storage not available");
                }

                console.log(`Getting database: ${databaseName}`);

                const result = await this.storage.getFile(`${databaseName}.ts`);

                console.log('Storage getFile result:', result);

                if (!result.success) {
                  throw new Error(result.message);
                }

                sendWithBackpressure({
                  id: object.id,
                  action: commandOrAction,
                  command: commandOrAction,
                  message: "SUCCESS",
                  data: {
                    success: true,
                    databaseName,
                    content: result.content || '',
                    path: result.path
                  },
                });
              } catch (err) {
                console.error("get-db ERROR:", err);
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: commandOrAction,
                    command: commandOrAction,
                    message: "ERROR",
                    data: ((err as Error) && (err as Error).message) || String(err),
                  });
                } catch (e) {
                  console.error("Failed to send error response:", e);
                }
              }
              break;

            case "save-db":
            case "update-db":
              console.log(`${commandOrAction} command`, object);
              try {
                const token = object.token || (object.data && object.data.token);
                if (!token) throw new Error("Missing token");

                const decoded = jwt.verify(token, this.getEffectiveSecret()) as any;
                if (!decoded) throw new Error("Invalid token");

                const databaseName = object.data?.databaseName;
                const code = object.data?.code ?? object.data?.content;

                if (!databaseName || typeof databaseName !== 'string') {
                  throw new Error("Missing or invalid databaseName");
                }

                if (!/^[a-zA-Z0-9_-]+$/.test(databaseName)) {
                  throw new Error("Invalid database name. Use only alphanumeric characters, hyphens, and underscores.");
                }

                if (typeof code !== 'string') {
                  throw new Error("Missing or invalid code");
                }

                if (!this.storage) {
                  throw new Error("Storage not available");
                }

                const filePath = `${databaseName}.ts`;
                let result: any;

                if (commandOrAction === "update-db") {
                  result = await this.storage.updateFile(filePath, code);
                } else {
                  const existing = await this.storage.getFile(filePath);
                  result = existing.success
                    ? await this.storage.updateFile(filePath, code)
                    : await this.storage.addFile(filePath, code);
                }

                if (!result.success) {
                  throw new Error(result.message);
                }

                sendWithBackpressure({
                  id: object.id,
                  action: commandOrAction,
                  command: commandOrAction,
                  message: "SUCCESS",
                  data: {
                    success: true,
                    databaseName,
                    path: result.path,
                    message: `Database '${databaseName}' saved successfully`
                  },
                });
              } catch (err) {
                console.error(`${commandOrAction} ERROR:`, err);
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: commandOrAction,
                    command: commandOrAction,
                    message: "ERROR",
                    data: ((err as Error) && (err as Error).message) || String(err),
                  });
                } catch (e) {
                  console.error("Failed to send error response:", e);
                }
              }
              break;

            case "get-info":
              console.log("get-info command", object);
              try {
                const token = object.token || (object.data && object.data.token);
                if (!token) throw new Error("Missing token");

                const decoded = jwt.verify(token, this.getEffectiveSecret()) as any;
                if (!decoded) throw new Error("Invalid token");

                const files = this.storage ? await this.storage.listFiles() : [];
                const databaseCount = files.filter((file: string) => file.endsWith('.ts')).length;
                const workspacePackagePath = path.join(getHomeDir(), '.scriptdb', 'package.json');
                const workspaceNodeModulesPath = path.join(getHomeDir(), '.scriptdb', 'node_modules');
                let workspaceDependencies: Array<{
                  name: string;
                  version: string;
                  exports: string[];
                  hasDefaultExport: boolean;
                }> = [];

                if (fs.existsSync(workspacePackagePath)) {
                  try {
                    const workspacePackage = JSON.parse(fs.readFileSync(workspacePackagePath, 'utf8'));
                    const dependencyEntries = Object.entries(workspacePackage?.dependencies || {}) as Array<[string, string]>;

                    workspaceDependencies = await Promise.all(
                      dependencyEntries.map(async ([name, version]) => {
                        try {
                          const modulePath = path.join(workspaceNodeModulesPath, name);
                          const actualModule = await import(modulePath);
                          const exportNames = Object.keys(actualModule).filter((exportName) => exportName !== 'default');

                          return {
                            name,
                            version,
                            exports: exportNames,
                            hasDefaultExport: Object.prototype.hasOwnProperty.call(actualModule, 'default') || exportNames.length === 0,
                          };
                        } catch (dependencyError) {
                          console.warn(`Failed to inspect workspace dependency ${name}:`, dependencyError);
                          return {
                            name,
                            version,
                            exports: [],
                            hasDefaultExport: true,
                          };
                        }
                      })
                    );
                  } catch (workspaceError) {
                    console.warn('Failed to read ScriptDB workspace package.json:', workspaceError);
                  }
                }

                sendWithBackpressure({
                  id: object.id,
                  action: commandOrAction,
                  command: commandOrAction,
                  message: "SUCCESS",
                  data: {
                    success: true,
                    server: {
                      host: this.host,
                      port: this.port,
                      secure: this.secure,
                      authRequired: this.secure,
                    },
                    user: {
                      username: decoded.username || decoded.role || 'anonymous',
                    },
                    databases: {
                      count: databaseCount,
                    },
                    workspace: {
                      packageJsonPath: workspacePackagePath,
                      dependencies: workspaceDependencies,
                    },
                    metrics: {
                      activeConnections: this.metrics.activeConnections,
                      bcryptPending: this.metrics.bcryptPending(),
                      vmPending: this.metrics.vmPending(),
                      validatorPending: this.metrics.validatorPending(),
                      vmWorkers: this.metrics.vmWorkers(),
                      validatorWorkers: this.metrics.validatorWorkers(),
                    },
                  },
                });
              } catch (err) {
                console.error("get-info ERROR:", err);
                try {
                  sendWithBackpressure({
                    id: object.id,
                    action: commandOrAction,
                    command: commandOrAction,
                    message: "ERROR",
                    data: ((err as Error) && (err as Error).message) || String(err),
                  });
                } catch (e) {
                  console.error("Failed to send error response:", e);
                }
              }
              break;
              
            default:
              console.log('Unknown command:', commandOrAction, 'object:', object);
              socket.write(
                JSON.stringify({
                  command: "error",
                  message: "UNKNOWN_COMMAND",
                }) + "\n"
              );
              socket.end();
              return;
          }
        }
      });
      
      socket.on("end", () => {
        console.log("Client disconnected");
      });
    };

    // enforce TLS in production if required
    if (this.requireTlsInProduction && process.env.NODE_ENV === "production") {
      if (!(this.tlsOptions && (this.tlsOptions.key || this.tlsOptions.cert))) {
        throw new Error(
          "TLS is required in production but tlsOptions are not configured"
        );
      }
    }

    // create actual server (TLS if configured)
    let serverImpl: net.Server | tls.Server;
    if (this.tlsOptions && (this.tlsOptions.key || this.tlsOptions.cert)) {
      const tlsOpts = Object.assign({}, this.tlsOptions);
      // allow paths to key/cert
      try {
        if (typeof tlsOpts.key === "string" && fs.existsSync(tlsOpts.key))
          tlsOpts.key = fs.readFileSync(tlsOpts.key);
        if (typeof tlsOpts.cert === "string" && fs.existsSync(tlsOpts.cert))
          tlsOpts.cert = fs.readFileSync(tlsOpts.cert);
      } catch (e) {}
      serverImpl = tls.createServer(tlsOpts, createListener);
    } else {
      serverImpl = net.createServer(createListener);
    }

    this.server = serverImpl;

    this.server.listen(this.port, this.host, () => {
      // If a user is configured with username/password, include credentials in the URI for convenience.
      let cred = "";
      try {
        if (this.users && Array.isArray(this.users) && this.users.length > 0) {
          const u: User = this.users[0] || { username: "" };
          const uname = u.username || null;
          // Mask password with asterisks for security
          if (uname && typeof u.password === "string" && u.password) {
            cred =
              encodeURIComponent(String(uname)) +
              ":" +
              "*****" +
              "@";
          } else if (uname) {
            cred = encodeURIComponent(String(uname)) + "@";
          }
        }
      } catch (e) {
        /* ignore and show no creds */
      }
      console.log(
        `Server listening on scriptdb://${cred}${this.host}:${this.port}`
      );
      // start autoscale timer
      try {
        if (!this._autoscaleTimer && this._autoscaleIntervalMs > 0) {
          this._autoscaleTimer = setInterval(() => {
            try {
              this._autoscalePools();
            } catch (e) {}
          }, this._autoscaleIntervalMs);
        }
      } catch (e) {}
    });
    
    this.server.on("close", () => {
      try {
        if (this._autoscaleTimer) {
          clearInterval(this._autoscaleTimer);
          this._autoscaleTimer = null;
        }
      } catch (e) {}
    });
  }
}

export default Protocal;