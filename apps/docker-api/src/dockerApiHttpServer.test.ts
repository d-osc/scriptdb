import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import type * as http from "node:http";
import * as os from "node:os";
import * as path from "node:path";
import * as jwt from "jsonwebtoken";
import { startDockerApiHttpServer } from "./dockerApiHttpServer";
import type { OAuthServerConfig } from "@scriptdb/server";
import {
  deleteDockerRuntimeConfig,
  getDockerRuntimeConfig,
  normalizeRuntimeConfig,
  saveDockerRuntimeConfig,
} from "./dockerRuntimeConfigStore";

describe("Docker API HTTP server", () => {
  const jwtSecret = "docker-api-test-secret-at-least-32-characters";
  const oauth: OAuthServerConfig = {
    publicUrl: "http://127.0.0.1",
    jwtSecret,
    allowlist: ["*"],
    allowedOrigins: ["http://localhost:3000"],
    secureRequired: true,
  };
  let server: http.Server;
  let baseUrl = "";
  const accessToken = () => jwt.sign({
    authType: "oauth",
    provider: "github",
    sub: "docker-api-test",
    username: "docker-api-test",
  }, jwtSecret, {
    expiresIn: "1m",
    issuer: "scriptdb-oauth",
    audience: "scriptdb",
  });

  beforeAll(async () => {
    server = startDockerApiHttpServer({
      host: "127.0.0.1",
      port: 0,
      oauth,
    });
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Docker API test server did not bind");
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  });

  test("health is public", async () => {
    const response = await fetch(`${baseUrl}/health`);
    expect(response.status).toBe(200);
    expect((await response.json()).service).toBe("scriptdb-docker-api");
  });

  test("management routes require authentication", async () => {
    const response = await fetch(`${baseUrl}/v1/inventory`);
    expect(response.status).toBe(401);
  });

  test("accepts ScriptDB OAuth bearer tokens", async () => {
    const response = await fetch(`${baseUrl}/v1/not-found`, {
      headers: { Authorization: `Bearer ${accessToken()}` },
    });
    expect(response.status).toBe(404);
  });

  test("reads Cloudflare default config from the server environment", async () => {
    const keys = [
      "CLOUDFLARE_TUNNEL_TOKEN",
      "CLOUDFLARE_TUNNEL_ID",
      "CLOUDFLARE_TUNNEL_SECRET",
      "CLOUDFLARE_API_TOKEN",
      "CLOUDFLARE_ACCOUNT_ID",
      "CLOUDFLARE_ZONE_ID",
      "CLOUDFLARE_ZONE_NAME",
      "APPS_BASE_DOMAIN",
      "APPS_DB_DOMAIN",
      "APPS_DB_WS_DOMAIN",
      "APPS_DB_API_DOMAIN",
      "APPS_DOCKER_DOMAIN",
    ] as const;
    const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
    try {
      process.env.CLOUDFLARE_TUNNEL_TOKEN = "test-tunnel-token";
      process.env.CLOUDFLARE_TUNNEL_ID = "test-tunnel-id";
      process.env.CLOUDFLARE_TUNNEL_SECRET = "test-tunnel-secret";
      process.env.CLOUDFLARE_API_TOKEN = "test-api-token";
      process.env.CLOUDFLARE_ACCOUNT_ID = "test-account-id";
      process.env.CLOUDFLARE_ZONE_ID = "test-zone-id";
      process.env.APPS_BASE_DOMAIN = "apps.test.example";
      delete process.env.CLOUDFLARE_ZONE_NAME;
      delete process.env.APPS_DB_DOMAIN;
      delete process.env.APPS_DB_WS_DOMAIN;
      delete process.env.APPS_DB_API_DOMAIN;
      delete process.env.APPS_DOCKER_DOMAIN;

      const response = await fetch(`${baseUrl}/v1/configs/default`, {
        headers: { Authorization: `Bearer ${accessToken()}` },
      });
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.config.envVars).toContain("CLOUDFLARE_TUNNEL_TOKEN=test-tunnel-token");
      expect(body.config.envVars).toContain("CLOUDFLARE_API_TOKEN=test-api-token");
      expect(body.config.envVars).toContain("CLOUDFLARE_ACCOUNT_ID=test-account-id");
      expect(body.config.envVars).toContain("CLOUDFLARE_ZONE_ID=test-zone-id");
      expect(body.config.envVars).toContain("CLOUDFLARE_ZONE_NAME=apps.test.example");
      expect(body.config.envVars).toContain("APPS_DB_DOMAIN=db.apps.test.example");
      expect(body.config.envVars).toContain("APPS_DB_WS_DOMAIN=dbws.apps.test.example");
      expect(body.config.envVars).toContain("APPS_DB_API_DOMAIN=api.apps.test.example");
      expect(body.config.envVars).toContain("APPS_DOCKER_DOMAIN=docker.apps.test.example");
    } finally {
      for (const key of keys) {
        const value = previous[key];
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  test("creates, updates, and deletes runtime configs on this machine", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "scriptdb-docker-api-test-"));
    const previousPath = process.env.SCRIPTDB_DOCKER_CONFIG_PATH;
    process.env.SCRIPTDB_DOCKER_CONFIG_PATH = path.join(tempDir, "configs.json");
    const imageRef = "scriptdb-api-test:cloud";
    try {
      await saveDockerRuntimeConfig(imageRef, {
        containerName: "first",
        ports: ["19346:9346"],
        envVars: [],
        volumes: [],
      });
      await saveDockerRuntimeConfig(imageRef, {
        containerName: "updated",
        ports: ["19346:9346"],
        envVars: ["APPS_DOCKER_DOMAIN=docker.example.com"],
        volumes: ["/var/run/docker.sock:/var/run/docker.sock"],
        authMode: "users",
        users: [
          { username: "admin", password: "admin-secret" },
          { username: "operator", password: "operator-secret" },
        ],
      });
      const saved = await getDockerRuntimeConfig(imageRef);
      expect(saved?.containerName).toBe("updated");
      expect(saved?.authMode).toBe("users");
      expect(saved?.users.map((user) => user.username)).toEqual(["admin", "operator"]);
      expect(await deleteDockerRuntimeConfig(imageRef)).toBe(true);
      expect(await getDockerRuntimeConfig(imageRef)).toBeNull();
    } finally {
      if (previousPath === undefined) delete process.env.SCRIPTDB_DOCKER_CONFIG_PATH;
      else process.env.SCRIPTDB_DOCKER_CONFIG_PATH = previousPath;
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  test("migrates legacy runtime configs to anonymous access", () => {
    const config = normalizeRuntimeConfig({
      containerName: "legacy",
      ports: [],
      envVars: [],
      volumes: [],
    });
    expect(config.authMode).toBe("none");
    expect(config.users).toEqual([]);
  });
});
