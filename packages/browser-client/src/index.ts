/**
 * Browser-compatible ScriptDB Client
 *
 * This is a WebSocket client that connects to the ScriptDB WebSocket proxy.
 * It provides the same API as @scriptdb/client but uses WebSocket instead of TCP.
 */

type Action = 'script-code' | 'save-db' | 'remove-db' | 'rename-db' | 'login' | 'logout' | 'get-info' | 'list-dbs' | 'create-db' | 'update-db' | 'shell-command' | 'string';

interface DataOptions {
  code?: string | any;
  databaseName?: string | any;
  token?: string | any;
  username?: string | any;
  password?: string | any;
  newName?: string | any;
}

interface PayloadOptions {
  id?: number;
  action?: Action;
  data?: DataOptions;
}

interface Logger {
  debug?: (...args: any[]) => void;
  info?: (...args: any[]) => void;
  warn?: (...args: any[]) => void;
  error?: (...args: any[]) => void;
}

interface ClientOptions {
  secure?: boolean;
  logger?: Logger;
  requestTimeout?: number;
  retries?: number;
  retryDelay?: number;
  maxPending?: number;
  maxQueue?: number;
  maxMessageSize?: number;
  signing?: {
    secret: string;
    algorithm?: string;
  };
  stringify?: (obj: any) => string;
  username?: string;
  password?: string;
  tokenRefresh?: () => Promise<{ token: string; expiresAt?: number }>;
}

interface PendingRequest {
  resolve: (value: any) => void;
  reject: (error: Error) => void;
  timer: number | null;
}

interface QueuedRequest extends PendingRequest {
  payloadBase: PayloadOptions;
  id: number;
}

interface Message {
  id?: number;
  action?: Action;
  command?: string;
  message?: string;
  data?: DataOptions;
  token?: string;
  signature?: string;
  payload?: any;
}

const noopLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
};

/**
 * Simple HMAC-SHA256 implementation for browser
 * Uses Web Crypto API
 */
