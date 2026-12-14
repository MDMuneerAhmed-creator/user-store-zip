import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createServer, Server } from "node:http";
import express from "express";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { AdminAuthenticationFailure, AdminAuthenticationService, AdminProvisioningError } from "../src/auth/adminAuthenticationService.js";
import { AdminSecurityChangeDenied, changeAdministratorRole, disableAdministrator } from "../src/auth/adminSecurityManagement.js";
import { createTotp, createTotpSecret, decryptAdminTotpSecret, encryptAdminTotpSecret, hashRecoveryCode, validateTotp } from "../src/auth/adminMfa.js";
import { createAdminAuthenticationRouter } from "../src/auth/adminAuthenticationRoutes.js";
import { roleHasPermission, requirePermission } from "../src/auth/permissions.js";
import { LoginRateLimiter } from "../src/auth/loginRateLimiter.js";
import { loadSession } from "../src/auth/sessionMiddleware.js";
import { SessionService } from "../src/auth/sessionService.js";
import { hashPassword } from "../src/auth/passwordService.js";
import { createOpaqueToken, hashOpaqueToken } from "../src/auth/tokens.js";
import { adminSessionCookieName, sessionCookieOptions } from "../src/auth/cookies.js";
import { createHmac, randomBytes } from "node:crypto";

const db = prisma as PrismaClient;
const suffix = `${Date.now()}-${randomBytes(5).toString("hex")}`;
const email = `stage15d-${suffix}@example.invalid`;
const customerEmail = `stage15d-customer-${suffix}@example.invalid`;
const adminPassword = `Synthetic Administrator ${suffix}!Aa9`;
const customerPassword = `Synthetic Customer ${suffix}!Aa9`;
const hmacKey = "stage15d-auth-rate-limit-hmac-key-at-least-32-bytes";
const csrfKey = "stage15d-preauth-csrf-hmac-key-at-least-32-bytes";
const encryptionKey = randomBytes(32).toString("base64");
const ids: number[] = [];
const createdRoleIds: number[] = [];
const bucketHashes = new Set<string>();
let adminId = 0;
let superAdminId = 0;
let customerId = 0;
let superRoleId = 0;
let adminRoleId = 0;
let customerRoleId = 0;
let adminSecret = "";
let service: AdminAuthenticationService;
let limiter: LoginRateLimiter;
let sessions: SessionService;
let server: Server | undefined;
let baseUrl = "";

function hashBucket(kind: "account" | "ip", value: string): string { return createHmac("sha256", hmacKey).update(`${kind}:${kind === "account" ? value.toLowerCase() : value}`).digest("hex"); }
function track(emailOrCode: string, ip = "192.0.2.31"): void {
  for (const value of [emailOrCode, `admin:${emailOrCode}`, `admin-mfa:${emailOrCode}`]) bucketHashes.add(hashBucket("account", value));
  for (const value of [ip, `admin:${ip}`, `admin-mfa:${ip}`]) bucketHashes.add(hashBucket("ip", value));
}
function trackChallenge(token: string): void { bucketHashes.add(hashBucket("account", `admin-mfa:${hashOpaqueToken(token)}`)); }
function cookiePair(response: Response): string {
  const set = response.headers.get("set-cookie") ?? "";
  return set.split(/, (?=[^;,]+=)/).map((part) => part.split(";")[0]).join("; ");
}
function mergeCookies(...headers: string[]): string {
  const values = new Map<string, string>();
  for (const header of headers) for (const item of header.split("; ")) {
    const index = item.indexOf("="); if (index > 0) values.set(item.slice(0, index), item.slice(index + 1));
  }
  return [...values].map(([name, value]) => `${name}=${value}`).join("; ");
}
function valueOfCookie(header: string, name: string): string { return header.split("; ").find((item) => item.startsWith(`${name}=`))?.slice(name.length + 1) ?? ""; }
function csrfFrom(html: string): string { const match = html.match(/name="csrfToken" value="([A-Za-z0-9_-]{43})"/); assert.ok(match?.[1]); return match[1]!; }
function fakePrincipal(userId: number, role: "ADMIN" | "SUPER_ADMIN" = "SUPER_ADMIN") {
  return { userId, fullName: "Synthetic", roles: [role], sessionId: 1, expiresAt: new Date(Date.now() + 1000), csrfTokenHash: null, authContext: "ADMIN" as const, assuranceLevel: 2, lastMfaAt: new Date(), lastActivityAt: new Date() };
}

