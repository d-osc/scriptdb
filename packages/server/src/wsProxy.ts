/**
 * WebSocket Proxy Server
 *
 * This proxy receives WebSocket connections from browsers and forwards
 * the messages to the ScriptDB TCP/TLS server using @scriptdb/client.
 * This allows browsers to use the full @scriptdb/client functionality.
 */

import { WebSocketServer, WebSocket } from 'ws';
import ScriptDBClient from '../../client/src/index';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

interface ProxyOptions {
  wsPort: number;
  scriptdbHost: string;
  scriptdbPort: number;
  secure?: boolean;
  allowShellCommands?: boolean;
  corsAllowOrigins?: string[];
  /**
   * How often (ms) the proxy sends a WebSocket Ping to each browser client to
   * keep the connection alive. Defaults to 30s. This is required when the
   * browser reaches the proxy through a reverse proxy / tunnel (e.g. Cloudflare)
   * that silently drops idle WebSocket connections — without it, a connection
   * left idle between requests gets killed and later responses (like the
   * script-code result) are sent into a dead socket and never arrive.
   */
  wsPingIntervalMs?: number;
  logger?: {
    debug?: (...args: any[]) => void;
    info?: (...args: any[]) => void;
    warn?: (...args: any[]) => void;
    error?: (...args: any[]) => void;
  };
}

interface ClientSession {
  ws: WebSocket;
  client: ScriptDBClient | null;
  authenticated: boolean;
}

const noopLogger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
};

export class WebSocketProxy {
  private wss: WebSocketServer | null = null;
  private options: ProxyOptions;
  private logger: any;
  private sessions: Map<WebSocket, ClientSession> = new Map();
  private readonly corsAllowOrigins: Set<string>;

  constructor(options: ProxyOptions) {
    this.options = options;
    this.logger = options.logger || noopLogger;
    this.corsAllowOrigins = new Set(
      (options.corsAllowOrigins || [])
        .map((origin) => String(origin || "").trim())
        .filter((origin) => origin.length > 0)
    );
  }

