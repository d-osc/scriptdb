import * as net from "net";
import * as tls from "tls";
import * as jwt from "jsonwebtoken";
import Bottleneck from "bottleneck";
import type { FileConfigUser } from "./fileConfig";
import type {
  CriticalSocketCommandSender,
  SocketCommandSender,
} from "./socketProtocol";

type User = FileConfigUser;

type LoginAttemptRecord = {
  attempts: number;
  lockedUntil: number;
  expiresAt: number;
};

export async function handleLoginCommand(params: {
  object: any;
  socket: net.Socket | tls.TLSSocket;
  sendWithBackpressure: SocketCommandSender;
  sendCritical: CriticalSocketCommandSender;
  secure: boolean;
  getEffectiveSecret: () => string;
  ipLimiterGroup: Bottleneck.Group;
  enableIpLockout: boolean;
  ipAttemptCache: Map<string, LoginAttemptRecord>;
  loginAttemptCache: Map<string, LoginAttemptRecord>;
  attemptCacheTTL: number;
  maxLoginAttempts: number;
  lockDurationMs: number;
  audit: (event: string, meta?: any) => void;
  users: User[];
  verifyUserPassword: (user: User, password: string) => Promise<boolean>;
}): Promise<boolean> {
  const {
    object,
    socket,
    sendWithBackpressure,
    sendCritical,
    secure,
    getEffectiveSecret,
    ipLimiterGroup,
    enableIpLockout,
    ipAttemptCache,
    loginAttemptCache,
    attemptCacheTTL,
    maxLoginAttempts,
    lockDurationMs,
    audit,
    users,
    verifyUserPassword,
  } = params;

  const username = object.data?.username || "";
  const password = object.data?.password || "";
  const oauthToken = object.data?.oauthToken || "";

  console.log("Login attempt:", {
    username,
    hasPassword: !!password,
    hasOAuthToken: !!oauthToken,
    objectId: object.id,
    secure,
  });

  // Secure mode (authMode=users) enforces the configured user list.
  // OAuth tokens are not accepted — only username/password entries can log in.
  if (oauthToken && !secure) {
    try {
      const identity = jwt.verify(oauthToken, getEffectiveSecret(), {
        issuer: "scriptdb-oauth",
        audience: "scriptdb",
      });
      if (typeof identity === "string" || identity.authType !== "oauth" || !identity.provider) {
        throw new Error("Invalid OAuth identity token");
      }
      const oauthUsername = String(identity.username || identity.email || identity.sub || "");
      if (!oauthUsername) throw new Error("OAuth identity has no username");
      const token = jwt.sign({
        username: oauthUsername,
        email: identity.email || "",
        provider: identity.provider,
        role: "oauth",
      }, getEffectiveSecret(), { expiresIn: "1d" });
      sendWithBackpressure({
        id: object.id,
        action: "login",
        command: "login",
        message: "AUTH OK",
        data: { token },
      });
      audit("login.oauth.success", { user: oauthUsername, provider: identity.provider });
      return false;
    } catch (error: any) {
      audit("login.oauth.failure", { error: error?.message || String(error) });
      sendWithBackpressure({
        id: object.id,
        action: "login",
        command: "login",
        message: "AUTH FAIL",
        data: "OAuth token is invalid or expired",
      });
      return false;
    }
  }

  if (!secure) {
    console.log("Secure mode disabled - allowing anonymous access");
    const token = jwt.sign(
      { username: username || "", role: "anonymous" },
      getEffectiveSecret(),
      { expiresIn: "24h" }
    );

    try {
      sendWithBackpressure({
        id: object.id,
        action: "login",
        command: "login",
        message: "AUTH OK",
        data: { token },
      });
      console.log("Anonymous AUTH OK sent (secure=false)");
    } catch (e) {
      console.error("Error sending AUTH OK:", e);
    }
    return false;
  }

  if (!username || !password) {
    console.log("Secure mode enabled - credentials required but not provided");
    try {
      await sendCritical({
        id: object.id,
        action: "login",
        command: "login",
        message: "AUTH FAIL",
        data: "Username and password are required in secure mode",
      });
      console.log("AUTH FAIL message sent and flushed, now closing socket...");
      socket.end();
      console.log("Socket closed after AUTH FAIL");
    } catch (e) {
      console.error("Error sending AUTH FAIL:", e);
      socket.end();
    }
    return true;
  }

  const remoteIP =
    (socket as any).remoteAddress || (socket as any).remoteAddress || "unknown";

  try {
    const ipLimiter = ipLimiterGroup.key(remoteIP);
    await ipLimiter.schedule(() => Promise.resolve());
  } catch (e) {
    audit("limiter.schedule.error", {
      ip: remoteIP,
      err: ((e as Error) && (e as Error).message) || String(e),
    });
  }

  if (enableIpLockout) {
    const nowTs = Date.now();
    const ipRec = ipAttemptCache.get(remoteIP) || {
      attempts: 0,
      lockedUntil: 0,
      expiresAt: nowTs + attemptCacheTTL,
    };
    ipRec.attempts = (ipRec.attempts || 0) + 1;
    ipRec.expiresAt = nowTs + attemptCacheTTL;

    if (ipRec.attempts >= maxLoginAttempts) {
      ipRec.lockedUntil = nowTs + lockDurationMs;
      audit("ip.lockout", {
        ip: remoteIP,
        attempts: ipRec.attempts,
      });
    }

    ipAttemptCache.set(remoteIP, ipRec);
    if (ipRec.lockedUntil && ipRec.lockedUntil > nowTs) {
      audit("ip.locked", { ip: remoteIP });
      try {
        sendWithBackpressure({
          command: "login",
          message: "LOCKED_IP",
          data: null,
        });
      } catch (e) {}
      return false;
    }
  }

  const now = Date.now();
  const record = loginAttemptCache.get(username) || {
    attempts: 0,
    lockedUntil: 0,
    expiresAt: now + attemptCacheTTL,
  };

  if (record.lockedUntil && record.lockedUntil > now) {
    try {
      sendWithBackpressure({
        command: "login",
        message: "LOCKED",
        data: null,
      });
    } catch (e) {}
    return false;
  }

  const user = users.find((entry) => entry.username === username);
  if (!user) {
    record.attempts = (record.attempts || 0) + 1;
    record.expiresAt = Date.now() + attemptCacheTTL;
    if (record.attempts >= maxLoginAttempts) {
      record.lockedUntil = now + lockDurationMs;
      audit("login.lockout", { user: username, ip: remoteIP });
    }
    loginAttemptCache.set(username, record);
    try {
      sendWithBackpressure({
        id: object.id,
        action: "login",
        command: "login",
        message: "AUTH FAIL",
        data: null,
      });
    } catch (e) {}
    return false;
  }

  console.log("User found:", {
    username: user.username,
    hasPassword: !!user.password,
    hash: user.hash,
    algorithm: user.algorithm,
  });

  const matches = await verifyUserPassword(user, password);
  if (!matches) {
    record.attempts = (record.attempts || 0) + 1;
    record.expiresAt = Date.now() + attemptCacheTTL;
    if (record.attempts >= maxLoginAttempts) {
      record.lockedUntil = now + lockDurationMs;
      audit("login.lockout", { user: username, ip: remoteIP });
    }
    loginAttemptCache.set(username, record);
    try {
      sendWithBackpressure({
        id: object.id,
        action: "login",
        command: "login",
        message: "AUTH FAIL",
        data: null,
      });
    } catch (e) {}
    return false;
  }

  loginAttemptCache.delete(username);

  try {
    const token = jwt.sign(
      { username: user.username },
      getEffectiveSecret(),
      { expiresIn: "1d" }
    );
    sendWithBackpressure({
      id: object.id,
      action: "login",
      command: "login",
      message: "AUTH OK",
      data: { token },
    });
  } catch (e) {
    try {
      sendWithBackpressure({
        id: object.id,
        action: "login",
        command: "login",
        message: "ERROR",
        data: { error: ((e as Error) && (e as Error).message) || String(e) },
      });
    } catch (sendError) {}
  }

  return false;
}
