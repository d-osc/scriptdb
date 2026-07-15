import * as net from "net";
import * as tls from "tls";
import { URL } from "url";
import * as crypto from "crypto";

type Action = 'script-code' | 'save-db' | 'remove-db' | 'rename-db' | 'login' | 'logout' | 'get-info' | 'list-dbs' | 'create-db' | 'update-db' | 'get-db' | 'shell-command' | 'string' | 'build-docker-image' | 'list-docker-images' | 'list-docker-containers' | 'run-docker-image' | 'stop-docker-container' | 'remove-docker-image';

interface DataOptions {
    code?: string | any;
    databaseName?: string | any;
    token?: string | any;
    username?: string | any;
    password?: string | any;
    oauthToken?: string | any;
    newName?: string | any;
}

interface PayloadOptions {
    id?: number;
    action?: Action;
    data?: DataOptions;
}
// Type definitions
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
    socketTimeout?: number;
    retries?: number;
    retryDelay?: number;
    tlsOptions?: tls.TlsOptions;
    frame?: 'ndjson' | 'length-prefix';
    preferLengthPrefix?: boolean;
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
    oauthToken?: string;
    tokenRefresh?: () => Promise<{ token: string; expiresAt?: number }>;
    transport?: 'tcp' | 'ws';
}

interface PendingRequest {
    resolve: (value: any) => void;
    reject: (error: Error) => void;
    timer: NodeJS.Timeout | null;
    onLog?: (line: string) => void;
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

// Minimal no-op logger
const noopLogger = {
    debug: () => { },
    info: () => { },
    warn: () => { },
    error: () => { },
};

export class ScriptDBClient {
    // Properties
    private options: ClientOptions;
    private socketTimeout: number = 0;
    private maxMessageSize: number = 0;
    private _mask: (obj: any) => any = () => { };
    private _maskArgs: (args: any[]) => any[] = () => [];
    private logger?: Logger = {};
    private secure: boolean = true;
    private requestTimeout: number = 0;
    private retries: number = 0;
    private retryDelay: number = 0;
    private frame: 'ndjson' | 'length-prefix' = 'ndjson';
    private uri: string = '';
    private protocolName: string = '';
    private username: string | null = null;
    private password: string | null = null;
    private oauthToken: string | null = null;
    private host: string = '';
    private port: number = 0;
    private database: string | null = null;
    private client: any = null;
    private transport: 'tcp' | 'ws' = 'tcp';
    private wsPath: string = '/';
    private buffer: Buffer = Buffer.alloc(0);
    private _nextId: number = 1;
    private _pending: Map<number, PendingRequest> = new Map();
    private _maxPending: number = 0;
    private _maxQueue: number = 0;
    private _pendingQueue: QueuedRequest[] = [];
    private _connected: boolean = false;
    private _authenticating: boolean = false;
    private token: string | null = null;
    private _currentRetries: number = 0;
    private tokenExpiry: number | null = null;
    private _destroyed: boolean = false;
    private _reconnectTimer: NodeJS.Timeout | null = null;
    private signing: { secret: string; algorithm?: string } | null = null;
    private _stringify: (obj: any) => string = JSON.stringify;
    private ready: Promise<any> = Promise.resolve();
    private _resolveReadyFn: ((value: any) => void) | null = null;
    private _rejectReadyFn: ((err: Error) => void) | null = null;
    private _connecting: Promise<any> | null = null;
    private _authPendingId: number | null = null;

