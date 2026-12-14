import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { CustomerIdAllocationError, CustomerRegistrationService, generateCustomerId, normalizeIndianMobile, RegistrationRateLimitedError, RegistrationValidationError, validateRegistrationInput } from "../src/auth/customerRegistration.js";
import { LoginRateLimiter } from "../src/auth/loginRateLimiter.js";
import { TestEmailDelivery, EmailVerificationDelivery, UnconfiguredEmailDelivery } from "../src/auth/emailDelivery.js";
import { createPreAuthCsrfToken, verifyPreAuthCsrf } from "../src/auth/preAuthCsrf.js";
import { verifyPassword } from "../src/auth/passwordService.js";
import { Client } from "pg";
import { hashOpaqueToken } from "../src/auth/tokens.js";

const db = prisma as PrismaClient;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const emailPrefix = `stage15b-${suffix}-`;
const hmacKey = "stage15b-test-rate-limit-key-32-bytes-minimum";
const csrfKey = "stage15b-test-preauth-csrf-key-32-bytes-min";
const testIp = "198.51.100.71";
const records: string[] = [];
const attemptedIdentities: Array<{ email: string; ip: string; scope: "registration" | "verification" | "authentication" }> = [];
let delivery: TestEmailDelivery;
let limiter: LoginRateLimiter;
let service: CustomerRegistrationService;
let appServer: import("node:http").Server | undefined;

function fixture(index: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const number = Number.parseInt(createHash("sha256").update(index).digest("hex").slice(0, 8), 16);
  const mobileSuffix = String(number % 1_000_000_000).padStart(9, "0");
  const mobileNumber = `+91${6 + (number % 4)}${mobileSuffix}`;
  return {
    fullName: `Synthetic Customer ${index}`, mobileNumber,
    email: `${emailPrefix}${index}@example.invalid`, villageOrTown: "Synthetic Town", district: "Synthetic District",
    state: "Assam", pinCode: "781001", address: "Synthetic Road", password: `Synthetic Secure Password ${index} ✨`,
    confirmPassword: `Synthetic Secure Password ${index} ✨`, acceptTerms: "on", ...overrides,
  };
}

function track(input: Record<string, unknown>): void { if (typeof input.email === "string") records.push(input.email); }

function limiterHash(kind: "account" | "ip", value: string): string {
  const normalized = kind === "account" ? value.trim().toLowerCase() : value.trim();
  return createHmac("sha256", hmacKey).update(`${kind}:${normalized || "unknown"}`).digest("hex");
}

