import test from "node:test";
import assert from "node:assert";
import { redactSecrets, sanitizeLogMessage, generateSecureRequestId } from "../src/utils/security.js";
import { getDataSourceMode, validateDataSourceConfig } from "../src/config/dataSource.js";

test("Security & Privacy: Secret Redaction Utility redacts sensitive properties", () => {
  const longTokenFixture = `ey${"x".repeat(31)}`;
  const payload = {
    email: "user@example.com",
    password: "synthetic-password-fixture",
    credentials_encrypted: "encrypted_blob",
    nested: {
      apiKey: "fake-key-for-redaction-test",
      publicName: "User Store",
    },
    tokens: [longTokenFixture, "normal_string"],
  };

  const redacted = redactSecrets(payload) as any;

  assert.strictEqual(redacted.email, "user@example.com");
  assert.strictEqual(redacted.password, "[REDACTED]");
  assert.strictEqual(redacted.credentials_encrypted, "[REDACTED]");
  assert.strictEqual(redacted.nested.apiKey, "[REDACTED]");
  assert.strictEqual(redacted.nested.publicName, "User Store");
  assert.strictEqual(redacted.tokens[0], "[REDACTED_SECRET]");
  assert.strictEqual(redacted.tokens[1], "normal_string");
});

test("Security & Privacy: Log Sanitizer cleans tokens and passwords", () => {
  const dirtyLog = "User login failed with password=synthetic-password-fixture and token=bearer synthetic-token-fixture";
  const cleanLog = sanitizeLogMessage(dirtyLog);

  assert.ok(!cleanLog.includes("synthetic-password-fixture"), "Password must be sanitized");
  assert.ok(cleanLog.includes("password=[REDACTED]"));
});

test("Security & Privacy: Secure Request ID Generator produces unique UUIDs", () => {
  const id1 = generateSecureRequestId();
  const id2 = generateSecureRequestId();

  assert.ok(id1.length > 0);
  assert.notStrictEqual(id1, id2);
});

test("Data Source & Config: Static mode default and validation", () => {
  const mode = getDataSourceMode();
  assert.strictEqual(mode, "static");
  assert.doesNotThrow(() => validateDataSourceConfig());
});
