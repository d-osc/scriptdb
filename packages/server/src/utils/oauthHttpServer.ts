import * as http from "node:http";
import { handleOAuthHttpRequest, type OAuthServerConfig } from "./oauthAuth";
import { handleCloudflareHttpRequest } from "./cloudflareHttp";
import { handleScriptDBServerHttpRequest } from "./scriptdbServerHttp";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "*",
  "Access-Control-Allow-Headers": "*",
  "Connection": "close",
};

const sendJson = (res: http.ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...CORS_HEADERS,
  });
  res.end(JSON.stringify(body));
};

export function startOAuthHttpServer(params: {
  host: string;
  port: number;
  oauth: OAuthServerConfig;
}): http.Server {
  const { port, oauth } = params;
  // Listen on "::" for dual-stack (IPv4 + IPv6). Windows resolves "localhost"
  // to "::1" first, so an IPv4-only bind causes cloudflared to fail with 502.
  const listenHost = "::";

  const server = http.createServer(async (req, res) => {
    const method = String(req.method || "GET").toUpperCase();

    if (method === "OPTIONS") {
      res.writeHead(204, { ...CORS_HEADERS, "Content-Length": "0" });
      res.end();
      return;
    }

    const handled = await handleOAuthHttpRequest({ req, res, config: oauth });
    if (handled) return;

    const cloudflareHandled = await handleCloudflareHttpRequest({ req, res, config: oauth });
    if (cloudflareHandled) return;

    const serverHandled = await handleScriptDBServerHttpRequest({ req, res, config: oauth });
    if (serverHandled) return;

    sendJson(res, 404, { ok: false, error: "Not found" });
  });

  server.listen(port, listenHost);
  return server;
}
