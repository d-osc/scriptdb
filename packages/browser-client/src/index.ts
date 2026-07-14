/**
 * Browser-compatible ScriptDB Client
 * 
 * This is a lightweight WebSocket client that connects to the ScriptDB WebSocket proxy.
 * The proxy handles all communication with the ScriptDB server using @scriptdb/client.
 */

type Action = 'script-code' | 'save-db' | 'remove-db' | 'rename-db' | 'login' | 'logout' | 'get-info' | 'list-dbs' | 'create-db' | 'update-db' | 'get-db' | 'shell-command' | 'list-apis' | 'create-api' | 'get-api' | 'save-api' | 'remove-api' | 'run-api' | 'list-middleware' | 'create-middleware' | 'get-middleware' | 'save-middleware' | 'remove-middleware' | 'list-plugins' | 'create-plugin' | 'get-plugin' | 'save-plugin' | 'update-plugin' | 'remove-plugin' | 'rename-plugin' | 'list-packages' | 'install-package' | 'remove-package' | 'build-docker-image' | 'list-docker-images' | 'list-docker-containers' | 'run-docker-image' | 'stop-docker-container' | 'remove-docker-image';

interface Logger {
  debug?: (...args: any[]) => void;
  info?: (...args: any[]) => void;
  warn?: (...args: any[]) => void;
  error?: (...args: any[]) => void;
}

interface ClientOptions {
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  oauthToken?: string;
  logger?: Logger;
  requestTimeout?: number;
  secure?: boolean;
  /** Whether the server requires authenticated login; separate from WebSocket TLS. */
  authSecure?: boolean;
  /** WebSocket endpoint path (only used for scriptdb+ws:// / scriptdb+wss:// URIs). Defaults to '/'. */
  wsPath?: string;
}

interface PendingRequest {
  resolve: (value: any) => void;
  reject: (error: Error) => void;
  timer: number | null;
  onLog?: (line: string) => void;
}

interface Message {
  id?: number;
  action?: Action;
  message?: string;
  data?: any;
}

const noopLogger: Logger = {
  debug: () => { },
  info: () => { },
  warn: () => { },
  error: () => { },
};

export class BrowserClient {
  private logger: Logger;
  private host: string;
  private port: number;
  private username: string | null;
  private password: string | null;
  private oauthToken: string | null;
  private requestTimeout: number;
  private secure: boolean;
  private authSecure: boolean;

  /** Resolved WebSocket connection params — computed in constructor from URI scheme or options. */
  private _wsHost: string;
  private _wsPort: number;
  private _wsSecure: boolean;
  private _wsPath: string;

  private ws: WebSocket | null = null;
  private _connected: boolean = false;
  private _nextId: number = 1;
  private _pending: Map<number, PendingRequest> = new Map();

  /**
   * Construct a browser client.
   *
   * Two forms accepted:
   *   new BrowserClient(uri: string, options?)
   *   new BrowserClient(options)
   *
   * URI schemes:
   *   scriptdb://[user:pass@]host[:port]            → WS proxy at host:(TCP port + 1), default TCP port 9243
   *   scriptdb+ws://[user:pass@]host[:port][/path]   → direct WS, default port 80
   *   scriptdb+wss://[user:pass@]host[:port][/path]  → direct WSS (TLS), default port 443
   *
   * Explicit options override URI-derived values.
   */
  constructor(options: ClientOptions);
  constructor(uri: string, options?: ClientOptions);
  constructor(uriOrOptions: string | ClientOptions, options?: ClientOptions) {
    const merged: ClientOptions = typeof uriOrOptions === 'string'
      ? { ...BrowserClient._parseUri(uriOrOptions), ...(options || {}) }
      : uriOrOptions;

    this.logger = merged.logger || noopLogger;
    this.host = merged.host || 'localhost';
    this.username = merged.username || null;
    this.password = merged.password || null;
    this.oauthToken = merged.oauthToken || null;
    this.requestTimeout = Number.isFinite(merged.requestTimeout) ? merged.requestTimeout! : 120000;
    this.secure = merged.secure !== undefined ? merged.secure : false;
    this.authSecure = merged.authSecure !== undefined ? merged.authSecure : this.secure;

    // Resolve WS connection params. Default behavior (options-only mode): WS proxy at port+1.
    // _wsSecure follows the transport `secure` flag. Authentication mode is
    // carried separately by `authSecure`.
    const tcpPort = Number.isFinite(merged.port) ? merged.port! : 9243;
    this.port = tcpPort;
    this._wsHost = merged.host || 'localhost';
    this._wsPath = merged.wsPath || '/';

    // If URI specified a scheme, _parseUri sets _wsPortOverride / _wsSecureOverride via merged fields
    // We re-derive from merged values so explicit options override URI-derived ones.
    const wsPortOpt = (merged as any)._wsPort;
    const wsSecureOpt = (merged as any)._wsSecure;
    this._wsPort = Number.isFinite(wsPortOpt) ? wsPortOpt : tcpPort + 1;
    this._wsSecure = wsSecureOpt !== undefined ? wsSecureOpt : this.secure;
  }

