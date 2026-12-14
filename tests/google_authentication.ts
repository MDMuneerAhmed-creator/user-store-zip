import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer, Server } from "node:http";
import path from "node:path";
import express from "express";
import { PrismaClient } from "@prisma/client";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { siteConfig } from "../src/data/store.js";
import { GoogleAuthenticationService } from "../src/auth/googleAuthenticationService.js";
import { GoogleOidcAdapter, GoogleVerifiedClaims, GOOGLE_CALLBACK_PATH } from "../src/auth/googleOidc.js";
import { createGoogleAuthenticationRouter } from "../src/auth/googleAuthenticationRoutes.js";
import { createCustomerAuthenticationRouter } from "../src/auth/customerAuthenticationRoutes.js";
import { AuthenticationService } from "../src/auth/authenticationService.js";
import { LoginRateLimiter } from "../src/auth/loginRateLimiter.js";
import { SessionService } from "../src/auth/sessionService.js";
import { loadSession } from "../src/auth/sessionMiddleware.js";
import { hashOpaqueToken } from "../src/auth/tokens.js";
import { generateCustomerId } from "../src/auth/customerRegistration.js";
import { hashPassword } from "../src/auth/passwordService.js";

const db = prisma as PrismaClient;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const termsVersion = "terms-test-v1";
const privacyVersion = "privacy-test-v1";
const emailFor = (label: string) => `stage15-google-${label}-${suffix}@example.invalid`;
const trackedEmails: string[] = [];
const trackedStates: string[] = [];
const trackedUsers = new Set<number>();
const createdRoles = new Set<number>();
let server: Server | undefined;
let baseUrl = "";
let nowMs = Date.now();
let fakeOidc: FakeGoogleOidc;
let sessions: SessionService;
let service: GoogleAuthenticationService;
let passwordAuthentication: AuthenticationService;

class FakeGoogleOidc implements GoogleOidcAdapter {
  readonly results = new Map<string, GoogleVerifiedClaims | Error>();
  async createAuthorizationUrl(input: { redirectUri: string; state: string; nonce: string; codeChallenge: string }): Promise<string> {
    assert.match(input.codeChallenge, /^[A-Za-z0-9_-]{43}$/);
    assert.ok(input.nonce.length >= 32);
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", "synthetic-client-id");
    url.searchParams.set("redirect_uri", input.redirectUri);
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", input.state);
    url.searchParams.set("nonce", input.nonce);
    url.searchParams.set("code_challenge", input.codeChallenge);
    url.searchParams.set("code_challenge_method", "S256");
    return url.href;
  }
  async verifyCallback(input: { callbackUrl: URL; redirectUri: string; state: string; nonce: string; codeVerifier: string }): Promise<GoogleVerifiedClaims> {
    assert.equal(input.callbackUrl.origin, baseUrl);
    assert.equal(input.callbackUrl.pathname, GOOGLE_CALLBACK_PATH);
    assert.equal(input.callbackUrl.searchParams.get("state"), input.state);
    assert.match(input.codeVerifier, /^[A-Za-z0-9_-]{43}$/);
    assert.ok(input.nonce.length >= 32);
    const code = input.callbackUrl.searchParams.get("code") ?? "";
    const result = this.results.get(code);
    if (!result) throw new Error("Synthetic code not mapped.");
    if (result instanceof Error) throw result;
    return result;
  }
}
function cookiesFrom(response: Response): string {
  return (response.headers.get("set-cookie") || "").split(/, (?=[^;,]+=)/).map((item) => item.split(";")[0]).join("; ");
}
function cookieValue(header: string, name: string): string {
  return header.split("; ").find((item) => item.startsWith(`${name}=`))?.slice(name.length + 1) ?? "";
}
function cookiePair(setCookie: string, name: string): string {
  return setCookie.split(/, (?=[^;,]+=)/).map((item) => item.split(";")[0]).find((item) => item.startsWith(`${name}=`)) ?? "";
}
function trackEmail(email: string): void { trackedEmails.push(email); }
function claims(label: string, email = emailFor(label), values: Partial<GoogleVerifiedClaims> = {}): GoogleVerifiedClaims {
  trackEmail(email);
  return { subject: `google-sub-${label}-${suffix}`, email, emailVerified: true, name: `Synthetic ${label}`, ...values };
}
async function createUser(email: string, roleName = "CUSTOMER", password = `Synthetic Password 2026 ${suffix}!`): Promise<{ id: number; passwordHash: string }> {
  trackEmail(email);
  let role = await db.role.findUnique({ where: { name: roleName }, select: { id: true } });
  if (!role) { role = await db.role.create({ data: { name: roleName, description: "Synthetic Google OIDC test role" }, select: { id: true } }); createdRoles.add(role.id); }
  const passwordHash = await hashPassword(password);
  const user = await db.user.create({ data: {
    email, passwordHash, fullName: "Synthetic OAuth User", customerId: generateCustomerId(), isActive: true, isEmailVerified: true,
    roles: { create: { roleId: role.id } },
  }, select: { id: true } });
  trackedUsers.add(user.id);
  return { id: user.id, passwordHash };
}
function createService(): GoogleAuthenticationService {
  return new GoogleAuthenticationService({ db, oidc: fakeOidc, sessions, now: () => new Date(nowMs), logSink: () => {}, termsVersion, privacyVersion, legalDocumentsApproved: true });
}
async function startGoogle(code: string, result: GoogleVerifiedClaims | Error, sessionCookies = ""): Promise<{ response: Response; state: string; stateCookie: string; sessionCookies: string }> {
  fakeOidc.results.set(code, result);
  const startResponse = await fetch(`${baseUrl}/auth/google`, { redirect: "manual", headers: sessionCookies ? { cookie: sessionCookies } : {} });
  assert.equal(startResponse.status, 302);
  const location = new URL(startResponse.headers.get("location")!);
  const state = location.searchParams.get("state")!;
  trackedStates.push(state);
  const setCookie = startResponse.headers.get("set-cookie") || "";
  const stateCookie = cookiePair(setCookie, "UserStoreGoogleState");
  assert.ok(stateCookie, "authorization start sets the browser-bound state cookie");
  const callback = new URL(`${baseUrl}${GOOGLE_CALLBACK_PATH}`);
  callback.searchParams.set("code", code);
  callback.searchParams.set("state", state);
  const cookies = [sessionCookies, stateCookie].filter(Boolean).join("; ");
  const response = await fetch(callback, { redirect: "manual", headers: { cookie: cookies } });
  return { response, state, stateCookie, sessionCookies: cookiesFrom(response) };
}
function sessionCookieString(sessionToken: string, csrfToken: string): string {
  return `UserStoreSession=${sessionToken}; UserStoreSessionCsrf=${csrfToken}`;
}

