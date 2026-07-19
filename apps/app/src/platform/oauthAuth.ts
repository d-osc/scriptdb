import * as crypto from "node:crypto";
import type * as http from "node:http";
import { createRequire } from "node:module";
import type * as jwtTypes from "jsonwebtoken";

// Runtime require so jsonwebtoken (and its transitive deps like jws) are
// resolved by Node from the bundle's location at request time, rather than
// being inlined by esbuild. The bundler hoists jsonwebtoken to
// `apps/app/node_modules/jsonwebtoken`, and `jws` lives next to it under
// node_modules/.bun/jsonwebtoken@9.0.3/node_modules/jws — Node's resolver
// handles this correctly, but only when the require() happens at runtime.
const jwtRequire = createRequire(import.meta.url);
const jwt = jwtRequire("jsonwebtoken") as typeof jwtTypes;

// Two-factor helper is required lazily to avoid an import cycle:
// totpHttp imports verifyOAuthAccessToken from this module.
type TotpManagerLike = { isEnabled(userId: string): boolean; signPendingToken(identity: {
  provider: string; sub: string; username: string; email: string; name: string; avatarUrl: string;
}): string };
let totpManagerLoader: (() => TotpManagerLike | null) | null = null;

export function configureTotpManagerLoader(loader: (() => TotpManagerLike | null) | null): void {
  totpManagerLoader = loader;
}

export type OAuthProvider = "github" | "google";

type ProviderCredentials = {
  clientId: string;
  clientSecret: string;
};

export interface OAuthServerConfig {
  publicUrl: string;
  jwtSecret: string;
  allowlist: string[];
  allowedOrigins: string[];
  secureRequired: boolean;
  github?: ProviderCredentials;
  google?: ProviderCredentials;
}

export function verifyOAuthAccessToken(token: string, config: OAuthServerConfig) {
  const identity = jwt.verify(token, config.jwtSecret, {
    algorithms: ["HS256"],
    issuer: "scriptdb-oauth",
    audience: "scriptdb",
  }) as jwtTypes.JwtPayload;
  if (identity.authType !== "oauth") {
    throw new Error("OAuth access token is required");
  }
  return identity;
}

type PendingOAuthState = {
  provider: OAuthProvider;
  returnOrigin: string;
  expiresAt: number;
};

type OAuthIdentity = {
  provider: OAuthProvider;
  subject: string;
  username: string;
  email: string;
  name: string;
  avatarUrl: string;
};

const pendingStates = new Map<string, PendingOAuthState>();
const STATE_TTL_MS = 10 * 60 * 1000;
const OAUTH_TOKEN_TTL = "8h";