    /**
     * Create a new client. Do NOT auto-connect in constructor — call connect()
     * @param uri - Connection URI
     * @param options - Client options
     * @param options.secure - use TLS
     * @param options.logger - { debug, info, warn, error }
     * @param options.requestTimeout - Request timeout in ms
     * @param options.retries - Reconnection retries
     * @param options.retryDelay - Initial retry delay in ms
     * @param options.tlsOptions - Passed to tls.connect when secure
     */
    constructor(uri: string, options: ClientOptions = {}) {
        if (!uri || typeof uri !== "string") throw new Error("uri required");
        this.options = Object.assign({}, options);
        // sensible default socket timeout (ms). 0 = disabled (no socket timeout)
        this.socketTimeout = Number.isFinite(this.options.socketTimeout)
            ? this.options.socketTimeout!
            : 0;
        // sensible default max message size (bytes)
        this.maxMessageSize = Number.isFinite(this.options.maxMessageSize)
            ? this.options.maxMessageSize!
            : 5 * 1024 * 1024; // 5MB

        // masking helper (used to hide tokens/passwords from logs)
        this._mask = (obj) => {
            try {
                if (!obj || typeof obj !== "object") return obj;
                const copy = Array.isArray(obj) ? obj.slice() : Object.assign({}, obj);
                if (copy.token) copy.token = "****";
                if (copy.password) copy.password = "****";
                if (copy.oauthToken) copy.oauthToken = "****";
                if (copy.data && copy.data.password) copy.data.password = "****";
                if (copy.data && copy.data.oauthToken) copy.data.oauthToken = "****";
                return copy;
            } catch (e) {
                return obj;
            }
        };

        // helper to mask any arguments passed to logger methods
        const rawLogger =
            this.options.logger && typeof this.options.logger === "object"
                ? this.options.logger
                : noopLogger;
        this._maskArgs = (args) => {
            return args.map((a) => {
                if (!a) return a;
                if (typeof a === "string") return a;
                return this._mask(a);
            });
        };

        // wrapper logger that masks sensitive fields in objects before delegating
        this.logger = {
            debug: (...args) =>
                rawLogger.debug && rawLogger.debug(...this._maskArgs(args)),
            info: (...args) =>
                rawLogger.info && rawLogger.info(...this._maskArgs(args)),
            warn: (...args) =>
                rawLogger.warn && rawLogger.warn(...this._maskArgs(args)),
            error: (...args) =>
                rawLogger.error && rawLogger.error(...this._maskArgs(args)),
        };
        // secure by default; warn if user explicitly disables secure
        this.secure =
            typeof this.options.secure === "boolean" ? !!this.options.secure : true;
        if (!this.secure)
            this.logger.warn?.(
                "Warning: connecting in insecure mode (secure=false). This is not recommended."
            );
        // By default do not set a per-request timeout (0 = disabled).
        this.requestTimeout = Number.isFinite(this.options.requestTimeout)
            ? this.options.requestTimeout!
            : 0;
        this.retries = Number.isFinite(this.options.retries)
            ? this.options.retries!
            : 3;
        this.retryDelay = Number.isFinite(this.options.retryDelay)
            ? this.options.retryDelay!
            : 1000;
        // framing: 'ndjson' (default) or 'length-prefix'. If the caller prefers higher throughput
        // they can set options.preferLengthPrefix = true or options.frame = 'length-prefix'.
        this.frame =
            this.options.frame === "length-prefix" || this.options.preferLengthPrefix
                ? "length-prefix"
                : "ndjson";

        // Validate and parse URI - only accept scriptdb:// protocol
        let parsed;
        try {
            parsed = new URL(uri);
        } catch (e) {
            throw new Error("Invalid uri");
        }

        // Validate protocol — accept scriptdb:, scriptdb+ws:, scriptdb+wss:
        const protocol = parsed.protocol || "";
        if (protocol !== "scriptdb:" && protocol !== "scriptdb+ws:" && protocol !== "scriptdb+wss:") {
            throw new Error("URI must use scriptdb://, scriptdb+ws://, or scriptdb+wss:// protocol");
        }

        // Resolve transport: URI scheme wins over options.transport
        if (protocol === "scriptdb+ws:" || protocol === "scriptdb+wss:") {
            this.transport = "ws";
            this.secure = protocol === "scriptdb+wss:";
        } else if (typeof this.options.transport === "string") {
            this.transport = this.options.transport;
        }

        this.uri = uri;
        this.protocolName = parsed.protocol
            ? parsed.protocol.replace(":", "")
            : "scriptdb";
        // prefer explicit credentials passed in options over credentials embedded in the URI
        this.username =
            (typeof this.options.username === "string"
                ? this.options.username
                : parsed.username) || null;
        this.password =
            (typeof this.options.password === "string"
                ? this.options.password
                : parsed.password) || null;
        this.oauthToken = typeof this.options.oauthToken === "string"
            ? this.options.oauthToken
            : null;
        if (parsed.username && !(typeof this.options.username === "string")) {
            this.logger.warn?.(
                "Credentials found in URI — consider passing credentials via options instead of embedding in URI"
            );
        }
        // do not keep credentials in the stored URI representation
        try {
            parsed.username = "";
            parsed.password = "";
            this.uri = parsed.toString();
        } catch (e) {
            // fallback to original uri
            this.uri = uri;
        }
        this.host = parsed.hostname || "localhost";
        if (this.transport === "ws") {
            // WS defaults: 80 for ws://, 443 for wss:// (reverse-proxy friendly)
            // pathname is the WS endpoint path, not a database name
            if (parsed.port) {
                this.port = parseInt(parsed.port, 10);
            } else {
                this.port = this.secure ? 443 : 80;
            }
            this.wsPath = parsed.pathname && parsed.pathname.length > 0 ? parsed.pathname : "/";
            this.database = null;
        } else {
            this.port = parsed.port ? parseInt(parsed.port, 10) : 9243;
            this.database =
                parsed.pathname && parsed.pathname.length > 1
                    ? parsed.pathname.slice(1)
                    : null;
        }

        // internal state
        this.client = null;
        this.buffer = Buffer.alloc(0);
        this._nextId = 1; // request id generator
        this._pending = new Map(); // id -> {resolve,reject,timer}
        this._maxPending = Number.isFinite(this.options.maxPending)
            ? this.options.maxPending!
            : 100;
        this._maxQueue = Number.isFinite(this.options.maxQueue)
            ? this.options.maxQueue!
            : 1000;
        this._pendingQueue = []; // queued requests when pending >= max
        this._connected = false;
        this._authenticating = false;
        this.token = null;
        this._currentRetries = 0;
        this.tokenExpiry = null; // ms timestamp when token expires
        this._destroyed = false;
        this._reconnectTimer = null;

        // signing options: { secret: '...', algorithm: 'sha256' }
        this.signing =
            this.options.signing && this.options.signing.secret
                ? this.options.signing
                : null;

        // fast stringify support: allow user to pass a custom stringify function (e.g. fast-json-stringify)
        this._stringify =
            typeof this.options.stringify === "function"
                ? this.options.stringify
                : JSON.stringify;

        // ready promise lifecycle managed by helpers to avoid race conditions
        this._createReady();
    }