async function createAccount(index: string, input = fixture(index)) {
  track(input);
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-${index}`, scope: "registration" });
  const normalized = validateRegistrationInput(input);
  return service.register(normalized, `${testIp}-${index}`);
}

before(async () => {
  process.env.AUTH_RATE_LIMIT_HMAC_KEY = hmacKey;
  process.env.PREAUTH_CSRF_HMAC_KEY = csrfKey;
  const rows = await db.$queryRaw<Array<{ db: string }>>`SELECT current_database() AS db`;
  assert.equal(rows[0]?.db, "user_store_test_db", "registration integration tests must use user_store_test_db");
  delivery = new TestEmailDelivery();
  limiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 8, windowMs: 60_000, blockMs: 30_000 });
  service = new CustomerRegistrationService({ db, limiter, emailDelivery: delivery, appUrl: "https://test.example.invalid", logSink: (entry) => logs.push(entry) });
});

const logs: Array<{ event: string; occurredAt: string }> = [];

after(async () => {
  if (records.length) await db.user.deleteMany({ where: { email: { in: [...new Set(records)] } } });
  const hashes = [...new Set(attemptedIdentities.flatMap(({ email, ip, scope }) => scope === "authentication"
    ? [limiterHash("account", email), limiterHash("ip", ip)]
    : [limiterHash("account", `${scope}:${email}`), limiterHash("ip", `${scope}:${ip}`)]))];
  if (hashes.length) await db.loginAttemptBucket.deleteMany({ where: { keyHash: { in: hashes } } });
  if (appServer) await new Promise<void>((resolve, reject) => appServer!.close((error) => error ? reject(error) : resolve()));
  await disconnectDatabase();
});

test("registration normalization, ID entropy format, and strict validation", () => {
  assert.equal(normalizeIndianMobile("+91 98765-43210"), "+919876543210");
  assert.equal(normalizeIndianMobile("9876543210"), "+919876543210");
  assert.throws(() => normalizeIndianMobile("12345"));
  const ids = new Set(Array.from({ length: 200 }, () => generateCustomerId()));
  assert.equal(ids.size, 200);
  for (const id of ids) assert.match(id, /^US-[0-9A-HJKMNP-TV-Z]{16}$/);
  const input = validateRegistrationInput(fixture("valid"));
  assert.equal(input.email, `${emailPrefix}valid@example.invalid`);
  assert.equal(input.state, "Assam");
  assert.throws(() => validateRegistrationInput(fixture("short", { password: "short", confirmPassword: "short" })), RegistrationValidationError);
  assert.throws(() => validateRegistrationInput(fixture("common", { password: "password12345678", confirmPassword: "password12345678" })), RegistrationValidationError);
  assert.throws(() => validateRegistrationInput(fixture("mismatch", { confirmPassword: "not the same password" })), RegistrationValidationError);
  assert.throws(() => validateRegistrationInput(fixture("terms", { acceptTerms: "" })), RegistrationValidationError);
  assert.throws(() => validateRegistrationInput(fixture("phone", { mobileNumber: "1234" })), RegistrationValidationError);
});

test("successful registration creates inactive CUSTOMER with unique ID and Argon2id hash", async () => {
  const input = fixture("success");
  const result = await createAccount("success", input);
  assert.equal(result.accepted, true);
  assert.match(result.customerId ?? "", /^US-[0-9A-HJKMNP-TV-Z]{16}$/);
  assert.ok(result.receiptToken);
  assert.notEqual(result.receiptToken, result.customerId);
  const user = await db.user.findUniqueOrThrow({ where: { email: String(input.email) }, include: { roles: { include: { role: true } }, emailVerificationTokens: true } });
  assert.equal(user.customerId, result.customerId);
  assert.equal(user.normalizedPhoneNumber, String(input.mobileNumber).replace(/[\s()-]/g, "").replace(/^\+91/, "+91"));
  assert.equal(user.isActive, false);
  assert.equal(user.isEmailVerified, false);
  assert.equal(user.isPhoneVerified, false);
  assert.deepEqual(user.roles.map((role) => role.role.name), ["CUSTOMER"]);
  assert.notEqual(user.passwordHash, input.password);
  assert.equal(await verifyPassword(user.passwordHash!, String(input.password)), true);
  assert.equal(user.emailVerificationTokens.length, 1);
  assert.notEqual(user.emailVerificationTokens[0]?.tokenHash, new URL(delivery.messages.at(-1)!.verificationUrl).searchParams.get("token"));
  assert.deepEqual(await service.getConfirmation(String(result.receiptToken)), { customerId: result.customerId });
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-pending-auth`, scope: "authentication" });
  const { AuthenticationFailure, AuthenticationService } = await import("../src/auth/authenticationService.js");
  const auth = new AuthenticationService(db, { rateLimiter: limiter });
  await assert.rejects(() => auth.authenticate(String(input.email), String(input.password), { ipAddress: `${testIp}-pending-auth` }), AuthenticationFailure);
});

test("duplicate email and normalized mobile receive the same non-enumerating acknowledgement", async () => {
  const original = fixture("duplicate-original");
  const originalResult = await createAccount("duplicate-original", original);
  assert.ok(originalResult.customerId);
  const sameEmail = await createAccount("duplicate-email", fixture("duplicate-email", { email: original.email, mobileNumber: "+91 98765 00002" }));
  assert.deepEqual(sameEmail, { accepted: true });
  const sameMobile = await createAccount("duplicate-mobile", fixture("duplicate-mobile", { email: `${emailPrefix}duplicate-mobile@example.invalid`, mobileNumber: String(original.mobileNumber).replace(/^\+91/, "") }));
  assert.deepEqual(sameMobile, { accepted: true });
  assert.equal(await db.user.count({ where: { email: { in: [String(original.email), `${emailPrefix}duplicate-mobile@example.invalid`] } } }), 1);
});

