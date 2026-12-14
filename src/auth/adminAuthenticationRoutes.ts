import { Request, Response, Router } from "express";
import QRCode from "qrcode";
import { PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { AdminAuthenticationFailure, AdminAuthenticationService } from "./adminAuthenticationService.js";
import { createTotpSecret, decryptAdminTotpSecret, encryptAdminTotpSecret, validateTotp } from "./adminMfa.js";
import { readAdminSessionCookie, setAdminSessionCookie, clearAdminSessionCookie } from "./cookies.js";
import { isValidCsrfToken } from "./csrf.js";
import { createPreAuthCsrfToken, readCookie, verifyPreAuthCsrf } from "./preAuthCsrf.js";
import { hasRecentMfa, requirePermission } from "./permissions.js";
import { SessionService } from "./sessionService.js";
import { logSecurityEvent } from "./securityLogger.js";
import { createOpaqueToken, hashOpaqueToken } from "./tokens.js";
import { LoginRateLimiter } from "./loginRateLimiter.js";

const CHALLENGE_COOKIE = "UserStoreAdminChallenge";
const CHALLENGE_COOKIE_SECURE = "__Host-UserStoreAdminChallenge";
const CSRF_COOKIE = "UserStoreAdminSessionCsrf";
const CSRF_COOKIE_SECURE = "__Host-UserStoreAdminSessionCsrf";

export interface AdminAuthenticationRouterOptions { db?: PrismaClient; sessions: SessionService; service?: AdminAuthenticationService; }
function secure(req: Request): boolean { return process.env.NODE_ENV === "production" || req.secure; }
function challengeCookieName(req: Request): string { return secure(req) ? CHALLENGE_COOKIE_SECURE : CHALLENGE_COOKIE; }
function csrfCookieName(req: Request): string { return secure(req) ? CSRF_COOKIE_SECURE : CSRF_COOKIE; }
function noStore(res: Response): void { res.setHeader("Cache-Control", "no-store, private"); res.setHeader("Referrer-Policy", "strict-origin"); }
function issuePreAuth(req: Request, res: Response): string {
  const token = createPreAuthCsrfToken();
  res.cookie(secure(req) ? "__Host-UserStoreAdminPreAuth" : "UserStoreAdminPreAuth", token.cookie, { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/", maxAge: 30 * 60_000 });
  return token.formToken;
}
function preAuthValid(req: Request): boolean {
  const name = secure(req) ? "__Host-UserStoreAdminPreAuth" : "UserStoreAdminPreAuth";
  const formToken = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined;
  const originValid = allowedOrigin(req);
  const cookieValue = readCookie(req.get("cookie"), name);
  const csrfValid = verifyPreAuthCsrf(cookieValue, formToken);
  return originValid && csrfValid;
}
function allowedOrigin(req: Request): boolean {
  let expected: string;
  try {
    if (process.env.NODE_ENV === "production" && !process.env.APP_URL) return false;
    const parsed = process.env.APP_URL ? new URL(process.env.APP_URL) : new URL(`${req.protocol}://${req.get("host") || ""}`);
    if (process.env.NODE_ENV === "production" && parsed.protocol !== "https:") return false;
    expected = parsed.origin;
  } catch { return false; }
  let origin = req.get("origin");
  const referer = req.get("referer");
  if ((!origin || origin === "null") && req.get("referer")) {
    try { origin = new URL(req.get("referer")!).origin; } catch { return false; }
  }
  // Sandboxed local browser runners can submit Origin: null and omit Referer. In test
  // mode only, signed double-submit CSRF still protects loopback integration sessions.
  if ((!origin || origin === "null") && !referer && process.env.NODE_ENV === "test" && ["localhost", "127.0.0.1", "::1"].includes(req.hostname)) return true;
  if (!origin || origin === "null") return false;
  try { return new URL(origin).origin === expected; } catch { return false; }
}
function challenge(req: Request): string | undefined {
  const prefix = `${challengeCookieName(req)}=`;
  const value = req.get("cookie")?.split(";").map((x) => x.trim()).find((x) => x.startsWith(prefix))?.slice(prefix.length);
  return value && /^[A-Za-z0-9_-]{40,64}$/.test(value) ? value : undefined;
}
function renderLogin(req: Request, res: Response, error = "", unavailable = false): void {
  noStore(res);
  let csrfToken = "";
  try { csrfToken = issuePreAuth(req, res); } catch { unavailable = true; }
  res.status(unavailable ? 503 : error ? 401 : 200).render("admin/login", { currentPath: "/admin/login/", csrfToken, error, unavailable });
}
function renderMfa(req: Request, res: Response, error = "", unavailable = false): void {
  noStore(res);
  let csrfToken = "";
  try { csrfToken = issuePreAuth(req, res); } catch { unavailable = true; }
  res.status(unavailable ? 503 : error ? 401 : 200).render("admin/mfa", { currentPath: "/admin/mfa/verify/", csrfToken, error, unavailable });
}

export function createAdminAuthenticationRouter(options: AdminAuthenticationRouterOptions): Router {
  const router = Router();
  const db = options.db ?? prisma as PrismaClient;
  const service = options.service ?? new AdminAuthenticationService(db, { sessions: options.sessions });

  router.get("/admin/login/", (req, res) => {
    noStore(res);
    if (req.auth?.authContext === "ADMIN") { res.redirect(303, "/admin/"); return; }
    renderLogin(req, res);
  });

  router.post("/admin/login/", async (req, res) => {
    noStore(res);
    if (!preAuthValid(req)) { res.status(403).send("Request could not be verified."); return; }
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    try {
      const result = await service.beginLogin(email, password, { ipAddress: req.ip, userAgent: req.get("user-agent") });
      res.cookie(challengeCookieName(req), result.challengeToken, { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/", maxAge: result.expiresAt.getTime() - Date.now() });
      res.redirect(303, "/admin/mfa/verify/");
    } catch (error) {
      if (error instanceof AdminAuthenticationFailure) { renderLogin(req, res, "Unable to sign in with those credentials."); return; }
      logSecurityEvent("admin_auth.infrastructure_failure");
      renderLogin(req, res, "Administrator sign-in is temporarily unavailable.", true);
    }
  });

  router.get("/admin/mfa/verify/", (req, res) => {
    noStore(res);
    if (!challenge(req)) { res.clearCookie(challengeCookieName(req), { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/" }); res.redirect(303, "/admin/login/"); return; }
    renderMfa(req, res);
  });

  router.post("/admin/mfa/verify/", async (req, res) => {
    noStore(res);
    if (!preAuthValid(req)) { res.status(403).send("Request could not be verified."); return; }
    const token = challenge(req);
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    if (!token) { res.redirect(303, "/admin/login/"); return; }
    try {
      const result = await service.completeMfa(token, code, { ipAddress: req.ip, userAgent: req.get("user-agent") });
      res.clearCookie(challengeCookieName(req), { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/" });
      setAdminSessionCookie(res, result.session.sessionToken, result.session.expiresAt.getTime() - Date.now(), secure(req));
      res.cookie(csrfCookieName(req), result.session.csrfToken, { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/", maxAge: result.session.expiresAt.getTime() - Date.now() });
      res.redirect(303, "/admin/");
    } catch (error) {
      if (error instanceof AdminAuthenticationFailure) { renderMfa(req, res, "Unable to verify that code."); return; }
      logSecurityEvent("admin_auth.infrastructure_failure");
      renderMfa(req, res, "Administrator verification is temporarily unavailable.", true);
    }
  });

  router.get("/admin/", (req, res) => {
    noStore(res);
    if (!req.auth || req.auth.authContext !== "ADMIN") { res.redirect(303, "/admin/login/"); return; }
    if (!req.auth.roles.some((role) => role === "ADMIN" || role === "SUPER_ADMIN")) { res.status(403).send("Access denied."); return; }
    const csrfToken = readCookie(req.get("cookie"), csrfCookieName(req)) ?? "";
    res.render("admin/dashboard", { currentPath: "/admin/", admin: req.auth, csrfToken, expiresAt: req.auth.expiresAt });
  });

  router.post("/admin/logout/", async (req, res) => {
    noStore(res);
    const csrf = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined;
    if (!allowedOrigin(req) || !req.auth || req.auth.authContext !== "ADMIN" || !isValidCsrfToken(req.auth.csrfTokenHash, csrf)) { res.status(403).send("Request could not be verified."); return; }
    try { await options.sessions.revoke(readAdminSessionCookie(req, secure(req))); }
    catch { res.status(503).send("Sign-out is temporarily unavailable."); return; }
    clearAdminSessionCookie(res, secure(req));
    res.clearCookie(csrfCookieName(req), { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/" });
    logSecurityEvent("admin_auth.logged_out", req.auth.userId);
    res.redirect(303, "/admin/login/");
  });

  router.post("/admin/mfa/enroll/start/", requirePermission("portal:access"), async (req, res) => {
    noStore(res);
    const csrf = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined;
    if (!allowedOrigin(req) || !isValidCsrfToken(req.auth?.csrfTokenHash, csrf)) { res.status(403).send("Request could not be verified."); return; }
    if (!req.auth || !hasRecentMfa(req.auth)) { res.status(403).send("Recent administrator verification is required."); return; }
    const secret = createTotpSecret();
    const expiresAt = new Date(Date.now() + 10 * 60_000);
    try {
      await db.adminMfa.update({ where: { userId: req.auth.userId }, data: { pendingEncryptedSecret: encryptAdminTotpSecret(secret), pendingExpiresAt: expiresAt, pendingStartedAt: new Date() } });
      const user = await db.user.findUnique({ where: { id: req.auth.userId }, select: { email: true } });
      const uri = `otpauth://totp/${encodeURIComponent(`User Store:${user?.email ?? "Administrator"}`)}?secret=${secret}&issuer=${encodeURIComponent("User Store")}&algorithm=SHA1&digits=6&period=30`;
      const qrDataUrl = await QRCode.toDataURL(uri, { margin: 1, width: 220 });
      logSecurityEvent("admin_mfa.enrollment_started", req.auth.userId);
      res.render("admin/mfa-enroll", { currentPath: "/admin/mfa/enroll/", csrfToken: readCookie(req.get("cookie"), csrfCookieName(req)) ?? "", secret, qrDataUrl, error: "", recoveryCodes: [] });
    } catch {
      logSecurityEvent("admin_auth.infrastructure_failure");
      res.status(503).send("MFA enrollment is temporarily unavailable.");
    }
  });

  router.get("/admin/mfa/enroll/", requirePermission("portal:access"), async (req, res) => {
    noStore(res);
    if (!req.auth || !hasRecentMfa(req.auth)) { res.status(403).send("Recent administrator verification is required."); return; }
    const mfa = await db.adminMfa.findUnique({ where: { userId: req.auth.userId }, select: { pendingEncryptedSecret: true, pendingExpiresAt: true } });
    if (!mfa?.pendingEncryptedSecret || !mfa.pendingExpiresAt || mfa.pendingExpiresAt <= new Date()) { res.redirect(303, "/admin/"); return; }
    const secret = decryptAdminTotpSecret(mfa.pendingEncryptedSecret);
    const user = await db.user.findUnique({ where: { id: req.auth.userId }, select: { email: true } });
    const uri = `otpauth://totp/${encodeURIComponent(`User Store:${user?.email ?? "Administrator"}`)}?secret=${secret}&issuer=${encodeURIComponent("User Store")}&algorithm=SHA1&digits=6&period=30`;
    res.render("admin/mfa-enroll", { currentPath: "/admin/mfa/enroll/", csrfToken: readCookie(req.get("cookie"), csrfCookieName(req)) ?? "", secret, qrDataUrl: await QRCode.toDataURL(uri, { margin: 1, width: 220 }), error: "", recoveryCodes: [] });
  });

  router.post("/admin/mfa/enroll/verify/", requirePermission("portal:access"), async (req, res) => {
    noStore(res);
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    const csrf = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined;
    if (!req.auth || !allowedOrigin(req) || !isValidCsrfToken(req.auth.csrfTokenHash, csrf) || !hasRecentMfa(req.auth)) { res.status(403).send("Request could not be verified."); return; }
    try {
      const limiter = new LoginRateLimiter(db);
      const rateKey = `admin-mfa-enrollment:${req.auth.userId}`;
      const rateIp = `admin-mfa-enrollment:${req.ip || "unknown"}`;
      if (await limiter.isBlocked(rateKey, rateIp)) { res.status(429).send("MFA verification is temporarily rate limited."); return; }
      const mfa = await db.adminMfa.findUnique({ where: { userId: req.auth.userId }, select: { pendingEncryptedSecret: true, pendingExpiresAt: true } });
      if (!mfa?.pendingEncryptedSecret || !mfa.pendingExpiresAt || mfa.pendingExpiresAt <= new Date()) { res.status(400).send("MFA enrollment expired. Start again."); return; }
      const secret = decryptAdminTotpSecret(mfa.pendingEncryptedSecret);
      const step = validateTotp(secret, code);
      if (step === null) {
        await limiter.recordFailure(rateKey, rateIp);
        const user = await db.user.findUnique({ where: { id: req.auth.userId }, select: { email: true } });
        const uri = `otpauth://totp/${encodeURIComponent(`User Store:${user?.email ?? "Administrator"}`)}?secret=${secret}&issuer=${encodeURIComponent("User Store")}&algorithm=SHA1&digits=6&period=30`;
        res.status(400).render("admin/mfa-enroll", { currentPath: "/admin/mfa/enroll/", csrfToken: readCookie(req.get("cookie"), csrfCookieName(req)) ?? "", secret, qrDataUrl: await QRCode.toDataURL(uri), error: "Enter the current six-digit code from your authenticator app.", recoveryCodes: [] }); return;
      }
      await db.$transaction(async (tx) => {
        const updated = await tx.adminMfa.updateMany({ where: { userId: req.auth!.userId, pendingEncryptedSecret: mfa.pendingEncryptedSecret, pendingExpiresAt: { gt: new Date() } }, data: { encryptedSecret: mfa.pendingEncryptedSecret!, enabledAt: new Date(), lastAcceptedStep: BigInt(step), pendingEncryptedSecret: null, pendingExpiresAt: null, pendingStartedAt: null } });
        if (!updated.count) throw new Error("MFA enrollment changed");
      });
      await limiter.recordSuccess(rateKey);
      const rotated = await options.sessions.rotateForUser(req.auth.userId, readAdminSessionCookie(req, secure(req)), { ipAddress: req.ip, userAgent: req.get("user-agent") }, { authContext: "ADMIN", assuranceLevel: 2, lastMfaAt: new Date() });
      setAdminSessionCookie(res, rotated.sessionToken, rotated.expiresAt.getTime() - Date.now(), secure(req));
      res.cookie(csrfCookieName(req), rotated.csrfToken, { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/", maxAge: rotated.expiresAt.getTime() - Date.now() });
      logSecurityEvent("admin_mfa.enabled", req.auth.userId);
      res.redirect(303, "/admin/");
    } catch {
      logSecurityEvent("admin_auth.infrastructure_failure");
      res.status(503).send("MFA enrollment is temporarily unavailable.");
    }
  });

  router.post("/admin/mfa/recovery-codes/regenerate/", requirePermission("portal:access"), async (req, res) => {
    noStore(res);
    const csrf = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined;
    if (!req.auth || !allowedOrigin(req) || !isValidCsrfToken(req.auth.csrfTokenHash, csrf) || !hasRecentMfa(req.auth)) { res.status(403).send("Recent verified session and request validation are required."); return; }
    try {
      const codes = await service.createRecoveryCodes(req.auth.userId);
      logSecurityEvent("admin_mfa.recovery_codes_regenerated", req.auth.userId);
      res.status(200).render("admin/recovery-codes", { currentPath: "/admin/", recoveryCodes: codes });
    } catch {
      logSecurityEvent("admin_auth.infrastructure_failure");
      res.status(503).send("Recovery codes are temporarily unavailable.");
    }
  });

  // Future application, catalogue, payments and integration routes must each use requirePermission.
  router.use("/admin/management/", requirePermission("admins:manage"));
  return router;
}