    _createReady() {
        this.ready = new Promise((resolve, reject) => {
            this._resolveReadyFn = resolve;
            this._rejectReadyFn = reject;
        });
        this.ready.catch(() => { });
    }

    _resolveReady(value: any) {
        if (this._resolveReadyFn) {
            try {
                this._resolveReadyFn(value);
            } catch (e) { }
            this._resolveReadyFn = null;
            this._rejectReadyFn = null;
        }
    }

    _rejectReady(err: Error) {
        if (this._rejectReadyFn) {
            // Use process.nextTick to defer the rejection, preventing unhandled errors
            // when called from event handlers
            const rejectFn = this._rejectReadyFn;
            this._resolveReadyFn = null;
            this._rejectReadyFn = null;

            process.nextTick(() => {
                try {
                    rejectFn(err);
                } catch (e) {
                    // Silently ignore - promise already rejected
                }
            });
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
    connect() {
        // avoid double connect
        if (this._connecting) return this._connecting;

        if (this.transport === 'ws') {
            this._connecting = new Promise((resolve, reject) => {
                this._wsConnect(resolve, reject);
            }).catch((err) => {
                this._connecting = null;
                throw err;
            });
            return this._connecting;
        }

        this._connecting = new Promise((resolve, reject) => {
            const opts = { host: this.host, port: this.port };
            const onConnect = () => {
                console.log("ScriptDBClient: Connected to server at", opts.host, opts.port);
                this.logger?.info?.("Connected to server");
                this._connected = true;
                this._currentRetries = 0;
                console.log("ScriptDBClient: Setting up listeners...");
                this._setupListeners();
                console.log("ScriptDBClient: Authenticating...");
                this.authenticate()
                    .then(() => {
                        // reset pending queue processing after auth
                        this._processQueue();
                        resolve(this);
                    })
                    .catch((err) => {
                        reject(err);
                    });
            };

            try {
                if (this.secure) {
                    // Create a separate object for host and port to avoid type conflicts
                    const connectionOpts = { host: opts.host, port: opts.port };
                    const tlsOptions: any = Object.assign(
                        {},
                        this.options.tlsOptions || {},
                        connectionOpts
                    );
                    // safe default
                    if (typeof tlsOptions.rejectUnauthorized === "undefined")
                        tlsOptions.rejectUnauthorized = true;
                    this.client = tls.connect(tlsOptions as tls.ConnectionOptions, onConnect);
                } else {
                    this.client = net.createConnection(opts, onConnect);
                }
            } catch (e) {
                const error = e as Error;
                this.logger?.error?.("Connection failed", error.message);
                // reject ready if present and clear handlers
                this._rejectReady(error);
                // make sure ready is recreated on next attempt
                this._createReady();
                // allow future connect attempts
                this._connecting = null;
                return reject(error);
            }

            // Guard against client not being set (shouldn't happen, but TypeScript needs it)
            if (!this.client) {
                const error = new Error("Failed to create client socket");
                this.logger?.error?.("Connection failed", error.message);
                this._connecting = null;
                return reject(error);
            }

            // attach top-level handlers for errors/close to trigger reconnect logic
            const onError = (err: Error) => {
                this.logger?.error?.(
                    "Client socket error:",
                    err && err.message ? err.message : err
                );
                this._handleDisconnect(err);
            };
            const onClose = (hadError: boolean) => {
                this.logger?.info?.("Server closed connection");
                // Don't pass error to avoid double error throwing
                this._handleDisconnect(null);
            };
            this.client.on("error", onError);
            this.client.on("close", onClose);
            // socket timeouts
            if (this.socketTimeout > 0 && this.client) {
                this.client.setTimeout(this.socketTimeout);
                this.client.on("timeout", () => {
                    this.logger?.warn?.("Socket timeout, destroying connection");
                    try {
                        this.client?.destroy();
                    } catch (e) { }
                });
            }
        }).catch((err) => {
            // Ensure errors are properly propagated without additional throwing
            this._connecting = null;
            throw err;
        });

        return this._connecting;
    }

    /**
     * WebSocket transport: open connection, authenticate, wire message handlers.
     * Lazy-loads `ws` so TCP-only users don't pay the dep cost.
     */
    private async _wsConnect(resolve: (v: any) => void, reject: (e: any) => void) {
        let WebSocketImpl: any;
        try {
            WebSocketImpl = (await import('ws')).default;
        } catch (e: any) {
            const err = new Error(
                "WebSocket transport requires the 'ws' package. Install it with `bun add ws` or `npm install ws`."
            );
            this._connecting = null;
            reject(err);
            return;
        }

        const url = `${this.secure ? 'wss' : 'ws'}://${this.host}:${this.port}${this.wsPath}`;
        this.logger?.info?.(`Connecting via WebSocket to ${url}`);
        let ws: any;
        try {
            ws = new WebSocketImpl(url);
        } catch (e: any) {
            this._connecting = null;
            reject(e);
            return;
        }
        this.client = ws as any;

        const onError = (err: Error) => {
            this.logger?.error?.("WebSocket error:", err && err.message ? err.message : err);
            this._handleDisconnect(err);
        };
        const onClose = () => {
            this.logger?.info?.("WebSocket closed");
            this._handleDisconnect(null);
        };
        const onOpen = () => {
            this.logger?.info?.("WebSocket connected");
            this._connected = true;
            this._currentRetries = 0;
            this._setupWsListeners();
            this.authenticate()
                .then(() => {
                    this._processQueue();
                    resolve(this);
                })
                .catch((err: any) => {
                    reject(err);
                });
        };

        ws.on('open', onOpen);
        ws.on('error', onError);
        ws.on('close', onClose);
    }

    /**
     * WebSocket message handler — one WS text message = one parsed JSON object.
     * Reuses _handleMessage so all routing logic stays transport-agnostic.
     */
    private _setupWsListeners() {
        if (!this.client) return;
        const ws = this.client as any;
        ws.on('message', (raw: Buffer | ArrayBuffer | Buffer[]) => {
            if (this._destroyed) return;
            let text: string;
            if (Buffer.isBuffer(raw)) {
                text = raw.toString('utf8');
            } else if (raw instanceof ArrayBuffer) {
                text = Buffer.from(raw).toString('utf8');
            } else if (Array.isArray(raw)) {
                text = Buffer.concat(raw as Buffer[]).toString('utf8');
            } else {
                text = String(raw);
            }
            let msg: any;
            try {
                msg = JSON.parse(text);
            } catch (e: any) {
                this.logger?.warn?.('Received malformed WS message:', e && e.message ? e.message : e);
                return;
            }
            if (!msg || typeof msg !== 'object') return;
            this._handleMessage(msg);
        });
    }

    _setupListeners() {
        if (!this.client) return;
        if (this.transport === 'ws') return; // WS listeners wired in _setupWsListeners
        console.log("ScriptDBClient _setupListeners: called, client exists:", !!this.client);
        // clear any previous data listeners and reset buffer
        this.client.removeAllListeners("data");
        this.buffer = Buffer.alloc(0);

        console.log("ScriptDBClient _setupListeners: frame mode:", this.frame);

        // Parser depends on framing
        if (this.frame === "length-prefix") {
            // length-prefixed framing: [uint32BE length][payload]
            this.client.on("data", (chunk: Buffer) => {
                if (!Buffer.isBuffer(chunk)) {
                    try {
                        chunk = Buffer.from(chunk);
                    } catch (e) {
                        return;
                    }
                }
                // fast path: append and scan (we keep concat here for simplicity)
                this.buffer = Buffer.concat([this.buffer, chunk]);
                while (this.buffer.length >= 4) {
                    const len = this.buffer.readUInt32BE(0);
                    // enforce max message/frame size
                    if (len > this.maxMessageSize) {
                        this.logger?.error?.(
                            "Incoming length-prefixed frame exceeds maxMessageSize — closing connection"
                        );
                        try {
                            this.client?.destroy();
                        } catch (e) { }
                        return;
                    }
                    if (this.buffer.length < 4 + len) break;
                    const payload = this.buffer.slice(4, 4 + len);
                    this.buffer = this.buffer.slice(4 + len);
                    let msg;
                    try {
                        msg = JSON.parse(payload.toString("utf8"));
                    } catch (e) {
                        this.logger?.error?.(
                            "Invalid JSON frame",
                            e && (e as Error).message ? (e as Error).message : e
                        );
                        continue;
                    }
                    // validate schema
                    if (!msg || typeof msg !== "object") continue;
                    const validSchema =
                        (typeof msg.id === "undefined" || typeof msg.id === "number") &&
                        (typeof msg.action === "string" ||
                            typeof msg.action === "undefined") &&
                        (typeof msg.command === "string" ||
                            typeof msg.command === "undefined") &&
                        (typeof msg.message === "string" ||
                            typeof msg.message === "undefined") &&
                        (typeof msg.data === "object" ||
                            typeof msg.data === "undefined" ||
                            msg.data === null);
                    if (!validSchema) {
                        this.logger?.warn?.("Message failed schema validation — ignoring");
                        continue;
                    }
                    this._handleMessage(msg);
                }
            });
        } else {
            // Buffer-aware NDJSON parser: avoid repeated string concatenation
            console.log("ScriptDBClient _setupListeners: Setting up NDJSON data listener");
            this.client.on("data", (chunk: Buffer) => {
                console.log("ScriptDBClient: Received data chunk, length:", chunk.length);
                if (!Buffer.isBuffer(chunk)) {
                    try {
                        chunk = Buffer.from(chunk);
                    } catch (e) {
                        return;
                    }
                }

                // If buffer is empty and chunk contains no trailing partial line, avoid concat
                const idxLastNewline = chunk.indexOf(0x0a);
                if (this.buffer.length === 0 && idxLastNewline === chunk.length - 1) {
                    // chunk ends with newline and no previous partial: process in-place
                    let start = 0;
                    let idx;
                    while ((idx = chunk.indexOf(0x0a, start)) !== -1) {
                        const lineBuf = chunk.slice(start, idx);
                        start = idx + 1;
                        if (lineBuf.length === 0) continue;
                        let msg;
                        try {
                            msg = JSON.parse(lineBuf.toString("utf8"));
                        } catch (e: any) {
                            this.logger?.error?.(
                                "Invalid JSON from server",
                                e && e.message ? e.message : e
                            );
                            continue;
                        }
                        // schema check
                        if (!msg || typeof msg !== "object") continue;
                        const validSchema =
                            (typeof msg.id === "undefined" || typeof msg.id === "number") &&
                            (typeof msg.action === "string" ||
                                typeof msg.action === "undefined") &&
                            (typeof msg.command === "string" ||
                                typeof msg.command === "undefined") &&
                            (typeof msg.message === "string" ||
                                typeof msg.message === "undefined");
                        if (!validSchema) continue;
                        this._handleMessage(msg);
                    }
                    return;
                }

                // fallback: append chunk to buffer (infrequent), then scan
                this.buffer = Buffer.concat([this.buffer, chunk]);

                // enforce max message size
                // enforce max message size using configured value
                if (this.buffer.length > this.maxMessageSize) {
                    this.logger?.error?.(
                        "Incoming message exceeds maxMessageSize — closing connection"
                    );
                    try {
                        this.client?.destroy();
                    } catch (e) { }
                    return;
                }

                let idx;
                while ((idx = this.buffer.indexOf(0x0a)) !== -1) {
                    const lineBuf = this.buffer.slice(0, idx);
                    this.buffer = this.buffer.slice(idx + 1);
                    if (lineBuf.length === 0) continue;
                    let msg;
                    try {
                        msg = JSON.parse(lineBuf.toString("utf8"));
                    } catch (e: any) {
                        this.logger?.error?.(
                            "Invalid JSON from server",
                            e && (e as Error).message ? (e as Error).message : e
                        );
                        continue;
                    }

                    const validSchema =
                        (typeof msg.id === "undefined" || typeof msg.id === "number") &&
                        (typeof msg.action === "string" ||
                            typeof msg.action === "undefined") &&
                        (typeof msg.command === "string" ||
                            typeof msg.command === "undefined") &&
                        (typeof msg.message === "string" ||
                            typeof msg.message === "undefined");
                    if (!validSchema) {
                        this.logger?.warn?.("Message failed schema validation — ignoring");
                        continue;
                    }

                    this._handleMessage(msg);
                }
            });
        }
    }

    /**
     * Transport-aware send: builds the payload object from base + id + token,
     * then dispatches to TCP (framed buffer via _buildFinalBuffer) or WS (raw JSON text frame).
     * Note: signing is TCP-only (server wsProxy doesn't process signed envelopes).
     */
    async _sendPayload(payloadBase: Message, id: number): Promise<void> {
        if (this.transport === 'ws') {
            if (!this.client || !this._connected)
                throw new Error("Not connected");
            const payloadObj: Message = Object.assign(
                { id, action: payloadBase.action },
                payloadBase.data !== undefined ? { data: payloadBase.data } : {}
            );
            if (this.token) payloadObj.token = this.token;
            const ws = this.client as any;
            return new Promise((resolve, reject) => {
                ws.send(JSON.stringify(payloadObj), (err?: Error) => {
                    if (err) reject(err); else resolve();
                });
            });
        }
        const buf = this._buildFinalBuffer(payloadBase, id);
        return this._write(buf);
    }

    // build the final buffer for sending using current token and signing settings
    _buildFinalBuffer(payloadBase: Message, id: number) {
        // payloadBase is { action, data }
        const payloadObj: Message = Object.assign(
            { id, action: payloadBase.action },
            payloadBase.data !== undefined ? { data: payloadBase.data } : {}
        );
        // attach current token at send time
        if (this.token) payloadObj.token = this.token;

        const payloadStr = this._stringify(payloadObj);

        if (this.signing && this.signing.secret) {
            const hmac = crypto.createHmac(
                this.signing.algorithm || "sha256",
                this.signing.secret
            );
            hmac.update(payloadStr);
            const sig = hmac.digest("hex");
            const envelope = { id, signature: sig, payload: payloadObj };
            const envelopeStr = this._stringify(envelope);
            if (this.frame === "length-prefix") {
                const body = Buffer.from(envelopeStr, "utf8");
                const buf = Buffer.allocUnsafe(4 + body.length);
                buf.writeUInt32BE(body.length, 0);
                body.copy(buf, 4);
                return buf;
            }
            return Buffer.from(envelopeStr + "\n", "utf8");
        }

        // no signing
        if (this.frame === "length-prefix") {
            const body = Buffer.from(payloadStr, "utf8");
            const buf = Buffer.allocUnsafe(4 + body.length);
            buf.writeUInt32BE(body.length, 0);
            body.copy(buf, 4);
            return buf;
        }
        return Buffer.from(payloadStr + "\n", "utf8");
    }

    _handleMessage(msg: Message) {
        console.log('ScriptDBClient _handleMessage:', JSON.stringify(msg));
        console.log('ScriptDBClient _handleMessage msg.id:', msg.id, 'msg.action:', msg.action, 'msg.command:', (msg as any).command, 'msg.message:', msg.message);

        // message with id for request/response mapping (check this FIRST)
        if (msg && typeof msg.id !== "undefined") {
            console.log('Handling message with id:', msg.id, 'action:', msg.action, 'message:', msg.message);
            const pending = this._pending.get(msg.id);
            if (!pending) {
                console.log('No pending request for id', msg.id, 'pending map size:', this._pending.size);
                this.logger?.debug?.("No pending request for id", msg.id);
                return;
            }
            const { resolve, reject, timer } = pending;
            if (timer) clearTimeout(timer);
            this._pending.delete(msg.id);
            // process next queued request if any
            this._processQueue();

            // Intermediate build-log stream: route to callback without resolving.
            if (msg.message === "BUILD_LOG") {
                // re-register pending since we just deleted it
                this._pending.set(msg.id, pending);
                if (pending.onLog && typeof (msg as any).data?.log === "string") {
                    try {
                        pending.onLog((msg as any).data.log);
                    } catch (e) {
                        this.logger?.error?.("onLog callback failed:", e);
                    }
                }
                return;
            }

            // Handle login responses with id
            if (msg.action === "login" || msg.command === "login") {
                console.log('Processing login response with id');
                if (msg.message === "AUTH OK") {
                    console.log('AUTH OK - setting token and resolving');
                    this.token = msg.data && msg.data.token ? msg.data.token : null;
                    this._resolveReady(null);
                    return resolve(msg.data);
                } else {
                    console.log('AUTH FAILED:', msg.data);
                    this._rejectReady(new Error("Authentication failed"));
                    const errorMsg = msg.data || "Authentication failed";
                    // Close the connection after receiving AUTH FAIL
                    try {
                        this.client?.end();
                    } catch (e) { }
                    return reject(new Error(typeof errorMsg === 'string' ? errorMsg : "Authentication failed"));
                }
            }

            if ((msg.action === "script-code" || msg.command === "script-code") && msg.message === "OK")
                return resolve(msg.data);
            if ((msg.action === "script-code" || msg.command === "script-code") && msg.message === "ERROR")
                return reject(new Error(typeof msg.data === 'string' ? msg.data : "Server returned ERROR"));

            // Handle create-db responses
            if (msg.action === "create-db" && msg.message === "SUCCESS")
                return resolve(msg.data);
            if (msg.action === "create-db" && msg.message === "ERROR")
                return reject(new Error(typeof msg.data === 'string' ? msg.data : "Failed to create database"));

            // Default: resolve for OK/SUCCESS, reject for ERROR
            if (msg.message === "OK" || msg.message === "SUCCESS") {
                return resolve(msg.data);
            } else if (msg.message === "ERROR") {
                return reject(new Error(typeof msg.data === 'string' ? msg.data : "Request failed"));
            }

            return reject(new Error("Invalid response from server"));
        }

        // otherwise, unhandled message
        console.log('Unhandled message:', msg);
        this.logger?.debug?.("Unhandled message from server", this._mask(msg));
    }

    authenticate() {
        if (this._authenticating)
            return Promise.reject(new Error("Already authenticating"));
        this._authenticating = true;

        return new Promise((resolve, reject) => {
            const id = this._nextId++;
            // For WS transport, wsProxy expects `secure` flag in login data
            // (`secure: true` = authenticated mode, `secure: false` = anonymous).
            // TCP path omits it (TCP server handles auth differently).
            const loginData: any = {
                username: this.username,
                password: this.password,
                oauthToken: this.oauthToken,
            };
            if (this.transport === 'ws') {
                loginData.secure = !!this.oauthToken || !!(this.username && this.password);
            }
            const payload: Message = {
                id,
                action: "login",
                data: loginData,
            };

            // create a timer only when requestTimeout is enabled (>0)
            let timer: any = null;
            if (this.requestTimeout > 0) {
                timer = setTimeout(() => {
                    this._pending.delete(id);
                    this._authenticating = false;
                    reject(new Error("Auth timeout"));
                    this.close();
                }, this.requestTimeout);
            }

            this._pending.set(id, {
                resolve: (data: any) => {
                    if (timer) clearTimeout(timer);
                    this._authenticating = false;
                    // server may still send a login message; set token if present
                    if (data && (data as any).token) this.token = (data as any).token;
                    resolve(data);
                },
                reject: (err: any) => {
                    if (timer) clearTimeout(timer);
                    this._authenticating = false;
                    reject(err);
                },
                timer,
            });

            try {
                // Transport-aware send. Auth payload already has id+action+data,
                // and transport=ws needs raw JSON (no token, no signing, no NDJSON newline).
                if (this.transport === 'ws') {
                    if (!this.client || !this._connected)
                        throw new Error("Not connected");
                    const ws = this.client as any;
                    ws.send(JSON.stringify(payload), (err?: Error) => {
                        if (err) {
                            if (timer) clearTimeout(timer);
                            this._pending.delete(id);
                            this._authenticating = false;
                            reject(err);
                        }
                    });
                } else {
                    // use _write to respect backpressure
                    const buf = Buffer.from(JSON.stringify(payload) + "\n", "utf8");
                    this._write(buf).catch((err: any) => {
                        if (timer) clearTimeout(timer);
                        this._pending.delete(id);
                        this._authenticating = false;
                        reject(err);
                    });
                }
            } catch (e: any) {
                clearTimeout(timer);
                this._pending.delete(id);
                this._authenticating = false;
                reject(e);
            }
        })
            .then((data: any) => {
                // mark ready if token present
                if (data && (data as any).token) {
                    this.token = (data as any).token;
                    this._resolveReady(null);
                }
                return data;
            })
            .catch((err: any) => {
                this._rejectReady(err);
                throw err;
            });
    }

    // internal write helper that respects backpressure
    _write(buf: any): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            if (!this.client || !this._connected)
                return reject(new Error("Not connected"));
            try {
                const ok = this.client.write(buf, (err: any) => {
                    if (err) return reject(err);
                    resolve(undefined);
                });
                if (!ok) {
                    // wait for drain
                    this.client.once("drain", () => resolve(undefined));
                }
                // if ok was true, the callback above resolves
            } catch (e) {
                reject(e);
            }
        });
    }