  /**
   * Parse a scriptdb:// / scriptdb+ws:// / scriptdb+wss:// URI into ClientOptions-like fields.
   * Side-effects: sets _wsPort and _wsSecure on the returned object to drive connect().
   */
  private static _parseUri(uri: string): Partial<ClientOptions> & { _wsPort?: number; _wsSecure?: boolean } {
    let parsed: URL;
    try {
      parsed = new URL(uri);
    } catch {
      throw new Error(`Invalid URI: ${uri}`);
    }

    const protocol = parsed.protocol || '';
    if (protocol !== 'scriptdb:' && protocol !== 'scriptdb+ws:' && protocol !== 'scriptdb+wss:') {
      throw new Error('URI must use scriptdb://, scriptdb+ws://, or scriptdb+wss:// protocol');
    }

    const result: Partial<ClientOptions> & { _wsPort?: number; _wsSecure?: boolean } = {
      host: parsed.hostname || undefined,
      username: parsed.username || undefined,
      password: parsed.password || undefined,
    };

    if (protocol === 'scriptdb:') {
      // TCP-style URI: WS proxy is implicit at port+1. Default TCP port 9243 → WS port 9244.
      const tcpPort = parsed.port ? parseInt(parsed.port, 10) : 9243;
      result.port = tcpPort;
      result._wsPort = tcpPort + 1;
      result._wsSecure = undefined; // fall back to options.secure / false
    } else if (protocol === 'scriptdb+ws:') {
      // Direct WS — port is the WS port itself. Default 80.
      const wsPort = parsed.port ? parseInt(parsed.port, 10) : 80;
      result.port = wsPort;
      result._wsPort = wsPort;
      result._wsSecure = false;
      result.wsPath = parsed.pathname && parsed.pathname.length > 0 ? parsed.pathname : '/';
    } else {
      // scriptdb+wss: — direct WSS (TLS). Default 443.
      const wssPort = parsed.port ? parseInt(parsed.port, 10) : 443;
      result.port = wssPort;
      result._wsPort = wssPort;
      result._wsSecure = true;
      result.wsPath = parsed.pathname && parsed.pathname.length > 0 ? parsed.pathname : '/';
    }
    return result;
  }

  /**
   * Check if connected
   */
  get connected(): boolean {
    return this._connected;
  }

