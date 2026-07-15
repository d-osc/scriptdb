import * as http from "node:http";
import {
  buildLocalDockerImage,
  createDefaultDockerRuntimeConfig,
  getLocalDockerInventory,
  isDockerImageRef,
  listLocalDockerContainers,
  removeLocalDockerContainer,
  removeLocalDockerImage,
  restartLocalDockerContainer,
  runLocalDockerImage,
  stopLocalDockerContainer,
} from "./dockerInfoCommands";
import {
  deleteDockerRuntimeConfig,
  getDockerRuntimeConfig,
  listDockerRuntimeConfigs,
  normalizeRuntimeConfig,
  saveDockerRuntimeConfig,
} from "./dockerRuntimeConfigStore";
import { verifyOAuthAccessToken, type OAuthServerConfig } from "@scriptdb/server";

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

const readJsonBody = (req: http.IncomingMessage): Promise<Record<string, any>> =>
  new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 1024 * 1024) {
        reject(new Error("Request body exceeds 1 MB"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!data) return resolve({});
      try {
        const parsed = JSON.parse(data);
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        reject(new Error("Body is not valid JSON"));
      }
    });
    req.on("error", reject);
  });

const authenticate = (
  req: http.IncomingMessage,
  oauth: OAuthServerConfig
) => {
  const authorization = String(req.headers.authorization || "");
  const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || "";
  if (!bearer) throw new Error("Docker API authentication is required");
  return verifyOAuthAccessToken(bearer, oauth);
};

const requiredImageRef = (value: unknown) => {
  if (!isDockerImageRef(value)) throw new Error(`Invalid imageRef: ${String(value || "")}`);
  return value;
};

const requiredContainerId = (value: unknown) => {
  const id = String(value || "");
  if (!/^[a-f0-9]{12,64}$/i.test(id)) throw new Error(`Invalid containerId: ${id}`);
  return id;
};