test("concurrent duplicate email/mobile requests are serialized or rejected by unique constraints", async () => {
  const cases = [
    [fixture("same-email-a", { email: `${emailPrefix}same-email@example.invalid` }), fixture("same-email-b", { email: `${emailPrefix}same-email@example.invalid` })],
    [fixture("same-phone-a", { mobileNumber: "+91 98765 11111" }), fixture("same-phone-b", { mobileNumber: "9876511111" })],
    [fixture("distinct-a"), fixture("distinct-b")],
  ] as const;
  const work = cases.flatMap((pair, pairIndex) => pair.map((input, itemIndex) => {
    const identity = `concurrent-${pairIndex}-${itemIndex}`;
    track(input);
    attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-${identity}`, scope: "registration" });
    return service.register(validateRegistrationInput(input), `${testIp}-${identity}`);
  }));
  const results = await Promise.all(work);
  const duplicateEmailUsers = await db.user.findMany({ where: { email: `${emailPrefix}same-email@example.invalid` } });
  const samePhoneUsers = await db.user.findMany({ where: { normalizedPhoneNumber: "+919876511111" } });
  const distinctUsers = await db.user.findMany({ where: { email: { in: [`${emailPrefix}distinct-a@example.invalid`, `${emailPrefix}distinct-b@example.invalid`] } } });
  assert.equal(duplicateEmailUsers.length, 1);
  assert.equal(samePhoneUsers.length, 1);
  assert.equal(distinctUsers.length, 2);
  assert.equal(results.filter((result) => result.customerId).length, 4);
});

test("transaction-scoped advisory lock blocks a second connection until commit", async () => {
  const mobileDigits = "9876512345";
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  let entered!: () => void;
  let release!: () => void;
  const enteredPromise = new Promise<void>((resolve) => { entered = resolve; });
  const holdPromise = new Promise<void>((resolve) => { release = resolve; });
  const owner = db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Array<{ acquired: number }>>`
      WITH advisory_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtextextended(${mobileDigits}, 741)))
      SELECT 1::integer AS acquired FROM advisory_lock
    `;
    assert.equal(rows[0]?.acquired, 1);
    entered();
    await holdPromise;
  });
  await enteredPromise;
  await client.query("SET lock_timeout = '2s'");
  let contenderAcquired = false;
  const contender = client.query("WITH advisory_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtextextended($1, 741))) SELECT 1::integer AS acquired FROM advisory_lock", [mobileDigits]).then(() => { contenderAcquired = true; });
  await new Promise((resolve) => setTimeout(resolve, 120));
  assert.equal(contenderAcquired, false, "the second connection must wait on the same lock");
  release();
  await owner;
  await contender;
  assert.equal(contenderAcquired, true, "the second connection acquires the lock after commit releases it");
  await client.end();
});

test("single and consecutive customer ID collisions retry complete transactions", async () => {
  const existingA = fixture("existing-id-a");
  const existingB = fixture("existing-id-b");
  const existingResultA = await createAccount("existing-id-a", existingA);
  const existingResultB = await createAccount("existing-id-b", existingB);
  const input = fixture("collision-retry"); track(input);
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-collision-retry`, scope: "registration" });
  const beforeEmails = delivery.messages.length;
  const candidates = [String(existingResultA.customerId), String(existingResultB.customerId), generateCustomerId()];
  let candidateIndex = 0;
  const collisionService = new CustomerRegistrationService({ db, limiter, emailDelivery: delivery, appUrl: "https://test.example.invalid", generateCustomerId: () => candidates[candidateIndex++]! });
  const result = await collisionService.register(validateRegistrationInput(input), `${testIp}-collision-retry`);
  assert.equal(candidateIndex, 3);
  assert.ok(result.customerId);
  assert.notEqual(result.customerId, existingResultA.customerId);
  assert.notEqual(result.customerId, existingResultB.customerId);
  assert.equal(delivery.messages.length - beforeEmails, 1, "only the committed retry sends a verification email");
  const user = await db.user.findUniqueOrThrow({ where: { email: String(input.email) }, include: { roles: true, emailVerificationTokens: true } });
  assert.equal(user.roles.length, 1);
  assert.equal(user.emailVerificationTokens.length, 1);
});

