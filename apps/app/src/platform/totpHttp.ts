import type * as http from "node:http";
import type { OAuthServerConfig } from "./oauthAuth";
import { verifyOAuthAccessToken } from "./oauthAuth";
import { TotpManager } from "./totpManager";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Authorization,Content-Type",
  "Cache-Control": "no-store",
};

const managers = new Map<string, TotpManager>();

export function totpManagerFor(config: OAuthServerConfig): TotpManager {
  let manager = managers.get(config.jwtSecret);
  if (!manager) {
    manager = new TotpManager({
      encryptionSecret: process.env.SCRIPTDB_CLOUDFLARE_SECRET || config.jwtSecret,
      jwtSecret: config.jwtSecret,
    });
    managers.set(config.jwtSecret, manager);
  }
  return manager;
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS });
  res.end(JSON.stringify(body));
}

function readBody(
  req: http.IncomingMessage,
  parsed?: Record<string, unknown>
): Record<string, unknown> {
  if (parsed && typeof parsed === "object") return parsed;
  const body = (req as unknown as { body?: unknown }).body;
  if (body && typeof body === "object") return body as Record<string, unknown>;
  return {};
}

function getOAuthUserId(req: http.IncomingMessage, config: OAuthServerConfig): string {
  const authorization = String(req.headers.authorization || "");
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw new Error("Sign in is required.");
  const identity = verifyOAuthAccessToken(token, config);
  const provider = String(identity.provider || "oauth");
  const subject = String(identity.sub || "");
  if (!subject) throw new Error("OAuth identity is incomplete.");
  return `${provider}:${subject}`;
}

function getBearerToken(req: http.IncomingMessage): string {
  const authorization = String(req.headers.authorization || "");
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw new Error("Authorization token is required.");
  return token;
}

export async function handleTotpHttpRequest(params: {
  req: http.IncomingMessage;
  res: http.ServerResponse;
  config: OAuthServerConfig;
  body?: Record<string, unknown>;
}): Promise<boolean> {
  const { req, res, config } = params;
  const requestUrl = new URL(req.url || "/", config.publicUrl);
  const path = requestUrl.pathname;
  if (!path.startsWith("/api/me/2fa/")) return false;
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return true;
  }

  const manager = totpManagerFor(config);

  try {
    if (req.method === "GET" && path === "/api/me/2fa/status") {
      const userId = getOAuthUserId(req, config);
      sendJson(res, 200, manager.getStatus(userId));
      return true;
    }

    if (req.method === "POST" && path === "/api/me/2fa/setup") {
      const userId = getOAuthUserId(req, config);
      const result = await manager.beginSetup(userId);
      sendJson(res, 200, result);
      return true;
    }

    if (req.method === "POST" && path === "/api/me/2fa/enable") {
      const setupToken = getBearerToken(req);
      const body = readBody(req, params.body);
      const code = String(body.code || "");
      if (!code) throw new Error("Verification code is required.");
      const result = manager.enable(setupToken, code);
      sendJson(res, 200, result);
      return true;
    }

    if (req.method === "POST" && path === "/api/me/2fa/disable") {
      const userId = getOAuthUserId(req, config);
      const body = readBody(req, params.body);
      const code = String(body.code || "");
      if (!code) throw new Error("Verification code is required.");
      manager.disable(userId, code);
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (req.method === "POST" && path === "/api/me/2fa/verify") {
      const pendingToken = getBearerToken(req);
      const body = readBody(req, params.body);
      const code = String(body.code || "");
      if (!code) throw new Error("Verification code is required.");
      const result = manager.verify(pendingToken, code);
      sendJson(res, 200, result);
      return true;
    }

    if (req.method === "POST" && path === "/api/me/2fa/verify-backup") {
      const pendingToken = getBearerToken(req);
      const body = readBody(req, params.body);
      const backupCode = String(body.backupCode || "");
      if (!backupCode) throw new Error("Backup code is required.");
      const result = manager.verifyBackup(pendingToken, backupCode);
      sendJson(res, 200, result);
      return true;
    }

    if (req.method === "POST" && path === "/api/me/2fa/backup-codes/regenerate") {
      const userId = getOAuthUserId(req, config);
      const body = readBody(req, params.body);
      const code = String(body.code || "");
      if (!code) throw new Error("Verification code is required.");
      const result = manager.regenerateBackupCodes(userId, code);
      sendJson(res, 200, result);
      return true;
    }

    sendJson(res, 404, { ok: false, error: "Two-factor route not found." });
  } catch (error: any) {
    const status = /Sign in is required|OAuth identity|token/i.test(error?.message || "")
      ? 401
      : 400;
    sendJson(res, status, { ok: false, error: error?.message || String(error) });
  }
  return true;
}