export function startDockerApiHttpServer(params: {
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
    const requestUrl = new URL(req.url || "/", `http://localhost:${port}`);
    const path = requestUrl.pathname.replace(/\/+$/, "") || "/";

    if (method === "OPTIONS") {
      res.writeHead(204, { ...CORS_HEADERS, "Content-Length": "0" });
      res.end();
      return;
    }

    if (method === "GET" && path === "/health") {
      sendJson(res, 200, {
        ok: true,
        service: "scriptdb-docker-api",
        port,
        authentication: "oauth",
      });
      return;
    }

    try {
      authenticate(req, oauth);
    } catch (error: any) {
      sendJson(res, 401, { ok: false, error: error?.message || "Unauthorized" });
      return;
    }

    try {
      if (method === "GET" && path === "/v1/inventory") {
        sendJson(res, 200, { ok: true, ...(await getLocalDockerInventory()) });
        return;
      }

      if (method === "GET" && path === "/v1/configs/default") {
        sendJson(res, 200, { ok: true, config: createDefaultDockerRuntimeConfig() });
        return;
      }

      if (method === "POST" && path === "/v1/images/build") {
        const body = await readJsonBody(req);
        const logs: string[] = [];
        const result = await buildLocalDockerImage({
          flavor: body.flavor,
          imageName: body.imageName,
          imageTag: body.imageTag,
          onLog: (line) => {
            logs.push(line);
            if (logs.length > 1000) logs.shift();
          },
        });
        let defaultConfig = createDefaultDockerRuntimeConfig();
        if (
          result.flavor === "cloud"
          && !defaultConfig.volumes.some((volume) => volume.startsWith("/var/run/docker.sock:"))
        ) {
          defaultConfig = {
            ...defaultConfig,
            volumes: [...defaultConfig.volumes, "/var/run/docker.sock:/var/run/docker.sock"],
          };
        }
        await saveDockerRuntimeConfig(result.fullTag, defaultConfig);
        sendJson(res, 201, { ok: true, ...result, logs, defaultConfigSaved: true });
        return;
      }

      if (method === "DELETE" && path === "/v1/images") {
        const body = await readJsonBody(req);
        const imageRef = requiredImageRef(body.imageRef);
        const result = await removeLocalDockerImage(imageRef, {
          removeDependentContainers: body.removeDependentContainers === true,
        });
        await deleteDockerRuntimeConfig(imageRef);
        sendJson(res, 200, { ok: true, ...result });
        return;
      }

      if (method === "GET" && path === "/v1/containers") {
        const imageRef = requiredImageRef(requestUrl.searchParams.get("imageRef"));
        sendJson(res, 200, { ok: true, ...(await listLocalDockerContainers(imageRef)) });
        return;
      }

      if (method === "POST" && path === "/v1/containers") {
        const body = await readJsonBody(req);
        const imageRef = requiredImageRef(body.imageRef);
        const stored = await getDockerRuntimeConfig(imageRef);
        const config = body.config ? normalizeRuntimeConfig(body.config) : stored;
        if (!config) throw new Error(`No runtime config saved for ${imageRef}`);
        if (body.saveConfig === true) await saveDockerRuntimeConfig(imageRef, config);
        const result = await runLocalDockerImage(imageRef, config);
        sendJson(res, 201, { ok: true, ...result });
        return;
      }

      const stopMatch = path.match(/^\/v1\/containers\/([a-f0-9]{12,64})\/stop$/i);
      if (method === "POST" && stopMatch) {
        sendJson(res, 200, { ok: true, ...(await stopLocalDockerContainer(requiredContainerId(stopMatch[1]))) });
        return;
      }

      const restartMatch = path.match(/^\/v1\/containers\/([a-f0-9]{12,64})\/restart$/i);
      if (method === "POST" && restartMatch) {
        const body = await readJsonBody(req);
        const imageRef = requiredImageRef(body.imageRef);
        const stored = await getDockerRuntimeConfig(imageRef);
        const config = body.config ? normalizeRuntimeConfig(body.config) : stored;
        if (!config) throw new Error(`No runtime config saved for ${imageRef}`);
        if (body.saveConfig === true) await saveDockerRuntimeConfig(imageRef, config);
        const result = await restartLocalDockerContainer(
          requiredContainerId(restartMatch[1]),
          imageRef,
          config
        );
        sendJson(res, 200, { ok: true, ...result });
        return;
      }

      const containerMatch = path.match(/^\/v1\/containers\/([a-f0-9]{12,64})$/i);
      if (method === "DELETE" && containerMatch) {
        const force = /^(1|true|yes)$/i.test(requestUrl.searchParams.get("force") || "");
        sendJson(res, 200, {
          ok: true,
          ...(await removeLocalDockerContainer(requiredContainerId(containerMatch[1]), force)),
        });
        return;
      }

      if (method === "GET" && path === "/v1/configs") {
        const imageRef = requestUrl.searchParams.get("imageRef");
        if (imageRef) {
          const normalizedRef = requiredImageRef(imageRef);
          sendJson(res, 200, { ok: true, imageRef: normalizedRef, config: await getDockerRuntimeConfig(normalizedRef) });
        } else {
          sendJson(res, 200, { ok: true, configs: await listDockerRuntimeConfigs() });
        }
        return;
      }

      if (method === "PUT" && path === "/v1/configs") {
        const body = await readJsonBody(req);
        const imageRef = requiredImageRef(body.imageRef);
        const config = await saveDockerRuntimeConfig(imageRef, body.config);
        sendJson(res, 200, { ok: true, imageRef, config });
        return;
      }

      if (method === "DELETE" && path === "/v1/configs") {
        const body = await readJsonBody(req);
        const imageRef = requiredImageRef(body.imageRef);
        sendJson(res, 200, { ok: true, imageRef, deleted: await deleteDockerRuntimeConfig(imageRef) });
        return;
      }

      sendJson(res, 404, { ok: false, error: "Docker API route not found" });
    } catch (error: any) {
      const message = error?.message || String(error);
      const status = /invalid|required|must be|not valid json|exceeds/i.test(message) ? 400 : 409;
      sendJson(res, status, { ok: false, error: message });
    }
  });

  server.keepAliveTimeout = 1;
  server.headersTimeout = 2;
  server.listen(port, listenHost);
  return server;
}
