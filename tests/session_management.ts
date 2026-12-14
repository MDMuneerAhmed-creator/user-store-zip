import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createServer, Server } from "node:http";
import path from "node:path";
import express from "express";
import { PrismaClient } from "@prisma/client";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { loadSession } from "../src/auth/sessionMiddleware.js";
import { enforceRouteAccess } from "../src/auth/routeAccessPolicy.js";
import { SessionService, CUSTOMER_IDLE_TTL_MS, SESSION_TTL_MS, ADMIN_ABSOLUTE_TTL_MS, ADMIN_IDLE_TTL_MS } from "../src/auth/sessionService.js";
import { AuthenticationService } from "../src/auth/authenticationService.js";
import { LoginRateLimiter } from "../src/auth/loginRateLimiter.js";
import { hashPassword, verifyPassword } from "../src/auth/passwordService.js";
import { CustomerAccountSecurityService } from "../src/auth/customerAccountSecurity.js";
import { createCustomerAccountSecurityRouter } from "../src/auth/customerAccountSecurityRoutes.js";
import { createCustomerAuthenticationRouter } from "../src/auth/customerAuthenticationRoutes.js";
import { createAdminAuthenticationRouter } from "../src/auth/adminAuthenticationRoutes.js";
import { createAdminSessionRouter } from "../src/auth/adminSessionRoutes.js";
import { requireAdministratorAuthentication, requirePermission } from "../src/auth/authenticationMiddleware.js";
import { customerOwnsResource } from "../src/auth/resourceOwnership.js";
import { runAuthenticationMaintenance, REVOKED_SESSION_RETENTION_MS } from "../src/auth/authMaintenance.js";
import { hashOpaqueToken, createOpaqueToken } from "../src/auth/tokens.js";
import { createTotp, createTotpSecret, encryptAdminTotpSecret } from "../src/auth/adminMfa.js";
import { GoogleAuthenticationService } from "../src/auth/googleAuthenticationService.js";
import { GoogleOidcAdapter } from "../src/auth/googleOidc.js";
import { createGoogleAuthenticationRouter } from "../src/auth/googleAuthenticationRoutes.js";
import { siteConfig } from "../src/data/store.js";
import { VERIFIED_CONTACT_INFO } from "../src/data/contact.js";

const db = prisma as PrismaClient;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const authKey = "stage15e-session-cleanup-test-hmac-key-at-least-32-bytes";
const csrfKey = "stage15e-session-cleanup-csrf-key-at-least-32-bytes";
const localPassword = `Stage 15E Local Synthetic Password ${suffix}!`;
const nextPassword = `Stage 15E Updated Synthetic Password ${suffix}!`;
const trackedBucketHashes = new Set<string>();
const users: number[] = [];
const createdRoleIds: number[] = [];
let customerId = 0;
let googleCustomerId = 0;
let otherCustomerId = 0;
let maintenanceCustomerId = 0;
let adminId = 0;
let superAdminId = 0;
let customerRoleId = 0;
let adminRoleId = 0;
let superRoleId = 0;
let sessions: SessionService;
let authService: AuthenticationService;
let limiter: LoginRateLimiter;
let accountSecurity: CustomerAccountSecurityService;
let googleAuthenticationService: GoogleAuthenticationService | undefined;
let server: Server | undefined;
let baseUrl = "";
let adminEmail = "";
let adminTotpSecret = "";
let customerSession: Awaited<ReturnType<SessionService["rotateForUser"]>>;
let adminSession: Awaited<ReturnType<SessionService["rotateForUser"]>>;
let superSession: Awaited<ReturnType<SessionService["rotateForUser"]>>;

function hmac(kind: "account" | "ip", value: string): string {
  return createHmac("sha256", authKey).update(`${kind}:${kind === "account" ? value.trim().toLowerCase() : value.trim() || "unknown"}`).digest("hex");
}
function trackLimit(value: string, ip: string): void { trackedBucketHashes.add(hmac("account", value)); trackedBucketHashes.add(hmac("ip", ip)); }
function cookie(name: string, value: string): string { return `${name}=${value}`; }
function customerCookies(token: string, csrf: string): string { return `${cookie("UserStoreSession", token)}; ${cookie("UserStoreSessionCsrf", csrf)}`; }
function adminCookies(token: string, csrf: string): string { return `${cookie("UserStoreAdminSession", token)}; ${cookie("UserStoreAdminSessionCsrf", csrf)}`; }
function parseCookies(header: string | null): Record<string, string> {
  return Object.fromEntries((header ?? "").split(/, (?=[^;,]+=)/).flatMap((cookieHeader) => cookieHeader.split("; ").slice(0, 1)).map((value) => {
    const at = value.indexOf("="); return [value.slice(0, at), value.slice(at + 1)];
  }));
}
function csrfFrom(html: string): string { const match = html.match(/name="csrfToken" value="([A-Za-z0-9_-]{43})"/); assert.ok(match?.[1]); return match[1]; }

