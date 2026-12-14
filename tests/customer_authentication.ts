import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createServer, Server } from "node:http";
import path from "node:path";
import express from "express";
import { PrismaClient } from "@prisma/client";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { siteConfig } from "../src/data/store.js";
import { AuthenticationFailure, AuthenticationService } from "../src/auth/authenticationService.js";
import { createCustomerAuthenticationRouter } from "../src/auth/customerAuthenticationRoutes.js";
import { TestEmailDelivery, EmailVerificationDelivery } from "../src/auth/emailDelivery.js";
import { LoginRateLimiter } from "../src/auth/loginRateLimiter.js";
import { hashPassword, verifyPassword } from "../src/auth/passwordService.js";
import { PASSWORD_RESET_TTL_MS, PasswordResetService } from "../src/auth/passwordResetService.js";
import { SessionService } from "../src/auth/sessionService.js";
import { loadSession } from "../src/auth/sessionMiddleware.js";
import { createOpaqueToken, hashOpaqueToken } from "../src/auth/tokens.js";
import { UnconfiguredEmailDelivery } from "../src/auth/emailDelivery.js";

const db = prisma as PrismaClient;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const email = `stage15c-${suffix}@example.invalid`;
const password = `Stage 15C Synthetic Password ${suffix}!`;
const hmacKey = "stage15c-test-rate-limit-key-at-least-32-bytes";
const csrfKey = "stage15c-test-preauth-csrf-key-at-least-32-bytes";
const ip = "192.0.2.180";
const trackedHashes: string[] = [];
let userId = 0;
let roleId = 0;
const syntheticEmails: string[] = [];
const createdRoleIds: number[] = [];
let sessions: SessionService;
let limiter: LoginRateLimiter;
let delivery: TestEmailDelivery;
let auth: AuthenticationService;
let reset: PasswordResetService;
let server: Server | undefined;
let baseUrl = "";

function accountHash(kind: "account" | "ip", value: string): string {
  const normalized = kind === "account" ? value.trim().toLowerCase() : value.trim();
  return createHmac("sha256", hmacKey).update(`${kind}:${normalized || "unknown"}`).digest("hex");
}
function trackBucket(account: string, address: string): void {
  trackedHashes.push(accountHash("account", account), accountHash("ip", address));
}
function cookiesFrom(response: Response): string {
  const setCookieValues = response.headers.getSetCookie?.() ?? (response.headers.get("set-cookie") || "").split(/, (?=[^;,]+=)/);
  const cookies = new Map<string, string>();
  for (const value of setCookieValues) {
    const pair = value.split(";")[0] ?? "";
    const separator = pair.indexOf("=");
    if (separator > 0) cookies.set(pair.slice(0, separator), pair);
  }
  return [...cookies.values()].join("; ");
}
function cookieValue(header: string, name: string): string {
  return header.split("; ").find((item) => item.startsWith(`${name}=`))?.slice(name.length + 1) ?? "";
}
function csrfFrom(html: string): string {
  const match = html.match(/name="csrfToken" value="([A-Za-z0-9_-]{43})"/);
  assert.ok(match?.[1], "rendered page includes a CSRF token");
  return match[1];
}