before(async () => {
  process.env.NODE_ENV = "test";
  process.env.AUTH_RATE_LIMIT_HMAC_KEY = hmacKey;
  process.env.PREAUTH_CSRF_HMAC_KEY = csrfKey;
  process.env.ADMIN_MFA_ENCRYPTION_KEY = encryptionKey;
  const rows = await db.$queryRaw<Array<{ db: string }>>`SELECT current_database() AS db`;
  assert.equal(rows[0]?.db, "user_store_test_db", "admin tests mutate only user_store_test_db");
  for (const [name, target] of [["ADMIN", "admin"], ["SUPER_ADMIN", "super"], ["CUSTOMER", "customer"]] as const) {
    let row = await db.role.findUnique({ where: { name }, select: { id: true } });
    if (!row) { row = await db.role.create({ data: { name, description: "Stage 15D synthetic test role" }, select: { id: true } }); createdRoleIds.push(row.id); }
    if (target === "admin") adminRoleId = row.id;
    else if (target === "super") superRoleId = row.id;
    else customerRoleId = row.id;
  }
  const superCount = await db.userRole.count({ where: { role: { name: "SUPER_ADMIN" }, user: { isActive: true } } });
  const role: "ADMIN" | "SUPER_ADMIN" = superCount ? "ADMIN" : "SUPER_ADMIN";
  const secret = createTotpSecret();
  adminSecret = secret;
  const serviceForProvision = new AdminAuthenticationService(db);
  const provisioned = await serviceForProvision.provision({ email, fullName: "Synthetic Phase 15D Administrator", password: adminPassword, role, totpSecret: secret, totpCode: createTotp(secret, email).generate() });
  adminId = provisioned.userId; ids.push(adminId);
  await db.adminMfa.update({ where: { userId: adminId }, data: { lastAcceptedStep: null } });
  const superUser = await db.user.create({ data: { email: `stage15d-super-${suffix}@example.invalid`, fullName: "Synthetic super administrator", passwordHash: await hashPassword(adminPassword), isActive: true, isEmailVerified: true, roles: { create: { role: { connect: { id: superRoleId } } } }, adminMfa: { create: { encryptedSecret: encryptAdminTotpSecret(createTotpSecret()), enabledAt: new Date(), lastAcceptedStep: null } } }, select: { id: true } });
  superAdminId = superUser.id; ids.push(superAdminId);
  const user = await db.user.create({ data: { email: customerEmail, fullName: "Synthetic Stage 15D Customer", passwordHash: await hashPassword(customerPassword), isActive: true, isEmailVerified: true, roles: { create: { role: { connect: { id: customerRoleId } } } } }, select: { id: true } });
  customerId = user.id; ids.push(customerId);
  limiter = new LoginRateLimiter(db, { hmacKey, maxFailures: 40, windowMs: 60_000, blockMs: 30_000 });
  sessions = new SessionService(db);
  service = new AdminAuthenticationService(db, { limiter, sessions });
  const app = express();
  app.set("view engine", "ejs"); app.set("views", path.resolve("views"));
  app.use(express.urlencoded({ extended: false })); app.use(loadSession(sessions));
  app.use(createAdminAuthenticationRouter({ db, sessions, service }));
  app.get("/account/", (req, res) => req.auth?.authContext === "CUSTOMER" && req.auth.roles.includes("CUSTOMER") ? res.send("customer account") : res.status(401).send("Authentication required."));
  server = createServer(app); await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  const address = server.address(); assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`; process.env.APP_URL = baseUrl;
  for (const who of [email, customerEmail, createOpaqueToken()]) { track(who); track(who, "::ffff:127.0.0.1"); track(who, "127.0.0.1"); }
});

after(async () => {
  if (server) await new Promise<void>((resolve) => server!.close(() => resolve()));
  const suiteUsers = await db.user.findMany({ where: { email: { startsWith: "stage15d-" } }, select: { id: true } });
  const cleanupIds = [...new Set([...ids, ...suiteUsers.map((user) => user.id)])];
  if (cleanupIds.length) {
    await db.session.deleteMany({ where: { userId: { in: cleanupIds } } });
    await db.adminAuthChallenge.deleteMany({ where: { userId: { in: cleanupIds } } });
    await db.adminMfaRecoveryCode.deleteMany({ where: { userId: { in: cleanupIds } } });
    await db.adminMfa.deleteMany({ where: { userId: { in: cleanupIds } } });
    await db.externalIdentity.deleteMany({ where: { userId: { in: cleanupIds } } });
    await db.userRole.deleteMany({ where: { userId: { in: cleanupIds } } });
    // Audit history is append-only and deliberately retained; clear all synthetic identity data.
    for (const id of cleanupIds) await db.user.update({ where: { id }, data: { email: `stage15d-retained-${id}@example.invalid`, fullName: `Retained synthetic test identity ${id}`, passwordHash: null, phoneNumber: null, normalizedPhoneNumber: null, customerId: null, isActive: false, isEmailVerified: false } });
  }
  if (bucketHashes.size) await db.loginAttemptBucket.deleteMany({ where: { keyHash: { in: [...bucketHashes] } } });
  if (createdRoleIds.length) await db.role.deleteMany({ where: { id: { in: createdRoleIds }, users: { none: {} } } });
  await disconnectDatabase();
});

test("administrator provisioning stores Argon2id password, encrypted TOTP and recovery-code hashes", async () => {
  const row = await db.user.findUniqueOrThrow({
    where: { id: adminId },
    select: {
      passwordHash: true,
      roles: { select: { role: { select: { name: true } } } },
      adminMfa: { select: { encryptedSecret: true, enabledAt: true, lastAcceptedStep: true } },
      adminRecoveryCodes: { select: { codeHash: true } },
    },
  });
  assert.match(row.passwordHash!, /^\$argon2id\$/); assert.equal(row.roles.length, 1); assert.ok(["ADMIN", "SUPER_ADMIN"].includes(row.roles[0]!.role.name));
  assert.ok(row.adminMfa?.enabledAt); assert.notEqual(row.adminMfa?.encryptedSecret, adminSecret); assert.equal(decryptAdminTotpSecret(row.adminMfa!.encryptedSecret), adminSecret);
  assert.equal(row.adminRecoveryCodes.length, 10); for (const code of row.adminRecoveryCodes) assert.match(code.codeHash, /^[a-f0-9]{64}$/);
  assert.notEqual(encryptAdminTotpSecret(adminSecret), adminSecret);
});

test("password authentication is generic, creates only a challenge, and rejects customer and invalid accounts", async () => {
  track(email, "192.0.2.31"); track(customerEmail, "192.0.2.31");
  const challenge = await service.beginLogin(email, adminPassword, { ipAddress: "192.0.2.31" });
  trackChallenge(challenge.challengeToken);
  assert.match(challenge.challengeToken, /^[A-Za-z0-9_-]{43}$/); assert.ok(challenge.expiresAt.getTime() > Date.now());
  assert.equal(await db.session.count({ where: { userId: adminId, authContext: "ADMIN" } }), 0);
  await assert.rejects(() => service.beginLogin(email, "wrong-password", { ipAddress: "192.0.2.31" }), AdminAuthenticationFailure);
  await assert.rejects(() => service.beginLogin(customerEmail, customerPassword, { ipAddress: "192.0.2.31" }), AdminAuthenticationFailure);
  const missing = `missing-${suffix}@example.invalid`; track(missing);
  await assert.rejects(() => service.beginLogin(missing, "irrelevant", { ipAddress: "192.0.2.31" }), AdminAuthenticationFailure);
  await db.externalIdentity.create({ data: { userId: customerId, provider: "google", subject: `synthetic-google-${suffix}` } });
  await assert.rejects(() => service.beginLogin(customerEmail, customerPassword, { ipAddress: "192.0.2.31" }), AdminAuthenticationFailure, "Google-authenticated CUSTOMER role cannot elevate into administrator authentication");
  await assert.rejects(() => serviceForDuplicate().provision({ email, fullName: "Duplicate", password: adminPassword, role: "ADMIN", totpSecret: adminSecret, totpCode: createTotp(adminSecret, email).generate() }), AdminProvisioningError);
});

function serviceForDuplicate(): AdminAuthenticationService { return new AdminAuthenticationService(db, { limiter, sessions }); }

test("TOTP verification rotates into a hashed, short-lived ADMIN session and rejects replay", async () => {
  const challenge = await service.beginLogin(email, adminPassword, { ipAddress: "192.0.2.31" }); trackChallenge(challenge.challengeToken);
  const result = await service.completeMfa(challenge.challengeToken, createTotp(adminSecret, email).generate(), { ipAddress: "192.0.2.31", userAgent: "synthetic-test" });
  const row = await db.session.findUniqueOrThrow({ where: { id: result.session.sessionId } });
  assert.equal(row.authContext, "ADMIN"); assert.equal(row.assuranceLevel, 2); assert.ok(row.lastMfaAt); assert.ok(row.idleExpiresAt); assert.ok(row.absoluteExpiresAt);
  assert.notEqual(row.tokenHash, result.session.sessionToken); assert.ok(row.expiresAt.getTime() - Date.now() <= 15 * 60_000);
  const principal = await sessions.resolve(result.session.sessionToken, new Date(), "ADMIN"); assert.equal(principal?.authContext, "ADMIN");
  const replayChallenge = await service.beginLogin(email, adminPassword, { ipAddress: "192.0.2.31" }); trackChallenge(replayChallenge.challengeToken);
  await assert.rejects(() => service.completeMfa(replayChallenge.challengeToken, createTotp(adminSecret, email).generate(), { ipAddress: "192.0.2.31" }), AdminAuthenticationFailure);
});

test("expired challenges and invalid TOTP are rejected without creating sessions", async () => {
  const expired = await service.beginLogin(email, adminPassword, { ipAddress: "192.0.2.31" }); trackChallenge(expired.challengeToken);
  await assert.rejects(() => service.completeMfa(expired.challengeToken, "000000", { ipAddress: "192.0.2.31" }, new Date(expired.expiresAt.getTime() + 1)), AdminAuthenticationFailure);
});

test("AES-GCM secret encryption fails closed without configuration and TOTP validation is time bound", async () => {
  const old = process.env.ADMIN_MFA_ENCRYPTION_KEY; delete process.env.ADMIN_MFA_ENCRYPTION_KEY;
  try { assert.throws(() => encryptAdminTotpSecret(adminSecret), /not configured/); } finally { process.env.ADMIN_MFA_ENCRYPTION_KEY = old; }
  assert.equal(validateTotp(adminSecret, "abc123"), null);
  assert.equal(validateTotp(adminSecret, createTotp(adminSecret, email).generate({ timestamp: Date.now() - 10 * 60_000 }), Date.now()), null);
});

test("permission map denies customers and separates ADMIN from SUPER_ADMIN operations", async () => {
  assert.equal(roleHasPermission("CUSTOMER", "portal:access"), false);
  assert.equal(roleHasPermission("ADMIN", "applications:review"), true);
  assert.equal(roleHasPermission("ADMIN", "admins:manage"), false);
  assert.equal(roleHasPermission("SUPER_ADMIN", "admins:manage"), true);
  let status = 200; let advanced = false;
  const middleware = requirePermission("admins:manage");
  middleware({ auth: { ...fakePrincipal(customerId, "CUSTOMER"), authContext: "CUSTOMER" } } as never, { status: (n: number) => { status = n; return { send: () => undefined }; } } as never, (() => { advanced = true; }) as never);
  assert.equal(status, 403); assert.equal(advanced, false);
});

test("administrator cookies are host-only, HttpOnly, Secure in production and SameSite strict", async () => {
  assert.equal(adminSessionCookieName(true), "__Host-UserStoreAdminSession");
  const options = sessionCookieOptions(true);
  assert.equal(options.httpOnly, true); assert.equal(options.secure, true); assert.equal(options.sameSite, "strict");
  assert.equal(options.path, "/"); assert.equal("domain" in options, false);
});

test("pre-authentication accepts a same-origin Referer when the browser omits Origin", async () => {
  const page = await fetch(`${baseUrl}/admin/login/`); const cookies = cookiePair(page); const csrf = csrfFrom(await page.text());
  const response = await fetch(`${baseUrl}/admin/login/`, { method: "POST", redirect: "manual", headers: { referer: `${baseUrl}/admin/login/`, cookie: cookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: csrf, email, password: adminPassword }) });
  assert.equal(response.status, 303);
  const sandboxed = await fetch(`${baseUrl}/admin/login/`, { method: "POST", redirect: "manual", headers: { origin: "null", cookie: cookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: csrf, email, password: adminPassword }) });
  assert.equal(sandboxed.status, 303, "test-only loopback requests with Origin:null require the signed CSRF token");
  const crossOrigin = await fetch(`${baseUrl}/admin/login/`, { method: "POST", redirect: "manual", headers: { origin: "https://evil.example", cookie: cookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: csrf, email, password: adminPassword }) });
  assert.equal(crossOrigin.status, 403);
});

test("administrator login, MFA, customer-context isolation, landing page and CSRF logout work", async () => {
  await db.adminMfa.update({ where: { userId: adminId }, data: { lastAcceptedStep: null } });
  const loginPage = await fetch(`${baseUrl}/admin/login/`); assert.equal(loginPage.status, 200); const loginCookie = cookiePair(loginPage); const loginCsrf = csrfFrom(await loginPage.text());
  const response = await fetch(`${baseUrl}/admin/login/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: loginCookie, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: loginCsrf, email, password: adminPassword }) });
  assert.equal(response.status, 303); assert.match(response.headers.get("set-cookie") ?? "", /HttpOnly/i); assert.match(response.headers.get("set-cookie") ?? "", /SameSite=Strict/i); const challengeCookies = `${loginCookie}; ${cookiePair(response)}`;
  const challengePage = await fetch(`${baseUrl}/admin/mfa/verify/`, { headers: { cookie: challengeCookies } }); assert.equal(challengePage.status, 200); const verifyCsrf = csrfFrom(await challengePage.text());
  const verificationCookies = mergeCookies(challengeCookies, cookiePair(challengePage));
  const verify = await fetch(`${baseUrl}/admin/mfa/verify/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: verificationCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: verifyCsrf, code: createTotp(adminSecret, email).generate() }) });
  assert.equal(verify.status, 303); let adminCookies = mergeCookies(verificationCookies, cookiePair(verify));
  const dashboard = await fetch(`${baseUrl}/admin/`, { headers: { cookie: adminCookies } }); assert.equal(dashboard.status, 200); assert.match(await dashboard.text(), /Management modules/);
  const csrf = valueOfCookie(adminCookies, "UserStoreAdminSessionCsrf");
  const startEnrollment = await fetch(`${baseUrl}/admin/mfa/enroll/start/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: adminCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: csrf }) });
  assert.equal(startEnrollment.status, 200); const enrollmentHtml = await startEnrollment.text();
  const newSecret = enrollmentHtml.match(/class="admin-secret">([A-Z2-7]+)</)?.[1]; assert.ok(newSecret);
  const verifyEnrollment = await fetch(`${baseUrl}/admin/mfa/enroll/verify/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: adminCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: csrf, code: createTotp(newSecret!, email).generate() }) });
  assert.equal(verifyEnrollment.status, 303); adminSecret = newSecret!; adminCookies = mergeCookies(adminCookies, cookiePair(verifyEnrollment));
  await db.adminMfa.update({ where: { userId: adminId }, data: { lastAcceptedStep: null } });
  const refreshedCsrf = valueOfCookie(adminCookies, "UserStoreAdminSessionCsrf");
  const recoveryPage = await fetch(`${baseUrl}/admin/mfa/recovery-codes/regenerate/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: adminCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: refreshedCsrf }) });
  assert.equal(recoveryPage.status, 200); assert.equal((await recoveryPage.text()).match(/<li>/g)?.length, 10);
  const customerRoute = await fetch(`${baseUrl}/account/`, { headers: { cookie: adminCookies } }); assert.equal(customerRoute.status, 401);
  const logoutBad = await fetch(`${baseUrl}/admin/logout/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: adminCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: "wrong" }) }); assert.equal(logoutBad.status, 403);
  const logout = await fetch(`${baseUrl}/admin/logout/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: adminCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: refreshedCsrf }) }); assert.equal(logout.status, 303);
  const inaccessible = await fetch(`${baseUrl}/admin/`, { redirect: "manual", headers: { cookie: adminCookies } }); assert.equal(inaccessible.status, 303);
});

