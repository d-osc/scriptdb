import type * as http from "node:http";
import { ServerRouter, type ServerRouteContext } from "@elitjs/server";

// Lazy load platform modules so jsonwebtoken/jws/etc. resolve under bun's
// runtime (not node's config-loader). Heavy deps only load after the dev
// server starts and the first API request arrives.
type PlatformModule = typeof import("./platformRouter");
let platformPromise: Promise<PlatformModule> | null = null;

function loadPlatform(): Promise<PlatformModule> {
  if (!platformPromise) {
    platformPromise = import("./platformRouter");
  }
  return platformPromise;
}

export function createApiRouter(): ServerRouter {
  const router = new ServerRouter();

  // @elitjs/server's `toMiddleware` dispatches by handler arity:
  //   3-arg  → (req, res, next)   Express-style
  //   2-arg  → (req, res)         no-next Express handler
  //   ≤1-arg → (ctx)              elit context; framework awaits next() itself
  // The built-in `cors()`/`logger()` are written as 2-arg `(ctx, next)` and
  // would be mis-invoked as `(req, res)`, so we hand-roll the bits we need.
  router.use((req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }
    next();
  });

  const dispatch = async (
    ctx: ServerRouteContext,
    method: "handleOAuth" | "handleCloudflare" | "handleServerManager" | "handleTwoFactor"
  ) => {
    const platform = await loadPlatform();
    await platform.dispatch(ctx, method);
  };

  // OAuth routes
  router.all("/_scriptdb/auth/providers", (ctx: ServerRouteContext) => dispatch(ctx, "handleOAuth"));
  router.all("/_scriptdb/auth/:provider/start", (ctx: ServerRouteContext) => dispatch(ctx, "handleOAuth"));
  router.all("/_scriptdb/auth/:provider/callback", (ctx: ServerRouteContext) => dispatch(ctx, "handleOAuth"));

  // Cloudflare routes
  router.all("/api/me/cloudflare/accounts", (ctx: ServerRouteContext) => dispatch(ctx, "handleCloudflare"));
  router.all("/api/me/cloudflare/platform-default", (ctx: ServerRouteContext) => dispatch(ctx, "handleCloudflare"));
  router.all("/api/me/cloudflare/tunnels/rotate-secret", (ctx: ServerRouteContext) => dispatch(ctx, "handleCloudflare"));
  router.all("/api/me/cloudflare/accounts/:id", (ctx: ServerRouteContext) => dispatch(ctx, "handleCloudflare"));

  // Two-factor authentication routes
  router.all("/api/me/2fa/status", (ctx: ServerRouteContext) => dispatch(ctx, "handleTwoFactor"));
  router.all("/api/me/2fa/setup", (ctx: ServerRouteContext) => dispatch(ctx, "handleTwoFactor"));
  router.all("/api/me/2fa/enable", (ctx: ServerRouteContext) => dispatch(ctx, "handleTwoFactor"));
  router.all("/api/me/2fa/disable", (ctx: ServerRouteContext) => dispatch(ctx, "handleTwoFactor"));
  router.all("/api/me/2fa/verify", (ctx: ServerRouteContext) => dispatch(ctx, "handleTwoFactor"));
  router.all("/api/me/2fa/verify-backup", (ctx: ServerRouteContext) => dispatch(ctx, "handleTwoFactor"));
  router.all("/api/me/2fa/backup-codes/regenerate", (ctx: ServerRouteContext) => dispatch(ctx, "handleTwoFactor"));

  // Server manager routes
  router.all("/api/me/servers", (ctx: ServerRouteContext) => dispatch(ctx, "handleServerManager"));
  router.all("/api/me/servers/:id/restart", (ctx: ServerRouteContext) => dispatch(ctx, "handleServerManager"));
  router.all("/api/me/servers/:id", (ctx: ServerRouteContext) => dispatch(ctx, "handleServerManager"));

  return router;
}