test("one customer ID collision followed by a free candidate succeeds", async () => {
  const existing = fixture("single-collision-seed");
  const existingResult = await createAccount("single-collision-seed", existing);
  const input = fixture("single-collision-target"); track(input);
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-single-collision`, scope: "registration" });
  const candidates = [String(existingResult.customerId), generateCustomerId()];
  let candidateIndex = 0;
  const retryService = new CustomerRegistrationService({ db, limiter, emailDelivery: delivery, appUrl: "https://test.example.invalid", generateCustomerId: () => candidates[candidateIndex++]! });
  const beforeEmails = delivery.messages.length;
  const result = await retryService.register(validateRegistrationInput(input), `${testIp}-single-collision`);
  assert.equal(candidateIndex, 2);
  assert.ok(result.customerId);
  assert.equal(delivery.messages.length - beforeEmails, 1);
});

test("retry-limit exhaustion returns a safe error and creates no partial account or email", async () => {
  const seed = fixture("retry-limit-seed");
  const seedResult = await createAccount("retry-limit-seed", seed);
  const input = fixture("retry-limit-exhaustion"); track(input);
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-retry-limit`, scope: "registration" });
  const beforeEmails = delivery.messages.length;
  let generated = 0;
  const limited = new CustomerRegistrationService({ db, limiter, emailDelivery: delivery, appUrl: "https://test.example.invalid", generateCustomerId: () => { generated += 1; return String(seedResult.customerId); } });
  await assert.rejects(() => limited.register(validateRegistrationInput(input), `${testIp}-retry-limit`), CustomerIdAllocationError);
  assert.equal(generated, 3);
  assert.equal(await db.user.count({ where: { email: String(input.email) } }), 0);
  assert.equal(await db.emailVerificationToken.count({ where: { user: { email: String(input.email) } } }), 0);
  assert.equal(delivery.messages.length, beforeEmails, "verification email is sent only after a successful transaction");
});

test("concurrent customer ID collision retries one transaction and sends one email per created account", async () => {
  const sharedId = generateCustomerId();
  const distinctIds = [generateCustomerId(), generateCustomerId()];
  const inputs = [fixture("id-concurrent-a"), fixture("id-concurrent-b")];
  inputs.forEach((input, index) => {
    track(input);
    attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-id-concurrent-${index}`, scope: "registration" });
  });
  const beforeEmails = delivery.messages.length;
  const makeService = (alternate: string) => {
    let first = true;
    return new CustomerRegistrationService({ db, limiter, emailDelivery: delivery, appUrl: "https://test.example.invalid", generateCustomerId: () => {
      if (first) { first = false; return sharedId; }
      return alternate;
    } });
  };
  const results = await Promise.all(inputs.map((input, index) => makeService(distinctIds[index]!).register(validateRegistrationInput(input), `${testIp}-id-concurrent-${index}`)));
  const users = await db.user.findMany({ where: { email: { in: inputs.map((input) => String(input.email)) } }, select: { customerId: true } });
  assert.equal(users.length, 2);
  assert.equal(new Set(users.map(({ customerId }) => customerId)).size, 2);
  assert.ok(results.every(({ customerId }) => customerId));
  assert.equal(delivery.messages.length - beforeEmails, 2);
});

test("email verification token is hashed, expires, activates only once, and rejects replay", async () => {
  const input = fixture("verify");
  const result = await createAccount("verify", input);
  const url = new URL(delivery.messages.at(-1)!.verificationUrl);
  const token = url.searchParams.get("token")!;
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  const user = await db.user.findUniqueOrThrow({ where: { email: String(input.email) }, include: { emailVerificationTokens: true } });
  assert.equal(user.emailVerificationTokens[0]?.tokenHash, hashOpaqueToken(token));
  assert.equal(await service.verifyEmail(token), true);
  assert.equal(await service.verifyEmail(token), false);
  const active = await db.user.findUniqueOrThrow({ where: { email: String(input.email) } });
  assert.equal(active.isEmailVerified, true);
  assert.equal(active.isActive, true);
  assert.ok(result.customerId);
});

test("expired verification tokens cannot activate accounts", async () => {
  const input = fixture("expired");
  const result = await createAccount("expired", input);
  const token = new URL(delivery.messages.at(-1)!.verificationUrl).searchParams.get("token")!;
  const tokenHash = (await import("../src/auth/tokens.js")).hashOpaqueToken(token);
  await db.emailVerificationToken.update({ where: { tokenHash }, data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await service.verifyEmail(token), false);
  const user = await db.user.findUniqueOrThrow({ where: { email: String(input.email) } });
  assert.equal(user.isActive, false);
  assert.ok(result.customerId);
});

test("resend invalidates old tokens, is rate limited, and suppresses account enumeration", async () => {
  const input = fixture("resend");
  await createAccount("resend", input);
  const oldToken = new URL(delivery.messages.at(-1)!.verificationUrl).searchParams.get("token")!;
  const before = delivery.messages.length;
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-resend`, scope: "verification" });
  await service.requestResend(`${input.email}`, `${testIp}-resend`);
  assert.equal(delivery.messages.length, before + 1);
  assert.equal(await service.verifyEmail(oldToken), false);
  const missingBefore = delivery.messages.length;
  attemptedIdentities.push({ email: `${emailPrefix}missing@example.invalid`, ip: `${testIp}-resend-missing`, scope: "verification" });
  await service.requestResend(`${emailPrefix}missing@example.invalid`, `${testIp}-resend-missing`);
  assert.equal(delivery.messages.length, missingBefore);
});