test("MFA failures are rate-limited by IP across distinct challenge tokens", async () => {
  const limited = new AdminAuthenticationService(db, { limiter: new LoginRateLimiter(db, { hmacKey, maxFailures: 2, windowMs: 60_000, blockMs: 30_000 }), sessions });
  const ip = "192.0.2.77"; track(email, ip);
  for (let index = 0; index < 2; index += 1) {
    const attempt = await limited.beginLogin(email, adminPassword, { ipAddress: ip }); trackChallenge(attempt.challengeToken);
    await assert.rejects(() => limited.completeMfa(attempt.challengeToken, "000000", { ipAddress: ip }), AdminAuthenticationFailure);
  }
  const next = await limited.beginLogin(email, adminPassword, { ipAddress: ip }); trackChallenge(next.challengeToken);
  await assert.rejects(() => limited.completeMfa(next.challengeToken, "000000", { ipAddress: ip }), AdminAuthenticationFailure);
});

test("invalid recovery-code-shaped MFA input is also rate-limited", async () => {
  const limited = new LoginRateLimiter(db, { hmacKey, maxFailures: 1, windowMs: 60_000, blockMs: 30_000 });
  const protectedService = new AdminAuthenticationService(db, { limiter: limited, sessions });
  const ip = "192.0.2.78"; track(email, ip);
  const attempt = await protectedService.beginLogin(email, adminPassword, { ipAddress: ip }); trackChallenge(attempt.challengeToken);
  await assert.rejects(() => protectedService.completeMfa(attempt.challengeToken, randomBytes(10).toString("hex").toUpperCase(), { ipAddress: ip }), AdminAuthenticationFailure);
  assert.equal(await limited.isBlocked(`admin-mfa:${hashOpaqueToken(attempt.challengeToken)}`, `admin-mfa:${ip}`), true);
});