before(async () => {
  process.env.NODE_ENV = "test";
  process.env.AUTH_RATE_LIMIT_HMAC_KEY = authKey;
  process.env.PREAUTH_CSRF_HMAC_KEY = csrfKey;
  process.env.ADMIN_MFA_ENCRYPTION_KEY = Buffer.alloc(32, 14).toString("base64");
  const identity = await db.$queryRaw<Array<{ db: string }>>`SELECT current_database() AS db`;
  assert.equal(identity[0]?.db, "user_store_test_db", "session management integration tests must use user_store_test_db");
  const getRole = async (name: "CUSTOMER" | "ADMIN" | "SUPER_ADMIN") => {
    let role = await db.role.findUnique({ where: { name }, select: { id: true } });
    if (!role) { role = await db.role.create({ data: { name, description: "Stage 15E synthetic test role" }, select: { id: true } }); createdRoleIds.push(role.id); }
    return role.id;
  };
  customerRoleId = await getRole("CUSTOMER"); adminRoleId = await getRole("ADMIN"); superRoleId = await getRole("SUPER_ADMIN");
  const makeUser = async (tag: string, roleId: number, passwordHash: string | null) => {
    const email = `stage15e-${suffix}-${tag}@example.invalid`;
    const user = await db.user.create({ data: {
      email, fullName: `Synthetic Stage 15E ${tag}`, passwordHash, customerId: roleId === customerRoleId ? `US-${createOpaqueToken().replace(/[^0-9]/g, "").padEnd(16, "8").slice(0, 16)}` : null,
      isActive: true, isEmailVerified: true,
      roles: { create: { roleId } },
    }, select: { id: true } });
    users.push(user.id); return user.id;
  };
  const passwordHash = await hashPassword(localPassword);
  customerId = await makeUser("customer", customerRoleId, passwordHash);
  googleCustomerId = await makeUser("google", customerRoleId, null);
  otherCustomerId = await makeUser("other", customerRoleId, passwordHash);
  maintenanceCustomerId = await makeUser("maintenance", customerRoleId, null);
  adminId = await makeUser("admin", adminRoleId, passwordHash);
  superAdminId = await makeUser("super", superRoleId, passwordHash);
  adminTotpSecret = createTotpSecret();
  for (const userId of [adminId, superAdminId]) await db.adminMfa.create({ data: { userId, encryptedSecret: encryptAdminTotpSecret(userId === adminId ? adminTotpSecret : createTotpSecret()), enabledAt: new Date(), lastAcceptedStep: null } });
  await db.externalIdentity.create({ data: { userId: googleCustomerId, provider: "google", subject: `stage15e-google-${suffix}`, profileCompleted: true } });

  sessions = new SessionService(db);
  limiter = new LoginRateLimiter(db, { hmacKey: authKey, maxFailures: 8, windowMs: 60_000, blockMs: 30_000 });
  authService = new AuthenticationService(db, { rateLimiter: limiter, sessionService: sessions });
  accountSecurity = new CustomerAccountSecurityService(db, sessions);
  customerSession = await sessions.rotateForUser(customerId, undefined, { ipAddress: "192.0.2.41", userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/123.0.0.0 Safari/537.36" });
  adminSession = await sessions.rotateForUser(adminId, undefined, { ipAddress: "192.0.2.42", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15" }, { authContext: "ADMIN", assuranceLevel: 2, lastMfaAt: new Date() });
  superSession = await sessions.rotateForUser(superAdminId, undefined, {}, { authContext: "ADMIN", assuranceLevel: 2, lastMfaAt: new Date() });

  const app = express();
  app.set("view engine", "ejs"); app.set("views", path.resolve("views"));
  app.locals.site = siteConfig; app.locals.contact = VERIFIED_CONTACT_INFO; app.locals.whatsappInquiryUrl = () => "https://wa.me/10000000000";
  app.use(express.urlencoded({ extended: false }));
  app.use(loadSession(sessions), enforceRouteAccess);
  app.get("/", (_req, res) => res.send("public home"));
  app.get("/services/csc/synthetic/", (_req, res) => res.send("public service"));
  app.use(createCustomerAuthenticationRouter({ db, sessionService: sessions, getAuthenticationService: () => authService, getPasswordResetService: () => undefined, getRegistrationService: () => undefined }));
  app.use(createCustomerAccountSecurityRouter({ db, sessions, service: accountSecurity }));
  app.use(createGoogleAuthenticationRouter({ db, sessionService: sessions, getGoogleAuthenticationService: () => googleAuthenticationService }));
  app.use(createAdminAuthenticationRouter({ db, sessions }));
  app.use(createAdminSessionRouter(sessions));
  app.get("/admin/protected/", requireAdministratorAuthentication, (_req, res) => res.send("administrator resource"));
  app.get("/admin/security/roles/", requirePermission("roles:manage"), (_req, res) => res.send("super administrator resource"));
  server = createServer(app);
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  const address = server.address(); assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`; process.env.APP_URL = baseUrl;
  const customer = await db.user.findUniqueOrThrow({ where: { id: customerId }, select: { customerId: true } });
  trackLimit(customer.customerId!, "127.0.0.1"); trackLimit(customer.customerId!, "::ffff:127.0.0.1");
  adminEmail = (await db.user.findUniqueOrThrow({ where: { id: adminId }, select: { email: true } })).email;
  trackLimit(adminEmail, "127.0.0.1"); trackLimit(adminEmail, "::ffff:127.0.0.1");
});

after(async () => {
  if (server) await new Promise<void>((resolve) => server!.close(() => resolve()));
  if (users.length) {
    const userFilter = { userId: { in: users } };
    const apps = await db.serviceApplication.findMany({ where: userFilter, select: { id: true } });
    const appIds = apps.map(({ id }) => id);
    if (appIds.length) {
      await db.applicationDocument.deleteMany({ where: { applicationId: { in: appIds } } });
      await db.paymentTransaction.deleteMany({ where: { applicationId: { in: appIds } } });
      await db.serviceApplication.deleteMany({ where: { id: { in: appIds } } });
    }
    const orders = await db.productOrder.findMany({ where: userFilter, select: { id: true } });
    const orderIds = orders.map(({ id }) => id);
    if (orderIds.length) { await db.paymentTransaction.deleteMany({ where: { productOrderId: { in: orderIds } } }); await db.productOrder.deleteMany({ where: { id: { in: orderIds } } }); }
    await db.supportTicket.deleteMany({ where: userFilter });
    await db.notification.deleteMany({ where: userFilter });
    await db.session.deleteMany({ where: userFilter });
    await db.passwordResetToken.deleteMany({ where: userFilter });
    await db.emailVerificationToken.deleteMany({ where: userFilter });
    await db.registrationConfirmation.deleteMany({ where: userFilter });
    await db.oAuthAuthorizationTransaction.deleteMany({ where: { linkUserId: { in: users } } });
    await db.adminAuthChallenge.deleteMany({ where: userFilter });
    await db.adminMfaRecoveryCode.deleteMany({ where: userFilter });
    await db.adminMfa.deleteMany({ where: userFilter });
    await db.externalIdentity.deleteMany({ where: userFilter });
    await db.userRole.deleteMany({ where: userFilter });
    for (const id of users) await db.user.update({ where: { id }, data: { email: `stage15e-retained-${id}@example.invalid`, fullName: `Retained synthetic identity ${id}`, passwordHash: null, phoneNumber: null, normalizedPhoneNumber: null, customerId: null, isActive: false, isEmailVerified: false } });
  }
  if (trackedBucketHashes.size) await db.loginAttemptBucket.deleteMany({ where: { keyHash: { in: [...trackedBucketHashes] } } });
  if (createdRoleIds.length) await db.role.deleteMany({ where: { id: { in: createdRoleIds }, users: { none: {} } } });
  await disconnectDatabase();
});

test("central route policy allows public pages and redirects unauthenticated customer requests safely", async () => {
  const home = await fetch(baseUrl);
  assert.equal(home.status, 200);
  assert.equal(home.headers.get("cache-control"), null);
  const service = await fetch(`${baseUrl}/services/csc/synthetic/`);
  assert.equal(service.status, 200);
  const protectedPage = await fetch(`${baseUrl}/account/security/`, { redirect: "manual" });
  assert.equal(protectedPage.status, 303);
  assert.equal(new URL(protectedPage.headers.get("location")!, baseUrl).pathname, "/login/");
  assert.equal(new URL(protectedPage.headers.get("location")!, baseUrl).searchParams.get("returnTo"), "/account/security/");
  const unknown = await fetch(`${baseUrl}/unclassified/private/`);
  assert.equal(unknown.status, 404);
});

test("customer login, account settings, and logout rotate and revoke server-side sessions", async () => {
  const loginPage = await fetch(`${baseUrl}/login/`);
  assert.equal(loginPage.status, 200);
  const loginHtml = await loginPage.text();
  const preAuthCookies = parseCookies(loginPage.headers.get("set-cookie"));
  const csrfToken = csrfFrom(loginHtml);
  const customer = await db.user.findUniqueOrThrow({ where: { id: customerId }, select: { customerId: true } });
  const login = await fetch(`${baseUrl}/login/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: cookie("UserStorePreAuth", preAuthCookies.UserStorePreAuth ?? ""), "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ identifier: customer.customerId!, password: localPassword, csrfToken }) });
  assert.equal(login.status, 303); assert.equal(login.headers.get("location"), "/account/");
  const loginCookies = parseCookies(login.headers.get("set-cookie"));
  const sessionToken = loginCookies.UserStoreSession;
  const sessionCsrf = loginCookies.UserStoreSessionCsrf;
  assert.ok(sessionToken); assert.ok(sessionCsrf);
  const accountPage = await fetch(`${baseUrl}/account/`, { headers: { cookie: customerCookies(sessionToken, sessionCsrf) } });
  assert.equal(accountPage.status, 200); assert.match(await accountPage.text(), /My account/);
  const logout = await fetch(`${baseUrl}/logout/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: customerCookies(sessionToken, sessionCsrf), "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: sessionCsrf }) });
  assert.equal(logout.status, 303); assert.equal(logout.headers.get("location"), "/");
  const stored = await db.session.findUniqueOrThrow({ where: { tokenHash: hashOpaqueToken(sessionToken) } }); assert.ok(stored.revokedAt);
});

test("customer session shows minimized device data and enforces owner-scoped session revocation", async () => {
  const otherSession = await sessions.rotateForUser(customerId, undefined, { userAgent: "Mozilla/5.0 (Windows NT 10.0) Firefox/120.0", ipAddress: "198.51.100.77" });
  const outsiderSession = await sessions.rotateForUser(otherCustomerId, undefined, { userAgent: "secret-agent", ipAddress: "203.0.113.99" });
  const cookies = customerCookies(customerSession.sessionToken, customerSession.csrfToken);
  const page = await fetch(`${baseUrl}/account/security/`, { headers: { cookie: cookies } });
  assert.equal(page.status, 200);
  const body = await page.text();
  assert.match(body, /Customer ID/); assert.match(body, /Email verification/); assert.match(body, /Active sessions/);
  assert.match(body, /Chrome on Linux/); assert.doesNotMatch(body, /192\.0\.2\.41|198\.51\.100\.77|secret-agent/);
  assert.doesNotMatch(body, new RegExp(customerSession.sessionToken));
  assert.doesNotMatch(body, new RegExp(hashOpaqueToken(customerSession.sessionToken)));
  const outsider = await fetch(`${baseUrl}/account/sessions/${outsiderSession.sessionId}/revoke/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: cookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: customerSession.csrfToken }) });
  assert.equal(outsider.status, 404);
  assert.equal((await db.session.findUniqueOrThrow({ where: { id: outsiderSession.sessionId } })).revokedAt, null);
  const revoke = await fetch(`${baseUrl}/account/sessions/${otherSession.sessionId}/revoke/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: cookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: customerSession.csrfToken }) });
  assert.equal(revoke.status, 303);
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: otherSession.sessionId } })).revokedAt);
});

test("customer sign-out of other sessions preserves this session and individual current-session revocation clears cookies", async () => {
  const sessionA = await sessions.rotateForUser(customerId);
  const sessionB = await sessions.rotateForUser(customerId);
  const cookies = customerCookies(sessionA.sessionToken, sessionA.csrfToken);
  const response = await fetch(`${baseUrl}/account/sessions/revoke-others/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: cookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: sessionA.csrfToken }) });
  assert.equal(response.status, 303);
  assert.equal((await db.session.findUniqueOrThrow({ where: { id: sessionA.sessionId } })).revokedAt, null);
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: sessionB.sessionId } })).revokedAt);
  const current = await fetch(`${baseUrl}/account/sessions/${sessionA.sessionId}/revoke/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: cookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: sessionA.csrfToken }) });
  assert.equal(current.status, 303);
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: sessionA.sessionId } })).revokedAt);
  assert.match(current.headers.get("set-cookie") ?? "", /UserStoreSession/);
});

test("customer cookie cannot authenticate administrator routes; administrator and super-admin boundaries are distinct", async () => {
  const customerResponse = await fetch(`${baseUrl}/admin/protected/`, { headers: { cookie: cookie("UserStoreSession", customerSession.sessionToken) } });
  assert.equal(customerResponse.status, 401);
  const admin = await fetch(`${baseUrl}/admin/protected/`, { headers: { cookie: cookie("UserStoreAdminSession", adminSession.sessionToken) } });
  assert.equal(admin.status, 200);
  const denied = await fetch(`${baseUrl}/admin/security/roles/`, { headers: { cookie: cookie("UserStoreAdminSession", adminSession.sessionToken) } });
  assert.equal(denied.status, 403);
  const superAdmin = await fetch(`${baseUrl}/admin/security/roles/`, { headers: { cookie: cookie("UserStoreAdminSession", superSession.sessionToken) } });
  assert.equal(superAdmin.status, 200);
});

test("administrator session management requires recent MFA and displays no IP or token material", async () => {
  const cookies = adminCookies(adminSession.sessionToken, adminSession.csrfToken);
  const page = await fetch(`${baseUrl}/admin/sessions/`, { headers: { cookie: cookies } });
  assert.equal(page.status, 200); assert.match(page.headers.get("cache-control") ?? "", /no-store/);
  const html = await page.text(); assert.match(html, /Safari on macOS/); assert.doesNotMatch(html, /192\.0\.2\.42|UserStoreAdminSession=[A-Za-z0-9_-]{40}/);
  await db.session.update({ where: { id: adminSession.sessionId }, data: { lastMfaAt: new Date(Date.now() - 6 * 60_000) } });
  const staleMfa = await fetch(`${baseUrl}/admin/sessions/`, { headers: { cookie: cookies } });
  assert.equal(staleMfa.status, 403);
});

test("administrator password login requires MFA before dashboard access", async () => {
  const loginPage = await fetch(`${baseUrl}/admin/login/`);
  const loginCookies = parseCookies(loginPage.headers.get("set-cookie"));
  const loginCsrf = csrfFrom(await loginPage.text());
  const passwordResponse = await fetch(`${baseUrl}/admin/login/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: cookie("UserStoreAdminPreAuth", loginCookies.UserStoreAdminPreAuth ?? ""), "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ email: adminEmail, password: localPassword, csrfToken: loginCsrf }) });
  assert.equal(passwordResponse.status, 303); assert.equal(passwordResponse.headers.get("location"), "/admin/mfa/verify/");
  const passwordCookies = parseCookies(passwordResponse.headers.get("set-cookie"));
  const challenge = passwordCookies.UserStoreAdminChallenge; assert.ok(challenge);
  const mfaPage = await fetch(`${baseUrl}/admin/mfa/verify/`, { headers: { cookie: `${cookie("UserStoreAdminChallenge", challenge)}; ${cookie("UserStoreAdminPreAuth", loginCookies.UserStoreAdminPreAuth ?? "")}` } });
  assert.equal(mfaPage.status, 200);
  const mfaHtml = await mfaPage.text();
  const mfaCookies = parseCookies(mfaPage.headers.get("set-cookie"));
  const otp = createTotp(adminTotpSecret, adminEmail).generate();
  const verified = await fetch(`${baseUrl}/admin/mfa/verify/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: `${cookie("UserStoreAdminChallenge", challenge)}; ${cookie("UserStoreAdminPreAuth", mfaCookies.UserStoreAdminPreAuth ?? loginCookies.UserStoreAdminPreAuth ?? "")}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: otp, csrfToken: csrfFrom(mfaHtml) }) });
  assert.equal(verified.status, 303); assert.equal(verified.headers.get("location"), "/admin/");
  const sessionCookies = parseCookies(verified.headers.get("set-cookie"));
  assert.ok(sessionCookies.UserStoreAdminSession);
  const dashboard = await fetch(`${baseUrl}/admin/`, { headers: { cookie: adminCookies(sessionCookies.UserStoreAdminSession, sessionCookies.UserStoreAdminSessionCsrf) } });
  assert.equal(dashboard.status, 200); assert.match(await dashboard.text(), /verified multi-factor authentication/);
});

