import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { createRequire } from "node:module";
import type * as jwtTypes from "jsonwebtoken";
import * as otpauth from "otpauth";
import * as qrcode from "qrcode";

import {
  atomicWriteFileSync,
  createBackupCodeHasher,
  createSecretCipher,
  type BackupCodeHasher,
  type SecretCipher,
} from "./crypto";

// Runtime require so jsonwebtoken is resolved by Node at request time
// rather than being inlined by esbuild (mirrors oauthAuth.ts).
const jwtRequire = createRequire(import.meta.url);
const jwt = jwtRequire("jsonwebtoken") as typeof jwtTypes;

const getHomeDir = (): string => os.homedir();

const ISSUER = "ScriptDB";
const PENDING_2FA_TOKEN_TTL = "5m";
const SETUP_TOKEN_TTL = "5m";
const FULL_TOKEN_TTL = "8h";
const BACKUP_CODE_COUNT = 10;
const BACKUP_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const BACKUP_CODE_LENGTH = 8;

export interface TotpManagerOptions {
  encryptionSecret: string;
  jwtSecret: string;
  storagePath?: string;
}

export interface TotpSetupResult {
  secret: string;
  qrDataUrl: string;
  setupToken: string;
}

export interface TotpEnableResult {
  backupCodes: string[];
  enabledAt: string;
}

interface TotpRecord {
  secret: string;
  enabledAt: string;
  backupCodes: string[];
  usedBackupCodes: string[];
}

interface TotpStore {
  version: 1;
  users: Record<string, TotpRecord>;
}

interface OAuthIdentity {
  provider: string;
  sub: string;
  username: string;
  email: string;
  name: string;
  avatarUrl: string;
}

export class TotpManager {
  private readonly cipher: SecretCipher;
  private readonly backupHasher: BackupCodeHasher;
  private readonly storagePath: string;
  private readonly jwtSecret: string;

  constructor(options: TotpManagerOptions) {
    this.cipher = createSecretCipher(
      options.encryptionSecret || "scriptdb-totp-development-secret"
    );
    this.backupHasher = createBackupCodeHasher(
      options.encryptionSecret || options.jwtSecret
    );
    this.jwtSecret = options.jwtSecret;
    this.storagePath = options.storagePath
      || path.join(getHomeDir(), ".scriptdb", "totp-secrets.json");
  }

  isEnabled(userId: string): boolean {
    return Boolean(this.readStore().users[userId]);
  }

  getStatus(userId: string): { enabled: boolean; enabledAt?: string } {
    const record = this.readStore().users[userId];
    if (!record) return { enabled: false };
    return { enabled: true, enabledAt: record.enabledAt };
  }

  signPendingToken(identity: OAuthIdentity): string {
    return jwt.sign({
      authType: "pending-2fa",
      ...identity,
    }, this.jwtSecret, {
      expiresIn: PENDING_2FA_TOKEN_TTL,
      issuer: "scriptdb-oauth",
      audience: "scriptdb",
    });
  }

  async beginSetup(userId: string): Promise<TotpSetupResult> {
    if (this.isEnabled(userId)) {
      throw new Error("Two-factor authentication is already enabled.");
    }
    const secret = new otpauth.Secret({ size: 20 }).base32;
    const totp = new otpauth.TOTP({
      issuer: ISSUER,
      label: this.labelFor(userId),
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: otpauth.Secret.fromBase32(secret),
    });
    const uri = totp.toString();
    const qrDataUrl = await qrcode.toDataURL(uri, {
      errorCorrectionLevel: "medium",
      margin: 1,
    });
    const setupToken = this.signSetupToken(userId, secret);
    return { secret, qrDataUrl, setupToken };
  }

  enable(setupToken: string, code: string): TotpEnableResult {
    const payload = this.verifySetupToken(setupToken);
    const userId = String(payload.sub || "");
    if (!userId) throw new Error("Two-factor setup token is invalid.");
    if (this.isEnabled(userId)) {
      throw new Error("Two-factor authentication is already enabled.");
    }
    const secret = this.cipher.decrypt(String(payload.secret || ""));
    const totp = this.totpFor(secret);
    const delta = totp.validate({ token: this.normalizeCode(code), window: 1 });
    if (delta === null) {
      throw new Error("The verification code is incorrect.");
    }
    const backupCodes = this.generateBackupCodes();
    const hashed = backupCodes.map((value) => this.backupHasher.hash(value));
    const record: TotpRecord = {
      secret,
      enabledAt: new Date().toISOString(),
      backupCodes: hashed,
      usedBackupCodes: [],
    };
    this.writeRecord(userId, record);
    return { backupCodes, enabledAt: record.enabledAt };
  }

  verify(pendingToken: string, code: string): { token: string } {
    const identity = this.verifyPendingToken(pendingToken);
    const userId = this.identityUserId(identity);
    const record = this.readStore().users[userId];
    if (!record) throw new Error("Two-factor authentication is not enabled.");
    const totp = this.totpFor(record.secret);
    const delta = totp.validate({ token: this.normalizeCode(code), window: 1 });
    if (delta === null) {
      throw new Error("The verification code is incorrect.");
    }
    return { token: this.signFullToken(identity) };
  }

