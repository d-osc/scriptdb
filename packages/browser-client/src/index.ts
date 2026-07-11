/**
 * Browser-compatible ScriptDB Client
 * 
 * This is a lightweight WebSocket client that connects to the ScriptDB WebSocket proxy.
 * The proxy handles all communication with the ScriptDB server using @scriptdb/client.
 */

type Action = 'script-code' | 'save-db' | 'remove-db' | 'rename-db' | 'login' | 'logout' | 'get-info' | 'list-dbs' | 'create-db' | 'update-db' | 'get-db' | 'shell-command';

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
  logger?: Logger;
  requestTimeout?: number;
  secure?: boolean;
}

interface PendingRequest {
  resolve: (value: any) => void;
  reject: (error: Error) => void;
  timer: number | null;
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
  private requestTimeout: number;
  private secure: boolean;

  private ws: WebSocket | null = null;
  private _connected: boolean = false;
  private _nextId: number = 1;
  private _pending: Map<number, PendingRequest> = new Map();

  constructor(options: ClientOptions) {
    this.logger = options.logger || noopLogger;
    this.host = options.host || 'localhost';
    this.port = options.port || 9243;
    this.username = options.username || null;
    this.password = options.password || null;
    this.requestTimeout = Number.isFinite(options.requestTimeout) ? options.requestTimeout! : 120000; // 2 minutes default
    this.secure = options.secure !== undefined ? options.secure : false;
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
      const wsPort = this.port + 1;
      const wsUrl = `ws://${this.host}:${wsPort}`;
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
          console.log('Sending login request with credentials:', { username: this.username || '', hasPassword: !!this.password, secure: this.secure });
          await this.sendRequest('login', {
            username: this.username || '',
            password: this.password || '',
            secure: this.secure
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
   * Execute shell command on server
   */
  async executeShell(command: string): Promise<{ stdout: string; stderr: string }> {
    return this.sendRequest('shell-command', { command });
  }
}

export default BrowserClient;

