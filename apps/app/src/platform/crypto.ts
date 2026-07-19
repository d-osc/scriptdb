import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

export function deriveKey(secret: string): Buffer {
  return createHash("sha256")
    .update(secret || "scriptdb-development-secret", "utf8")
    .digest();
}

export interface SecretCipher {
  encrypt(value: string): string;
  decrypt(value: string): string;
}

export function createSecretCipher(secret: string): SecretCipher {
  const key = deriveKey(secret);
  return {
    encrypt(value: string): string {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
      return [iv, encrypted, cipher.getAuthTag()]
        .map((part) => part.toString("base64"))
        .join(":");
    },
    decrypt(value: string): string {
      const [ivRaw, encryptedRaw, tagRaw] = value.split(":");
      if (!ivRaw || !encryptedRaw || !tagRaw) {
        throw new Error("Stored secret is malformed.");
      }
      const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivRaw, "base64"));
      decipher.setAuthTag(Buffer.from(tagRaw, "base64"));
      return Buffer.concat([
        decipher.update(Buffer.from(encryptedRaw, "base64")),
        decipher.final(),
      ]).toString("utf8");
    },
  };
}

export function atomicWriteFileSync(filePath: string, contents: string): void {
  const fs = require("node:fs") as typeof import("node:fs");
  const path = require("node:path") as typeof import("node:path");
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, contents, { mode: 0o600 });
  fs.renameSync(temporary, filePath);
}

export interface BackupCodeHasher {
  hash(code: string): string;
  verify(code: string, stored: string): boolean;
}

export function createBackupCodeHasher(saltSecret: string): BackupCodeHasher {
  const salt = deriveKey(saltSecret).subarray(0, 16);
  return {
    hash(code: string): string {
      const normalised = code.trim().toUpperCase();
      const derived = scryptSync(normalised, salt, 64);
      return derived.toString("hex");
    },
    verify(code: string, stored: string): boolean {
      const derived = scryptSync(code.trim().toUpperCase(), salt, 64);
      const storedBytes = Buffer.from(stored, "hex");
      if (derived.length !== storedBytes.length) return false;
      return timingSafeEqual(derived, storedBytes);
    },
  };
}
