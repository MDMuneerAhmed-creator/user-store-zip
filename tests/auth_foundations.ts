import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { AuthenticationFailure, AuthenticationService, GENERIC_AUTHENTICATION_ERROR } from "../src/auth/authenticationService.js";
import { requireRole, AuthRole } from "../src/auth/authorization.js";
import { clearSessionCookie, customerSessionCookieOptions, sessionCookieOptions, sessionCookieName } from "../src/auth/cookies.js";
import { csrfProtection, isValidCsrfToken } from "../src/auth/csrf.js";
import { LoginRateLimiter } from "../src/auth/loginRateLimiter.js";
import { ARGON2ID_PARAMETERS, hashPassword, verifyPassword } from "../src/auth/passwordService.js";
import { SessionService } from "../src/auth/sessionService.js";
import { hashOpaqueToken } from "../src/auth/tokens.js";
import { SecurityLogEntry } from "../src/auth/securityLogger.js";
import { redactSecrets } from "../src/utils/security.js";

const db = prisma as PrismaClient;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const email = `stage15a-${suffix}@example.invalid`;
const clientAddress = "203.0.113.17";
const plainPasswordFixture = "Stage 15A synthetic password fixture!";
const hmacKey = "stage15a-auth-rate-limit-test-key-32-bytes";
const logEntries: SecurityLogEntry[] = [];
const createdRoleIds: number[] = [];
let userId: number;
let rateLimitKeyHashes: string[] = [];
const priorRateLimitKey = process.env.AUTH_RATE_LIMIT_HMAC_KEY;

function limiterHash(kind: "account" | "ip", value: string): string {
  const normalized = kind === "account" ? value.trim().toLowerCase() : value.trim();
  return createHmac("sha256", hmacKey).update(`${kind}:${normalized || "unknown"}`).digest("hex");
}

function trackBuckets(emailValue: string, ipAddress: string): void {
  rateLimitKeyHashes.push(limiterHash("account", emailValue), limiterHash("ip", ipAddress));
}

before(async () => {
  process.env.AUTH_RATE_LIMIT_HMAC_KEY = hmacKey;
  const rows = await db.$queryRaw<Array<{ db: string }>>`SELECT current_database() AS db`;
  assert.equal(rows[0]?.db, "user_store_test_db", "authentication foundation tests must use user_store_test_db");

  const roleIds: number[] = [];
  for (const name of ["CUSTOMER", "ADMIN", "SUPER_ADMIN"]) {
    let role = await db.role.findUnique({ where: { name }, select: { id: true } });
    if (!role) {
      role = await db.role.create({ data: { name, description: "Stage 15A test role" }, select: { id: true } });
      createdRoleIds.push(role.id);
    }
    roleIds.push(role.id);
  }

  const passwordHash = await hashPassword(plainPasswordFixture);
  const user = await db.user.create({
    data: {
      email,
      passwordHash,
      fullName: "Stage 15A Test User",
      isActive: true,
      isEmailVerified: true,
      roles: { create: { role: { connect: { id: roleIds[0] } } } },
    },
    select: { id: true },
  });
  userId = user.id;
  trackBuckets(email, clientAddress);
});

after(async () => {
  if (userId) await db.user.deleteMany({ where: { id: userId } });
  if (rateLimitKeyHashes.length) await db.loginAttemptBucket.deleteMany({ where: { keyHash: { in: [...new Set(rateLimitKeyHashes)] } } });
  if (createdRoleIds.length) await db.role.deleteMany({ where: { id: { in: createdRoleIds } } });
  if (priorRateLimitKey === undefined) delete process.env.AUTH_RATE_LIMIT_HMAC_KEY;
  else process.env.AUTH_RATE_LIMIT_HMAC_KEY = priorRateLimitKey;
  await disconnectDatabase();
});

test("Argon2id uses the approved memory-hard profile and verifies without storing raw passwords", async () => {
  assert.equal(ARGON2ID_PARAMETERS.type, 2);
  assert.equal(ARGON2ID_PARAMETERS.memoryCost, 19_456);
  assert.equal(ARGON2ID_PARAMETERS.timeCost, 2);
  assert.equal(ARGON2ID_PARAMETERS.parallelism, 1);
  const encoded = await hashPassword(plainPasswordFixture);
  assert.match(encoded, /^\$argon2id\$/);
  assert.ok(!encoded.includes(plainPasswordFixture));
  assert.equal(await verifyPassword(encoded, plainPasswordFixture), true);
  assert.equal(await verifyPassword(encoded, "different synthetic password"), false);
  assert.equal(await verifyPassword("not-an-argon2-hash", plainPasswordFixture), false);
});