test("session rotation changes opaque and CSRF tokens; revocation and expiry fail closed", async () => {
  const issued = await sessions.rotateForUser(customerId);
  const oldHash = hashOpaqueToken(issued.sessionToken);
  const rotated = await sessions.rotateCurrentSession(issued.sessionId, issued.sessionToken, customerId, "CUSTOMER");
  assert.notEqual(hashOpaqueToken(rotated.sessionToken), oldHash);
  assert.notEqual(rotated.csrfToken, issued.csrfToken);
  const row = await db.session.findUniqueOrThrow({ where: { id: issued.sessionId } });
  assert.equal(row.tokenHash, hashOpaqueToken(rotated.sessionToken)); assert.ok(row.recentAuthAt); assert.notEqual(row.tokenHash, rotated.sessionToken);
  assert.equal(await sessions.resolve(issued.sessionToken), undefined);
  await sessions.revoke(rotated.sessionToken);
  assert.equal(await sessions.resolve(rotated.sessionToken), undefined);
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: issued.sessionId } })).revokedAt);
  const expired = await sessions.rotateForUser(customerId);
  await db.session.update({ where: { id: expired.sessionId }, data: { expiresAt: new Date(Date.now() - 1000), idleExpiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await sessions.resolve(expired.sessionToken), undefined);
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: expired.sessionId } })).revokedAt);
});