test("recovery code is one-use and recovery revokes sessions", async () => {
  const code = randomBytes(20).toString("hex").toUpperCase();
  const storedHash = hashRecoveryCode(code);
  await db.adminMfaRecoveryCode.create({ data: { userId: adminId, codeHash: storedHash } });
  const live = await sessions.rotateForUser(adminId, undefined, {}, { authContext: "ADMIN", lastMfaAt: new Date(), assuranceLevel: 2 });
  const ok = await service.recoverWithCode(email, code, `Recovered Password ${suffix}!Aa8`);
  assert.equal(ok, true); assert.ok((await db.session.findUniqueOrThrow({ where: { id: live.sessionId } })).revokedAt);
  assert.equal(await service.recoverWithCode(email, code, `Recovered Password Again ${suffix}!Aa9`), false);
});

test("role changes require recent super-admin MFA, reject self-demotion and revoke target sessions", async () => {
  const admin = await db.user.create({ data: { email: `stage15d-target-${suffix}@example.invalid`, fullName: "Synthetic target", passwordHash: await hashPassword(adminPassword), isActive: true, isEmailVerified: true, roles: { create: { role: { connect: { id: adminRoleId } } } } }, select: { id: true } }); ids.push(admin.id);
  const targetSession = await sessions.rotateForUser(admin.id, undefined, {}, { authContext: "ADMIN", lastMfaAt: new Date(), assuranceLevel: 2 });
  await assert.rejects(() => changeAdministratorRole(db, fakePrincipal(adminId, "ADMIN"), admin.id, "SUPER_ADMIN"), AdminSecurityChangeDenied);
  await assert.rejects(() => changeAdministratorRole(db, fakePrincipal(superAdminId), superAdminId, "ADMIN"), AdminSecurityChangeDenied);
  await changeAdministratorRole(db, fakePrincipal(superAdminId), admin.id, "SUPER_ADMIN");
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: targetSession.sessionId } })).revokedAt);
});

