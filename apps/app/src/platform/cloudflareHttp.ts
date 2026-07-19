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

function readBody(
  req: http.IncomingMessage,
  parsed?: Record<string, unknown>
): Record<string, unknown> {
  if (parsed && typeof parsed === "object") return parsed;
  // Fallback for callers that pass a still-unconsumed stream — elit's router
  // already parses JSON bodies into ctx.body before dispatch, so this branch
  // should not normally run.
  const body = (req as unknown as { body?: unknown }).body;
  if (body && typeof body === "object") return body as Record<string, unknown>;
  return {};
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
  body?: Record<string, unknown>;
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
      const body = readBody(req, params.body);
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
      const body = readBody(req, params.body);
      const result = await manager.rotateTunnelSecret(
        String(body.apiToken || ""),
        String(body.tunnelId || "")
      );
      sendJson(res, 200, result);
      return true;
    }
    const accountMatch = path.match(/^\/api\/me\/cloudflare\/accounts\/([^/]+)$/);
    if (accountMatch && req.method === "PATCH") {
      const body = readBody(req, params.body);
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