test("customer and administrator absolute and idle lifetimes are bounded", async () => {
  const customer = await sessions.rotateForUser(customerId);
  const customerRow = await db.session.findUniqueOrThrow({ where: { id: customer.sessionId } });
  assert.ok(customerRow.absoluteExpiresAt!.getTime() - Date.now() <= SESSION_TTL_MS);
  assert.ok(customerRow.idleExpiresAt!.getTime() - Date.now() <= CUSTOMER_IDLE_TTL_MS);
  const admin = await sessions.rotateForUser(adminId, undefined, {}, { authContext: "ADMIN", assuranceLevel: 2, lastMfaAt: new Date() });
  const adminRow = await db.session.findUniqueOrThrow({ where: { id: admin.sessionId } });
  assert.ok(adminRow.absoluteExpiresAt!.getTime() - Date.now() <= ADMIN_ABSOLUTE_TTL_MS);
  assert.ok(adminRow.idleExpiresAt!.getTime() - Date.now() <= ADMIN_IDLE_TTL_MS);
  await db.session.update({ where: { id: customer.sessionId }, data: { idleExpiresAt: new Date(Date.now() - 1), expiresAt: new Date(Date.now() - 1) } });
  assert.equal(await sessions.resolve(customer.sessionToken), undefined);
});