const splitList = (value: string | undefined) =>
  String(value || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

const stripTrailingSlash = (value: string) => value.replace(/\/+$/, "");

export function createOAuthServerConfig(params: {
  host: string;
  oauthPort: number;
  jwtSecret: string;
  secure?: boolean;
  env?: NodeJS.ProcessEnv;
}): OAuthServerConfig {
  const env = params.env || process.env;
  const publicUrl = stripTrailingSlash(
    env.SCRIPTDB_AUTH_PUBLIC_URL || `http://${params.host === "0.0.0.0" ? "localhost" : params.host}:${params.oauthPort}`
  );
  const githubClientId = env.GITHUB_CLIENT_ID || env.GITHUB_OAUTH_CLIENT_ID || "";
  const githubClientSecret = env.GITHUB_CLIENT_SECRET || env.GITHUB_OAUTH_CLIENT_SECRET || "";
  const googleClientId = env.GOOGLE_CLIENT_ID || env.GOOGLE_OAUTH_CLIENT_ID || "";
  const googleClientSecret = env.GOOGLE_CLIENT_SECRET || env.GOOGLE_OAUTH_CLIENT_SECRET || "";
  const jwtConfigured = params.jwtSecret.trim().length >= 32;

  const allowedOrigins = new Set([
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    ...splitList(env.SCRIPTDB_AUTH_ALLOWED_ORIGINS),
  ]);
  const baseDomain = String(env.APPS_BASE_DOMAIN || "").trim();
  if (baseDomain) {
    allowedOrigins.add(`https://scriptdb.${baseDomain}`);
    allowedOrigins.add(`http://scriptdb.${baseDomain}`);
  }

  return {
    publicUrl,
    jwtSecret: params.jwtSecret || "oauth-disabled-no-jwt-secret",
    allowlist: splitList(env.SCRIPTDB_AUTH_ALLOWLIST).map((entry) => entry.toLowerCase()),
    allowedOrigins: [...allowedOrigins].map(stripTrailingSlash),
    secureRequired: params.secure === true,
    github: jwtConfigured && githubClientId && githubClientSecret
      ? { clientId: githubClientId, clientSecret: githubClientSecret }
      : undefined,
    google: jwtConfigured && googleClientId && googleClientSecret
      ? { clientId: googleClientId, clientSecret: googleClientSecret }
      : undefined,
  };
}

const callbackUrl = (config: OAuthServerConfig, provider: OAuthProvider) =>
  `${config.publicUrl}/_scriptdb/auth/${provider}/callback`;

const providerEnabled = (config: OAuthServerConfig, provider: OAuthProvider) =>
  Boolean(config[provider]?.clientId && config[provider]?.clientSecret);

const sendJson = (
  res: http.ServerResponse,
  status: number,
  body: unknown,
  origin = "*"
) => {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "*",
    "Access-Control-Allow-Headers": "*",
    "Vary": "Origin",
  });
  res.end(JSON.stringify(body));
};

const sendHtml = (res: http.ServerResponse, status: number, html: string) => {
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'",
    "Cross-Origin-Opener-Policy": "unsafe-none",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(html);
};

const popupHtml = (returnOrigin: string, payload: Record<string, unknown>) => {
  const safePayload = JSON.stringify(payload).replace(/</g, "\\u003c");
  const targetOrigin = returnOrigin === "null" ? "*" : returnOrigin;
  const safeTarget = JSON.stringify(targetOrigin).replace(/</g, "\\u003c");
  const success = payload.ok === true;
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>ScriptDB OAuth</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111;color:#eee;font:14px system-ui,sans-serif}.card{max-width:360px;padding:28px;border:1px solid #333;border-radius:14px;background:#191919;text-align:center}h1{font-size:18px;margin:0 0 8px}p{margin:0;color:#aaa;line-height:1.5}</style></head>
<body><div class="card"><h1>${success ? "Signed in to ScriptDB" : "Sign-in failed"}</h1><p>${success ? "You can close this window." : "Return to ScriptDB and try again."}</p></div>
<script>const payload=${safePayload};if(window.opener){window.opener.postMessage(payload,${safeTarget});setTimeout(()=>window.close(),120);}</script></body></html>`;
};

const normalizeOrigin = (raw: string | null) => {
  if (raw === "null") return "null";
  try {
    const parsed = new URL(String(raw || ""));
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.origin;
  } catch {
    return "";
  }
};

const originAllowed = (config: OAuthServerConfig, origin: string) =>
  origin === "null"
  || config.allowedOrigins.includes("*")
  || config.allowedOrigins.includes(stripTrailingSlash(origin));

const cleanupStates = () => {
  const now = Date.now();
  for (const [state, pending] of pendingStates) {
    if (pending.expiresAt <= now) pendingStates.delete(state);
  }
};

const fetchJson = async (url: string, init?: RequestInit) => {
  const response = await fetch(url, init);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body?.error_description || body?.message || body?.error || `HTTP ${response.status}`;
    throw new Error(String(message));
  }
  return body;
};

const exchangeGitHub = async (
  code: string,
  config: OAuthServerConfig
): Promise<OAuthIdentity> => {
  const credentials = config.github;
  if (!credentials) throw new Error("GitHub OAuth is not configured");
  const token = await fetchJson("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      code,
      redirect_uri: callbackUrl(config, "github"),
    }),
  });
  if (!token.access_token) throw new Error("GitHub did not return an access token");
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token.access_token}`,
    "User-Agent": "ScriptDB",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const [user, emails] = await Promise.all([
    fetchJson("https://api.github.com/user", { headers }),
    fetchJson("https://api.github.com/user/emails", { headers }).catch(() => []),
  ]);
  const verifiedEmails = Array.isArray(emails) ? emails.filter((entry: any) => entry?.verified && entry?.email) : [];
  const selectedEmail = verifiedEmails.find((entry: any) => entry.primary) || verifiedEmails[0];
  return {
    provider: "github",
    subject: String(user.id || ""),
    username: String(user.login || ""),
    email: String(selectedEmail?.email || user.email || ""),
    name: String(user.name || user.login || ""),
    avatarUrl: String(user.avatar_url || ""),
  };
};