    async _processQueue() {
        while (
            this._pending.size < this._maxPending &&
            this._pendingQueue.length > 0
        ) {
            const item: any = this._pendingQueue.shift();
            const { payloadBase, id, resolve, reject, timer, onLog } = item;
            // ensure token valid or attempt refresh
            if (this.tokenExpiry && Date.now() >= this.tokenExpiry) {
                const refreshed = await this._maybeRefreshToken();
                if (!refreshed) {
                    clearTimeout(timer);
                    try {
                        reject(new Error("Token expired and refresh failed"));
                    } catch (e) { }
                    continue;
                }
            }

            // register pending before writing so that responses arriving quickly are handled
            this._pending.set(id, { resolve, reject, timer, onLog });
            // send via transport-aware dispatch (builds buffer for TCP, raw JSON for WS)
            try {
                await this._sendPayload(payloadBase, id);
            } catch (e) {
                clearTimeout(timer);
                this._pending.delete(id);
                try {
                    reject(e);
                } catch (er) { }
            }
        }
    }

    /**
     * Execute a command. Supports concurrent requests via request id mapping.
     * Returns a Promise resolved with response.data or rejected on ERROR/timeout.
     */
    async execute(payload: Message, options?: { onLog?: (line: string) => void }) {
        // wait until authenticated
        try {
            await this.ready;
        } catch (err: any) {
            throw new Error(
                "Not authenticated: " + (err && err.message ? err.message : err)
            );
        }

        if (!this.token) throw new Error("Not authenticated");

        const id = this._nextId++;

        // payloadBase stored in queue; final buffer will be built at send time
        const payloadBase: PayloadOptions = { action: payload.action, data: payload.data };

        // if token expired, try refresh before proceeding
        if (this.tokenExpiry && Date.now() >= this.tokenExpiry) {
            const refreshed = await this._maybeRefreshToken();
            if (!refreshed) throw new Error("Token expired");
        }

        return new Promise((resolve, reject) => {
            // create request timer only if requestTimeout > 0
            let timer: any = null;
            if (this.requestTimeout > 0) {
                timer = setTimeout(() => {
                    if (this._pending.has(id)) {
                        this._pending.delete(id);
                        reject(new Error("Request timeout"));
                    }
                }, this.requestTimeout);
            }

            // if too many pending, queue this request
            if (this._pending.size >= this._maxPending) {
                if (this._pendingQueue.length >= this._maxQueue) {
                    if (timer) clearTimeout(timer);
                    return reject(new Error("Pending queue full"));
                }
                // enqueue payload base so we don't store tokens in the queue
                this._pendingQueue.push({ payloadBase, id, resolve, reject, timer, onLog: options?.onLog });
                // try to process queue (async)
                this._processQueue().catch(() => { });
                return;
            }

            // register pending before writing so that responses arriving quickly are handled
            this._pending.set(id, { resolve, reject, timer, onLog: options?.onLog });
            // send via transport-aware dispatch (builds buffer for TCP, raw JSON for WS)
            this._sendPayload(payloadBase, id).catch((e) => {
                if (timer) clearTimeout(timer);
                this._pending.delete(id);
                reject(e);
            });
        });
    }
    /**
     * Attempt to refresh token using provided tokenRefresh option if token expired.
     * options.tokenRefresh should be async function that returns { token, expiresAt }
     */
    async _maybeRefreshToken() {
        if (
            !this.options.tokenRefresh ||
            typeof this.options.tokenRefresh !== "function"
        )
            return false;
        try {
            const res = await this.options.tokenRefresh();
            if (res && res.token) {
                this.token = res.token;
                if (res.expiresAt) this.tokenExpiry = res.expiresAt;
                return true;
            }
        } catch (e) {
            this.logger?.error?.(
                "Token refresh failed",
                e && (e as Error).message ? (e as Error).message : String(e)
            );
        }
        return false;
    }