test("disabled accounts and customer-to-administrator role changes invalidate old sessions", async () => {
  const disabledSession = await sessions.rotateForUser(otherCustomerId);
  await db.user.update({ where: { id: otherCustomerId }, data: { isActive: false } });
  assert.equal(await sessions.resolve(disabledSession.sessionToken), undefined);
  await db.user.update({ where: { id: otherCustomerId }, data: { isActive: true } });
  const roleChangeSession = await sessions.rotateForUser(otherCustomerId);
  await db.userRole.deleteMany({ where: { userId: otherCustomerId } });
  await db.userRole.create({ data: { userId: otherCustomerId, roleId: adminRoleId } });
  assert.equal(await sessions.resolve(roleChangeSession.sessionToken), undefined);
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: roleChangeSession.sessionId } })).revokedAt);
  await db.userRole.deleteMany({ where: { userId: otherCustomerId } });
  await db.userRole.create({ data: { userId: otherCustomerId, roleId: customerRoleId } });
});

test("local password reauthentication rotates CSRF and password changes revoke every customer session", async () => {
  const one = await sessions.rotateForUser(customerId);
  const second = await sessions.rotateForUser(customerId);
  const reauthenticated = await accountSecurity.reauthenticateWithPassword(customerId, one.sessionId, one.sessionToken, localPassword, sessions);
  assert.notEqual(reauthenticated.sessionToken, one.sessionToken); assert.notEqual(reauthenticated.csrfToken, one.csrfToken);
  const recent = await db.session.findUniqueOrThrow({ where: { id: one.sessionId } }); assert.ok(recent.recentAuthAt);
  await accountSecurity.establishOrChangePassword(customerId, one.sessionId, nextPassword);
  assert.equal(await db.session.count({ where: { userId: customerId, authContext: "CUSTOMER", revokedAt: null } }), 0);
  const user = await db.user.findUniqueOrThrow({ where: { id: customerId }, select: { passwordHash: true } });
  assert.ok(user.passwordHash); assert.equal(await verifyPassword(user.passwordHash, nextPassword), true);
  assert.ok((await db.session.findUniqueOrThrow({ where: { id: second.sessionId } })).revokedAt);
});