before(async () => {
  process.env.NODE_ENV = "test";
  process.env.AUTH_RATE_LIMIT_HMAC_KEY = hmacKey;
  process.env.PREAUTH_CSRF_HMAC_KEY = csrfKey;
  const rows = await db.$queryRaw<Array<{ db: string }>>`SELECT current_database() AS db`;
  assert.equal(rows[0]?.db, "user_store_test_db", "customer authentication tests must use user_store_test_db");
  let role = await db.role.findUnique({ where: { name: "CUSTOMER" }, select: { id: true } });
  if (!role) { role = await db.role.create({ data: { name: "CUSTOMER", description: "Stage 15C synthetic role" }, select: { id: true } }); createdRoleIds.push(role.id); }
  roleId = role.id;
  const user = await db.user.create({
    data: { email, passwordHash: await hashPassword(password), fullName: "Synthetic Stage 15C Customer", phoneNumber: "+919876543210", normalizedPhoneNumber: "+919876543210", customerId: `US-${Date.now().toString().padStart(16, "0")}`.slice(-19), isActive: true, isEmailVerified: true,
      roles: { create: { role: { connect: { id: roleId } } } } },
    select: { id: true },
  });
  userId = user.id;
  sessions = new SessionService(db);
  limiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 8, windowMs: 60_000, blockMs: 30_000 });
  delivery = new TestEmailDelivery();
  auth = new AuthenticationService(db, { rateLimiter: limiter, sessionService: sessions });
  reset = new PasswordResetService({ db, limiter, emailDelivery: delivery, appUrl: "http://127.0.0.1" });
  const app = express();
  app.set("view engine", "ejs");
  app.set("views", path.resolve("views"));
  app.locals.site = siteConfig;
  app.locals.contact = {};
  app.locals.whatsappInquiryUrl = () => "https://wa.me/10000000000";
  app.use(express.urlencoded({ extended: false }));
  app.use(loadSession(sessions));
  app.use(createCustomerAuthenticationRouter({ db, sessionService: sessions, getAuthenticationService: () => auth, getPasswordResetService: () => reset, getRegistrationService: () => undefined }));
  server = createServer(app);
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`;
  process.env.APP_URL = baseUrl;
  reset = new PasswordResetService({ db, limiter, emailDelivery: delivery, appUrl: baseUrl });
  trackBucket(email, ip);
  trackBucket(email, "::ffff:127.0.0.1");
  trackBucket(email, "127.0.0.1");
  trackBucket(`password-reset:${email}`, `password-reset:${ip}`);
  trackBucket(`password-reset:${email}`, "password-reset:::ffff:127.0.0.1");
  trackBucket(`password-reset:${email}`, "password-reset:127.0.0.1");
});

after(async () => {
  if (server) await new Promise<void>((resolve) => server!.close(() => resolve()));
  if (userId) await db.user.deleteMany({ where: { id: userId } });
  if (syntheticEmails.length) await db.user.deleteMany({ where: { email: { in: syntheticEmails } } });
  if (trackedHashes.length) await db.loginAttemptBucket.deleteMany({ where: { keyHash: { in: [...new Set(trackedHashes)] } } });
  if (createdRoleIds.length) await db.role.deleteMany({ where: { id: { in: createdRoleIds }, users: { none: {} } } });
  await disconnectDatabase();
});

test("customer ID login rotates sessions and persists only a token hash", async () => {
  const customerId = (await db.user.findUniqueOrThrow({ where: { id: userId }, select: { customerId: true } })).customerId!;
  trackBucket(customerId, "::ffff:127.0.0.1");
  trackBucket(customerId, "127.0.0.1");
  const page = await fetch(`${baseUrl}/login/`);
  assert.equal(page.status, 200);
  const preAuthCookie = cookiesFrom(page);
  const csrfToken = csrfFrom(await page.text());
  const oldSession = await sessions.rotateForUser(userId, undefined, { ipAddress: "198.51.100.250" });
  const response = await fetch(`${baseUrl}/login/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: `${preAuthCookie}; UserStoreSession=${oldSession.sessionToken}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ identifier: customerId, password, csrfToken }) });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/account/");
  const sessionCookies = cookiesFrom(response);
  const plainToken = cookieValue(sessionCookies, "UserStoreSession");
  assert.match(plainToken, /^[A-Za-z0-9_-]{43}$/);
  const stored = await db.session.findUniqueOrThrow({ where: { tokenHash: hashOpaqueToken(plainToken) } });
  assert.notEqual(plainToken, oldSession.sessionToken, "the refreshed login cookie replaces the prior session token");
  assert.notEqual(stored.tokenHash, plainToken);
  assert.ok((await db.session.findUniqueOrThrow({ where: { tokenHash: hashOpaqueToken(oldSession.sessionToken) } })).revokedAt, "same-user session fixation token is revoked");
  const principal = await sessions.resolve(plainToken, new Date(), "CUSTOMER");
  assert.equal(principal?.userId, userId, "the rotated customer session resolves to the authenticated user");
  const account = await fetch(`${baseUrl}/account/`, { redirect: "manual", headers: { cookie: sessionCookies } });
  assert.equal(account.status, 200);
  assert.equal(new URL(account.url).pathname, "/account/");
  const accountHtml = await account.text();
  assert.match(accountHtml, /data-page="customer-account"/);
  assert.match(accountHtml, /My account/);
  assert.match(accountHtml, /Synthetic Stage 15C Customer/);
  const accountCookie = cookieValue(sessionCookies, "UserStoreSessionCsrf");
  assert.ok(accountCookie);
  const logoutPageToken = accountCookie;
  const logout = await fetch(`${baseUrl}/logout/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: sessionCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: logoutPageToken }) });
  assert.equal(logout.status, 303);
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: stored.id } })).revokedAt);
});

test("mobile login and invalid credentials share a generic authentication failure", async () => {
  trackBucket("+919876543210", "198.51.100.201");
  trackBucket("+919876543210", "198.51.100.202");
  const result = await auth.authenticateCustomerIdentifier("9876543210", password, { ipAddress: "198.51.100.201" });
  assert.equal(result.principal.userId, userId);
  await sessions.revoke(result.session.sessionToken);
  await assert.rejects(auth.authenticateCustomerIdentifier("9876543210", "incorrect password", { ipAddress: "198.51.100.202" }), (error: unknown) => error instanceof AuthenticationFailure && error.message === "Unable to authenticate with the provided credentials.");
});

