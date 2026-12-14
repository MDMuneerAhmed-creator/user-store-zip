import crypto from "node:crypto";

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordhash",
  "secret",
  "secretkey",
  "sessiontoken",
  "sessionid",
  "refreshtoken",
  "accesstoken",
  "tokenhash",
  "csrftoken",
  "csrftokenhash",
  "cookie",
  "setcookie",
  "cookieheader",
  "credential",
  "credentials",
  "credentialsencrypted",
  "apikey",
  "auth",
  "authorization",
  "cardnumber",
  "cvv",
  "pin",
  "otp",
  "payloadJson",
  "providerResponseJson",
  "oldValuesJson",
  "newValuesJson",
]);

export function redactSecrets(data: unknown, redactPii = false): unknown {
  if (data === null || data === undefined) {
    return data;
  }

  if (typeof data === "string") {
    if (data.length > 30 && (data.startsWith("ey") || data.includes("sk_"))) {
      return "[REDACTED_SECRET]";
    }
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => redactSecrets(item, redactPii));
  }

  if (typeof data === "object") {
    const redacted: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      const lowerKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (SENSITIVE_KEYS.has(lowerKey) || (redactPii && ["email", "mobilenumber", "phonenumber", "phone"].includes(lowerKey))) {
        redacted[key] = "[REDACTED]";
      } else {
        redacted[key] = redactSecrets(value, redactPii);
      }
    }
    return redacted;
  }

  return data;
}

export function generateSecureRequestId(): string {
  return crypto.randomUUID();
}

export function sanitizeLogMessage(message: string): string {
  if (!message) return "";
  return message
    .replace(/(?:bearer\s+)?[a-zA-Z0-9_\-\.]{32,}/gi, "[REDACTED_TOKEN]")
    .replace(/(password|token|secret|api[_-]?key|authorization|email|phone|mobile)\s*[:=]\s*[^\s&,;]+/gi, "$1=[REDACTED]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]")
    .replace(/\b(?:\+?\d[\d ()-]{8,}\d)\b/g, "[REDACTED_PHONE]")
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "postgresql://[REDACTED]")
    .replace(/([?&](?:password|token|key)=)[^&\s]+/gi, "$1[REDACTED]");
}