  verifyBackup(pendingToken: string, backupCode: string): { token: string } {
    const identity = this.verifyPendingToken(pendingToken);
    const userId = this.identityUserId(identity);
    const record = this.readStore().users[userId];
    if (!record) throw new Error("Two-factor authentication is not enabled.");
    const used = new Set(record.usedBackupCodes);
    const matched = record.backupCodes.find(
      (stored) => !used.has(stored) && this.backupHasher.verify(backupCode, stored)
    );
    if (!matched) {
      throw new Error("Backup code is invalid or already used.");
    }
    record.usedBackupCodes = [...record.usedBackupCodes, matched];
    this.writeRecord(userId, record);
    return { token: this.signFullToken(identity) };
  }

  disable(userId: string, code: string): void {
    const record = this.readStore().users[userId];
    if (!record) return;
    const totp = this.totpFor(record.secret);
    const delta = totp.validate({ token: this.normalizeCode(code), window: 1 });
    if (delta === null) {
      throw new Error("The verification code is incorrect.");
    }
    const store = this.readStore();
    delete store.users[userId];
    this.writeStore(store);
  }

  regenerateBackupCodes(userId: string, code: string): { backupCodes: string[] } {
    const record = this.readStore().users[userId];
    if (!record) throw new Error("Two-factor authentication is not enabled.");
    const totp = this.totpFor(record.secret);
    const delta = totp.validate({ token: this.normalizeCode(code), window: 1 });
    if (delta === null) {
      throw new Error("The verification code is incorrect.");
    }
    const backupCodes = this.generateBackupCodes();
    record.backupCodes = backupCodes.map((value) => this.backupHasher.hash(value));
    record.usedBackupCodes = [];
    this.writeRecord(userId, record);
    return { backupCodes };
  }

  private identityUserId(identity: jwtTypes.JwtPayload): string {
    const provider = String(identity.provider || "");
    const subject = String(identity.sub || "");
    if (!provider || !subject) throw new Error("Pending token is missing identity.");
    return `${provider}:${subject}`;
  }

  private signFullToken(identity: jwtTypes.JwtPayload): string {
    return jwt.sign({
      authType: "oauth",
      provider: identity.provider,
      sub: identity.sub,
      username: identity.username,
      email: identity.email,
      name: identity.name,
      avatarUrl: identity.avatarUrl,
    }, this.jwtSecret, {
      expiresIn: FULL_TOKEN_TTL,
      issuer: "scriptdb-oauth",
      audience: "scriptdb",
    });
  }

  private signSetupToken(userId: string, secret: string): string {
    return jwt.sign({
      authType: "2fa-setup",
      sub: userId,
      secret: this.cipher.encrypt(secret),
    }, this.jwtSecret, {
      expiresIn: SETUP_TOKEN_TTL,
      issuer: "scriptdb-oauth",
      audience: "scriptdb",
    });
  }

  private verifyPendingToken(token: string): jwtTypes.JwtPayload {
    const identity = jwt.verify(token, this.jwtSecret, {
      algorithms: ["HS256"],
      issuer: "scriptdb-oauth",
      audience: "scriptdb",
    }) as jwtTypes.JwtPayload;
    if (identity.authType !== "pending-2fa") {
      throw new Error("Pending two-factor token is required.");
    }
    return identity;
  }

  private verifySetupToken(token: string): jwtTypes.JwtPayload {
    const identity = jwt.verify(token, this.jwtSecret, {
      algorithms: ["HS256"],
      issuer: "scriptdb-oauth",
      audience: "scriptdb",
    }) as jwtTypes.JwtPayload;
    if (identity.authType !== "2fa-setup") {
      throw new Error("Two-factor setup token is required.");
    }
    return identity;
  }

  private totpFor(secret: string): otpauth.TOTP {
    return new otpauth.TOTP({
      issuer: ISSUER,
      label: "ScriptDB",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: otpauth.Secret.fromBase32(secret),
    });
  }

  private labelFor(userId: string): string {
    const hash = createHash("sha256").update(userId).digest("hex").slice(0, 8);
    return `user-${hash}`;
  }

  private normalizeCode(raw: string): string {
    return String(raw || "").replace(/\s+/g, "");
  }

  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < BACKUP_CODE_COUNT; i += 1) {
      codes.push(this.generateBackupCode());
    }
    return codes;
  }

  private generateBackupCode(): string {
    const bytes = randomBytes(BACKUP_CODE_LENGTH);
    const chars: string[] = [];
    for (let i = 0; i < BACKUP_CODE_LENGTH; i += 1) {
      chars.push(BACKUP_CODE_ALPHABET[bytes[i]! % BACKUP_CODE_ALPHABET.length]!);
    }
    return `${chars.slice(0, 4).join("")}-${chars.slice(4).join("")}`;
  }

  private readStore(): TotpStore {
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, "utf8")) as TotpStore;
      if (parsed?.version === 1 && parsed.users && typeof parsed.users === "object") return parsed;
    } catch (error: any) {
      if (error?.code !== "ENOENT") throw error;
    }
    return { version: 1, users: {} };
  }

  private writeStore(store: TotpStore): void {
    atomicWriteFileSync(this.storagePath, `${JSON.stringify(store, null, 2)}\n`);
  }

  private writeRecord(userId: string, record: TotpRecord): void {
    const store = this.readStore();
    store.users[userId] = record;
    this.writeStore(store);
  }
}