const exchangeGoogle = async (
  code: string,
  config: OAuthServerConfig
): Promise<OAuthIdentity> => {
  const credentials = config.google;
  if (!credentials) throw new Error("Google OAuth is not configured");
  const token = await fetchJson("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      redirect_uri: callbackUrl(config, "google"),
      grant_type: "authorization_code",
    }),
  });
  if (!token.access_token) throw new Error("Google did not return an access token");
  const user = await fetchJson("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!(user.email_verified === true || user.email_verified === "true")) {
    throw new Error("Google account email is not verified");
  }
  return {
    provider: "google",
    subject: String(user.sub || ""),
    username: String(user.email || user.sub || ""),
    email: String(user.email || ""),
    name: String(user.name || user.email || ""),
    avatarUrl: String(user.picture || ""),
  };
};

const identityAllowed = (config: OAuthServerConfig, identity: OAuthIdentity) => {
  if (config.allowlist.includes("*")) return true;
  const candidates = new Set([
    identity.username.toLowerCase(),
    identity.email.toLowerCase(),
    `${identity.provider}:${identity.username}`.toLowerCase(),
    `${identity.provider}:${identity.email}`.toLowerCase(),
  ]);
  return config.allowlist.some((entry) => {
    if (candidates.has(entry)) return true;
    return entry.startsWith("@") && identity.email.toLowerCase().endsWith(entry);
  });
};

const parseProvider = (value: string): OAuthProvider | null =>
  value === "github" || value === "google" ? value : null;