  /**
   * Start the WebSocket proxy server
   */
  start(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // verifyClient runs before the WS handshake completes. Returning false
        // here sends a 403 (or specified code) instead of 101 Switching Protocols,
        // so the client never sees an `open` event. This is the WS-equivalent
        // of a CORS preflight rejection.
        this.wss = new WebSocketServer({
          port: this.options.wsPort,
          verifyClient: (info, cb) => {
            if (!this.shouldAllowOrigin(info.req)) {
              this.logger.warn?.(`WebSocket connection rejected: origin "${info.req.headers.origin || ''}" not allowed`);
              cb(false, 403, 'Origin not allowed');
              return;
            }
            cb(true);
          },
        });

        this.wss.on('listening', () => {
          this.logger.info?.(`WebSocket proxy listening on port ${this.options.wsPort}`);
          resolve();
        });

        this.wss.on('error', (error) => {
          this.logger.error?.('WebSocket server error:', error);
          reject(error);
        });

        this.wss.on('connection', (ws, req) => {
          // Origin was already verified by verifyClient; this is a defensive
          // re-check in case verifyClient is bypassed (e.g., future config change).
          if (!this.shouldAllowOrigin(req)) {
            this.logger.warn?.(`WebSocket connection rejected: origin "${req.headers.origin || ''}" not allowed`);
            ws.close(1008, 'Origin not allowed');
            return;
          }
          this.handleConnection(ws);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Returns true if the request's Origin header is allowed.
   * - Empty allowlist → deny any browser request (still allows non-browser
   *   clients that don't send an Origin header, e.g. the Node TCP client).
   * - Non-empty allowlist → allow only origins that match exactly.
   */
  private shouldAllowOrigin(req: import('http').IncomingMessage | undefined): boolean {
    if (!req) return true;
    const origin = req.headers.origin;
    if (!origin) {
      // Non-browser clients (Node TCP, curl --include) don't send Origin.
      // WS proxy serves those regardless of the allowlist.
      return true;
    }
    if (this.corsAllowOrigins.size === 0) return false;
    return this.corsAllowOrigins.has(String(origin));
  }

  /**
   * Handle new WebSocket connection
   */
  private handleConnection(ws: WebSocket) {
    this.logger.info?.('New WebSocket connection');

    const session: ClientSession = {
      ws,
      client: null,
      authenticated: false,
    };

    this.sessions.set(ws, session);

    // Keep the connection alive through reverse proxies / tunnels (e.g.
    // Cloudflare) that silently drop idle WebSocket connections. The proxy
    // sends a Ping on an interval; the browser replies with a Pong
    // automatically (per the WebSocket protocol), which generates traffic on
    // every leg of the tunnel so the idle timeout never fires. If a Pong is
    // missed, the connection is presumed dead and terminated so the client
    // reconnects instead of hanging forever waiting for a response that will
    // never arrive.
    let isAlive = true;
    ws.on('pong', () => { isAlive = true; });
    const pingIntervalMs = this.options.wsPingIntervalMs ?? 30000;
    const pingInterval = setInterval(() => {
      if (ws.readyState !== WebSocket.OPEN) return;
      if (!isAlive) {
        this.logger.warn?.('WebSocket keepalive: no Pong received — terminating dead connection');
        ws.terminate();
        return;
      }
      isAlive = false;
      try { ws.ping(); } catch (e) { /* socket may have just closed */ }
    }, pingIntervalMs);

    ws.on('message', async (data) => {
      await this.handleMessage(session, data);
    });

    ws.on('close', () => {
      clearInterval(pingInterval);
      this.handleClose(session);
    });

    ws.on('error', (error) => {
      this.logger.error?.('WebSocket error:', error);
      clearInterval(pingInterval);
      this.handleClose(session);
    });
  }

  /**
   * Handle incoming message from browser
   */
  private async handleMessage(session: ClientSession, data: any) {
    try {
      const message = JSON.parse(data.toString());
      const { id, action, data: payload } = message;

      // Handle login specially to create ScriptDB client connection
      if (action === 'login') {
        await this.handleLogin(session, id, payload);
        return;
      }

      // Check if authenticated
      if (!session.authenticated || !session.client) {
        this.sendError(session.ws, id, 'Not authenticated');
        return;
      }

      // Forward other actions to ScriptDB client
      await this.forwardAction(session, id, action, payload);

    } catch (error: any) {
      this.logger.error?.('Error handling message:', error);
      this.sendError(session.ws, undefined, error.message);
    }
  }

  /**
   * Handle login action
   */
  private async handleLogin(session: ClientSession, id: number, payload: any) {
    try {
      const { username, password, oauthToken, secure: clientSecure } = payload;
      const usesOAuth = typeof oauthToken === 'string' && oauthToken.length > 0;
      
      // Get server secure mode from options (already loaded from config)
      const serverSecure = this.options.secure !== undefined ? this.options.secure : false;
      
      console.log('Login validation:', { clientSecure, serverSecure, username: username || '(empty)', usesOAuth });
      
      // Secure servers (authMode=users) require configured username/password.
      // OAuth tokens are stripped — they cannot bypass the user list.
      const effectiveOAuth = serverSecure ? undefined : (usesOAuth ? oauthToken : undefined);

      if (serverSecure && (!username || !password)) {
        const errorMsg = 'This server requires username and password authentication.';
        this.logger.warn?.('Secure server: missing username/password (OAuth ignored)');
        throw new Error(errorMsg);
      }

      // Create ScriptDB client URI
      let uri: string;
      if (username && username !== '') {
        // With credentials
        uri = `scriptdb://${username}:${password || ''}@${this.options.scriptdbHost}:${this.options.scriptdbPort}`;
      } else {
        // Without credentials (anonymous)
        uri = `scriptdb://${this.options.scriptdbHost}:${this.options.scriptdbPort}`;
      }

      this.logger.info?.('Creating ScriptDB client with URI:', uri.replace(/:[^:@]+@/, ':****@'));

      const client = new ScriptDBClient(uri, {
        secure: false, // Always use plain TCP (secure option controls authentication, not transport)
        logger: this.logger,
        requestTimeout: 0, // Disable timeout - let browser handle it
        retries: 0, // No retries in proxy
        oauthToken: effectiveOAuth,
      });

      // Connect and authenticate
      console.log('Connecting to ScriptDB server...');
      this.logger.info?.('Connecting to ScriptDB server...');
      
      const connectStartTime = Date.now();
      
      // Wrap client.connect() to suppress error logging from internal rejections
      await client.connect().catch((err) => {
        // Re-throw to be caught by outer try-catch
        throw err;
      });
      
      const connectDuration = Date.now() - connectStartTime;
      
      console.log(`ScriptDB client connected and authenticated in ${connectDuration}ms`);
      this.logger.info?.('ScriptDB client connected and authenticated');

      // Store client in session
      session.client = client;
      session.authenticated = true;

      // Send success response to browser
      console.log('Sending AUTH OK to browser with id:', id);
      this.logger.info?.('Sending AUTH OK to browser');
      this.sendResponse(session.ws, id, 'login', 'AUTH OK', { token: 'proxy-session' });
      console.log('AUTH OK sent to browser');

    } catch (error: any) {
      this.logger.error?.('Login failed:', error);
      this.sendResponse(session.ws, id, 'login', 'AUTH FAILED', error.message);
      
      // Cleanup client if it was created
      if (session.client) {
        try {
          session.client.destroy();
        } catch (e) {}
        session.client = null;
      }
      
      // Remove session from map
      this.sessions.delete(session.ws);
      
      // Close WebSocket connection
      session.ws.close();
    }
  }

  /**
   * Forward action to ScriptDB client
   */
  private async forwardAction(session: ClientSession, id: number, action: string, payload: any) {
    try {
      console.log('Forwarding action:', action, 'payload:', payload);
      const client = session.client!;
      let result: any;

      switch (action) {
        case 'logout':
          console.log('Executing logout');
          result = await client.execute({ action: 'logout' });
          session.authenticated = false;
          session.client = null;
          break;

        case 'list-dbs':
          console.log('Executing list-dbs');
          result = await client.execute({ action: 'list-dbs' });
          console.log('list-dbs result:', result);
          break;

        case 'create-db':
          result = await client.execute({ 
            action: 'create-db', 
            data: { databaseName: payload.databaseName } 
          });
          break;

        case 'remove-db':
          result = await client.execute({ 
            action: 'remove-db', 
            data: { databaseName: payload.databaseName } 
          });
          break;

        case 'rename-db':
          result = await client.execute({ 
            action: 'rename-db', 
            data: { 
              databaseName: payload.databaseName, 
              newName: payload.newName 
            } 
          });
          break;

        case 'script-code':
          console.log('wsProxy: executing script-code');
          result = await client.execute({ 
            action: 'script-code', 
            data: { 
              code: payload.code, 
              databaseName: payload.databaseName 
            } 
          });
          console.log('wsProxy: script-code result:', result);
          break;

        case 'save-db':
          result = await client.execute({ 
            action: 'save-db', 
            data: {
              databaseName: payload.databaseName,
              code: payload.code
            }
          });
          break;

        case 'update-db':
          result = await client.execute({ 
            action: 'update-db', 
            data: payload 
          });
          break;

        case 'get-info':
          result = await client.execute({ action: 'get-info' });
          break;

        case 'get-db':
          result = await client.execute({
            action: 'get-db',
            data: { databaseName: payload.databaseName }
          });
          break;

        case 'list-apis':
          result = await client.execute({ action: 'list-apis' });
          break;

        case 'create-api':
          result = await client.execute({
            action: 'create-api',
            data: { name: payload.name }
          });
          break;

        case 'get-api':
          result = await client.execute({
            action: 'get-api',
            data: { name: payload.name }
          });
          break;

        case 'save-api':
          result = await client.execute({
            action: 'save-api',
            data: { name: payload.name, definition: payload.definition }
          });
          break;

        case 'remove-api':
          result = await client.execute({
            action: 'remove-api',
            data: { name: payload.name }
          });
          break;

        case 'list-middleware':
          result = await client.execute({ action: 'list-middleware' });
          break;

        case 'create-middleware':
          result = await client.execute({
            action: 'create-middleware',
            data: { name: payload.name }
          });
          break;

        case 'get-middleware':
          result = await client.execute({
            action: 'get-middleware',
            data: { name: payload.name }
          });
          break;

        case 'save-middleware':
          result = await client.execute({
            action: 'save-middleware',
            data: { name: payload.name, definition: payload.definition }
          });
          break;

        case 'remove-middleware':
          result = await client.execute({
            action: 'remove-middleware',
            data: { name: payload.name }
          });
          break;

        case 'list-plugins':
          result = await client.execute({ action: 'list-plugins' });
          break;

        case 'create-plugin':
          result = await client.execute({
            action: 'create-plugin',
            data: { pluginName: payload.pluginName }
          });
          break;

        case 'get-plugin':
          result = await client.execute({
            action: 'get-plugin',
            data: { pluginName: payload.pluginName }
          });
          break;

        case 'save-plugin':
        case 'update-plugin':
          result = await client.execute({
            action: 'save-plugin',
            data: payload.code === undefined
              ? { pluginName: payload.pluginName }
              : { pluginName: payload.pluginName, code: payload.code }
          });
          break;

        case 'remove-plugin':
          result = await client.execute({
            action: 'remove-plugin',
            data: { pluginName: payload.pluginName }
          });
          break;

        case 'rename-plugin':
          result = await client.execute({
            action: 'rename-plugin',
            data: { pluginName: payload.pluginName, newName: payload.newName }
          });
          break;

        case 'list-packages':
          result = await client.execute({ action: 'list-packages', data: {} });
          break;

        case 'install-package':
          result = await client.execute({
            action: 'install-package',
            data: { packageName: payload.packageName }
          });
          break;

        case 'remove-package':
          result = await client.execute({
            action: 'remove-package',
            data: { packageName: payload.packageName }
          });
          break;

        case 'run-api':
          result = await client.execute({
            action: 'run-api',
            data: { name: payload.name, input: payload.input }
          });
          break;

        case 'shell-command':
          if (!this.options.allowShellCommands) {
            throw new Error('Shell commands are disabled over the WebSocket proxy');
          }
          result = await this.executeShellCommand(payload.command);
          break;

        default:
          throw new Error(`Unknown action: ${action}`);
      }

      // Send response back to browser
      this.sendResponse(session.ws, id, action, 'OK', result);

    } catch (error: any) {
      this.logger.error?.(`Error executing ${action}:`, error);
      this.sendResponse(session.ws, id, action, 'ERROR', error.message);
    }
  }

  /**
   * Send response to browser
   */
  private sendResponse(ws: WebSocket, id: number | undefined, action: string, message: string, data?: any) {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      console.error('Cannot send response - WebSocket not ready:', { 
        exists: !!ws, 
        readyState: ws?.readyState,
        expectedState: WebSocket.OPEN 
      });
      this.logger.error?.('Cannot send response: WebSocket not ready');
      return;
    }

    const response = {
      id,
      action,
      message,
      data,
    };

    console.log('Sending response to browser:', response);
    this.logger.info?.('Sending response to browser:', { id, action, message });
    
    try {
      ws.send(JSON.stringify(response));
      console.log('Response sent successfully via ws.send()');
      this.logger.info?.('Response sent successfully');
    } catch (error) {
      console.error('Failed to send response:', error);
      this.logger.error?.('Failed to send response:', error);
    }
  }

  /**
   * Send error to browser
   */
  private sendError(ws: WebSocket, id: number | undefined, error: string) {
    this.sendResponse(ws, id, 'error', 'ERROR', error);
  }

  /**
   * Execute shell command
   */
  private async executeShellCommand(command: string): Promise<{ stdout: string; stderr: string }> {
    try {
      this.logger.info?.(`Executing shell command: ${command}`);

      // Security: limit command length
      if (command.length > 1000) {
        throw new Error('Command too long');
      }

      const { stdout, stderr } = await execPromise(command, {
        timeout: 30000, // 30 second timeout
        maxBuffer: 1024 * 1024, // 1MB buffer
        cwd: process.cwd()
      });

      return {
        stdout: stdout || '',
        stderr: stderr || ''
      };
    } catch (error: any) {
      this.logger.error?.('Shell command failed:', error);
      return {
        stdout: '',
        stderr: error.message || String(error)
      };
    }
  }

  /**
   * Handle connection close
   */
  private handleClose(session: ClientSession) {
    this.logger.info?.('WebSocket connection closed');

    if (session.client) {
      try {
        session.client.destroy();
      } catch (error) {
        this.logger.error?.('Error destroying client:', error);
      }
      session.client = null;
    }

    this.sessions.delete(session.ws);
  }

  /**
   * Stop the WebSocket proxy server
   */
  async stop(): Promise<void> {
    return new Promise((resolve) => {
      // Close all sessions
      this.sessions.forEach((session) => {
        if (session.client) {
          try {
            session.client.destroy();
          } catch (error) {
            this.logger.error?.('Error destroying client:', error);
          }
        }
        session.ws.close();
      });

      this.sessions.clear();

      if (this.wss) {
        this.wss.close(() => {
          this.logger.info?.('WebSocket proxy stopped');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

/**
 * Create and start a WebSocket proxy server
 */
export async function createWebSocketProxy(options: ProxyOptions): Promise<WebSocketProxy> {
  const proxy = new WebSocketProxy(options);
  await proxy.start();
  return proxy;
}

export default createWebSocketProxy;
