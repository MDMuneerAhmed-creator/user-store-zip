import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function createPreAuthCsrfToken(secret = process.env.PREAUTH_CSRF_HMAC_KEY ?? ""): { cookie: string; formToken: string } {
  if (Buffer.byteLength(secret, "utf8") < 32) throw new Error("PREAUTH_CSRF_HMAC_KEY must contain at least 32 bytes.");
  const formToken = randomBytes(32).toString("base64url");
  const signature = createHmac("sha256", secret).update(`registration-csrf:v1:${formToken}`).digest("base64url");
  return { cookie: `${formToken}.${signature}`, formToken };
}

export function verifyPreAuthCsrf(cookie: string | undefined, submitted: string | undefined, secret = process.env.PREAUTH_CSRF_HMAC_KEY ?? ""): boolean {
  if (Buffer.byteLength(secret, "utf8") < 32 || !cookie || !submitted || !TOKEN_PATTERN.test(submitted)) return false;
  const [cookieToken, signature, ...extra] = cookie.split(".");
  if (extra.length || cookieToken !== submitted || !TOKEN_PATTERN.test(cookieToken ?? "") || !TOKEN_PATTERN.test(signature ?? "")) return false;
  const expected = createHmac("sha256", secret).update(`registration-csrf:v1:${cookieToken}`).digest();
  const actual = Buffer.from(signature, "base64url");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) {
      try { return decodeURIComponent(value.join("=")); } catch { return undefined; }
    }
  }
  return undefined;
}