export async function handleOAuthHttpRequest(params: {
  req: http.IncomingMessage;
  res: http.ServerResponse;
  config: OAuthServerConfig;
}): Promise<boolean> {
  const { req, res, config } = params;
  const requestUrl = new URL(req.url || "/", config.publicUrl);
  const path = requestUrl.pathname;
  if (!path.startsWith("/_scriptdb/auth/")) return false;

  if (req.method === "OPTIONS") {
    sendJson(res, 204, { ok: true });
    return true;
  }

  cleanupStates();
  if (req.method === "GET" && path === "/_scriptdb/auth/providers") {
    sendJson(res, 200, {
      ok: true,
      publicUrl: config.publicUrl,
      allowlistConfigured: config.allowlist.length > 0,
      authRequired: config.secureRequired,
      providers: {
        github: providerEnabled(config, "github"),
        google: providerEnabled(config, "google"),
      },
      callbacks: {
        github: callbackUrl(config, "github"),
        google: callbackUrl(config, "google"),
      },
    });
    return true;
  }

  const match = path.match(/^\/_scriptdb\/auth\/(github|google)\/(start|callback)$/);
  if (!match || req.method !== "GET") {
    sendJson(res, 404, { ok: false, error: "OAuth route not found" });
    return true;
  }
  const provider = parseProvider(match[1]);
  const action = match[2];
  if (!provider || !providerEnabled(config, provider)) {
    sendJson(res, 503, { ok: false, error: `${match[1]} OAuth is not configured` });
    return true;
  }

  if (action === "start") {
    const returnOrigin = normalizeOrigin(requestUrl.searchParams.get("return_origin"));
    if (!returnOrigin || !originAllowed(config, returnOrigin)) {
      sendJson(res, 403, {
        ok: false,
        error: "The GUI origin is not allowed. Add it to SCRIPTDB_AUTH_ALLOWED_ORIGINS.",
      });
      return true;
    }
    const state = crypto.randomBytes(32).toString("base64url");
    pendingStates.set(state, { provider, returnOrigin, expiresAt: Date.now() + STATE_TTL_MS });
    let authorizationUrl: URL;
    if (provider === "github") {
      authorizationUrl = new URL("https://github.com/login/oauth/authorize");
      authorizationUrl.search = new URLSearchParams({
        client_id: config.github!.clientId,
        redirect_uri: callbackUrl(config, provider),
        scope: "read:user user:email",
        state,
      }).toString();
    } else {
      authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      authorizationUrl.search = new URLSearchParams({
        client_id: config.google!.clientId,
        redirect_uri: callbackUrl(config, provider),
        response_type: "code",
        scope: "openid profile email",
        state,
        prompt: "select_account",
      }).toString();
    }
    res.writeHead(302, { Location: authorizationUrl.toString(), "Cache-Control": "no-store" });
    res.end();
    return true;
  }

  const state = requestUrl.searchParams.get("state") || "";
  const pending = pendingStates.get(state);
  if (pending) pendingStates.delete(state);
  const fallbackOrigin = pending?.returnOrigin || "null";
  if (!pending || pending.expiresAt <= Date.now() || pending.provider !== provider) {
    sendHtml(res, 400, popupHtml(fallbackOrigin, {
      type: "scriptdb-oauth",
      ok: false,
      error: "OAuth state is invalid or expired",
    }));
    return true;
  }
  const providerError = requestUrl.searchParams.get("error");
  const code = requestUrl.searchParams.get("code") || "";
  if (providerError || !code) {
    sendHtml(res, 400, popupHtml(pending.returnOrigin, {
      type: "scriptdb-oauth",
      ok: false,
      provider,
      error: providerError || "Authorization code is missing",
    }));
    return true;
  }

  try {
    const identity = provider === "github"
      ? await exchangeGitHub(code, config)
      : await exchangeGoogle(code, config);
    if (!identity.subject || (!identity.username && !identity.email)) {
      throw new Error("Provider returned an incomplete identity");
    }
    if (!identityAllowed(config, identity)) {
      throw new Error("This account is not included in SCRIPTDB_AUTH_ALLOWLIST");
    }

    const userId = `${identity.provider}:${identity.subject}`;
    const totpManager = totpManagerLoader ? totpManagerLoader() : null;
    const twoFactorRequired = totpManager?.isEnabled(userId) === true;

    const profile = {
      username: identity.username,
      email: identity.email,
      name: identity.name,
      avatarUrl: identity.avatarUrl,
    };

    if (twoFactorRequired && totpManager) {
      const pendingToken = totpManager.signPendingToken({
        provider: identity.provider,
        sub: identity.subject,
        username: identity.username,
        email: identity.email,
        name: identity.name,
        avatarUrl: identity.avatarUrl,
      });
      sendHtml(res, 200, popupHtml(pending.returnOrigin, {
        type: "scriptdb-oauth",
        ok: true,
        provider,
        requiresTwoFactor: true,
        pendingToken,
        profile,
      }));
      return true;
    }

    const token = jwt.sign({
      authType: "oauth",
      provider: identity.provider,
      sub: identity.subject,
      username: identity.username,
      email: identity.email,
      name: identity.name,
      avatarUrl: identity.avatarUrl,
    }, config.jwtSecret, {
      expiresIn: OAUTH_TOKEN_TTL,
      issuer: "scriptdb-oauth",
      audience: "scriptdb",
    });
    sendHtml(res, 200, popupHtml(pending.returnOrigin, {
      type: "scriptdb-oauth",
      ok: true,
      provider,
      token,
      profile,
    }));
  } catch (error: any) {
    sendHtml(res, 403, popupHtml(pending.returnOrigin, {
      type: "scriptdb-oauth",
      ok: false,
      provider,
      error: error?.message || String(error),
    }));
  }
  return true;
}