test("test adapter is unavailable outside test mode and email failure does not claim delivery", async () => {
  const originalMode = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  assert.equal(new TestEmailDelivery().isConfigured(), false);
  process.env.NODE_ENV = "production";
  assert.equal(new TestEmailDelivery().isConfigured(), false);
  if (originalMode === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalMode;
  const failingDelivery: EmailVerificationDelivery = {
    isConfigured: () => true,
    sendVerificationEmail: async () => { throw new Error("provider outage"); },
    sendPasswordResetEmail: async () => { throw new Error("provider outage"); },
    sendPasswordChangedEmail: async () => { throw new Error("provider outage"); },
  };
  const failingService = new CustomerRegistrationService({ db, limiter, emailDelivery: failingDelivery, appUrl: "https://test.example.invalid", logSink: (entry) => logs.push(entry) });
  const input = fixture("delivery-failure"); track(input);
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-delivery-failure`, scope: "registration" });
  const result = await failingService.register(validateRegistrationInput(input), `${testIp}-delivery-failure`);
  assert.equal(result.accepted, true);
  assert.ok(result.customerId);
  assert.ok(result.receiptToken);
  const user = await db.user.findUniqueOrThrow({ where: { email: String(input.email) } });
  assert.equal(user.isActive, false);
  assert.equal(logs.some((entry) => entry.event === "registration.email_delivery_failed"), true);
  const beforeRetry = delivery.messages.length;
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-delivery-retry`, scope: "verification" });
  await service.requestResend(String(input.email), `${testIp}-delivery-retry`);
  assert.equal(delivery.messages.length, beforeRetry + 1, "a later configured delivery can recover the pending account");
  const retryToken = new URL(delivery.messages.at(-1)!.verificationUrl).searchParams.get("token")!;
  assert.equal(await service.verifyEmail(retryToken), true);
});

test("unconfigured email delivery fails closed without creating a customer", async () => {
  const input = fixture("provider-unconfigured"); track(input);
  const unavailable = new CustomerRegistrationService({ db, limiter, emailDelivery: new UnconfiguredEmailDelivery(), appUrl: "https://test.example.invalid" });
  await assert.rejects(() => unavailable.register(validateRegistrationInput(input), `${testIp}-provider-unconfigured`));
  assert.equal(await db.user.count({ where: { email: String(input.email) } }), 0);
});

