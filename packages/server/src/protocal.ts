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
import { loadFileConfig, type FileConfig, type FileConfigUser } from "./utils/fileConfig";
import {
  logConfiguredUsers,
  resolveConnectionTimeoutMs,
  resolveHost,
  resolvePayloadSchema,
  resolvePort,
  resolveSecure,
  resolveUsers
} from "./utils/protocalConfig";
import {
  createDatabaseCommand,
  getDatabaseCommand,
  getInfoCommand,
  listDatabasesCommand,
  removeDatabaseCommand,
  renameDatabaseCommand,
  saveDatabaseCommand
} from "./utils/databaseInfoCommands";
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
type User = FileConfigUser;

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

type SocketCommandSender = (obj: any) => void;
type CriticalSocketCommandSender = (obj: any) => Promise<void>;
type ValidatorWorkerAction = "validate" | "sanitize";
type SocketSenders = {
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
};
type SocketReceiveState = {
  recvBuf: string;
  messagesReceived: number;
};
type SocketDataHandlers = SocketSenders & {
  socket: net.Socket | tls.TLSSocket;
  receiveState: SocketReceiveState;
};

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

const fileConfig: FileConfig = loadFileConfig();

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
    this.host = resolveHost(options.host, fileConfig);
    this.port = resolvePort(options.port, fileConfig);
    this.secure = resolveSecure(options.secure, fileConfig);
    this.users = resolveUsers(options.users, fileConfig);
    logConfiguredUsers(this.users);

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
    this.CONNECTION_TIMEOUT_MS = resolveConnectionTimeoutMs(options.connectionTimeoutMs, fileConfig);
    this.tlsOptions = options.tlsOptions || fileConfig.tlsOptions || null;
    this.requireTlsInProduction =
      options.requireTlsInProduction !== undefined
        ? options.requireTlsInProduction
        : true;

    // optional payload schema (simple white-listing). If provided, it should be an object
    // mapping allowed top-level fields to expected types: { command: 'string', args: 'object' }
    this.payloadSchema = resolvePayloadSchema(options.payloadSchema, fileConfig);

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

  private doBcryptCompare(password: string, hash: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (!this._bcryptWorkers || this._bcryptWorkers.length === 0)
        return resolve(false);

      const id = Math.random().toString(36).slice(2);
      const wIndex = this._bcryptNext++ % this._bcryptWorkers.length;
      const start = Date.now();
      const timer = setTimeout(() => {
        const pendingRequest = this._bcryptPending.get(id);
        if (pendingRequest) {
          this._bcryptPending.delete(id);
          pendingRequest.reject(new Error("bcrypt worker timeout"));
        }
        try {
          this._bcryptWorkers[wIndex].terminate();
        } catch (e) {}
        const replacementWorker = new Worker(
          path.join(__dirname, "workers", "bcrypt-worker.js")
        );
        this._bcryptWorkers[wIndex] = replacementWorker;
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
  }

  private async verifyUserPassword(user: User, password: string): Promise<boolean> {
    let matches = false;

    if (!user.password) {
      return false;
    }

    if (user.hash === true) {
      console.log("Using password hashing with algorithm:", user.algorithm || "bcrypt");
      const algorithm = user.algorithm || "bcrypt";

      if (algorithm === "bcrypt") {
        try {
          matches = await this.doBcryptCompare(password, user.password);
        } catch (e) {
          matches = false;
        }
      } else if (algorithm === "sha256" || algorithm === "sha512") {
        const hashedPassword = crypto
          .createHash(algorithm)
          .update(password)
          .digest("hex");
        matches = user.password === hashedPassword;
      }
    } else {
      console.log("Using plain password authentication");
      matches = user.password === password;
    }

    return matches;
  }

  private async handleLoginCommand(params: {
    object: any;
    socket: net.Socket | tls.TLSSocket;
    sendWithBackpressure: SocketCommandSender;
    sendCritical: CriticalSocketCommandSender;
  }): Promise<boolean> {
    const { object, socket, sendWithBackpressure, sendCritical } = params;
    const username = object.data?.username || "";
    const password = object.data?.password || "";

    console.log("Login attempt:", {
      username,
      hasPassword: !!password,
      objectId: object.id,
      secure: this.secure,
    });

    if (!this.secure) {
      console.log("Secure mode disabled - allowing anonymous access");
      const secretToUse = this.getEffectiveSecret();
      const token = jwt.sign(
        { username: username || "", role: "anonymous" },
        secretToUse,
        { expiresIn: "24h" }
      );

      try {
        sendWithBackpressure({
          id: object.id,
          action: "login",
          command: "login",
          message: "AUTH OK",
          data: { token },
        });
        console.log("Anonymous AUTH OK sent (secure=false)");
      } catch (e) {
        console.error("Error sending AUTH OK:", e);
      }
      return false;
    }

    if (!username || !password) {
      console.log("Secure mode enabled - credentials required but not provided");
      try {
        await sendCritical({
          id: object.id,
          action: "login",
          command: "login",
          message: "AUTH FAIL",
          data: "Username and password are required in secure mode",
        });
        console.log("AUTH FAIL message sent and flushed, now closing socket...");
        socket.end();
        console.log("Socket closed after AUTH FAIL");
      } catch (e) {
        console.error("Error sending AUTH FAIL:", e);
        socket.end();
      }
      return true;
    }

    const remoteIP =
      (socket as any).remoteAddress || (socket as any).remoteAddress || "unknown";

    try {
      const ipLimiter = this.ipLimiterGroup.key(remoteIP);
      await ipLimiter.schedule(() => Promise.resolve());
    } catch (e) {
      this.audit("limiter.schedule.error", {
        ip: remoteIP,
        err: ((e as Error) && (e as Error).message) || String(e),
      });
    }

    if (this.ENABLE_IP_LOCKOUT) {
      const nowTs = Date.now();
      const ipRec = this.ipAttemptCache.get(remoteIP) || {
        attempts: 0,
        lockedUntil: 0,
        expiresAt: nowTs + this._attemptCacheTTL,
      };
      ipRec.attempts = (ipRec.attempts || 0) + 1;
      ipRec.expiresAt = nowTs + this._attemptCacheTTL;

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
        return false;
      }
    }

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
      return false;
    }

    const user = this.users.find((entry) => entry.username === username);
    if (!user) {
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
      return false;
    }

    console.log("User found:", {
      username: user.username,
      hasPassword: !!user.password,
      hash: user.hash,
      algorithm: user.algorithm,
    });

    const matches = await this.verifyUserPassword(user, password);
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
      return false;
    }

    this.loginAttemptCache.delete(username);

    try {
      const token = jwt.sign(
        { username: user.username },
        this.getEffectiveSecret(),
        { expiresIn: "1d" }
      );
      sendWithBackpressure({
        id: object.id,
        action: "login",
        command: "login",
        message: "AUTH OK",
        data: { token },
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
      } catch (sendError) {}
    }

    return false;
  }

  private dispatchValidatorWorker(
    action: ValidatorWorkerAction,
    payload: any,
    options: Record<string, unknown>
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      try {
        if (!this._validatorWorkers || this._validatorWorkers.length === 0) {
          return resolve(null);
        }
        if (Date.now() < (this._validatorTrippedUntil || 0)) {
          return resolve(null);
        }

        const wIndex = this._validatorNext++ % this._validatorWorkers.length;
        const worker = this._validatorWorkers[wIndex];
        const id = Math.random().toString(36).slice(2);
        const timer = setTimeout(() => {
          const pendingRequest = this._validatorPending.get(id);
          if (pendingRequest) {
            this._validatorPending.delete(id);
            pendingRequest.reject(new Error("validator worker timeout"));
          }
          try {
            worker.terminate();
          } catch (e) {}
          this._validatorFailures.push(Date.now());
          const recent = this._validatorFailures.filter(
            (timestamp) => timestamp > Date.now() - this._validatorFailureWindowMs
          );
          if (recent.length >= this._validatorFailureThreshold) {
            this._validatorTrippedUntil = Date.now() + this._validatorCircuitCooldownMs;
          }
        }, this._validatorTimeoutMs || 3000);

        this._validatorPending.set(id, {
          resolve,
          reject,
          timer,
          start: Date.now(),
        });

        worker.postMessage({
          id,
          action,
          payload,
          options,
        });
      } catch (e) {
        return resolve(null);
      }
    });
  }

  private localValidateScriptPayload(payload: any) {
    const out: any = {};
    let nodes = 0;

    const checkDepth = (value: any, depth: number): boolean => {
      if (depth > this._payloadMaxDepth) return false;
      if (nodes++ > this._payloadMaxNodes) return false;
      if (value && typeof value === "object") {
        for (const key of Object.keys(value)) {
          const expected = (this.payloadSchema || {})[key];
          if (!expected) continue;

          const currentValue = value[key];
          if (expected === "string" && typeof currentValue === "string") {
            out[key] = currentValue;
          } else if (
            expected === "number" &&
            typeof currentValue === "number"
          ) {
            out[key] = currentValue;
          } else if (
            expected === "object" &&
            currentValue &&
            typeof currentValue === "object" &&
            depth + 1 <= this._payloadMaxDepth
          ) {
            out[key] = {};
            for (const nestedKey of Object.keys(currentValue)) {
              if ((this.payloadSchema || {})[nestedKey]) {
                out[key][nestedKey] = currentValue[nestedKey];
              }
            }
          }
        }
        return true;
      }

      return false;
    };

    if (!checkDepth(payload, 0)) {
      return {};
    }

    return out;
  }

  private async validateScriptPayload(payload: any) {
    const fallback = () => this.localValidateScriptPayload(payload);

    try {
      if (this._validatorWorkers && this._validatorWorkers.length > 0) {
        const result = await Promise.race([
          this.dispatchValidatorWorker("validate", payload, {
            schema: this.payloadSchema,
            maxDepth: this._payloadMaxDepth,
            maxNodes: this._payloadMaxNodes,
          }).catch(() => null),
          new Promise((resolve) => setTimeout(() => resolve(null), 1500)),
        ]);

        if (result && typeof result === "object") {
          return result;
        }
      }
    } catch (e) {}

    return fallback();
  }

  private runVmWorker(payload: any): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this._vmWorkers || this._vmWorkers.length === 0) {
        return resolve(null);
      }

      const wIndex = this._vmNext++ % this._vmWorkers.length;
      const worker = this._vmWorkers[wIndex];
      const id = Math.random().toString(36).slice(2);
      const timer = setTimeout(() => {
        const pendingRequest = this._vmPending.get(id);
        if (pendingRequest) {
          this._vmPending.delete(id);
          pendingRequest.reject(new Error("vm worker timeout"));
        }
        try {
          worker.terminate();
        } catch (e) {}
        const replacementWorker = new Worker(path.join(__dirname, "vm-worker.js"));
        replacementWorker.on("message", (message) => {
          const pending = this._vmPending.get(message.id);
          if (pending) {
            clearTimeout(pending.timer);
            this._vmPending.delete(message.id);
            if (message.error) pending.reject(new Error(message.error));
            else pending.resolve(message.res);
          }
        });
        this._vmWorkers[wIndex] = replacementWorker;
      }, this.vmWorkerTimeoutMs);

      this._vmPending.set(id, {
        resolve,
        reject,
        timer,
        start: Date.now(),
      });

      try {
        worker.postMessage({ id, action: "run", payload });
      } catch (e) {
        clearTimeout(timer);
        this._vmPending.delete(id);
        return resolve(null);
      }
    });
  }

  private localSanitizeScriptResult(result: any, databaseName?: string) {
    const allowedKeys = [
      "result",
      "value",
      "items",
      "length",
      "status",
      "message",
      "namespace",
      "logs",
      "type",
      "args",
      "name",
      "id",
      "data",
      "properties",
      "fields",
      "records",
      "rows",
      "columns",
      databaseName,
    ];
    let nodes = 0;

    const rec = (
      input: any,
      depth = 0,
      isTopLevel = false,
      pathParts: string[] = []
    ): any => {
      if (nodes++ > this._sanitizeMaxNodes) return "[REDACTED_NODES]";
      if (depth > this._sanitizeMaxDepth) return "[REDACTED_DEPTH]";
      if (input === null || input === undefined) return input;

      if (typeof input === "string") {
        if (input.length > this._sanitizeMaxString) {
          return input.slice(0, this._sanitizeMaxString) + "...[TRUNC]";
        }
        return input;
      }

      if (typeof input === "number" || typeof input === "boolean") {
        return input;
      }

      if (typeof input === "function") {
        if (pathParts.includes("namespace")) {
          return `[Function: ${input.name || "anonymous"}]`;
        }
        return "[REDACTED]";
      }

      if (Array.isArray(input)) {
        return input.map((value) => rec(value, depth + 1, false, pathParts));
      }

      if (typeof input === "object") {
        const objectOutput: any = {};
        const isInsideNamespace = pathParts.includes("namespace");
        const isInsideLogs = pathParts.includes("logs");

        for (const key of Object.keys(input)) {
          if (
            isTopLevel ||
            allowedKeys.includes(key) ||
            isInsideNamespace ||
            isInsideLogs
          ) {
            objectOutput[key] = rec(input[key], depth + 1, false, [
              ...pathParts,
              key,
            ]);
          } else {
            objectOutput[key] = "[REDACTED]";
          }
        }

        return objectOutput;
      }

      return "[REDACTED]";
    };

    return rec(result, 0, true, []);
  }

  private async sanitizeScriptResult(result: any, databaseName?: string) {
    if (this._validatorWorkers && this._validatorWorkers.length > 0) {
      try {
        const workerResult = await Promise.race([
          this.dispatchValidatorWorker("sanitize", result, {
            allowedKeys: ["result", "value", "items", "length", "status", "message"],
            maxNodes: this._sanitizeMaxNodes,
            maxDepth: this._sanitizeMaxDepth,
            maxString: this._sanitizeMaxString,
          }).catch(() => null),
          new Promise((resolve) => setTimeout(() => resolve(null), 1500)),
        ]);

        if (workerResult && typeof workerResult === "object") {
          return workerResult;
        }
      } catch (e) {}
    }

    return this.localSanitizeScriptResult(result, databaseName);
  }

  private verifyScriptCommandAccess(object: any) {
    const token = object.token || (object.data && object.data.token);
    if (!token) throw new Error("Missing token");

    if (typeof token === "string" && Buffer.byteLength(token, "utf8") > 4096) {
      throw new Error("Token too large");
    }

    const decodedUnverified = jwt.decode(token) as any;
    if (!decodedUnverified) throw new Error("Invalid token payload");

    const username =
      decodedUnverified.username ||
      (decodedUnverified.role === "anonymous" ? "" : null);
    if (username === null) throw new Error("Invalid token payload");

    const userRecord = this.users.find((user) => user.username === username);
    if (!userRecord && !(username === "" && !this.secure)) {
      throw new Error("Unknown user");
    }

    const cacheKey = `${token}:${this.serverSecret}`;
    const cached = this._tokenVerifyCache.get(cacheKey);
    if (cached) {
      return;
    }

    try {
      const decoded = jwt.verify(token, this.getEffectiveSecret());
      this._tokenVerifyCache.set(cacheKey, decoded);
    } catch (error) {
      this.audit("jwt.verify.failed", {
        user: username,
      });
      throw new Error("Invalid token after verify");
    }
  }

  private getErrorMessage(error: unknown) {
    return ((error as Error) && (error as Error).message) || String(error);
  }

  private sendCommandEnvelope(params: {
    sendWithBackpressure: SocketCommandSender;
    objectId: any;
    command: string;
    message: string;
    data: any;
  }) {
    params.sendWithBackpressure({
      id: params.objectId,
      action: params.command,
      command: params.command,
      message: params.message,
      data: params.data,
    });
  }

  private async executeCommandWithResponse<T>(params: {
    object: any;
    command: string;
    sendWithBackpressure: SocketCommandSender;
    execute: () => Promise<T>;
    onSuccess?: (data: T) => void;
    errorLogPrefix?: string;
  }) {
    try {
      const data = await params.execute();
      params.onSuccess?.(data);
      this.sendCommandEnvelope({
        sendWithBackpressure: params.sendWithBackpressure,
        objectId: params.object.id,
        command: params.command,
        message: "SUCCESS",
        data,
      });
    } catch (error) {
      if (params.errorLogPrefix) {
        console.error(params.errorLogPrefix, error);
      }
      try {
        this.sendCommandEnvelope({
          sendWithBackpressure: params.sendWithBackpressure,
          objectId: params.object.id,
          command: params.command,
          message: "ERROR",
          data: this.getErrorMessage(error),
        });
      } catch (sendError) {
        if (params.errorLogPrefix) {
          console.error("Failed to send error response:", sendError);
        }
      }
    }
  }

  private createSocketSenders(socket: net.Socket | tls.TLSSocket): SocketSenders {
    const sendWithBackpressure: SocketCommandSender = (obj: any) => {
      try {
        const serialized = JSON.stringify(obj) + "\n";
        console.log(
          "sendWithBackpressure: sending message to socket:",
          socket.remoteAddress,
          socket.remotePort,
          ":",
          serialized.trim()
        );
        const ok = socket.write(serialized);
        console.log("sendWithBackpressure: write returned:", ok);
        if (!ok) {
          socket.pause();
          socket.once("drain", () => socket.resume());
        }
      } catch (error) {
        console.error("sendWithBackpressure error:", error);
      }
    };

    const sendCritical: CriticalSocketCommandSender = (obj: any) => {
      return new Promise((resolve, reject) => {
        try {
          const serialized = JSON.stringify(obj) + "\n";
          console.log("sendCritical writing:", serialized.trim());
          socket.write(serialized, (error) => {
            if (error) {
              console.error("sendCritical write error:", error);
              return reject(error);
            }
            console.log("sendCritical write callback called, waiting 50ms...");
            setTimeout(() => {
              console.log("sendCritical resolved after 50ms");
              resolve();
            }, 50);
          });
        } catch (error) {
          console.error("sendCritical exception:", error);
          reject(error);
        }
      });
    };

    return {
      sendWithBackpressure,
      sendCritical,
    };
  }

  private sendSocketError(sendWithBackpressure: SocketCommandSender, message: string) {
    try {
      sendWithBackpressure({ command: "error", message });
    } catch (e) {}
  }

  private tryParseSocketMessage(line: string, sendWithBackpressure: SocketCommandSender) {
    try {
      return JSON.parse(line);
    } catch (error) {
      console.error(
        "Invalid JSON from client:",
        (error && (error as Error).message) ? (error as Error).message : error
      );
      this.sendSocketError(sendWithBackpressure, "INVALID_JSON");
      return null;
    }
  }

  private sendUnknownCommandAndClose(
    socket: net.Socket | tls.TLSSocket,
    commandOrAction: string,
    object: any
  ) {
    console.log("Unknown command:", commandOrAction, "object:", object);
    socket.write(
      JSON.stringify({
        command: "error",
        message: "UNKNOWN_COMMAND",
      }) + "\n"
    );
    socket.end();
  }

  private async dispatchSocketCommand(params: {
    object: any;
    socket: net.Socket | tls.TLSSocket;
    sendWithBackpressure: SocketCommandSender;
    sendCritical: CriticalSocketCommandSender;
  }): Promise<boolean> {
    const { object, socket, sendWithBackpressure, sendCritical } = params;
    const commandOrAction = object.command || object.action;

    switch (commandOrAction) {
      case "login":
        if (
          await this.handleLoginCommand({
            object,
            socket,
            sendWithBackpressure,
            sendCritical,
          })
        ) {
          return true;
        }
        return false;

      case "script-code":
        if (
          await this.handleScriptCodeCommand({
            object,
            sendWithBackpressure,
            sendCritical,
          })
        ) {
          return true;
        }
        return false;

      case "create-db":
        console.log("create-db command", object);
        await this.executeCommandWithResponse({
          object,
          command: commandOrAction,
          sendWithBackpressure,
          execute: () =>
            createDatabaseCommand({
              object,
              secret: this.getEffectiveSecret(),
              storage: this.storage,
            }),
        });
        return false;

      case "list-dbs":
        console.log("list-dbs command", object);
        await this.executeCommandWithResponse({
          object,
          command: commandOrAction,
          sendWithBackpressure,
          execute: () =>
            listDatabasesCommand({
              object,
              secret: this.getEffectiveSecret(),
              storage: this.storage,
            }),
          onSuccess: (data) => {
            console.log("list-dbs: sending response with", data.count, "databases");
          },
          errorLogPrefix: "list-dbs ERROR:",
        });
        return false;

      case "remove-db":
        console.log("remove-db command", object);
        await this.executeCommandWithResponse({
          object,
          command: commandOrAction,
          sendWithBackpressure,
          execute: () =>
            removeDatabaseCommand({
              object,
              secret: this.getEffectiveSecret(),
              storage: this.storage,
            }),
          errorLogPrefix: "remove-db ERROR:",
        });
        return false;

      case "rename-db":
        console.log("rename-db command", object);
        await this.executeCommandWithResponse({
          object,
          command: commandOrAction,
          sendWithBackpressure,
          execute: () =>
            renameDatabaseCommand({
              object,
              secret: this.getEffectiveSecret(),
              storage: this.storage,
            }),
          errorLogPrefix: "rename-db ERROR:",
        });
        return false;

      case "get-db":
        console.log("get-db command", object);
        await this.executeCommandWithResponse({
          object,
          command: commandOrAction,
          sendWithBackpressure,
          execute: () =>
            getDatabaseCommand({
              object,
              secret: this.getEffectiveSecret(),
              storage: this.storage,
            }),
          errorLogPrefix: "get-db ERROR:",
        });
        return false;

      case "save-db":
      case "update-db":
        console.log(`${commandOrAction} command`, object);
        await this.executeCommandWithResponse({
          object,
          command: commandOrAction,
          sendWithBackpressure,
          execute: () =>
            saveDatabaseCommand({
              object,
              secret: this.getEffectiveSecret(),
              storage: this.storage,
              updateOnly: commandOrAction === "update-db",
            }),
          errorLogPrefix: `${commandOrAction} ERROR:`,
        });
        return false;

      case "get-info":
        console.log("get-info command", object);
        await this.executeCommandWithResponse({
          object,
          command: commandOrAction,
          sendWithBackpressure,
          execute: () =>
            getInfoCommand({
              object,
              secret: this.getEffectiveSecret(),
              storage: this.storage,
              host: this.host,
              port: this.port,
              secure: this.secure,
              metrics: this.metrics,
            }),
          errorLogPrefix: "get-info ERROR:",
        });
        return false;

      default:
        this.sendUnknownCommandAndClose(socket, commandOrAction, object);
        return true;
    }
  }

  private async handleSocketDataChunk(params: {
    data: Buffer;
    socket: net.Socket | tls.TLSSocket;
    receiveState: SocketReceiveState;
    sendWithBackpressure: SocketCommandSender;
    sendCritical: CriticalSocketCommandSender;
  }): Promise<boolean> {
    const { data, socket, receiveState, sendWithBackpressure, sendCritical } = params;

    if (data.length > this.MAX_MESSAGE_BYTES) {
      this.sendSocketError(sendWithBackpressure, "MSG_TOO_LARGE");
      socket.end();
      return true;
    }

    receiveState.recvBuf += data.toString();

    let idx;
    while ((idx = receiveState.recvBuf.indexOf("\n")) !== -1) {
      if (++receiveState.messagesReceived > this.MAX_MESSAGES_PER_CONNECTION) {
        this.sendSocketError(sendWithBackpressure, "TOO_MANY_MESSAGES");
        socket.end();
        return true;
      }

      const line = receiveState.recvBuf.slice(0, idx).trim();
      receiveState.recvBuf = receiveState.recvBuf.slice(idx + 1);
      if (!line) {
        continue;
      }

      const object = this.tryParseSocketMessage(line, sendWithBackpressure);
      if (!object) {
        continue;
      }

      if (
        await this.dispatchSocketCommand({
          object,
          socket,
          sendWithBackpressure,
          sendCritical,
        })
      ) {
        return true;
      }
    }

    return false;
  }

  private acceptSocketConnection(socket: net.Socket | tls.TLSSocket) {
    if (this.metrics.activeConnections >= this.maxConnections) {
      try {
        socket.end();
      } catch (e) {}
      return false;
    }

    this.metrics.activeConnections++;
    console.log("Client connected");
    return true;
  }

  private handleSocketClose(hadError: boolean) {
    console.log("Socket closed", hadError ? "(due to error)" : "");
    this.metrics.activeConnections = Math.max(
      0,
      this.metrics.activeConnections - 1
    );
  }

  private attachSocketLifecycleHandlers(socket: net.Socket | tls.TLSSocket) {
    socket.on("error", (error) => {
      console.error(
        "Socket error:",
        (error && (error as Error).message) ? (error as Error).message : error
      );
    });

    socket.on("close", (hadError: boolean) => {
      this.handleSocketClose(hadError);
    });

    socket.on("end", () => {
      console.log("Client disconnected");
    });
  }

  private attachSocketDataHandlers(params: SocketDataHandlers) {
    const { socket, receiveState, sendWithBackpressure, sendCritical } = params;

    socket.setTimeout(this.CONNECTION_TIMEOUT_MS);

    socket.on("timeout", () => {
      this.sendSocketError(sendWithBackpressure, "TIMEOUT");
      socket.end();
    });

    socket.on("data", async (data: Buffer) => {
      if (
        await this.handleSocketDataChunk({
          data,
          socket,
          receiveState,
          sendWithBackpressure,
          sendCritical,
        })
      ) {
        return;
      }
    });
  }

  private async handleSocketConnection(socket: net.Socket | tls.TLSSocket) {
    if (!this.acceptSocketConnection(socket)) {
      return;
    }

    this.attachSocketLifecycleHandlers(socket);

    const receiveState: SocketReceiveState = {
      recvBuf: "",
      messagesReceived: 0,
    };
    const senders = this.createSocketSenders(socket);

    this.attachSocketDataHandlers({
      socket,
      receiveState,
      ...senders,
    });
  }

  private async handleScriptCodeCommand(params: {
    object: any;
    sendWithBackpressure: SocketCommandSender;
    sendCritical: CriticalSocketCommandSender;
  }): Promise<boolean> {
    const { object, sendWithBackpressure, sendCritical } = params;

    console.log("script-code command", object);

    try {
      this.verifyScriptCommandAccess(object);

      console.log("script-code: token verified, checking VM...");

      if (!this.vm || typeof this.vm.run !== "function") {
        console.error("script-code: VM not available");
        sendWithBackpressure({
          command: "script-code",
          message: "ERROR",
          data: "VM_NOT_AVAILABLE",
        });
        return false;
      }

      console.log("script-code: VM available, preparing data...");

      const data =
        object.data && typeof object.data === "object"
          ? object.data
          : {};

      const allowed = await this.validateScriptPayload(data);

      console.log("script-code: validation complete, allowed keys:", Object.keys(allowed));

      if (Object.keys(allowed).length === 0) {
        console.error("script-code: empty payload after validation");
        try {
          sendWithBackpressure({
            id: object.id,
            command: "script-code",
            message: "ERROR",
            data: "INVALID_PAYLOAD",
          });
        } catch (e) {}
        return false;
      }

      const code = allowed.code;
      const databaseName = allowed.databaseName;

      if (!code || typeof code !== "string") {
        console.error("script-code: invalid code type");
        try {
          sendWithBackpressure({
            id: object.id,
            command: "script-code",
            message: "ERROR",
            data: "Missing or invalid code",
          });
        } catch (e) {}
        return false;
      }

      console.log("script-code: running code for database:", databaseName);

      const runPromise =
        this._vmWorkers && this._vmWorkers.length > 0
          ? this.runVmWorker(code)
          : Promise.resolve(this.vm.run(code, databaseName));

      console.log("script-code: calling VM...");

      Promise.resolve(runPromise)
        .then(async (result) => {
          console.log("script-code: VM returned result:", typeof result);
          try {
            const output = await this.sanitizeScriptResult(result, databaseName);
            console.log("script-code: sanitized result:", typeof output, output);
            try {
              console.log("script-code: sending OK response with id:", object.id);
              sendWithBackpressure({
                id: object.id,
                command: "script-code",
                message: "OK",
                data: output,
              });
            } catch (e) {
              console.error("script-code: failed to send OK response:", e);
            }
          } catch (e) {
            console.error("script-code: error during sanitize:", e);
            try {
              sendWithBackpressure({
                id: object.id,
                command: "script-code",
                message: "ERROR",
                data: ((e as Error) && (e as Error).message) || String(e),
              });
            } catch (sendError) {}
          }
        })
        .catch((err) => {
          console.error("script-code: VM error:", err);
          try {
            sendWithBackpressure({
              id: object.id,
              command: "script-code",
              message: "ERROR",
              data: ((err as Error) && (err as Error).message) || String(err),
            });
          } catch (e) {
            console.error("script-code: failed to send ERROR response:", e);
          }
        });
    } catch (err) {
      try {
        await sendCritical({
          command: "script-code",
          message: "AUTH FAIL",
          data: ((err as Error) && (err as Error).message) || null,
        });
        console.log("Token verification AUTH FAIL sent and flushed - client will close");
      } catch (e) {
        console.error("Error sending token AUTH FAIL:", e);
      }
      return true;
    }

    return false;
  }

  start() {
    const createListener = (socket: net.Socket | tls.TLSSocket) => {
      void this.handleSocketConnection(socket);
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