before(async () => {
  process.env.NODE_ENV = "test";
  process.env.APP_URL = "http://127.0.0.1";
  process.env.GOOGLE_CLIENT_ID = "synthetic-client-id";
  process.env.GOOGLE_CLIENT_SECRET = "synthetic-client-secret-not-real";
  process.env.PREAUTH_CSRF_HMAC_KEY = "google-oidc-test-preauth-csrf-key-at-least-32-bytes";
  process.env.CUSTOMER_TERMS_VERSION = termsVersion;
  process.env.CUSTOMER_PRIVACY_VERSION = privacyVersion;
  process.env.REGISTRATION_LEGAL_DOCUMENTS_APPROVED = "true";
  const rows = await db.$queryRaw<Array<{ db: string }>>`SELECT current_database() AS db`;
  assert.equal(rows[0]?.db, "user_store_test_db", "Google OIDC tests mutate only user_store_test_db");
  sessions = new SessionService(db, () => {});
  const limiter = new LoginRateLimiter(db, { hmacKey: "google-oidc-test-rate-limit-key-at-least-32-bytes" });
  passwordAuthentication = new AuthenticationService(db, { rateLimiter: limiter, sessionService: sessions, logSink: () => {} });
  fakeOidc = new FakeGoogleOidc();
  service = createService();
  const app = express();
  app.set("view engine", "ejs");
  app.set("views", path.resolve("views"));
  app.locals.site = siteConfig;
  app.locals.contact = {};
  app.locals.whatsappInquiryUrl = () => "https://wa.me/10000000000";
  app.use(express.urlencoded({ extended: false }));
  app.use(loadSession(sessions));
  app.use(createCustomerAuthenticationRouter({ db, sessionService: sessions, getAuthenticationService: () => passwordAuthentication, getPasswordResetService: () => undefined, getRegistrationService: () => undefined }));
  app.use(createGoogleAuthenticationRouter({ db, sessionService: sessions, getGoogleAuthenticationService: () => service }));
  server = createServer(app);
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`;
  process.env.APP_URL = baseUrl;
  process.env.GOOGLE_REDIRECT_URI = `${baseUrl}${GOOGLE_CALLBACK_PATH}`;
  service = createService();
});

after(async () => {
  if (server) await new Promise<void>((resolve) => server!.close(() => resolve()));
  if (trackedEmails.length) await db.user.deleteMany({ where: { email: { in: [...new Set(trackedEmails)] } } });
  if (trackedUsers.size) await db.user.deleteMany({ where: { id: { in: [...trackedUsers] } } });
  if (trackedStates.length) await db.oAuthAuthorizationTransaction.deleteMany({ where: { stateHash: { in: trackedStates.map((state) => createHashHex(state)) } } });
  if (createdRoles.size) await db.role.deleteMany({ where: { id: { in: [...createdRoles] }, users: { none: {} } } });
  await disconnectDatabase();
});
function createHashHex(value: string): string {
  // Avoid persisting or exposing the raw state: cleanup targets its one-way database hash.
  return createHash("sha256").update(value).digest("hex");
}

test("verified Google customer is created with a stable subject, no local password, and a hashed session", async () => {
  const identity = claims("new");
  const flow = await startGoogle(`new-${suffix}`, identity);
  assert.equal(flow.response.status, 303);
  assert.equal(new URL(flow.response.headers.get("location")!, baseUrl).pathname, "/profile/complete/");
  const user = await db.user.findUniqueOrThrow({ where: { email: identity.email }, include: { roles: { include: { role: true } }, externalIdentities: true } });
  trackedUsers.add(user.id);
  assert.match(user.customerId ?? "", /^US-[0-9A-HJKMNP-TV-Z]{16}$/);
  assert.equal(user.passwordHash, null);
  assert.equal(user.isEmailVerified, true);
  assert.equal(user.isPhoneVerified, false);
  assert.deepEqual(user.roles.map((role) => role.role.name), ["CUSTOMER"]);
  assert.equal(user.externalIdentities[0]?.provider, "google");
  assert.equal(user.externalIdentities[0]?.subject, identity.subject);
  assert.equal(user.externalIdentities[0]?.profileCompleted, false);

  const sessionToken = cookieValue(flow.sessionCookies, "UserStoreSession");
  assert.match(sessionToken, /^[A-Za-z0-9_-]{43}$/);
  const storedSession = await db.session.findUniqueOrThrow({ where: { tokenHash: hashOpaqueToken(sessionToken) } });
  assert.notEqual(storedSession.tokenHash, sessionToken);
  assert.equal(storedSession.userId, user.id);
  const protectedAccount = await fetch(`${baseUrl}/account/`, { redirect: "manual", headers: { cookie: flow.sessionCookies } });
  assert.equal(protectedAccount.status, 303);
  assert.equal(new URL(protectedAccount.headers.get("location")!, baseUrl).pathname, "/profile/complete/");

  const profilePage = await fetch(`${baseUrl}/profile/complete/`, { headers: { cookie: flow.sessionCookies } });
  assert.equal(profilePage.status, 200);
  const csrf = cookieValue(flow.sessionCookies, "UserStoreSessionCsrf");
  const completion = await fetch(`${baseUrl}/profile/complete/`, {
    method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: flow.sessionCookies, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken: csrf, fullName: "Google Customer", mobileNumber: "9876543210", villageOrTown: "Synthetic Town", district: "Synthetic District", state: "Assam", postalCode: "781001", address: "", acceptTerms: "on" }),
  });
  assert.equal(completion.status, 303);
  const completed = await db.user.findUniqueOrThrow({ where: { id: user.id }, include: { externalIdentities: true } });
  assert.equal(completed.normalizedPhoneNumber, "+919876543210");
  assert.equal(completed.isPhoneVerified, false);
  assert.equal(completed.termsVersion, termsVersion);
  assert.equal(completed.privacyVersion, privacyVersion);
  assert.ok(completed.termsAcceptedAt);
  assert.equal(completed.externalIdentities[0]?.profileCompleted, true);
});

test("invalid Google token responses and unverified email claims create no customer", async () => {
  const badToken = await startGoogle(`bad-token-${suffix}`, new Error("synthetic invalid token"));
  assert.equal(badToken.response.status, 303);
  assert.match(badToken.response.headers.get("location")!, /google=failed/);
  const unverified = claims("unverified", emailFor("unverified"), { emailVerified: false });
  const unverifiedFlow = await startGoogle(`unverified-${suffix}`, unverified);
  assert.equal(unverifiedFlow.response.status, 303);
  assert.equal(await db.user.findUnique({ where: { email: unverified.email } }), null);
});

test("expired OAuth state and callback replay are rejected", async () => {
  const expiredClaims = claims("expired");
  fakeOidc.results.set(`expired-${suffix}`, expiredClaims);
  const expiredStart = await fetch(`${baseUrl}/auth/google`, { redirect: "manual" });
  const expiredAuthorization = new URL(expiredStart.headers.get("location")!);
  const expiredState = expiredAuthorization.searchParams.get("state")!;
  trackedStates.push(expiredState);
  const expiredStateCookie = cookiePair(expiredStart.headers.get("set-cookie") || "", "UserStoreGoogleState");
  nowMs += 11 * 60 * 1000;
  const expiredCallback = new URL(`${baseUrl}${GOOGLE_CALLBACK_PATH}`);
  expiredCallback.searchParams.set("code", `expired-${suffix}`);
  expiredCallback.searchParams.set("state", expiredState);
  const retryExpired = await fetch(expiredCallback, { redirect: "manual", headers: { cookie: expiredStateCookie } });
  assert.match(retryExpired.headers.get("location")!, /google=failed/);
  assert.equal(await db.user.findUnique({ where: { email: expiredClaims.email } }), null);
  nowMs = Date.now();

  const replayClaims = claims("replay");
  const replay = await startGoogle(`replay-${suffix}`, replayClaims);
  assert.equal(replay.response.status, 303);
  const replayCallback = new URL(`${baseUrl}${GOOGLE_CALLBACK_PATH}`);
  replayCallback.searchParams.set("code", `replay-${suffix}`);
  replayCallback.searchParams.set("state", replay.state);
  const replayResponse = await fetch(replayCallback, { redirect: "manual", headers: { cookie: replay.stateCookie } });
  assert.match(replayResponse.headers.get("location")!, /google=failed/);
  assert.equal(await db.user.count({ where: { email: replayClaims.email } }), 1);
});

test("matching email never auto-links to an existing customer", async () => {
  const existingEmail = emailFor("duplicate-email");
  const existing = await createUser(existingEmail);
  const incoming = claims("duplicate-email-subject", existingEmail);
  const flow = await startGoogle(`duplicate-email-${suffix}`, incoming);
  assert.match(flow.response.headers.get("location")!, /google=failed/);
  assert.equal(await db.user.count({ where: { email: existingEmail } }), 1);
  assert.equal(await db.externalIdentity.findUnique({ where: { provider_subject: { provider: "google", subject: incoming.subject } } }), null);
  assert.equal((await db.user.findUniqueOrThrow({ where: { id: existing.id }, select: { passwordHash: true } })).passwordHash, existing.passwordHash);
});

test("administrator Google identity cannot establish a customer session", async () => {
  const adminEmail = emailFor("administrator");
  const admin = await createUser(adminEmail, "ADMIN");
  const providerIdentity = claims("administrator", adminEmail);
  await db.externalIdentity.create({ data: { userId: admin.id, provider: "google", subject: providerIdentity.subject } });
  const flow = await startGoogle(`administrator-${suffix}`, providerIdentity);
  assert.match(flow.response.headers.get("location")!, /google=failed/);
  assert.equal(await db.session.count({ where: { userId: admin.id } }), 0);
});

test("Google identity linking requires recent authentication", async () => {
  const target = await createUser(emailFor("stale-link"));
  const session = await sessions.rotateForUser(target.id);
  await db.session.update({ where: { id: session.sessionId }, data: { recentAuthAt: new Date(Date.now() - 6 * 60_000) } });
  const response = await fetch(`${baseUrl}/auth/google/link`, {
    method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: sessionCookieString(session.sessionToken, session.csrfToken), "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken: session.csrfToken }),
  });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/account/security/?reauth=required#password");
  assert.equal(await db.oAuthAuthorizationTransaction.count({ where: { linkUserId: target.id } }), 0);
});

test("authenticated customer can link Google, with provider-subject conflict protection", async () => {
  const target = await createUser(emailFor("link-target"));
  const other = await createUser(emailFor("link-other"));
  const otherGoogle = claims("link-conflict", emailFor("link-conflict"));
  await db.externalIdentity.create({ data: { userId: other.id, provider: "google", subject: otherGoogle.subject } });
  const oldSession = await sessions.rotateForUser(target.id);
  const existingCookies = sessionCookieString(oldSession.sessionToken, oldSession.csrfToken);
  const csrf = oldSession.csrfToken;
  const start = await fetch(`${baseUrl}/auth/google/link`, {
    method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: existingCookies, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken: csrf }),
  });
  assert.equal(start.status, 303);
  const oauthCookie = cookiePair(start.headers.get("set-cookie") || "", "UserStoreGoogleState");
  const state = new URL(start.headers.get("location")!).searchParams.get("state")!;
  trackedStates.push(state);
  const callbackUrl = new URL(`${baseUrl}${GOOGLE_CALLBACK_PATH}`);
  callbackUrl.searchParams.set("code", `link-conflict-${suffix}`);
  callbackUrl.searchParams.set("state", state);
  fakeOidc.results.set(`link-conflict-${suffix}`, otherGoogle);
  const conflict = await fetch(callbackUrl, { redirect: "manual", headers: { cookie: `${existingCookies}; ${oauthCookie}` } });
  assert.match(conflict.headers.get("location")!, /google=failed/);
  assert.equal(await db.externalIdentity.findUnique({ where: { userId_provider: { userId: target.id, provider: "google" } } }), null);
  assert.equal((await db.externalIdentity.findUnique({ where: { provider_subject: { provider: "google", subject: otherGoogle.subject } } }))?.userId, other.id);

  const linkClaims = claims("link-success", emailFor("link-success"));
  const successStart = await fetch(`${baseUrl}/auth/google/link`, {
    method: "POST", redirect: "manual", headers: { origin: baseUrl, cookie: existingCookies, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken: csrf }),
  });
  const successCookie = cookiePair(successStart.headers.get("set-cookie") || "", "UserStoreGoogleState");
  const successState = new URL(successStart.headers.get("location")!).searchParams.get("state")!;
  trackedStates.push(successState);
  const successCallback = new URL(`${baseUrl}${GOOGLE_CALLBACK_PATH}`);
  successCallback.searchParams.set("code", `link-success-${suffix}`);
  successCallback.searchParams.set("state", successState);
  fakeOidc.results.set(`link-success-${suffix}`, linkClaims);
  const success = await fetch(successCallback, { redirect: "manual", headers: { cookie: `${existingCookies}; ${successCookie}` } });
  assert.equal(success.status, 303);
  const association = await db.externalIdentity.findUniqueOrThrow({ where: { provider_subject: { provider: "google", subject: linkClaims.subject } } });
  assert.equal(association.userId, target.id);
  assert.equal(association.profileCompleted, true);
  assert.ok((await db.session.findUniqueOrThrow({ where: { tokenHash: hashOpaqueToken(oldSession.sessionToken) } })).revokedAt);
});

test("Google-only identity cannot be unlinked as its last usable authentication method", async () => {
  const identity = claims("unlink-only");
  const flow = await startGoogle(`unlink-only-${suffix}`, identity);
  assert.equal(flow.response.status, 303);
  const user = await db.user.findUniqueOrThrow({ where: { email: identity.email }, select: { id: true, passwordHash: true } });
  trackedUsers.add(user.id);
  assert.equal(user.passwordHash, null);
  await assert.rejects(service.unlinkGoogle(user.id));
  assert.ok(await db.externalIdentity.findUnique({ where: { userId_provider: { userId: user.id, provider: "google" } } }));
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(`New Usable Password ${suffix}!`) } });
  await service.unlinkGoogle(user.id);
  assert.equal(await db.externalIdentity.findUnique({ where: { userId_provider: { userId: user.id, provider: "google" } } }), null);
});

test("missing Google credentials keep the option and callback unavailable without affecting login routes", async () => {
  const oldId = process.env.GOOGLE_CLIENT_ID;
  const oldSecret = process.env.GOOGLE_CLIENT_SECRET;
  const oldRedirect = process.env.GOOGLE_REDIRECT_URI;
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;
  delete process.env.GOOGLE_REDIRECT_URI;
  const response = await fetch(`${baseUrl}/auth/google`, { redirect: "manual" });
  assert.equal(response.status, 303);
  assert.match(response.headers.get("location")!, /google=unavailable/);
  const loginPage = await fetch(`${baseUrl}/login/`);
  assert.equal(loginPage.status, 200);
  assert.doesNotMatch(await loginPage.text(), /Continue with Google/);
  process.env.GOOGLE_CLIENT_ID = oldId;
  process.env.GOOGLE_CLIENT_SECRET = oldSecret;
  process.env.GOOGLE_REDIRECT_URI = oldRedirect;
  const configuredPage = await fetch(`${baseUrl}/login/`);
  assert.match(await configuredPage.text(), /Continue with Google/);
});