    destroy() {
        this._destroyed = true;
        if (this._reconnectTimer) {
            clearTimeout(this._reconnectTimer);
            this._reconnectTimer = null;
        }
        // reject ready and clear queues/pending
        this._rejectReady(new Error("Client destroyed"));
        this._pending.forEach((pending, id) => {
            if (pending.timer) clearTimeout(pending.timer);
            try {
                pending.reject(new Error("Client destroyed"));
            } catch (e: any) { }
            this._pending.delete(id);
        });
        this._pendingQueue = [];
        try {
            if (this.client) {
                if (this.transport === 'ws') (this.client as any).terminate();
                else (this.client as any).destroy();
            }
        } catch (e: any) { }
        this.client = null;
    }

    _handleDisconnect(err: any) {
        // Prevent handling disconnect multiple times
        if (!this._connected && !this._authenticating) {
            return;
        }

        // Check if we're disconnecting during authentication - likely an AUTH FAIL
        const wasAuthenticating = this._authenticating;

        // cleanup pending requests
        this._pending.forEach((pending, id) => {
            if (pending.timer) clearTimeout(pending.timer);

            // Defer rejection to next tick to allow outer promise chain to catch it
            const errorMsg = wasAuthenticating
                ? "Authentication failed - credentials may be required"
                : (err && err.message ? err.message : "Disconnected");

            process.nextTick(() => {
                try {
                    // Create Error here to avoid Bun logging it immediately
                    pending.reject(new Error(errorMsg));
                } catch (e: any) {
                    // Ignore - rejection already handled
                }
            });

            this._pending.delete(id);
        });

        this._connected = false;
        // allow new connect() calls to create a fresh connection
        this._connecting = null;
        // reset authenticating state so future connect/auth attempts are clean
        this._authenticating = false;

        // DON'T reconnect on auth failure when retries is 0
        if (wasAuthenticating && this.retries === 0) {
            const rejectErr = err || new Error("Authentication failed and no retries configured");
            try {
                this._rejectReady(rejectErr);
            } catch (e: any) { }
            return;
        }

        // try reconnect
        if (this._currentRetries < this.retries) {
            // create a fresh ready promise for the reconnect attempt
            this._createReady();
            // add jitter to avoid thundering herd
            const base = Math.min(
                this.retryDelay * Math.pow(2, this._currentRetries),
                30000
            );
            const jitter = Math.floor(Math.random() * Math.min(1000, base));
            const delay = base + jitter;
            this._currentRetries += 1;
            this.logger?.info?.(
                "Attempting reconnect in " +
                delay +
                "ms (attempt " +
                this._currentRetries +
                ")"
            );
            // clear token/state before reconnect attempt
            this.token = null;
            setTimeout(() => {
                // clear any lingering pending queue when reconnecting to fresh state
                // we keep queued requests but they will be reprocessed after connect
                this.connect().catch((e: any) => {
                    this.logger?.error?.("Reconnect failed", e && e.message ? e.message : e);
                });
            }, delay);
        } else {
            // give up
            try {
                this._rejectReady(err || new Error("Disconnected and no retries left"));
            } catch (e: any) { }
        }
    }

    close() {
        if (!this.client) return;
        try {
            if (this.transport === 'ws') {
                const ws = this.client as any;
                ws.removeAllListeners("message");
                ws.removeAllListeners("error");
                ws.removeAllListeners("close");
                ws.removeAllListeners("open");
                ws.close();
            } else {
                this.client.removeAllListeners("data");
                this.client.removeAllListeners("error");
                this.client.removeAllListeners("close");
                (this.client as any).end();
            }
        } catch (e: any) { }
        this.client = null;
    }

    /**
     * Disconnect (alias for close)
     */
    disconnect() {
        this.close();
    }

    /**
     * Send request helper (for public API methods)
     */
    async sendRequest(action: Action, data: any = {}): Promise<any> {
        return this.execute({ action, data });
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
    async run(code: string|Function, databaseName: string): Promise<any> {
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

export default ScriptDBClient;