test("customer and administrator cookie policies are HttpOnly, host-only and Secure in production", () => {
  assert.deepEqual(sessionCookieOptions(false), {
    httpOnly: true,
    secure: false,
    sameSite: "strict",
    path: "/",
    maxAge: 12 * 60 * 60 * 1000,
  });
  assert.equal(sessionCookieOptions(true).secure, true);
  assert.equal(sessionCookieName(true), "__Host-UserStoreSession");
  assert.equal(sessionCookieName(false), "UserStoreSession");
  let cleared: { name?: string; options?: unknown } = {};
  clearSessionCookie({ clearCookie: (name: string, options: unknown) => { cleared = { name, options }; } } as never, true);
  assert.equal(cleared.name, "__Host-UserStoreSession");
  assert.equal((cleared.options as { secure: boolean; httpOnly: boolean; sameSite: string }).secure, true);
  assert.equal(customerSessionCookieOptions(false).sameSite, "lax", "top-level OAuth callback navigation must carry the customer session cookie");
  assert.equal(customerSessionCookieOptions(true).sameSite, "lax");
  assert.equal(sessionCookieOptions(true).sameSite, "strict", "administrator sessions remain strict");
});

test("CSRF validation is bound to a random session token and protects unsafe methods", async () => {
  const csrfToken = "f".repeat(43);
  const csrfHash = hashOpaqueToken(csrfToken);
  assert.equal(isValidCsrfToken(csrfHash, csrfToken), true);
  assert.equal(isValidCsrfToken(csrfHash, "x".repeat(43)), false);
  assert.equal(isValidCsrfToken(null, csrfToken), false);

  const invoke = async (method: string, auth?: { csrfTokenHash: string | null }, token?: string) => {
    let status = 200;
    let passed = false;
    const req = { method, auth, get: (name: string) => name.toLowerCase() === "x-csrf-token" ? token : undefined } as never;
    const res = { status: (value: number) => { status = value; return res; }, json: () => res } as never;
    csrfProtection(req, res, (() => { passed = true; }) as never);
    return { status, passed };
  };
  assert.deepEqual(await invoke("GET"), { status: 200, passed: true });
  assert.deepEqual(await invoke("POST", { csrfTokenHash: csrfHash }, csrfToken), { status: 200, passed: true });
  assert.deepEqual(await invoke("DELETE", { csrfTokenHash: csrfHash }, "x".repeat(43)), { status: 403, passed: false });
});

test("role middleware trusts assigned roles and applies the explicit hierarchy", async () => {
  const principal = (roles: AuthRole[]) => ({ userId: 7, fullName: "Test", roles, sessionId: 1, expiresAt: new Date(Date.now() + 1000), csrfTokenHash: null });
  const invoke = async (roles: AuthRole[], required: AuthRole) => {
    let status = 200;
    let passed = false;
    const req = { auth: principal(roles) } as never;
    const res = { status: (value: number) => { status = value; return res; }, json: () => res } as never;
    requireRole(required)(req, res, (() => { passed = true; }) as never);
    return { status, passed };
  };
  assert.deepEqual(await invoke(["CUSTOMER"], "CUSTOMER"), { status: 200, passed: true });
  assert.deepEqual(await invoke(["CUSTOMER"], "ADMIN"), { status: 403, passed: false });
  assert.deepEqual(await invoke(["SUPER_ADMIN"], "ADMIN"), { status: 200, passed: true });
});