test("transaction rollback removes an attempted user when a later create step fails", async () => {
  const input = fixture("rollback"); track(input);
  const failingDb = new Proxy(db, { get(target, property, receiver) {
    if (property === "$transaction") return (callback: (tx: unknown) => Promise<unknown>) => target.$transaction((tx) => callback(new Proxy(tx, { get(txTarget, txProperty, txReceiver) {
      if (txProperty === "user") return new Proxy(tx.user, { get(userTarget, userProperty, userReceiver) {
        if (userProperty === "create") return async () => { throw new Error("synthetic create failure"); };
        return Reflect.get(userTarget, userProperty, userReceiver);
      } });
      return Reflect.get(txTarget, txProperty, txReceiver);
    } })) as never);
    return Reflect.get(target, property, receiver);
  } });
  const failingService = new CustomerRegistrationService({ db: failingDb, limiter, emailDelivery: delivery, appUrl: "https://test.example.invalid" });
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-rollback`, scope: "registration" });
  await assert.rejects(() => failingService.register(validateRegistrationInput(input), `${testIp}-rollback`), /synthetic create failure/);
  assert.equal(await db.user.count({ where: { email: String(input.email) } }), 0);
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query("SET lock_timeout = '750ms'");
  const lockRows = await client.query("WITH advisory_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtextextended($1, 741))) SELECT 1::integer AS acquired FROM advisory_lock", [String(input.mobileNumber).slice(-10)]);
  assert.equal(lockRows.rows[0]?.acquired, 1, "rollback must release the advisory lock");
  await client.end();
});

test("database failures are surfaced separately and security logs contain no PII or secrets", async () => {
  const input = fixture("db-error"); track(input);
  const brokenDb = new Proxy(db, { get(target, property, receiver) {
    if (property === "user") return new Proxy(target.user, { get(delegate, key, delegateReceiver) {
      if (key === "findFirst") return async () => { throw new Error("synthetic database outage"); };
      return Reflect.get(delegate, key, delegateReceiver);
    } });
    return Reflect.get(target, property, receiver);
  } });
  const brokenService = new CustomerRegistrationService({ db: brokenDb, limiter, emailDelivery: delivery, appUrl: "https://test.example.invalid" });
  attemptedIdentities.push({ email: String(input.email), ip: `${testIp}-db-error`, scope: "registration" });
  await assert.rejects(() => brokenService.register(validateRegistrationInput(input), `${testIp}-db-error`), /synthetic database outage/);
  const serialized = JSON.stringify(logs);
  assert.equal(serialized.includes("Synthetic Secure Password"), false);
  assert.equal(serialized.includes(emailPrefix), false);
  assert.equal(serialized.includes(testIp), false);
});

test("anonymous CSRF token is signed, cookie-bound, and rejects mismatch or tampering", () => {
  const { cookie, formToken } = createPreAuthCsrfToken(csrfKey);
  assert.equal(verifyPreAuthCsrf(cookie, formToken, csrfKey), true);
  assert.equal(verifyPreAuthCsrf(cookie, "a".repeat(43), csrfKey), false);
  assert.equal(verifyPreAuthCsrf(`${cookie}x`, formToken, csrfKey), false);
  assert.equal(verifyPreAuthCsrf(cookie, formToken, `${csrfKey}wrong`), false);
});

test("registration attempts are rate limited by HMAC-protected account and IP buckets", async () => {
  const input = fixture("rate-limit"); track(input);
  const ip = `${testIp}-rate-limit`;
  attemptedIdentities.push({ email: String(input.email), ip, scope: "registration" });
  const limited = new CustomerRegistrationService({ db, limiter: new LoginRateLimiter(db, { hmacKey, maxFailures: 2, windowMs: 60_000, blockMs: 30_000 }), emailDelivery: delivery, appUrl: "https://test.example.invalid" });
  assert.equal((await limited.register(validateRegistrationInput(input), ip)).accepted, true);
  assert.equal((await limited.register(validateRegistrationInput(input), ip)).accepted, true);
  await assert.rejects(() => limited.register(validateRegistrationInput(input), ip), RegistrationRateLimitedError);
});

test("registration and verification pages render responsively and reject missing Origin or CSRF", async () => {
  process.env.DATA_SOURCE = "postgres";
  process.env.APP_URL = "http://127.0.0.1";
  process.env.USER_STORE_REGISTRATION_TEST_EMAIL = "1";
  process.env.PREAUTH_CSRF_HMAC_KEY = csrfKey;
  process.env.AUTH_RATE_LIMIT_HMAC_KEY = hmacKey;
  process.env.REGISTRATION_LEGAL_DOCUMENTS_APPROVED = "true";
  process.env.NODE_ENV = "test";
  process.env.USER_STORE_DISABLE_LISTEN = "1";
  const { app } = await import("../server.js");
  appServer = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => appServer!.once("listening", resolve));
  const address = appServer.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  process.env.APP_URL = base;
  const page = await fetch(`${base}/register/`);
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /name="fullName"/);
  assert.match(html, /name="csrfToken"/);
  assert.match(html, /viewport/);
  assert.match(html, /aria-label="Show password"/);
  assert.match(html, /Chat with User Store on WhatsApp/);
  assert.match(html, /href="\/static\/core\/css\/site\.css\?v=14"/);
  assert.match(html, /src="\/static\/core\/js\/registration\.js"/);
  assert.doesNotMatch(html, /<form[^>]*novalidate/);
  const cssResponse = await fetch(new URL("/static/core/css/site.css?v=14", base));
  const css = await cssResponse.text();
  assert.equal(cssResponse.status, 200);
  assert.match(cssResponse.headers.get("content-type") ?? "", /text\/css/);
  assert.match(css, /\.us-register-page/);
  assert.match(css, /\.us-register-grid/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(css, /grid-template-columns: 1fr/);
  const jsResponse = await fetch(new URL("/static/core/js/registration.js", base));
  const javascript = await jsResponse.text();
  assert.equal(jsResponse.status, 200);
  assert.match(jsResponse.headers.get("content-type") ?? "", /javascript/);
  assert.match(javascript, /setCustomValidity/);
  assert.match(javascript, /data-password-target/);
  const noOrigin = await fetch(`${base}/register/`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "" });
  assert.equal(noOrigin.status, 403);
  const noCsrf = await fetch(`${base}/register/`, { method: "POST", headers: { origin: base, "content-type": "application/x-www-form-urlencoded" }, body: "" });
  assert.equal(noCsrf.status, 403);
  const formToken = html.match(/name="csrfToken" value="([A-Za-z0-9_-]{43})"/)?.[1];
  const cookieHeader = page.headers.get("set-cookie")?.split(";")[0];
  assert.ok(formToken && cookieHeader);
  const registration = fixture("http-route"); track(registration);
  attemptedIdentities.push({ email: String(registration.email), ip: "127.0.0.1", scope: "registration" }, { email: String(registration.email), ip: "::ffff:127.0.0.1", scope: "registration" });
  const form = new URLSearchParams({ ...Object.fromEntries(Object.entries(registration).map(([key, value]) => [key, String(value)])), csrfToken: formToken!, role: "SUPER_ADMIN", isActive: "true" });
  const submitted = await fetch(`${base}/register/`, { method: "POST", redirect: "manual", headers: { origin: base, cookie: cookieHeader!, "content-type": "application/x-www-form-urlencoded" }, body: form });
  assert.equal(submitted.status, 303);
  const receiptCookie = submitted.headers.get("set-cookie")?.split(";")[0];
  assert.ok(receiptCookie);
  const completed = await fetch(`${base}/register/complete/`, { headers: { cookie: receiptCookie! } });
  const completedHtml = await completed.text();
  assert.match(completedHtml, /Your customer ID/);
  assert.doesNotMatch(submitted.headers.get("location") ?? "", /US-/);
  const routeUser = await db.user.findUniqueOrThrow({ where: { email: String(registration.email) }, include: { roles: { include: { role: true } } } });
  assert.deepEqual(routeUser.roles.map(({ role }) => role.name), ["CUSTOMER"]);
  assert.equal(routeUser.isActive, false);
  assert.equal(routeUser.isPhoneVerified, false);
  for (const path of ["/", "/shop/", "/services/", "/search/?q=paper", "/track/", "/contact/"]) {
    const response = await fetch(new URL(path, base));
    assert.equal(response.status, 200, `expected existing public page ${path} to render`);
  }
  const oldNodeEnv = process.env.NODE_ENV;
  const oldAuthKey = process.env.AUTH_RATE_LIMIT_HMAC_KEY;
  const oldCsrfKey = process.env.PREAUTH_CSRF_HMAC_KEY;
  process.env.NODE_ENV = "production";
  process.env.APP_URL = "https://registration.example.invalid";
  delete process.env.AUTH_RATE_LIMIT_HMAC_KEY;
  delete process.env.PREAUTH_CSRF_HMAC_KEY;
  const lockedPage = await fetch(`${base}/register/`);
  assert.match(await lockedPage.text(), /Registration is temporarily unavailable/);
  process.env.NODE_ENV = oldNodeEnv;
  if (oldAuthKey === undefined) delete process.env.AUTH_RATE_LIMIT_HMAC_KEY;
  else process.env.AUTH_RATE_LIMIT_HMAC_KEY = oldAuthKey;
  if (oldCsrfKey === undefined) delete process.env.PREAUTH_CSRF_HMAC_KEY;
  else process.env.PREAUTH_CSRF_HMAC_KEY = oldCsrfKey;
  process.env.REGISTRATION_LEGAL_DOCUMENTS_APPROVED = "false";
  const pendingLegalPage = await fetch(`${base}/register/`);
  assert.match(await pendingLegalPage.text(), /Registration is temporarily unavailable/);
  process.env.REGISTRATION_LEGAL_DOCUMENTS_APPROVED = "true";
});