test("password recovery is generic, stores only hashed expiring tokens, invalidates sessions, and is single use", async () => {
  const forgotPage = await fetch(`${baseUrl}/forgot-password/`);
  const cookie = cookiesFrom(forgotPage);
  const csrfToken = csrfFrom(await forgotPage.text());
  const request = await fetch(`${baseUrl}/forgot-password/`, { method: "POST", headers: { origin: baseUrl, cookie, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ email, csrfToken }) });
  assert.equal(request.status, 200);
  assert.match(await request.text(), /If an eligible account matches that address/);
  assert.equal(delivery.passwordResetMessages.length, 1);
  const resetUrl = new URL(delivery.passwordResetMessages[0]!.resetUrl);
  assert.equal(resetUrl.search, "");
  const token = resetUrl.hash.slice(1);
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  const record = await db.passwordResetToken.findUniqueOrThrow({ where: { tokenHash: hashOpaqueToken(token) } });
  assert.notEqual(record.tokenHash, token);
  assert.ok(record.expiresAt.getTime() > Date.now() && record.expiresAt.getTime() <= Date.now() + PASSWORD_RESET_TTL_MS);
  const newSession = await sessions.rotateForUser(userId, undefined, { ipAddress: ip });
  const resetPage = await fetch(`${baseUrl}/reset-password/#${token}`);
  const resetCookies = cookiesFrom(resetPage);
  const resetCsrf = csrfFrom(await resetPage.text());
  const newPassword = `Recovered Stage 15C Password ${suffix}!`;
  const changed = await fetch(`${baseUrl}/reset-password/`, { method: "POST", headers: { origin: baseUrl, cookie: resetCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: resetCsrf, token, password: newPassword, confirmPassword: newPassword }) });
  assert.equal(changed.status, 200);
  assert.match(await changed.text(), /Your password has been changed/);
  assert.equal(await db.session.count({ where: { userId, revokedAt: null } }), 0);
  assert.equal(await db.passwordResetToken.count({ where: { userId, isUsed: false } }), 0);
  assert.equal(await verifyPassword((await db.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordHash: true } })).passwordHash, newPassword), true);
  assert.equal(await reset.resetPassword(token, newPassword), false, "reset tokens cannot be replayed");
  await sessions.revoke(newSession.sessionToken);
});

test("unknown email requests return the same response and delivery failures can be safely retried", async () => {
  const unknown = `missing-${suffix}@example.invalid`;
  trackBucket(`password-reset:${unknown}`, "password-reset:198.51.100.203");
  trackBucket(`password-reset:${email}`, "password-reset:198.51.100.204");
  trackBucket(`password-reset:${email}`, "password-reset:198.51.100.205");
  await reset.requestReset(unknown, "198.51.100.203");
  assert.equal(delivery.passwordResetMessages.length, 1);
  const failingDelivery: EmailVerificationDelivery = {
    isConfigured: () => true,
    sendVerificationEmail: async () => undefined,
    sendPasswordResetEmail: async () => { throw new Error("synthetic mail outage"); },
    sendPasswordChangedEmail: async () => undefined,
  };
  const failing = new PasswordResetService({ db, limiter, emailDelivery: failingDelivery, appUrl: baseUrl });
  await failing.requestReset(email, "198.51.100.204");
  const tokenCount = await db.passwordResetToken.count({ where: { userId, isUsed: false } });
  assert.equal(tokenCount, 1, "a failed email does not consume or verify account ownership");
  const retried = new PasswordResetService({ db, limiter, emailDelivery: delivery, appUrl: baseUrl });
  await retried.requestReset(email, "198.51.100.205");
  assert.equal(delivery.passwordResetMessages.length, 2);
  assert.equal(await db.passwordResetToken.count({ where: { userId, isUsed: false } }), 1);
});