test("DB authentication rotates sessions, hashes both tokens, and returns generic failures", async () => {
  const sessions = new SessionService(db, (entry) => logEntries.push(entry));
  const limiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 100 });
  const auth = new AuthenticationService(db, { rateLimiter: limiter, sessionService: sessions, logSink: (entry) => logEntries.push(entry) });
  await limiter.recordFailure(email, clientAddress);
  const oldSession = await sessions.rotateForUser(userId, undefined, { ipAddress: clientAddress, userAgent: "Stage 15A synthetic test" });
  const result = await auth.authenticate(email.toUpperCase(), plainPasswordFixture, {
    ipAddress: clientAddress,
    userAgent: "Stage 15A synthetic test",
    previousSessionToken: oldSession.sessionToken,
  });
  assert.notEqual(result.session.sessionToken, oldSession.sessionToken);
  assert.equal(await sessions.resolve(oldSession.sessionToken), undefined);
  const principal = await sessions.resolve(result.session.sessionToken);
  assert.equal(principal?.userId, userId);
  assert.deepEqual(principal?.roles, ["CUSTOMER"]);
  assert.equal(principal?.csrfTokenHash, hashOpaqueToken(result.session.csrfToken));

  const stored = await db.session.findUniqueOrThrow({ where: { id: result.session.sessionId } });
  assert.equal(stored.tokenHash, hashOpaqueToken(result.session.sessionToken));
  assert.notEqual(stored.tokenHash, result.session.sessionToken);
  assert.equal(stored.csrfTokenHash, hashOpaqueToken(result.session.csrfToken));
  assert.notEqual(stored.csrfTokenHash, result.session.csrfToken);
  assert.equal(await db.loginAttemptBucket.findUnique({ where: { keyHash: limiterHash("account", email) } }), null, "successful login clears account failures");
  assert.ok(await db.loginAttemptBucket.findUnique({ where: { keyHash: limiterHash("ip", clientAddress) } }), "successful login retains the IP spray counter");

  const errors: string[] = [];
  for (const [attemptEmail, attemptPassword] of [[email, "wrong synthetic password"], [`missing-${suffix}@example.invalid`, "wrong synthetic password"]]) {
    trackBuckets(attemptEmail, `${clientAddress}-failure`);
    await assert.rejects(
      () => auth.authenticate(attemptEmail, attemptPassword, { ipAddress: `${clientAddress}-failure` }),
      (error: unknown) => {
        assert.ok(error instanceof AuthenticationFailure);
        errors.push(error.message);
        return true;
      },
    );
  }
  assert.deepEqual(errors, [GENERIC_AUTHENTICATION_ERROR, GENERIC_AUTHENTICATION_ERROR]);
  assert.ok(logEntries.every((entry) => !JSON.stringify(entry).includes(email) && !JSON.stringify(entry).includes(plainPasswordFixture)));
  await sessions.revoke(result.session.sessionToken);
  assert.equal(await sessions.resolve(result.session.sessionToken), undefined);
});

test("rate limiter creates UTC buckets and atomically counts repeated failures", async () => {
  const limitedEmail = `repeated-${suffix}@example.invalid`;
  const limitedIp = "203.0.113.28";
  const now = new Date("2026-12-14T12:00:00.000Z");
  const limiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 4, windowMs: 60_000, blockMs: 30_000 });
  trackBuckets(limitedEmail, limitedIp);
  assert.equal(await limiter.isBlocked(limitedEmail, limitedIp, now), false);
  assert.equal(await limiter.recordFailure(limitedEmail, limitedIp, now), false);
  assert.equal(await limiter.recordFailure(limitedEmail, limitedIp, new Date(now.getTime() + 1000)), false);

  const rows = await db.loginAttemptBucket.findMany({ where: { keyHash: { in: [limiterHash("account", limitedEmail), limiterHash("ip", limitedIp)] } } });
  assert.equal(rows.length, 2, "one account and one IP bucket must be created");
  assert.ok(rows.every((row) => row.failures === 2));
  assert.ok(rows.every((row) => row.windowStartedAt.toISOString() === now.toISOString()));
  assert.ok(rows.every((row) => row.keyHash !== limitedEmail && row.keyHash !== limitedIp));
});

test("rate limiter blocks account and IP independently using HMAC-only identifiers", async () => {
  const accountEmail = `account-block-${suffix}@example.invalid`;
  const accountIpA = "203.0.113.31";
  const accountIpB = "203.0.113.32";
  const accountIpProbe = "203.0.113.33";
  const accountLimiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 2, windowMs: 60_000, blockMs: 30_000 });
  trackBuckets(accountEmail, accountIpA);
  trackBuckets(accountEmail, accountIpB);
  trackBuckets(accountEmail, accountIpProbe);
  await accountLimiter.recordFailure(accountEmail, accountIpA);
  assert.equal(await accountLimiter.recordFailure(accountEmail, accountIpB), true);
  assert.equal(await accountLimiter.isBlocked(accountEmail, accountIpProbe), true, "account bucket applies across source IPs");
  assert.equal(await accountLimiter.isBlocked(`unrelated-${suffix}@example.invalid`, accountIpA), false, "one failure does not block an IP");

  const ipAddress = "203.0.113.34";
  const accountA = `ip-block-a-${suffix}@example.invalid`;
  const accountB = `ip-block-b-${suffix}@example.invalid`;
  const ipLimiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 2, windowMs: 60_000, blockMs: 30_000 });
  trackBuckets(accountA, ipAddress);
  trackBuckets(accountB, ipAddress);
  await ipLimiter.recordFailure(accountA, ipAddress);
  assert.equal(await ipLimiter.recordFailure(accountB, ipAddress), true);
  assert.equal(await ipLimiter.isBlocked(`unrelated-ip-probe-${suffix}@example.invalid`, ipAddress), true, "IP bucket applies across account identifiers");
  assert.equal(await ipLimiter.isBlocked(accountA, "203.0.113.35"), false, "one failure does not block an account");
  const hashedRows = await db.loginAttemptBucket.findMany({ where: { keyHash: { in: [limiterHash("account", accountA), limiterHash("ip", ipAddress)] } } });
  assert.equal(hashedRows.length, 2);
  assert.ok(hashedRows.every((row) => row.keyHash !== accountA && row.keyHash !== ipAddress));
});