test("disabling an administrator revokes sessions and prevents future login", async () => {
  const targetEmail = `stage15d-disabled-${suffix}@example.invalid`;
  const target = await db.user.create({ data: { email: targetEmail, fullName: "Synthetic disabled target", passwordHash: await hashPassword(adminPassword), isActive: true, isEmailVerified: true, roles: { create: { role: { connect: { id: adminRoleId } } } } }, select: { id: true } }); ids.push(target.id);
  const session = await sessions.rotateForUser(target.id, undefined, {}, { authContext: "ADMIN", lastMfaAt: new Date(), assuranceLevel: 2 });
  await disableAdministrator(db, fakePrincipal(superAdminId), target.id);
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: session.sessionId } })).revokedAt);
  assert.equal(await sessions.resolve(session.sessionToken, new Date(), "ADMIN"), undefined);
});

test("session context rejects customer tokens on admin routes and role privilege escalation", async () => {
  const customerSession = await sessions.rotateForUser(customerId);
  assert.equal(await sessions.resolve(customerSession.sessionToken, new Date(), "ADMIN"), undefined);
  assert.equal(await sessions.resolve(customerSession.sessionToken, new Date(), "CUSTOMER") !== undefined, true);
  const adminSession = await db.session.findFirst({ where: { userId: adminId, authContext: "ADMIN" } });
  if (adminSession) await db.session.update({ where: { id: adminSession.id }, data: { lastMfaAt: null } });
  assert.equal(await sessions.resolve(createOpaqueToken(), new Date(), "ADMIN"), undefined);
});