async function createHmacSignature(
  message: string,
  secret: string,
  algorithm: string = 'SHA-256'
): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(message);

  // Map algorithm names
  const algoMap: Record<string, string> = {
    'sha256': 'SHA-256',
    'sha384': 'SHA-384',
    'sha512': 'SHA-512',
    'SHA-256': 'SHA-256',
    'SHA-384': 'SHA-384',
    'SHA-512': 'SHA-512',
  };
  const cryptoAlgo = algoMap[algorithm] || 'SHA-256';

  const key = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: cryptoAlgo },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, messageData);

  // Convert to hex
  return Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export class BrowserClient {
  // Properties
  private options: ClientOptions;
  private logger: Logger;
  private secure: boolean;
  private requestTimeout: number;
  private retries: number;
  private retryDelay: number;
  private maxMessageSize: number;
  private uri: string = '';
  private protocolName: string = '';
  private username: string | null = null;
  private password: string | null = null;
  private host: string = '';
  private port: number = 0;
  private database: string | null = null;

  private ws: WebSocket | null = null;
  private _nextId: number = 1;
  private _pending: Map<number, PendingRequest> = new Map();
  private _maxPending: number = 100;
  private _maxQueue: number = 1000;
  private _pendingQueue: QueuedRequest[] = [];
  private _connected: boolean = false;
  private _authenticating: boolean = false;
  private token: string | null = null;
  private _currentRetries: number = 0;
  private tokenExpiry: number | null = null;
  private _destroyed: boolean = false;
  private _reconnectTimer: number | null = null;
  private _authPendingId: number | null = null;

  // Signing support
  private signing: { secret: string; algorithm?: string } | null = null;
  private _stringify: (obj: any) => string = JSON.stringify;

  // Ready promise lifecycle
  private ready: Promise<any> = Promise.resolve();
  private _resolveReadyFn: ((value: any) => void) | null = null;
  private _rejectReadyFn: ((err: Error) => void) | null = null;
  private _connecting: Promise<any> | null = null;

  /**
   * Create a new client. Do NOT auto-connect in constructor — call connect()
   * @param uri - Connection URI (e.g., "scriptdb://localhost:1234")
   * @param options - Client options
   * @param options.secure - use secure WebSocket (wss://)
   * @param options.logger - { debug, info, warn, error }
   * @param options.requestTimeout - Request timeout in ms
   * @param options.retries - Reconnection retries
   * @param options.retryDelay - Initial retry delay in ms
   * @param options.maxMessageSize - Max message size in bytes
   * @param options.signing - { secret, algorithm } for HMAC signing
   * @param options.stringify - Custom stringify function
   */
  constructor(uri: string, options: ClientOptions = {}) {
    if (!uri || typeof uri !== "string") throw new Error("uri required");
    this.options = { ...options };

    // Max message size (bytes)
    this.maxMessageSize = Number.isFinite(this.options.maxMessageSize)
      ? this.options.maxMessageSize!
      : 5 * 1024 * 1024; // 5MB

    // Logger with masking support
    const rawLogger = this.options.logger || noopLogger;
    this.logger = {
      debug: (...args) => rawLogger.debug?.(...this._maskArgs(args)),
      info: (...args) => rawLogger.info?.(...this._maskArgs(args)),
      warn: (...args) => rawLogger.warn?.(...this._maskArgs(args)),
      error: (...args) => rawLogger.error?.(...this._maskArgs(args)),
    };

    // Secure setting - warn if disabled
    this.secure = typeof this.options.secure === "boolean" ? this.options.secure : true;
    if (!this.secure) {
      this.logger.warn?.("Warning: connecting in insecure mode (secure=false). This is not recommended.");
    }

    // Timeouts and retries - default to 0 (disabled) like the TCP client
    this.requestTimeout = Number.isFinite(this.options.requestTimeout)
      ? this.options.requestTimeout!
      : 0;
    this.retries = Number.isFinite(this.options.retries)
      ? this.options.retries!
      : 3;
    this.retryDelay = Number.isFinite(this.options.retryDelay)
      ? this.options.retryDelay!
      : 1000;

    // Parse URI - only accept scriptdb:// protocol
    let parsed: URL;
    try {
      parsed = new URL(uri);
    } catch (e) {
      throw new Error("Invalid uri");
    }

    // Validate protocol
    if (parsed.protocol !== "scriptdb:") {
      throw new Error("URI must use scriptdb:// protocol");
    }

    // Validate protocol
    if (parsed.protocol !== "scriptdb:") {
      throw new Error("URI must use scriptdb:// protocol");
    }

    this.uri = uri;
    this.protocolName = parsed.protocol ? parsed.protocol.replace(":", "") : "scriptdb";

    // Credentials: prefer options over URI
    this.username = (typeof this.options.username === "string"
      ? this.options.username
      : decodeURIComponent(parsed.username)) || null;
    this.password = (typeof this.options.password === "string"
      ? this.options.password
      : decodeURIComponent(parsed.password)) || null;

    if (parsed.username && typeof this.options.username !== "string") {
      this.logger.warn?.("Credentials found in URI — consider passing credentials via options instead of embedding in URI");
    }

    // Do not keep credentials in the stored URI representation
    try {
      parsed.username = "";
      parsed.password = "";
      this.uri = parsed.toString();
    } catch (e) {
      this.uri = uri;
    }

    // Parse host/port
    this.host = parsed.hostname || "localhost";
    this.port = parsed.port ? parseInt(parsed.port, 10) : 1234;
    this.database = parsed.pathname && parsed.pathname.length > 1
      ? parsed.pathname.slice(1)
      : null;

    // Queue settings
    this._maxPending = Number.isFinite(this.options.maxPending)
      ? this.options.maxPending!
      : 100;
    this._maxQueue = Number.isFinite(this.options.maxQueue)
      ? this.options.maxQueue!
      : 1000;

    // Signing options
    this.signing = this.options.signing && this.options.signing.secret
      ? this.options.signing
      : null;

    // Custom stringify function
    this._stringify = typeof this.options.stringify === "function"
      ? this.options.stringify
      : JSON.stringify;

    // Create ready promise
    this._createReady();
  }

  /**
   * Mask sensitive fields in objects for logging
   */
  private _mask(obj: any): any {
    try {
      if (!obj || typeof obj !== "object") return obj;
      const copy = Array.isArray(obj) ? [...obj] : { ...obj };
      if (copy.token) copy.token = "****";
      if (copy.password) copy.password = "****";
      if (copy.data?.password) copy.data.password = "****";
      return copy;
    } catch (e) {
      return obj;
    }
  }

  private _maskArgs(args: any[]): any[] {
    return args.map((a) => {
      if (!a || typeof a === "string") return a;
      return this._mask(a);
    });
  }

  private _createReady() {
    this.ready = new Promise((resolve, reject) => {
      this._resolveReadyFn = resolve;
      this._rejectReadyFn = reject;
    });
  }

  private _resolveReady(value: any) {
    if (this._resolveReadyFn) {
      try {
        this._resolveReadyFn(value);
      } catch (e) {}
      this._resolveReadyFn = null;
      this._rejectReadyFn = null;
    }
  }

  private _rejectReady(err: Error) {
    if (this._rejectReadyFn) {
      const rejectFn = this._rejectReadyFn;
      this._resolveReadyFn = null;
      this._rejectReadyFn = null;

      // Use setTimeout to defer rejection (browser equivalent of process.nextTick)
      setTimeout(() => {
        try {
          rejectFn(err);
        } catch (e) {}
      }, 0);
    }
  }

  /**
   * Check if connected
   */
  get connected(): boolean {
    return this._connected;
  }

  /**
   * Connect to server and authenticate. Returns a Promise that resolves when authenticated.
   */
  connect(): Promise<BrowserClient> {
    // Avoid double connect
    if (this._connecting) return this._connecting as Promise<BrowserClient>;

    this._connecting = new Promise<BrowserClient>((resolve, reject) => {
      // WebSocket port is TCP port + 1
      const wsPort = this.port + 1;
      const wsProtocol = this.secure ? 'wss' : 'ws';
      const wsUrl = `${wsProtocol}://${this.host}:${wsPort}`;

      this.logger.info?.('Connecting to', wsUrl);

      try {
        this.ws = new WebSocket(wsUrl);
      } catch (e) {
        const error = e as Error;
        this.logger.error?.("Connection failed", error.message);
        this._rejectReady(error);
        this._createReady();
        this._connecting = null;
        return reject(error);
      }

      this.ws.onopen = () => {
        this.logger.info?.("Connected to server");
        this._connected = true;
        this._currentRetries = 0;
        this._setupListeners();

        this.authenticate()
          .then(() => {
            this._processQueue();
            resolve(this);
          })
          .catch((err) => {
            reject(err);
          });
      };

      this.ws.onerror = (event) => {
        this.logger.error?.("WebSocket error:", event);
        this._handleDisconnect(new Error("WebSocket error"));
      };

      this.ws.onclose = (event) => {
        this.logger.info?.("WebSocket closed", event.code, event.reason);
        this._handleDisconnect(null);
      };
    }).catch((err) => {
      this._connecting = null;
      throw err;
    });

    return this._connecting as Promise<BrowserClient>;
  }

  private _setupListeners() {
    if (!this.ws) return;

    this.ws.onmessage = (event) => {
      // Enforce max message size
      if (typeof event.data === 'string' && event.data.length > this.maxMessageSize) {
        this.logger.error?.("Incoming message exceeds maxMessageSize — ignoring");
        return;
      }

      try {
        const msg = JSON.parse(event.data) as Message;

        // Schema validation (same as TCP client)
        if (!msg || typeof msg !== "object") return;
        const validSchema =
          (typeof msg.id === "undefined" || typeof msg.id === "number") &&
          (typeof msg.action === "string" || typeof msg.action === "undefined") &&
          (typeof msg.command === "string" || typeof msg.command === "undefined") &&
          (typeof msg.message === "string" || typeof msg.message === "undefined") &&
          (typeof msg.data === "object" || typeof msg.data === "undefined" || msg.data === null);

        if (!validSchema) {
          this.logger.warn?.("Message failed schema validation — ignoring");
          return;
        }

        this._handleMessage(msg);
      } catch (error) {
        this.logger.error?.('Failed to parse message:', error);
      }
    };
  }

  private _handleMessage(msg: Message) {
    if (!msg || typeof msg !== "object") return;

    this.logger.debug?.('Received message:', msg);

    // Handle response with id (check this FIRST)
    if (typeof msg.id !== "undefined") {
      const pending = this._pending.get(msg.id);
      if (!pending) {
        this.logger.debug?.("No pending request for id", msg.id);
        return;
      }

      const { resolve, reject, timer } = pending;
      if (timer) clearTimeout(timer);
      this._pending.delete(msg.id);
      this._processQueue();

      // Handle login responses with id
      if (msg.action === "login" || msg.command === "login") {
        if (msg.message === "AUTH OK") {
          this.token = msg.data?.token || null;
          this._resolveReady(null);
          return resolve(msg.data);
        } else {
          this._rejectReady(new Error("Authentication failed"));
          const errorMsg = msg.data || "Authentication failed";
          try {
            this.ws?.close();
          } catch (e) {}
          return reject(new Error(typeof errorMsg === 'string' ? errorMsg : "Authentication failed"));
        }
      }

      // Handle script-code responses
      if ((msg.action === "script-code" || msg.command === "script-code") && msg.message === "OK") {
        return resolve(msg.data);
      }
      if ((msg.action === "script-code" || msg.command === "script-code") && msg.message === "ERROR") {
        return reject(new Error(typeof msg.data === 'string' ? msg.data : "Server returned ERROR"));
      }

      // Handle create-db responses
      if (msg.action === "create-db" && msg.message === "SUCCESS") {
        return resolve(msg.data);
      }
      if (msg.action === "create-db" && msg.message === "ERROR") {
        return reject(new Error(typeof msg.data === 'string' ? msg.data : "Failed to create database"));
      }

      // Default: resolve for OK/SUCCESS, reject for ERROR
      if (msg.message === "OK" || msg.message === "SUCCESS") {
        return resolve(msg.data);
      } else if (msg.message === "ERROR" || msg.message === "AUTH FAIL" || msg.message === "AUTH FAILED") {
        return reject(new Error(typeof msg.data === 'string' ? msg.data : "Request failed"));
      }

      return reject(new Error("Invalid response from server"));
    }

    // Otherwise, unhandled message
    this.logger.debug?.("Unhandled message from server", this._mask(msg));
  }

  /**
   * Build the final message string for sending using current token and signing settings
   */
  private async _buildFinalMessage(payloadBase: PayloadOptions, id: number): Promise<string> {
    const payloadObj: Message = {
      id,
      action: payloadBase.action,
      ...(payloadBase.data !== undefined ? { data: payloadBase.data } : {}),
    };

    // Attach current token at send time
    if (this.token) payloadObj.token = this.token;

    const payloadStr = this._stringify(payloadObj);

    // If signing is configured, create signed envelope
    if (this.signing && this.signing.secret) {
      const sig = await createHmacSignature(
        payloadStr,
        this.signing.secret,
        this.signing.algorithm || 'sha256'
      );
      const envelope = { id, signature: sig, payload: payloadObj };
      return this._stringify(envelope);
    }

    return payloadStr;
  }

  private authenticate(): Promise<any> {
    if (this._authenticating) {
      return Promise.reject(new Error("Already authenticating"));
    }
    this._authenticating = true;

    return new Promise((resolve, reject) => {
      const id = this._nextId++;
      this._authPendingId = id;
      const payload: Message = {
        id,
        action: "login",
        data: { username: this.username, password: this.password },
      };

      // Create timer only when requestTimeout is enabled (>0)
      let timer: number | null = null;
      if (this.requestTimeout > 0) {
        timer = window.setTimeout(() => {
          this._pending.delete(id);
          this._authenticating = false;
          this._authPendingId = null;
          reject(new Error("Auth timeout"));
          this.close();
        }, this.requestTimeout);
      }

      this._pending.set(id, {
        resolve: (data: any) => {
          if (timer) clearTimeout(timer);
          this._authenticating = false;
          this._authPendingId = null;
          if (data?.token) this.token = data.token;
          resolve(data);
        },
        reject: (err: any) => {
          if (timer) clearTimeout(timer);
          this._authenticating = false;
          this._authPendingId = null;
          reject(err);
        },
        timer,
      });

      try {
        this.ws?.send(JSON.stringify(payload));
      } catch (e: any) {
        if (timer) clearTimeout(timer);
        this._pending.delete(id);
        this._authenticating = false;
        this._authPendingId = null;
        reject(e);
      }
    })
      .then((data: any) => {
        if (data?.token) {
          this.token = data.token;
          this._resolveReady(null);
        }
        return data;
      })
      .catch((err: any) => {
        this._rejectReady(err);
        throw err;
      });
  }

  private async _processQueue() {
    while (
      this._pending.size < this._maxPending &&
      this._pendingQueue.length > 0
    ) {
      const item = this._pendingQueue.shift()!;
      const { payloadBase, id, resolve, reject, timer } = item;

      // Ensure token valid or attempt refresh
      if (this.tokenExpiry && Date.now() >= this.tokenExpiry) {
        const refreshed = await this._maybeRefreshToken();
        if (!refreshed) {
          if (timer) clearTimeout(timer);
          try {
            reject(new Error("Token expired and refresh failed"));
          } catch (e) {}
          continue;
        }
      }

      // Build final message at send time so token is fresh
      let messageStr: string;
      try {
        messageStr = await this._buildFinalMessage(payloadBase, id);
      } catch (e) {
        if (timer) clearTimeout(timer);
        try {
          reject(e as Error);
        } catch (er) {}
        continue;
      }

      // Register pending before sending so responses arriving quickly are handled
      this._pending.set(id, { resolve, reject, timer });

      try {
        this.ws?.send(messageStr);
      } catch (e) {
        if (timer) clearTimeout(timer);
        this._pending.delete(id);
        try {
          reject(e as Error);
        } catch (er) {}
      }
    }
  }

  /**
   * Execute a command. Supports concurrent requests via request id mapping.
   * Returns a Promise resolved with response.data or rejected on ERROR/timeout.
   */
  async execute(payload: Message): Promise<any> {
    // Wait until authenticated
    try {
      await this.ready;
    } catch (err: any) {
      throw new Error("Not authenticated: " + (err?.message || err));
    }

    if (!this.token) throw new Error("Not authenticated");

    const id = this._nextId++;
    const payloadBase: PayloadOptions = { action: payload.action, data: payload.data };

    // If token expired, try refresh before proceeding
    if (this.tokenExpiry && Date.now() >= this.tokenExpiry) {
      const refreshed = await this._maybeRefreshToken();
      if (!refreshed) throw new Error("Token expired");
    }

    return new Promise(async (resolve, reject) => {
      // Create request timer only if requestTimeout > 0
      let timer: number | null = null;
      if (this.requestTimeout > 0) {
        timer = window.setTimeout(() => {
          if (this._pending.has(id)) {
            this._pending.delete(id);
            reject(new Error("Request timeout"));
          }
        }, this.requestTimeout);
      }

      // If too many pending, queue this request
      if (this._pending.size >= this._maxPending) {
        if (this._pendingQueue.length >= this._maxQueue) {
          if (timer) clearTimeout(timer);
          return reject(new Error("Pending queue full"));
        }
        // Enqueue payload base so we don't store tokens in the queue
        this._pendingQueue.push({ payloadBase, id, resolve, reject, timer });
        this._processQueue().catch(() => {});
        return;
      }

      // Build final message now using current token
      let messageStr: string;
      try {
        messageStr = await this._buildFinalMessage(payloadBase, id);
      } catch (e) {
        if (timer) clearTimeout(timer);
        return reject(e);
      }

      this._pending.set(id, { resolve, reject, timer });

      try {
        this.ws?.send(messageStr);
      } catch (e) {
        if (timer) clearTimeout(timer);
        this._pending.delete(id);
        reject(e);
      }
    });
  }

  /**
   * Send request helper (for public API methods)
   */
  private async sendRequest(action: Action, data: any = {}): Promise<any> {
    return this.execute({ action, data });
  }

  /**
   * Attempt to refresh token using provided tokenRefresh option if token expired.
   * options.tokenRefresh should be async function that returns { token, expiresAt }
   */
  private async _maybeRefreshToken(): Promise<boolean> {
    if (!this.options.tokenRefresh || typeof this.options.tokenRefresh !== "function") {
      return false;
    }
    try {
      const res = await this.options.tokenRefresh();
      if (res?.token) {
        this.token = res.token;
        if (res.expiresAt) this.tokenExpiry = res.expiresAt;
        return true;
      }
    } catch (e: any) {
      this.logger.error?.("Token refresh failed", e?.message || String(e));
    }
    return false;
  }

  private _handleDisconnect(err: Error | null) {
    // Prevent handling disconnect multiple times
    if (!this._connected && !this._authenticating) return;

    // Check if we're disconnecting during authentication - likely an AUTH FAIL
    const wasAuthenticating = this._authenticating;

    // Cleanup pending requests
    this._pending.forEach((pending, id) => {
      if (pending.timer) clearTimeout(pending.timer);

      // Defer rejection to allow outer promise chain to catch it
      const errorMsg = wasAuthenticating
        ? "Authentication failed - credentials may be required"
        : (err?.message || "Disconnected");

      setTimeout(() => {
        try {
          pending.reject(new Error(errorMsg));
        } catch (e) {}
      }, 0);

      this._pending.delete(id);
    });

    this._connected = false;
    this._connecting = null;
    this._authenticating = false;

    // DON'T reconnect on auth failure when retries is 0
    if (wasAuthenticating && this.retries === 0) {
      const rejectErr = err || new Error("Authentication failed and no retries configured");
      try {
        this._rejectReady(rejectErr);
      } catch (e) {}
      return;
    }

    // Try reconnect
    if (this._currentRetries < this.retries && !this._destroyed) {
      // Create a fresh ready promise for the reconnect attempt
      this._createReady();
      // Add jitter to avoid thundering herd
      const base = Math.min(this.retryDelay * Math.pow(2, this._currentRetries), 30000);
      const jitter = Math.floor(Math.random() * Math.min(1000, base));
      const delay = base + jitter;
      this._currentRetries += 1;

      this.logger.info?.(`Attempting reconnect in ${delay}ms (attempt ${this._currentRetries})`);

      // Clear token/state before reconnect attempt
      this.token = null;
      this._reconnectTimer = window.setTimeout(() => {
        this.connect().catch((e: any) => {
          this.logger.error?.("Reconnect failed", e?.message || e);
        });
      }, delay);
    } else {
      // Give up
      try {
        this._rejectReady(err || new Error("Disconnected and no retries left"));
      } catch (e) {}
    }
  }

  /**
   * Close connection
   */
  close() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch (e) {}
      this.ws = null;
    }
    this._connected = false;
    this._cleanup();
  }

  /**
   * Destroy client completely (stops reconnection)
   */
  destroy() {
    this._destroyed = true;
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
    // Reject ready and clear queues/pending
    this._rejectReady(new Error("Client destroyed"));
    this._pending.forEach((pending, id) => {
      if (pending.timer) clearTimeout(pending.timer);
      try {
        pending.reject(new Error("Client destroyed"));
      } catch (e) {}
      this._pending.delete(id);
    });
    this._pendingQueue = [];
    this.close();
  }

  private _cleanup() {
    this._pending.forEach((pending) => {
      if (pending.timer) clearTimeout(pending.timer);
      try {
        pending.reject(new Error("Disconnected"));
      } catch (e) {}
    });
    this._pending.clear();
  }

  /**
   * Disconnect (alias for close)
   */
  async disconnect(): Promise<void> {
    this.close();
  }

  // ========== Public API Methods ==========

  /**
   * Login with username and password
   */
  async login(username: string, password: string): Promise<any> {
    return this.sendRequest('login', { username, password });
  }

  /**
   * Logout from server
   */
  async logout(): Promise<any> {
    return this.sendRequest('logout', {});
  }

  /**
   * List all databases
   */
  async listDatabases(): Promise<any> {
    return this.sendRequest('list-dbs', {});
  }

  /**
   * Create a new database
   */
  async createDatabase(name: string): Promise<any> {
    return this.sendRequest('create-db', { databaseName: name });
  }

  /**
   * Remove a database
   */
  async removeDatabase(name: string): Promise<any> {
    return this.sendRequest('remove-db', { databaseName: name });
  }

  /**
   * Rename a database
   */
  async renameDatabase(oldName: string, newName: string): Promise<any> {
    return this.sendRequest('rename-db', { databaseName: oldName, newName });
  }

  /**
   * Execute code in a database
   */
  async run(code: string, databaseName: string): Promise<any> {
    return this.sendRequest('script-code', { code, databaseName });
  }

  /**
   * Save a database to disk
   */
  async saveDatabase(databaseName: string): Promise<any> {
    return this.sendRequest('save-db', { databaseName });
  }

  /**
   * Update database metadata
   */
  async updateDatabase(databaseName: string, data: any): Promise<any> {
    return this.sendRequest('update-db', { databaseName, ...data });
  }

  /**
   * Get server information
   */
  async getInfo(): Promise<any> {
    return this.sendRequest('get-info', {});
  }

  /**
   * Execute shell command on server
   */
  async executeShell(command: string): Promise<{ stdout: string; stderr: string }> {
    return this.sendRequest('shell-command', { command });
  }
}

// Export as ScriptDBClient for API compatibility with @scriptdb/client
export { BrowserClient as ScriptDBClient };
export default BrowserClient;
