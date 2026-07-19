import * as fs from "node:fs";
import * as path from "node:path";
import type * as http from "node:http";
import type { ServerRouteContext } from "@elitjs/server";
import {
  configureTotpManagerLoader,
  createOAuthServerConfig,
  handleOAuthHttpRequest,
  type OAuthServerConfig,
} from "./oauthAuth";
import { handleCloudflareHttpRequest } from "./cloudflareHttp";
import { handleScriptDBServerHttpRequest } from "./scriptdbServerHttp";
import { handleTotpHttpRequest, totpManagerFor } from "./totpHttp";

// The dev server bundles this module into a transient .elit-config-*.mjs at
// the app root, so import.meta.url points at the bundle, not the source.
// Resolve kubeconfig by scanning candidate locations instead.
if (!process.env.SCRIPTDB_KUBECONFIG) {
  const candidates = [
    path.resolve(process.cwd(), "infra/.state/kubeconfig"),
    path.resolve(process.cwd(), "../../infra/.state/kubeconfig"),
    path.resolve(process.cwd(), "../../../infra/.state/kubeconfig"),
  ];
  const hit = candidates.find((p) => {
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  });
  if (hit) process.env.SCRIPTDB_KUBECONFIG = hit;
}

const host = process.env.SCRIPTDB_HOST || "0.0.0.0";
const port = Number(process.env.SCRIPTDB_PORT) || 3000;
const jwtSecret =
  process.env.SCRIPTDB_JWT_SECRET || "default-dev-secret-change-in-production";

const oauthConfig: OAuthServerConfig = createOAuthServerConfig({
  host,
  oauthPort: port,
  jwtSecret,
  secure: process.env.SCRIPTDB_SECURE === "true",
});

// Wire up TOTP lookup so the OAuth callback can short-circuit and issue a
// pending-2fa token when the user has two-factor enabled. The lazy loader
// avoids a circular import between oauthAuth.ts and totpHttp.ts.
configureTotpManagerLoader(() => {
  try {
    return totpManagerFor(oauthConfig);
  } catch {
    return null;
  }
});

type Method = "handleOAuth" | "handleCloudflare" | "handleServerManager" | "handleTwoFactor";

export async function dispatch(ctx: ServerRouteContext, method: Method): Promise<void> {
  // ctx.body is what @elitjs/server already parsed from the request stream.
  // Re-reading ctx.req fails with "req is not async iterable" under the node
  // runtime because the stream has already been drained by parseBody.
  const params = {
    req: ctx.req as unknown as http.IncomingMessage,
    res: ctx.res as unknown as http.ServerResponse,
    config: oauthConfig,
    body: (ctx.body ?? ctx.req.body ?? {}) as Record<string, unknown>,
  };
  if (method === "handleOAuth") {
    await handleOAuthHttpRequest(params);
  } else if (method === "handleCloudflare") {
    await handleCloudflareHttpRequest(params);
  } else if (method === "handleTwoFactor") {
    await handleTotpHttpRequest(params);
  } else {
    await handleScriptDBServerHttpRequest(params);
  }
}

export { totpManagerFor };