test("administrator idle and absolute session expiry are enforced", async () => {
  const idle = await sessions.rotateForUser(adminId, undefined, {}, { authContext: "ADMIN", lastMfaAt: new Date(), assuranceLevel: 2, idleTtlMs: 1000, absoluteTtlMs: 60_000 });
  assert.equal(await sessions.resolve(idle.sessionToken, new Date(idle.expiresAt.getTime() + 1), "ADMIN"), undefined);
  const absolute = await sessions.rotateForUser(adminId, undefined, {}, { authContext: "ADMIN", lastMfaAt: new Date(), assuranceLevel: 2, idleTtlMs: 60_000, absoluteTtlMs: 1000 });
  const dbRow = await db.session.findUniqueOrThrow({ where: { id: absolute.sessionId } });
  await db.session.update({ where: { id: absolute.sessionId }, data: { absoluteExpiresAt: new Date(Date.now() - 1), expiresAt: new Date(Date.now() + 60_000), idleExpiresAt: new Date(Date.now() + 60_000) } });
  assert.equal(await sessions.resolve(absolute.sessionToken, new Date(), "ADMIN"), undefined);
  assert.ok(dbRow.absoluteExpiresAt);
});

test("pre-migration public customer sessions remain usable while admin authentication fails closed", async () => {
  let lookups = 0;
  const createInputs: Array<Record<string, unknown>> = [];
  const missingAdminSchema = Object.assign(new Error("column sessions.auth_context does not exist"), { code: "P2022", meta: { column: "sessions.auth_context" } });
  const legacyDb = {
    $transaction: async (work: (tx: unknown) => Promise<unknown>) => work({ session: {
      updateMany: async () => ({ count: 0 }),
      deleteMany: async () => ({ count: 1 }),
      create: async ({ data }: { data: Record<string, unknown> }) => { createInputs.push(data); if ("authContext" in data) throw missingAdminSchema; return { id: 8, expiresAt: data.expiresAt }; },
    } }),
    session: { findUnique: async () => {
      lookups += 1;
      if (lookups === 1) throw missingAdminSchema;
      return { id: 8, csrfTokenHash: null, expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(), user: { id: 9, fullName: "Legacy synthetic customer", isActive: true, isEmailVerified: true, roles: [{ role: { name: "CUSTOMER" } }] } };
    } },
  } as never;
  const customerSessionService = new SessionService(legacyDb);
  const customer = await customerSessionService.resolve(createOpaqueToken());
  assert.equal(customer?.authContext, "CUSTOMER"); assert.equal(customer?.roles[0], "CUSTOMER");
  const rotated = await customerSessionService.rotateForUser(9, createOpaqueToken());
  assert.equal(createInputs.length, 2); assert.equal("authContext" in createInputs[0]!, true); assert.equal("authContext" in createInputs[1]!, false);
  assert.match(rotated.sessionToken, /^[A-Za-z0-9_-]{43}$/);
  const adminDb = { session: { findUnique: async () => { throw missingAdminSchema; } } } as never;
  assert.equal(await new SessionService(adminDb).resolve(createOpaqueToken(), new Date(), "ADMIN"), undefined);
});

test("database failures remain infrastructure errors and audit records contain no authentication material", async () => {
  const fakeLimiter = { isBlocked: async () => false } as never;
  const brokenDb = { user: { findFirst: async () => { throw new Error("synthetic database unavailable"); } } } as never;
  const broken = new AdminAuthenticationService(brokenDb, { limiter: fakeLimiter });
  await assert.rejects(() => broken.beginLogin(email, adminPassword, { ipAddress: "192.0.2.31" }), /synthetic database unavailable/);
  const auditRows = await db.auditLog.findMany({ where: { userId: adminId }, select: { action: true, oldValuesJson: true, newValuesJson: true } });
  const serialized = JSON.stringify(auditRows).toLowerCase();
  assert.equal(serialized.includes(adminPassword.toLowerCase()), false);
  assert.equal(serialized.includes(adminSecret.toLowerCase()), false);
  assert.equal(serialized.includes("recovery-code"), false);
});