test("Google reauthentication rotates the session and CSRF token, then permits password establishment with the new session", async () => {
  const oldClientId = process.env.GOOGLE_CLIENT_ID; const oldSecret = process.env.GOOGLE_CLIENT_SECRET; const oldRedirect = process.env.GOOGLE_REDIRECT_URI;
  process.env.GOOGLE_CLIENT_ID = "synthetic-client-id"; process.env.GOOGLE_CLIENT_SECRET = "synthetic-client-secret"; process.env.GOOGLE_REDIRECT_URI = `${baseUrl}/auth/google/callback`;
  const subject = `stage15e-google-${suffix}`;
  let assertionSubject = subject;
  const oidc: GoogleOidcAdapter = {
    createAuthorizationUrl: async ({ state }) => `https://accounts.google.com/o/oauth2/v2/auth?state=${state}`,
    verifyCallback: async () => ({ subject: assertionSubject, email: `stage15e-${suffix}-google@example.invalid`, emailVerified: true, name: "Synthetic Google Customer" }),
  };
  try {
    googleAuthenticationService = new GoogleAuthenticationService({ db, oidc, sessions });
    const session = await sessions.rotateForUser(googleCustomerId);
    const begin = await fetch(`${baseUrl}/auth/google/reauth`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: customerCookies(session.sessionToken, session.csrfToken), "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: session.csrfToken }) });
    assert.equal(begin.status, 303);
    const state = parseCookies(begin.headers.get("set-cookie")).UserStoreGoogleState; assert.ok(state);
    const callback = await fetch(`${baseUrl}/auth/google/callback?code=synthetic-code&state=${encodeURIComponent(state)}`, { redirect: "manual", headers: { cookie: `${customerCookies(session.sessionToken, session.csrfToken)}; ${cookie("UserStoreGoogleState", state)}` } });
    assert.equal(callback.status, 303); assert.equal(callback.headers.get("location"), "/account/security/?reauth=complete");
    const rotatedCookies = parseCookies(callback.headers.get("set-cookie"));
    const newToken = rotatedCookies.UserStoreSession; const newCsrf = rotatedCookies.UserStoreSessionCsrf;
    assert.ok(newToken && newCsrf); assert.notEqual(newToken, session.sessionToken); assert.notEqual(newCsrf, session.csrfToken);
    const previous = await db.session.findUniqueOrThrow({ where: { id: session.sessionId } }); assert.ok(previous.revokedAt);
    assert.equal(await sessions.resolve(session.sessionToken), undefined, "pre-reauthentication session is unusable");
    const issued = await db.session.findUniqueOrThrow({ where: { tokenHash: hashOpaqueToken(newToken) } });
    assert.equal(issued.userId, googleCustomerId); assert.ok(issued.recentAuthAt && issued.recentAuthAt.getTime() >= Date.now() - 5 * 60_000);
    assert.equal(issued.csrfTokenHash, hashOpaqueToken(newCsrf));
    const newCookies = customerCookies(newToken, newCsrf);
    const protectedPage = await fetch(`${baseUrl}/account/security/`, { headers: { cookie: newCookies } });
    assert.equal(protectedPage.status, 200); assert.match(await protectedPage.text(), /Identity verified/);
    const oldCsrf = await fetch(`${baseUrl}/account/security/password/`, { method: "POST", headers: { origin: baseUrl, cookie: newCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: session.csrfToken, newPassword: `Stage 15E Google-only Password ${suffix}!`, confirmPassword: `Stage 15E Google-only Password ${suffix}!` }) });
    assert.equal(oldCsrf.status, 403, "old CSRF value is not rebound to the rotated session");
    const newPassword = `Stage 15E Google-only Password ${suffix}!`;
    const changed = await fetch(`${baseUrl}/account/security/password/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: newCookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: newCsrf, newPassword, confirmPassword: newPassword }) });
    assert.equal(changed.status, 303); assert.equal(changed.headers.get("location"), "/login/?password=changed");
    assert.ok((await db.session.findUniqueOrThrow({ where: { id: issued.id } })).revokedAt);
    const savedUser = await db.user.findUniqueOrThrow({ where: { id: googleCustomerId }, select: { passwordHash: true } });
    assert.ok(savedUser.passwordHash); assert.equal(await verifyPassword(savedUser.passwordHash, newPassword), true);

    // A different Google subject cannot reauthenticate the linked account.
    const postChangeSession = await sessions.rotateForUser(googleCustomerId);
    assertionSubject = `wrong-google-subject-${suffix}`;
    await db.externalIdentity.create({ data: { userId: otherCustomerId, provider: "google", subject: assertionSubject, profileCompleted: true } });
    const wrongStart = await fetch(`${baseUrl}/auth/google/reauth`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: customerCookies(postChangeSession.sessionToken, postChangeSession.csrfToken), "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: postChangeSession.csrfToken }) });
    const wrongState = parseCookies(wrongStart.headers.get("set-cookie")).UserStoreGoogleState; assert.ok(wrongState);
    const wrongCallback = await fetch(`${baseUrl}/auth/google/callback?code=synthetic-code&state=${encodeURIComponent(wrongState)}`, { redirect: "manual", headers: { cookie: `${customerCookies(postChangeSession.sessionToken, postChangeSession.csrfToken)}; ${cookie("UserStoreGoogleState", wrongState)}` } });
    assert.equal(wrongCallback.status, 303); assert.equal(wrongCallback.headers.get("location"), "/login/?google=failed");
    assert.ok(await sessions.resolve(postChangeSession.sessionToken), "incorrect identity does not revoke or replace the current session");
    const oldSessionPage = await fetch(`${baseUrl}/account/security/`, { redirect: "manual", headers: { cookie: customerCookies(session.sessionToken, session.csrfToken) } });
    assert.equal(oldSessionPage.status, 303, "pre-reauthentication session cannot reopen protected settings");
    await db.session.update({ where: { id: postChangeSession.sessionId }, data: { recentAuthAt: new Date(Date.now() - 6 * 60_000) } });
    const expiredAssurance = await fetch(`${baseUrl}/account/security/password/`, { method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: customerCookies(postChangeSession.sessionToken, postChangeSession.csrfToken), "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: postChangeSession.csrfToken, newPassword: `Stage 15E Expired Assurance ${suffix}!`, confirmPassword: `Stage 15E Expired Assurance ${suffix}!` }) });
    assert.equal(expiredAssurance.status, 303); assert.match(expiredAssurance.headers.get("location") ?? "", /reauth=required/);
  } finally {
    googleAuthenticationService = undefined;
    if (oldClientId === undefined) delete process.env.GOOGLE_CLIENT_ID; else process.env.GOOGLE_CLIENT_ID = oldClientId;
    if (oldSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET; else process.env.GOOGLE_CLIENT_SECRET = oldSecret;
    if (oldRedirect === undefined) delete process.env.GOOGLE_REDIRECT_URI; else process.env.GOOGLE_REDIRECT_URI = oldRedirect;
  }
  const user = await db.user.findUniqueOrThrow({ where: { id: googleCustomerId }, select: { passwordHash: true, externalIdentities: { select: { provider: true } } } });
  assert.ok(user.passwordHash); assert.ok(user.externalIdentities.some(({ provider }) => provider === "google"));
});

test("password establishment rejects sessions without fresh authentication assurance", async () => {
  const session = await sessions.rotateForUser(maintenanceCustomerId);
  await db.session.update({ where: { id: session.sessionId }, data: { recentAuthAt: new Date(Date.now() - 6 * 60_000) } });
  await assert.rejects(accountSecurity.establishOrChangePassword(maintenanceCustomerId, session.sessionId, `Stage 15E Unauthorized Password ${suffix}!`), /Recent authentication is required/);
  const user = await db.user.findUniqueOrThrow({ where: { id: maintenanceCustomerId }, select: { passwordHash: true } });
  assert.equal(user.passwordHash, null);
  await db.session.update({ where: { id: session.sessionId }, data: { revokedAt: new Date() } });
  await assert.rejects(accountSecurity.establishOrChangePassword(maintenanceCustomerId, session.sessionId, `Stage 15E Revoked Password ${suffix}!`), /Recent authentication is required/);
});

test("missing or invalid CSRF tokens and cross-origin requests cannot change customer security settings", async () => {
  const session = await sessions.rotateForUser(customerId);
  const cookies = customerCookies(session.sessionToken, session.csrfToken);
  const missing = await fetch(`${baseUrl}/account/sessions/revoke-others/`, { method: "POST", headers: { origin: baseUrl, cookie: cookies, "content-type": "application/x-www-form-urlencoded" }, body: "" });
  assert.equal(missing.status, 403);
  const crossOrigin = await fetch(`${baseUrl}/account/sessions/revoke-others/`, { method: "POST", headers: { origin: "https://attacker.example", cookie: cookies, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: session.csrfToken }) });
  assert.equal(crossOrigin.status, 403);
});

test("session maintenance is bounded, concurrent-safe, scoped, and retains recent revocations and audit history", async () => {
  const now = new Date();
  const oldRevoked = await sessions.rotateForUser(maintenanceCustomerId);
  const recentRevoked = await sessions.rotateForUser(maintenanceCustomerId);
  const unrelated = await sessions.rotateForUser(otherCustomerId);
  await db.session.update({ where: { id: oldRevoked.sessionId }, data: { revokedAt: new Date(now.getTime() - REVOKED_SESSION_RETENTION_MS - 1), expiresAt: new Date(now.getTime() + 60_000) } });
  await db.session.update({ where: { id: recentRevoked.sessionId }, data: { revokedAt: new Date(now.getTime() - REVOKED_SESSION_RETENTION_MS + 1), expiresAt: new Date(now.getTime() + 60_000) } });
  await db.session.update({ where: { id: unrelated.sessionId }, data: { revokedAt: new Date(now.getTime() - REVOKED_SESSION_RETENTION_MS - 1), expiresAt: new Date(now.getTime() + 60_000) } });
  const oldReset = await db.passwordResetToken.create({ data: { userId: maintenanceCustomerId, tokenHash: hashOpaqueToken(createOpaqueToken()), expiresAt: new Date(now.getTime() - 1) }, select: { id: true } });
  const activeReset = await db.passwordResetToken.create({ data: { userId: maintenanceCustomerId, tokenHash: hashOpaqueToken(createOpaqueToken()), expiresAt: new Date(now.getTime() + 60_000) }, select: { id: true } });
  const oldEmail = await db.emailVerificationToken.create({ data: { userId: maintenanceCustomerId, tokenHash: hashOpaqueToken(createOpaqueToken()), expiresAt: new Date(now.getTime() - 1) }, select: { id: true } });
  const oldConfirmation = await db.registrationConfirmation.create({ data: { userId: maintenanceCustomerId, tokenHash: hashOpaqueToken(createOpaqueToken()), expiresAt: new Date(now.getTime() - 1) }, select: { id: true } });
  const oldOAuth = await db.oAuthAuthorizationTransaction.create({ data: { provider: "google", stateHash: hashOpaqueToken(createOpaqueToken()), nonce: createOpaqueToken(), codeVerifier: createOpaqueToken(), purpose: "link", linkUserId: maintenanceCustomerId, expiresAt: new Date(now.getTime() - 1) }, select: { id: true } });
  const oldChallenge = await db.adminAuthChallenge.create({ data: { userId: adminId, tokenHash: hashOpaqueToken(createOpaqueToken()), expiresAt: new Date(now.getTime() - 1) }, select: { id: true } });
  const bucketHash = hmac("account", `cleanup-${suffix}`); trackedBucketHashes.add(bucketHash);
  await db.loginAttemptBucket.create({ data: { keyHash: bucketHash, failures: 0, windowStartedAt: new Date(now.getTime() - 31 * 24 * 60 * 60_000), updatedAt: new Date(now.getTime() - 31 * 24 * 60 * 60_000) } });
  const auditBefore = await db.auditLog.count({ where: { userId: maintenanceCustomerId } });
  const run = () => runAuthenticationMaintenance(db, { now, batchSize: 1, maxBatches: 1, scopeUserIds: [maintenanceCustomerId, adminId], rateLimitKeyHashes: [bucketHash] });
  const [left, right] = await Promise.all([run(), run()]);
  assert.ok(left.sessions + right.sessions <= 2, "each bounded run removes no more than one session batch");
  assert.equal(await db.session.findUnique({ where: { id: oldRevoked.sessionId } }), null);
  assert.ok(await db.session.findUnique({ where: { id: recentRevoked.sessionId } }));
  assert.ok(await db.session.findUnique({ where: { id: unrelated.sessionId } }), "scope leaves other users' records untouched");
  assert.equal(await db.passwordResetToken.findUnique({ where: { id: oldReset.id } }), null);
  assert.ok(await db.passwordResetToken.findUnique({ where: { id: activeReset.id } }));
  assert.equal(await db.emailVerificationToken.findUnique({ where: { id: oldEmail.id } }), null);
  assert.equal(await db.registrationConfirmation.findUnique({ where: { id: oldConfirmation.id } }), null);
  assert.equal(await db.oAuthAuthorizationTransaction.findUnique({ where: { id: oldOAuth.id } }), null);
  assert.equal(await db.adminAuthChallenge.findUnique({ where: { id: oldChallenge.id } }), null);
  assert.equal(await db.loginAttemptBucket.findUnique({ where: { keyHash: bucketHash } }), null);
  assert.equal(await db.auditLog.count({ where: { userId: maintenanceCustomerId } }), auditBefore, "cleanup preserves append-only audit history");
  await runAuthenticationMaintenance(db, { now, scopeUserIds: [maintenanceCustomerId, adminId], rateLimitKeyHashes: [bucketHash] });
});

test("resource ownership helpers scope each future customer resource to its owner", async () => {
  const service = await db.service.findFirst({ select: { id: true } });
  assert.ok(service, "seeded service catalogue is required for synthetic application ownership checks");
  const application = await db.serviceApplication.create({ data: { serviceId: service.id, userId: customerId, applicationNumber: `STAGE15E-${suffix}`, applicantName: "Synthetic owner", mobileNumber: "+919999990001", email: `owner-${suffix}@example.invalid`, notes: "synthetic ownership fixture" }, select: { id: true } });
  const document = await db.applicationDocument.create({ data: { applicationId: application.id, documentType: "synthetic", originalFilename: "synthetic.txt", encryptedStoragePath: "test-only/synthetic", mimeType: "text/plain", fileSize: 1 }, select: { id: true } });
  const order = await db.productOrder.create({ data: { userId: customerId, customerName: "Synthetic owner", customerPhone: "+919999990001", totalAmountPaise: 100 }, select: { id: true } });
  const notification = await db.notification.create({ data: { userId: customerId, title: "Synthetic", message: "Synthetic test record", notificationType: "test" }, select: { id: true } });
  const ticket = await db.supportTicket.create({ data: { userId: customerId, subject: "Synthetic", category: "test" }, select: { id: true } });
  for (const [kind, id] of [["application", application.id], ["document", document.id], ["order", order.id], ["notification", notification.id], ["supportTicket", ticket.id]] as const) {
    assert.equal(await customerOwnsResource(db, kind, customerId, id), true, `${kind} owner can access`);
    assert.equal(await customerOwnsResource(db, kind, otherCustomerId, id), false, `${kind} other account is isolated`);
  }
  assert.equal(await customerOwnsResource(db, "application", customerId, Number.NaN), false);
});

test("authenticated responses are no-store; static/public pages retain public availability on session DB failure", async () => {
  const page = await fetch(`${baseUrl}/account/security/`, { headers: { cookie: customerCookies(customerSession.sessionToken, customerSession.csrfToken) } });
  assert.match(page.headers.get("cache-control") ?? "", /no-store/);
  const broken = { resolve: async () => { throw new Error("synthetic database outage"); } } as unknown as SessionService;
  const outageApp = express(); outageApp.use(loadSession(broken), enforceRouteAccess);
  outageApp.get("/", (_req, res) => res.send("public outage fallback"));
  outageApp.get("/account/security/", (_req, res) => res.send("must not be reached"));
  const outageServer = createServer(outageApp); await new Promise<void>((resolve) => outageServer.listen(0, "127.0.0.1", resolve));
  const address = outageServer.address(); assert.ok(address && typeof address !== "string"); const url = `http://127.0.0.1:${address.port}`;
  try {
    assert.equal((await fetch(url)).status, 200);
    assert.equal((await fetch(`${url}/account/security/`)).status, 503);
  } finally { await new Promise<void>((resolve) => outageServer.close(() => resolve())); }
});

test("customer session constants document distinct bounded lifetimes", () => {
  assert.equal(CUSTOMER_IDLE_TTL_MS, 30 * 60_000);
  assert.equal(SESSION_TTL_MS, 12 * 60 * 60_000);
  assert.equal(ADMIN_IDLE_TTL_MS, 15 * 60_000);
  assert.equal(ADMIN_ABSOLUTE_TTL_MS, 8 * 60 * 60_000);
});
