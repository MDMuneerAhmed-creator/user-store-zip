import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Secret, TOTP } from "otpauth";

export class AdminMfaConfigurationError extends Error {
  constructor() { super("Administrator MFA encryption is not configured."); this.name = "AdminMfaConfigurationError"; }
}

function encryptionKey(input = process.env.ADMIN_MFA_ENCRYPTION_KEY): Buffer {
  if (!input) throw new AdminMfaConfigurationError();
  let key: Buffer;
  if (/^[a-f0-9]{64}$/i.test(input)) key = Buffer.from(input, "hex");
  else {
    try { key = Buffer.from(input, "base64"); } catch { throw new AdminMfaConfigurationError(); }
  }
  if (key.length !== 32) throw new AdminMfaConfigurationError();
  return key;
}

export function encryptAdminTotpSecret(secret: string, key = encryptionKey()): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function decryptAdminTotpSecret(value: string, key = encryptionKey()): string {
  const [ivText, tagText, ciphertextText, extra] = value.split(".");
  if (!ivText || !tagText || !ciphertextText || extra) throw new Error("Encrypted MFA secret is invalid.");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextText, "base64url")), decipher.final()]).toString("utf8");
}

export function createTotpSecret(): string { return new Secret({ size: 20 }).base32; }

export function createTotp(secret: string, account: string): TOTP {
  return new TOTP({ issuer: "User Store", label: account, secret: Secret.fromBase32(secret), algorithm: "SHA1", digits: 6, period: 30 });
}

export function validateTotp(secret: string, token: string, now = Date.now(), afterCounter: number | null = null): number | null {
  if (!/^\d{6}$/.test(token)) return null;
  const totp = createTotp(secret, "Administrator");
  const delta = totp.validate({ token, timestamp: now, window: 1, afterCounter });
  return delta === null ? null : TOTP.counter({ timestamp: now, period: 30 }) + delta;
}

export function newRecoveryCodes(count = 10): string[] {
  return Array.from({ length: count }, () => randomBytes(10).toString("hex").toUpperCase().match(/.{1,5}/g)!.join("-"));
}

export function hashRecoveryCode(code: string): string {
  return createHash("sha256").update(code.replace(/-/g, "").toUpperCase()).digest("hex");
}

export function secureEqualString(actual: string, expected: string): boolean {
  const a = Buffer.from(actual); const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