test("unknown identifiers, unverified email, disabled users, and administrator roles fail generically", async () => {
  const customerRole = await db.role.findUniqueOrThrow({ where: { id: roleId }, select: { id: true } });
  let adminRole = await db.role.findUnique({ where: { name: "ADMIN" }, select: { id: true } });
  if (!adminRole) { adminRole = await db.role.create({ data: { name: "ADMIN", description: "Stage 15C synthetic role" }, select: { id: true } }); createdRoleIds.push(adminRole.id); }
  const fixtureHash = await hashPassword(password);
  const makeUser = async (label: string, flags: { active?: boolean; verified?: boolean; admin?: boolean }) => {
    const fixtureEmail = `stage15c-${suffix}-${label}@example.invalid`;
    syntheticEmails.push(fixtureEmail);
    const created = await db.user.create({ data: {
      email: fixtureEmail, passwordHash: fixtureHash, fullName: `Synthetic ${label}`, customerId: `US-${String(Math.floor(Math.random() * 1e16)).padStart(16, "0")}`,
      isActive: flags.active ?? true, isEmailVerified: flags.verified ?? true,
      roles: { create: { role: { connect: { id: flags.admin ? adminRole!.id : customerRole.id } } } },
    }, select: { customerId: true } });
    return created.customerId!;
  };
  const unverifiedId = await makeUser("unverified", { verified: false });
  const disabledId = await makeUser("disabled", { active: false });
  const adminId = await makeUser("admin", { admin: true });
  const unknownMobile = "+919123456789";
  trackBucket(unknownMobile, "198.51.100.246");
  await assert.rejects(auth.authenticateCustomerIdentifier(unknownMobile, password, { ipAddress: "198.51.100.246" }), AuthenticationFailure);
  for (const identifier of ["US-0000000000000000", unverifiedId, disabledId, adminId]) {
    const address = `198.51.100.${Math.floor(Math.random() * 100) + 1}`;
    trackBucket(identifier, address);
    await assert.rejects(auth.authenticateCustomerIdentifier(identifier, password, { ipAddress: address }), (error: unknown) => error instanceof AuthenticationFailure && error.message === "Unable to authenticate with the provided credentials.");
  }
});

test("anonymous CSRF failures, rate limits, expired reset tokens, and missing email configuration fail closed", async () => {
  const page = await fetch(`${baseUrl}/login/`);
  const preAuth = cookiesFrom(page);
  const csrfToken = csrfFrom(await page.text());
  const invalidCsrf = await fetch(`${baseUrl}/login/`, { method: "POST", headers: { origin: baseUrl, cookie: preAuth, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ identifier: "US-0000000000000000", password, csrfToken: `${csrfToken}x` }) });
  assert.equal(invalidCsrf.status, 403);

  const oneAttemptLimiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 1, windowMs: 60_000, blockMs: 30_000 });
  const limitedId = `US-${Date.now().toString().padStart(16, "0")}`;
  const limitedIp = "198.51.100.241";
  trackBucket(limitedId, limitedIp);
  await oneAttemptLimiter.recordFailure(limitedId, limitedIp);
  const blocked = await oneAttemptLimiter.isBlocked(limitedId, limitedIp);
  assert.equal(blocked, true, JSON.stringify(await db.loginAttemptBucket.findMany({ where: { keyHash: { in: [accountHash("account", limitedId), accountHash("ip", limitedIp)] } } })));

  const expiredRawToken = createOpaqueToken();
  await db.passwordResetToken.create({ data: { userId, tokenHash: hashOpaqueToken(expiredRawToken), expiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await reset.resetPassword(expiredRawToken, `Expired Reset Password ${suffix}!`), false);
  const resetCountBefore = await db.passwordResetToken.count({ where: { userId } });
  const unavailable = new PasswordResetService({ db, limiter, emailDelivery: new UnconfiguredEmailDelivery(), appUrl: baseUrl });
  await unavailable.requestReset(email, "198.51.100.242");
  assert.equal(await unavailable.resetPassword(createOpaqueToken(), password), false);
  assert.equal(await db.passwordResetToken.count({ where: { userId } }), resetCountBefore);
});

test("concurrent reset submissions consume a token once and database failures stay distinct", async () => {
  trackBucket(`password-reset:${email}`, "password-reset:198.51.100.243");
  await reset.requestReset(email, "198.51.100.243");
  const token = new URL(delivery.passwordResetMessages.at(-1)!.resetUrl).hash.slice(1);
  const concurrentPassword = `Concurrent Reset Password ${suffix}!`;
  const outcomes = await Promise.all([reset.resetPassword(token, concurrentPassword), reset.resetPassword(token, concurrentPassword)]);
  assert.deepEqual(outcomes.sort(), [false, true]);

  const throwingDb = { user: { findUnique: async () => { throw new Error("synthetic database failure"); } } } as unknown as PrismaClient;
  const noBlockLimiter = { isBlocked: async () => false } as unknown as LoginRateLimiter;
  const brokenAuth = new AuthenticationService(throwingDb, { rateLimiter: noBlockLimiter });
  await assert.rejects(brokenAuth.authenticateCustomerIdentifier("US-1234567890123456", password), /synthetic database failure/);
});