  /**
   * Connect to WebSocket proxy and authenticate
   */
  async connect(): Promise<BrowserClient> {
    return new Promise((resolve, reject) => {
      const scheme = this._wsSecure ? 'wss' : 'ws';
      const wsUrl = `${scheme}://${this._wsHost}:${this._wsPort}${this._wsPath}`;
      this.logger.info?.('Connecting to', wsUrl);

      try {
        this.ws = new WebSocket(wsUrl);
      } catch (e) {
        const error = e as Error;
        this.logger.error?.("Connection failed", error.message);
        return reject(error);
      }

      this.ws.onopen = async () => {
        console.log('WebSocket onopen - browserClient.ts');
        this.logger.info?.('WebSocket connected');
        this._connected = true;
        this._setupListeners();

        // Always send login request (even with empty credentials for anonymous access)
        try {
          console.log('Sending login request with credentials:', { username: this.username || '', hasPassword: !!this.password, hasOAuthToken: !!this.oauthToken, secure: this.authSecure });
          await this.sendRequest('login', {
            username: this.username || '',
            password: this.password || '',
            oauthToken: this.oauthToken || '',
            secure: this.authSecure
          });
          console.log('Authenticated successfully');
          this.logger.info?.('Authenticated successfully');
          resolve(this);
        } catch (err) {
          console.error('Login failed:', err);
          reject(err);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket onerror:', error);
        this.logger.error?.('WebSocket error:', error);
        reject(new Error('WebSocket connection failed'));
      };

      this.ws.onclose = () => {
        console.log('WebSocket onclose');
        this.logger.info?.('WebSocket disconnected');
        this._connected = false;
        this._cleanup();
      };
    });
  }

  /**
   * Setup message listeners
   */
  private _setupListeners() {
    if (!this.ws) return;

    this.ws.onmessage = (event) => {
      console.log('WebSocket onmessage fired - browserClient.ts', event.data);
      try {
        const msg = JSON.parse(event.data) as Message;
        console.log('Parsed message:', msg);
        this._handleMessage(msg);
      } catch (error) {
        console.error('Failed to parse message:', error, event.data);
        this.logger.error?.('Failed to parse message:', error);
      }
    };
  }

  /**
   * Handle incoming message
   */
  private _handleMessage(msg: Message) {
    console.log('_handleMessage called with:', msg);
    if (!msg || typeof msg !== "object") {
      console.log('Invalid message - not an object');
      return;
    }

    this.logger.debug?.('Received message:', msg);

    // Handle response with id
    if (typeof msg.id !== "undefined") {
      console.log('Message has id:', msg.id);
      const pending = this._pending.get(msg.id);
      console.log('Pending request found:', !!pending, 'total pending:', this._pending.size);
      if (!pending) {
        this.logger.debug?.("No pending request for id", msg.id);
        console.log("No pending request for id", msg.id);
        return;
      }

      const { resolve, reject, timer } = pending;
      if (timer) clearTimeout(timer);
      this._pending.delete(msg.id);

      // Intermediate build-log stream: route to callback without resolving the promise.
      // The promise only resolves on a subsequent SUCCESS/ERROR envelope with this id.
      if (msg.message === "BUILD_LOG") {
        this._pending.set(msg.id, pending);
        if (pending.onLog && typeof msg.data?.log === "string") {
          try {
            pending.onLog(msg.data.log);
          } catch (e) {
            this.logger.error?.("onLog callback failed:", e);
          }
        }
        return;
      }

      console.log('Resolving request with message:', msg.message, 'data:', msg.data);

      // Check for errors
      if (msg.message === "ERROR" || msg.message === "AUTH FAILED" || msg.message === "AUTH FAIL") {
        return reject(new Error(typeof msg.data === 'string' ? msg.data : "Request failed"));
      }

      // Success - AUTH OK, OK, or SUCCESS
      if (msg.message === "AUTH OK" || msg.message === "OK" || msg.message === "SUCCESS") {
        console.log('Calling resolve with data:', msg.data);
        return resolve(msg.data);
      }

      // Default to resolve with data
      console.log('Default resolve with data:', msg.data);
      return resolve(msg.data);
    }
    console.log('Message has no id, ignoring');
  }

  /**
   * Send request to proxy (internal helper)
   */
  private async _sendRequest(action: Action, data: any = {}): Promise<any> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('Not connected');
    }

    const id = this._nextId++;
    const request = { id, action, data };

