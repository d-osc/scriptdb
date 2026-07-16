import type * as http from "node:http";
import type { OAuthServerConfig } from "./oauthAuth";
import { verifyOAuthAccessToken } from "./oauthAuth";
import { CloudflareManager } from "./cloudflareManager";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Authorization,Content-Type",
  "Cache-Control": "no-store",
};

const managers = new Map<string, CloudflareManager>();

export function cloudflareManagerFor(config: OAuthServerConfig): CloudflareManager {
  let manager = managers.get(config.jwtSecret);
  if (!manager) {
    manager = new CloudflareManager({
      encryptionSecret: process.env.SCRIPTDB_CLOUDFLARE_SECRET || config.jwtSecret,
    });
    managers.set(config.jwtSecret, manager);
  }
  return manager;
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS });
  res.end(JSON.stringify(body));
}

async function readBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 1024 * 1024) throw new Error("Request body is too large.");
    chunks.push(buffer);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new Error("Request body must be valid JSON.");
  }
}

function getUserId(req: http.IncomingMessage, config: OAuthServerConfig): string {
  const authorization = String(req.headers.authorization || "");
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw new Error("Sign in is required.");
  const identity = verifyOAuthAccessToken(token, config);
  const provider = String(identity.provider || "oauth");
  const subject = String(identity.sub || "");
  if (!subject) throw new Error("OAuth identity is incomplete.");
  return `${provider}:${subject}`;
}

export async function handleCloudflareHttpRequest(params: {
  req: http.IncomingMessage;
  res: http.ServerResponse;
  config: OAuthServerConfig;
}): Promise<boolean> {
  const { req, res, config } = params;
  const requestUrl = new URL(req.url || "/", config.publicUrl);
  const path = requestUrl.pathname;
  if (!path.startsWith("/api/me/cloudflare/")) return false;
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return true;
  }

  let userId: string;
  try {
    userId = getUserId(req, config);
  } catch (error: any) {
    sendJson(res, 401, { ok: false, error: error?.message || "Unauthorized" });
    return true;
  }

  const manager = cloudflareManagerFor(config);
  try {
    if (req.method === "GET" && path === "/api/me/cloudflare/accounts") {
      sendJson(res, 200, manager.list(userId));
      return true;
    }
    if (req.method === "GET" && path === "/api/me/cloudflare/platform-default") {
      sendJson(res, 200, manager.getPlatformDefault());
      return true;
    }
    if (req.method === "POST" && path === "/api/me/cloudflare/accounts") {
      const body = await readBody(req);
      const account = await manager.add(userId, {
        apiToken: String(body.apiToken || ""),
        label: typeof body.label === "string" ? body.label : undefined,
        domain: String(body.domain || ""),
        tunnelId: typeof body.tunnelId === "string" ? body.tunnelId : undefined,
        tunnelSecret: typeof body.tunnelSecret === "string" ? body.tunnelSecret : undefined,
      });
      sendJson(res, 201, account);
      return true;
    }
    if (req.method === "POST" && path === "/api/me/cloudflare/tunnels/rotate-secret") {
      const body = await readBody(req);
      const result = await manager.rotateTunnelSecret(
        String(body.apiToken || ""),
        String(body.tunnelId || "")
      );
      sendJson(res, 200, result);
      return true;
    }
    const accountMatch = path.match(/^\/api\/me\/cloudflare\/accounts\/([^/]+)$/);
    if (accountMatch && req.method === "PATCH") {
      const body = await readBody(req);
      const result = await manager.update(userId, decodeURIComponent(accountMatch[1]!), {
        label: typeof body.label === "string" ? body.label : undefined,
        apiToken: typeof body.apiToken === "string" ? body.apiToken : undefined,
        domain: typeof body.domain === "string" ? body.domain : undefined,
        tunnelId: typeof body.tunnelId === "string" ? body.tunnelId : undefined,
        tunnelSecret: typeof body.tunnelSecret === "string" ? body.tunnelSecret : undefined,
      });
      sendJson(res, 200, result);
      return true;
    }
    if (accountMatch && req.method === "DELETE") {
      await manager.remove(userId, decodeURIComponent(accountMatch[1]!));
      res.writeHead(204, CORS_HEADERS);
      res.end();
      return true;
    }
    sendJson(res, 404, { ok: false, error: "Cloudflare route not found." });
  } catch (error: any) {
    sendJson(res, 400, { ok: false, error: error?.message || String(error) });
  }
  return true;
}
