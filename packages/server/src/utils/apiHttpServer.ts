import * as http from "node:http";
import { executeApiHandler } from "./executeApiHandler";
import { handleOAuthHttpRequest, type OAuthServerConfig } from "./oauthAuth";

type ApisStorageLike = {
  listFiles: () => Promise<string[]>;
  getFile: (filePath: string) => Promise<{ success: boolean; content?: string; message?: string }>;
};

type MatchedApi = {
  name: string;
  method: string;
  path: string;
  code: string;
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "*",
  "Access-Control-Allow-Headers": "*",
};

const sendJson = (res: http.ServerResponse, status: number, body: unknown) => {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    ...CORS_HEADERS,
  });
  res.end(payload);
};

// Loads every `apis/*.json` and returns the ones that parse cleanly. Recomputed per
// request — fine for local dev, avoids cache-invalidation bugs when APIs are edited.
const loadApis = async (storage: ApisStorageLike): Promise<MatchedApi[]> => {
  const files = await storage.listFiles();
  const out: MatchedApi[] = [];
  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    const result = await storage.getFile(file);
    if (!result.success || !result.content) continue;
    try {
      const def = JSON.parse(result.content);
      if (!def || typeof def !== "object") continue;
      const handler = def.handler;
      if (!handler || handler.kind !== "inline" || typeof handler.code !== "string") continue;
      out.push({
        name: String(def.name || file.replace(/\.json$/, "")),
        method: String(def.method || "GET").toUpperCase(),
        path: String(def.path || "/"),
        code: handler.code,
      });
    } catch {
      // skip malformed file
    }
  }
  return out;
};

const readBody = (req: http.IncomingMessage): Promise<string> =>
  new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => { data += chunk; });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });

export function startApiHttpServer(params: {
  host: string;
  port: number;
  vm: any;
  apisStorage: ApisStorageLike;
  oauth?: OAuthServerConfig;
}): http.Server {
  const { host, port, vm, apisStorage, oauth } = params;

  const server = http.createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, CORS_HEADERS);
      res.end();
      return;
    }

    const method = (req.method || "GET").toUpperCase();
    const path = (req.url || "/").split("?")[0];

    if (oauth && await handleOAuthHttpRequest({ req, res, config: oauth })) {
      return;
    }

    let apis: MatchedApi[];
    try {
      apis = await loadApis(apisStorage);
    } catch (err: any) {
      sendJson(res, 500, { ok: false, error: `Failed to load APIs: ${err?.message || err}`, logs: [], durationMs: 0 });
      return;
    }

    const match = apis.find((a) => a.method === method && a.path === path);
    if (!match) {
      sendJson(res, 404, { ok: false, error: "Not found", logs: [], durationMs: 0 });
      return;
    }

    let input: unknown = null;
    const rawBody = await readBody(req);
    if (rawBody.length > 0) {
      try {
        input = JSON.parse(rawBody);
      } catch {
        sendJson(res, 400, { ok: false, error: "Body is not valid JSON", logs: [], durationMs: 0 });
        return;
      }
    }

    const result = await executeApiHandler({ vm, code: match.code, input });
    sendJson(res, result.ok ? 200 : 500, result);
  });

  server.listen(port, host);
  return server;
}