    return new Promise((resolve, reject) => {
      let timer: number | null = null;
      if (this.requestTimeout > 0) {
        timer = window.setTimeout(() => {
          if (this._pending.has(id)) {
            this._pending.delete(id);
            reject(new Error("Request timeout"));
          }
        }, this.requestTimeout);
      }

      this._pending.set(id, { resolve, reject, timer });

      try {
        this.ws?.send(JSON.stringify(request));
      } catch (e) {
        if (timer) clearTimeout(timer);
        this._pending.delete(id);
        reject(e);
      }
    });
  }

  /**
   * Cleanup on disconnect
   */
  private _cleanup() {
    this._pending.forEach((pending) => {
      if (pending.timer) clearTimeout(pending.timer);
      try {
        pending.reject(new Error("Disconnected"));
      } catch (e) { }
    });
    this._pending.clear();
  }

  /**
   * Close connection
   */
  close() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch (e) { }
      this.ws = null;
    }
    this._cleanup();
  }

  /**
   * Disconnect (alias for close)
   */
  async disconnect(): Promise<void> {
    this.close();
  }

  /**
   * Send request helper (for public API methods)
   */
  async sendRequest(action: Action, data: any = {}): Promise<any> {
    return this.execute({ action, data });
  }

  /**
   * Execute a command. Supports concurrent requests via request id mapping.
   * Returns a Promise resolved with response.data or rejected on ERROR/timeout.
   */
  async execute(message: Message): Promise<any> {
    if (!message.action) {
      throw new Error('Action is required');
    }
    return this._sendRequest(message.action, message.data);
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
  async run(code: string | Function, databaseName: string): Promise<any> {
    let stringCode: string;
    if (typeof code === 'function') {
      const funcStr = code.toString();
      // ตัด arrow function หรือ function keyword และ opening brace ออก
      const arrowMatch = funcStr.match(/^[\s]*\(?\s*\)?\s*=>\s*{?/);
      const functionMatch = funcStr.match(/^[\s]*function\s*\(?[\w\s]*\)?\s*{/);
      const match = arrowMatch || functionMatch;
      const start = match ? match[0].length : 0;
      const end = funcStr.lastIndexOf('}');
      stringCode = funcStr.substring(start, end);
      // Trim leading newline, spaces, and trailing
      stringCode = stringCode.replace(/^[\s\r\n]+/, '').replace(/[\s\r\n]+$/, '');

      // Transform import(aa).from("module") to import aa from "module"
      stringCode = stringCode.replace(
        /import\s*\(\s*([^)]+?)\s*\)\s*\.from\s*\(\s*(['"])([^'"]+)\2\s*\)/g,
        (_, importArg, quote, modulePath) => {
          // Check if importArg is wrapped in braces (destructuring)
          const trimmed = importArg.trim();
          if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
            // Destructuring: import({bb}) -> import { bb }
            const inner = trimmed.slice(1, -1).trim();
            return `import { ${inner} } from ${quote}${modulePath}${quote}`;
          } else {
            // Default: import(aa) -> import aa
            return `import ${trimmed} from ${quote}${modulePath}${quote}`;
          }
        }
      );

      // Trim leading whitespace from each line
      stringCode = stringCode.split('\n').map(line => line.trim()).join('\n').trim();
    } else {
      stringCode = code;
    }

    return this.sendRequest('script-code', { code: stringCode, databaseName });
  }

  /**
   * Save a database to disk
   */
  async saveDatabase(databaseName: string, code?: string): Promise<any> {
    return this.sendRequest('save-db', code === undefined
      ? { databaseName }
      : { databaseName, code });
  }

  /**
   * Update database metadata
   */
  async updateDatabase(databaseName: string, data: any): Promise<any> {
    return this.sendRequest('update-db', { databaseName, ...data });
  }

  /**
   * Get database content
   */
  async getDatabase(name: string): Promise<{ success: boolean; databaseName: string; content: string; path?: string }> {
    return this.sendRequest('get-db', { databaseName: name });
  }

  /**
   * Get server information
   */
  async getInfo(): Promise<any> {
    return this.sendRequest('get-info', {});
  }

  /**
   * List API definitions
   */
  async listApis(): Promise<any> {
    return this.sendRequest('list-apis', {});
  }

  /**
   * Create a new API definition with defaults
   */
  async createApi(name: string): Promise<any> {
    return this.sendRequest('create-api', { name });
  }

  /**
   * Get a full API definition
   */
  async getApi(name: string): Promise<any> {
    return this.sendRequest('get-api', { name });
  }

  /**
   * Save (upsert) an API definition
   */
  async saveApi(name: string, definition: any): Promise<any> {
    return this.sendRequest('save-api', { name, definition });
  }

  /**
   * Remove an API definition
   */
  async removeApi(name: string): Promise<any> {
    return this.sendRequest('remove-api', { name });
  }

  /**
   * Run an API handler directly with the given input and return its result.
   */
  async runApi(name: string, input?: unknown): Promise<any> {
    return this.sendRequest('run-api', { name, input });
  }

  /**
   * List middleware definitions
   */
  async listMiddleware(): Promise<any> {
    return this.sendRequest('list-middleware', {});
  }

  /**
   * Create a new middleware definition with defaults
   */
  async createMiddleware(name: string): Promise<any> {
    return this.sendRequest('create-middleware', { name });
  }

  /**
   * Get a full middleware definition
   */
  async getMiddleware(name: string): Promise<any> {
    return this.sendRequest('get-middleware', { name });
  }

  /**
   * Save (upsert) a middleware definition
   */
  async saveMiddleware(name: string, definition: any): Promise<any> {
    return this.sendRequest('save-middleware', { name, definition });
  }

  /**
   * Remove a middleware definition
   */
  async removeMiddleware(name: string): Promise<any> {
    return this.sendRequest('remove-middleware', { name });
  }

  /**
   * List all plugins
   */
  async listPlugins(): Promise<any> {
    return this.sendRequest('list-plugins', {});
  }

  /**
   * Create a new plugin
   */
  async createPlugin(name: string): Promise<any> {
    return this.sendRequest('create-plugin', { pluginName: name });
  }

  /**
   * Remove a plugin
   */
  async removePlugin(name: string): Promise<any> {
    return this.sendRequest('remove-plugin', { pluginName: name });
  }

  /**
   * Rename a plugin
   */
  async renamePlugin(oldName: string, newName: string): Promise<any> {
    return this.sendRequest('rename-plugin', { pluginName: oldName, newName });
  }

  /**
   * Get plugin content
   */
  async getPlugin(name: string): Promise<any> {
    return this.sendRequest('get-plugin', { pluginName: name });
  }

  /**
   * Save a plugin to disk
   */
  async savePlugin(pluginName: string, code?: string): Promise<any> {
    return this.sendRequest('save-plugin', code === undefined
      ? { pluginName }
      : { pluginName, code });
  }

  /**
   * List installed workspace packages
   */
  async listPackages(): Promise<any> {
    return this.sendRequest('list-packages', {});
  }

  /**
   * Install a workspace package (runs `bun add <packageName>` in the workspace)
   */
  async installPackage(packageName: string): Promise<any> {
    return this.sendRequest('install-package', { packageName });
  }

  /**
   * Remove a workspace package (runs `bun remove <packageName>` in the workspace)
   */
  async removePackage(packageName: string): Promise<any> {
    return this.sendRequest('remove-package', { packageName });
  }

  /**
   * Execute shell command on server
   */
  async executeShell(command: string): Promise<{ stdout: string; stderr: string }> {
    return this.sendRequest('shell-command', { command });
  }

  /**
   * Build a Docker image for the ScriptDB server (local or cloud flavor).
   * Streams build log lines to `onLog` in real-time. Resolves on success,
   * rejects on error or 10-minute timeout.
   */
  async buildDockerImage(params: {
    flavor: 'local' | 'cloud';
    imageName: string;
    imageTag?: string;
    onLog?: (line: string) => void;
  }): Promise<{ success: boolean; flavor: string; imageName: string; tag: string; fullTag: string }> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('Not connected');
    }
    const id = this._nextId++;
    const requestTimeout = 10 * 60 * 1000; // 10 min for builds
    return new Promise((resolve, reject) => {
      let timer: number | null = null;
      if (requestTimeout > 0) {
        timer = window.setTimeout(() => {
          if (this._pending.has(id)) {
            this._pending.delete(id);
            reject(new Error('Build timeout'));
          }
        }, requestTimeout);
      }
      this._pending.set(id, { resolve, reject, timer, onLog: params.onLog });
      try {
        this.ws?.send(JSON.stringify({
          id,
          action: 'build-docker-image',
          data: {
            flavor: params.flavor,
            imageName: params.imageName,
            imageTag: params.imageTag,
          },
        }));
      } catch (e) {
        if (timer) clearTimeout(timer);
        this._pending.delete(id);
        reject(e);
      }
    });
  }

  async listDockerImages(): Promise<{ images: Array<{ name: string; tag: string; id: string; createdSince: string; size: string; ref: string }>; count: number }> {
    return this.sendRequest('list-docker-images', {});
  }

  async listDockerContainers(imageRef: string): Promise<{ containers: Array<{ id: string; name: string; status: string; ports: string; imageRef: string; endpoints?: { raw?: string; websocket?: string; api?: string; docker?: string } }>; count: number }> {
    return this.sendRequest('list-docker-containers', { imageRef });
  }

  async runDockerImage(params: {
    imageRef: string;
    runtimeConfig: { containerName: string; ports: string[]; envVars: string[]; volumes: string[] };
  }): Promise<{ containerId: string; endpoints: { raw?: string; websocket?: string; api?: string; docker?: string } }> {
    return this.sendRequest('run-docker-image', { imageRef: params.imageRef, runtimeConfig: params.runtimeConfig });
  }

  async stopDockerContainer(containerId: string): Promise<{ stopped: boolean }> {
    return this.sendRequest('stop-docker-container', { containerId });
  }

  async removeDockerImage(
    imageRef: string,
    options: { removeDependentContainers?: boolean } = {}
  ): Promise<{ removed: boolean; removedContainers?: string[] }> {
    return this.sendRequest('remove-docker-image', {
      imageRef,
      removeDependentContainers: options.removeDependentContainers === true,
    });
  }
}

export default BrowserClient;