test("rate limiter recovers exactly when a block expires and resets an expired window", async () => {
  const limitedEmail = `expiry-${suffix}@example.invalid`;
  const limitedIp = "203.0.113.36";
  const start = new Date("2026-12-14T12:30:00.000Z");
  const limiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 2, windowMs: 60_000, blockMs: 30_000 });
  trackBuckets(limitedEmail, limitedIp);
  await limiter.recordFailure(limitedEmail, limitedIp, start);
  assert.equal(await limiter.recordFailure(limitedEmail, limitedIp, start), true);
  assert.equal(await limiter.isBlocked(limitedEmail, limitedIp, new Date(start.getTime() + 30_000 - 1)), true);
  assert.equal(await limiter.isBlocked(limitedEmail, limitedIp, new Date(start.getTime() + 30_000)), false);
  const blockExpiry = new Date(start.getTime() + 30_000);
  assert.equal(await limiter.recordFailure(limitedEmail, limitedIp, blockExpiry), false, "the first attempt after block expiry starts a fresh window");
  const accountBucket = await db.loginAttemptBucket.findUniqueOrThrow({ where: { keyHash: limiterHash("account", limitedEmail) } });
  assert.equal(accountBucket.failures, 1);
  assert.equal(accountBucket.blockedUntil, null);
  assert.equal(accountBucket.windowStartedAt.toISOString(), blockExpiry.toISOString());

  const windowEmail = `window-expiry-${suffix}@example.invalid`;
  const windowIp = "203.0.113.39";
  trackBuckets(windowEmail, windowIp);
  await limiter.recordFailure(windowEmail, windowIp, start);
  assert.equal(await limiter.recordFailure(windowEmail, windowIp, new Date(start.getTime() + 60_000)), false, "the fixed window resets at its UTC boundary");
  const windowBucket = await db.loginAttemptBucket.findUniqueOrThrow({ where: { keyHash: limiterHash("account", windowEmail) } });
  assert.equal(windowBucket.failures, 1);
  assert.equal(windowBucket.windowStartedAt.toISOString(), new Date(start.getTime() + 60_000).toISOString());
});

test("concurrent failed attempts atomically increment both bucket counters", async () => {
  const concurrentEmail = `concurrent-${suffix}@example.invalid`;
  const concurrentIp = "203.0.113.37";
  const limiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 4, windowMs: 60_000, blockMs: 30_000 });
  trackBuckets(concurrentEmail, concurrentIp);
  const results = await Promise.all(Array.from({ length: 12 }, () => limiter.recordFailure(concurrentEmail, concurrentIp)));
  assert.equal(results.filter(Boolean).length, 9);
  assert.equal(await limiter.isBlocked(concurrentEmail, concurrentIp), true);
  const rows = await db.loginAttemptBucket.findMany({ where: { keyHash: { in: [limiterHash("account", concurrentEmail), limiterHash("ip", concurrentIp)] } } });
  assert.equal(rows.length, 2);
  assert.ok(rows.every((row) => row.failures === 12));
});

test("database infrastructure errors remain distinct from invalid credentials", async () => {
  const databaseFailure = new Error("synthetic database unavailable");
  const failingLimiter = { isBlocked: async () => { throw databaseFailure; } } as unknown as LoginRateLimiter;
  const auth = new AuthenticationService(db, { rateLimiter: failingLimiter });
  await assert.rejects(
    () => auth.authenticate(email, "synthetic wrong password", { ipAddress: "203.0.113.38" }),
    (error: unknown) => error === databaseFailure && !(error instanceof AuthenticationFailure),
  );
});

test("security event logging uses an allow-listed, credential-free schema", () => {
  const event = logEntries.find((entry) => entry.event === "authentication.succeeded");
  assert.ok(event);
  assert.deepEqual(Object.keys(event).sort(), ["event", "occurredAt", "userId"]);
  const redacted = redactSecrets({ sessionToken: "opaque", csrfToken: "opaque", cookie: "opaque", password: "opaque" }) as Record<string, string>;
  assert.deepEqual(redacted, { sessionToken: "[REDACTED]", csrfToken: "[REDACTED]", cookie: "[REDACTED]", password: "[REDACTED]" });
});
