import type * as http from "node:http";
import type { OAuthServerConfig } from "./oauthAuth";
import { verifyOAuthAccessToken } from "./oauthAuth";
import {
  ScriptDBQuotaExceededError,
  ScriptDBServerManager,
} from "./scriptdbServerManager";
import { cloudflareManagerFor } from "./cloudflareHttp";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Authorization,Content-Type",
  "Cache-Control": "no-store",
};

const managers = new Map<string, ScriptDBServerManager>();

function managerFor(config: OAuthServerConfig): ScriptDBServerManager {
  let manager = managers.get(config.jwtSecret);
  if (!manager) {
    manager = new ScriptDBServerManager();
    managers.set(config.jwtSecret, manager);
  }
  return manager;
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS });
  res.end(JSON.stringify(body));
}

async function readBody(req: http.IncomingMessage): Promise<Record<string, any>> {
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

function getUserIdentity(
  req: http.IncomingMessage,
  config: OAuthServerConfig
): { id: string; username: string } {
  const authorization = String(req.headers.authorization || "");
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw new Error("Sign in is required.");
  const identity = verifyOAuthAccessToken(token, config);
  const provider = String(identity.provider || "oauth");
  const subject = String(identity.sub || "");
  if (!subject) throw new Error("OAuth identity is incomplete.");
  return {
    id: `${provider}:${subject}`,
    username: String(identity.username || identity.email || identity.name || "user"),
  };
}

export async function handleScriptDBServerHttpRequest(params: {
  req: http.IncomingMessage;
  res: http.ServerResponse;
  config: OAuthServerConfig;
}): Promise<boolean> {
  const { req, res, config } = params;
  const requestUrl = new URL(req.url || "/", config.publicUrl);
  const path = requestUrl.pathname;
  if (path !== "/api/me/servers" && !path.startsWith("/api/me/servers/")) return false;

  let userId: string;
  let username: string;
  try {
    const identity = getUserIdentity(req, config);
    userId = identity.id;
    username = identity.username;
  } catch (error: any) {
    sendJson(res, 401, { ok: false, error: error?.message || "Unauthorized" });
    return true;
  }

  const manager = managerFor(config);
  const cloudflare = cloudflareManagerFor(config);
  try {
    if (req.method === "GET" && path === "/api/me/servers") {
      sendJson(res, 200, {
        ...(await manager.list(userId)),
        domains: cloudflare.listDomains(userId),
      });
      return true;
    }
    if (req.method === "POST" && path === "/api/me/servers") {
      const body = await readBody(req);
      const selectedDomains = cloudflare.resolveDomains(
        userId,
        Array.isArray(body.domainIds) ? body.domainIds.map((id: any) => String(id || "")) : []
      );
      const created = await manager.create(userId, {
        name: String(body.name || ""),
        ownerName: username,
        image: typeof body.image === "string" ? body.image : undefined,
        storageSize: typeof body.storageSize === "string" ? body.storageSize : undefined,
        memoryMi: typeof body.memoryMi === "number" ? body.memoryMi : undefined,
        cpuM: typeof body.cpuM === "number" ? body.cpuM : undefined,
        authMode: body.authMode === "users" ? "users" : "none",
        users: Array.isArray(body.users) ? body.users.map((user: any) => ({
          username: String(user?.username || ""),
          password: String(user?.password || ""),
        })) : [],
        domains: selectedDomains.map((entry) => entry.domain),
      });
      try {
        await cloudflare.ensureServerRouting(userId, selectedDomains, {
          id: created.id,
          namespace: (await manager.list(userId)).defaults.namespace,
          publicEndpoints: created.publicEndpoints,
        });
      } catch (error) {
        await manager.remove(userId, created.id).catch(() => undefined);
        throw error;
      }
      sendJson(res, 201, created);
      return true;
    }
    const restartMatch = path.match(/^\/api\/me\/servers\/([^/]+)\/restart$/);
    if (req.method === "POST" && restartMatch) {
      await manager.restart(userId, decodeURIComponent(restartMatch[1]!));
      sendJson(res, 200, { ok: true });
      return true;
    }
    const serverMatch = path.match(/^\/api\/me\/servers\/([^/]+)$/);
    if (req.method === "DELETE" && serverMatch) {
      const serverId = decodeURIComponent(serverMatch[1]!);
      const server = await manager.get(userId, serverId);
      await cloudflare.removeServerRouting(userId, server.publicEndpoints);
      await manager.remove(userId, serverId);
      res.writeHead(204, CORS_HEADERS);
      res.end();
      return true;
    }
    sendJson(res, 404, { ok: false, error: "Server route not found." });
  } catch (error: any) {
    if (error instanceof ScriptDBQuotaExceededError) {
      sendJson(res, 402, {
        ok: false,
        error: "quota_exceeded",
        ...error.result,
      });
      return true;
    }
    sendJson(res, 400, { ok: false, error: error?.message || String(error) });
  }
  return true;
}
