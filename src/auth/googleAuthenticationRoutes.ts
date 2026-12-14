import { Request, Response, Router } from "express";
import { PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { clearSessionCookie, readSessionCookie, setSessionCookie } from "./cookies.js";
import { isValidCsrfToken } from "./csrf.js";
import { readCookie } from "./preAuthCsrf.js";
import { AuthPrincipal, SessionService } from "./sessionService.js";
import { GoogleAuthenticationFailure, GoogleAuthenticationService, GoogleProfileValidationFailure } from "./googleAuthenticationService.js";
import { GOOGLE_CALLBACK_PATH, isGoogleOAuthConfigured, readGoogleOAuthConfig } from "./googleOidc.js";
import { logSecurityEvent } from "./securityLogger.js";
import { requestOriginAllowed } from "./authenticationMiddleware.js";

const GOOGLE_STATE_COOKIE = "UserStoreGoogleState";
const GOOGLE_STATE_COOKIE_SECURE = "__Host-UserStoreGoogleState";
const SESSION_CSRF_COOKIE = "UserStoreSessionCsrf";
const SESSION_CSRF_COOKIE_SECURE = "__Host-UserStoreSessionCsrf";
const RECENT_AUTH_MAX_AGE_MS = 5 * 60_000;

export interface GoogleAuthenticationRouteOptions {
  db?: PrismaClient;
  sessionService: SessionService;
  getGoogleAuthenticationService: () => GoogleAuthenticationService | undefined;
}
function secureRequest(req: Request): boolean { return process.env.NODE_ENV === "production" || req.secure; }
function stateCookieName(req: Request): string { return secureRequest(req) ? GOOGLE_STATE_COOKIE_SECURE : GOOGLE_STATE_COOKIE; }
function sessionCsrfName(req: Request): string { return secureRequest(req) ? SESSION_CSRF_COOKIE_SECURE : SESSION_CSRF_COOKIE; }
function noStore(res: Response): void { res.setHeader("Cache-Control", "no-store, private"); res.setHeader("Referrer-Policy", "strict-origin"); }
function customerOnly(principal: AuthPrincipal | undefined): boolean { return Boolean(principal && principal.roles.length === 1 && principal.roles[0] === "CUSTOMER"); }
function originIsAllowed(req: Request): boolean {
  return requestOriginAllowed(req);
}
function sessionCsrfCookie(req: Request): string | undefined { return readCookie(req.get("cookie"), sessionCsrfName(req)); }
function checkSessionCsrf(req: Request): boolean {
  const token = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined;
  return originIsAllowed(req) && Boolean(req.auth && isValidCsrfToken(req.auth.csrfTokenHash, token));
}
function clearStateCookie(req: Request, res: Response): void {
  res.clearCookie(stateCookieName(req), { httpOnly: true, secure: secureRequest(req), sameSite: "lax", path: "/" });
}
function clearSessionCsrf(req: Request, res: Response): void {
  res.clearCookie(sessionCsrfName(req), { httpOnly: true, secure: secureRequest(req), sameSite: "strict", path: "/" });
}
function issueSession(req: Request, res: Response, token: string, csrf: string, expiry: Date): void {
  setSessionCookie(res, token, secureRequest(req), expiry.getTime() - Date.now());
  res.cookie(sessionCsrfName(req), csrf, { httpOnly: true, secure: secureRequest(req), sameSite: "strict", path: "/", maxAge: expiry.getTime() - Date.now() });
}
function callbackUrlFromRequest(req: Request): URL | undefined {
  const config = readGoogleOAuthConfig();
  if (!config) return undefined;
  const callback = new URL(config.redirectUri);
  for (const key of ["code", "state", "error", "error_description", "scope", "authuser", "prompt"]) {
    const value = req.query[key];
    if (typeof value === "string" && value.length <= 4096) callback.searchParams.set(key, value);
  }
  return callback;
}

export function createGoogleAuthenticationRouter(options: GoogleAuthenticationRouteOptions): Router {
  const router = Router();
  const db = options.db ?? (prisma as PrismaClient);

  router.get("/auth/google", async (req: Request, res: Response) => {
    noStore(res);
    const service = options.getGoogleAuthenticationService();
    if (!service || !isGoogleOAuthConfigured()) { res.redirect(303, "/login/?google=unavailable"); return; }
    try {
      const started = await service.begin("login");
      res.cookie(stateCookieName(req), started.state, { httpOnly: true, secure: secureRequest(req), sameSite: "lax", path: "/", maxAge: 10 * 60 * 1000 });
      res.redirect(302, started.authorizationUrl);
    } catch { logSecurityEvent("google_oauth.start_failed"); res.redirect(303, "/login/?google=failed"); }
  });

  router.post("/auth/google/link", async (req: Request, res: Response) => {
    noStore(res);
    const service = options.getGoogleAuthenticationService();
    if (!customerOnly(req.auth) || !checkSessionCsrf(req)) { res.status(403).send("Request could not be verified."); return; }
    const recentAuth = req.auth!.recentAuthAt?.getTime() ?? 0;
    if (recentAuth < Date.now() - RECENT_AUTH_MAX_AGE_MS || recentAuth > Date.now() + 30_000) { res.redirect(303, "/account/security/?reauth=required#password"); return; }
    if (!service || !isGoogleOAuthConfigured()) { res.redirect(303, "/account/?google=unavailable"); return; }
    try {
      const started = await service.begin("link", req.auth!.userId);
      res.cookie(stateCookieName(req), started.state, { httpOnly: true, secure: secureRequest(req), sameSite: "lax", path: "/", maxAge: 10 * 60 * 1000 });
      res.redirect(303, started.authorizationUrl);
    } catch { logSecurityEvent("google_oauth.link_start_failed", req.auth!.userId); res.redirect(303, "/account/?google=failed"); }
  });

  router.post("/auth/google/reauth", async (req: Request, res: Response) => {
    noStore(res);
    if (!customerOnly(req.auth) || !checkSessionCsrf(req)) { res.status(403).send("Request could not be verified."); return; }
    const service = options.getGoogleAuthenticationService();
    if (!service || !isGoogleOAuthConfigured()) { res.status(503).send("Google reauthentication is unavailable."); return; }
    try {
      const started = await service.begin("reauth", req.auth!.userId);
      res.cookie(stateCookieName(req), started.state, { httpOnly: true, secure: secureRequest(req), sameSite: "lax", path: "/", maxAge: 10 * 60 * 1000 });
      res.redirect(303, started.authorizationUrl);
    } catch { logSecurityEvent("google_oauth.reauth_start_failed", req.auth!.userId); res.status(503).send("Google reauthentication is unavailable."); }
  });

  router.get(GOOGLE_CALLBACK_PATH, async (req: Request, res: Response) => {
    noStore(res);
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const cookieState = readCookie(req.get("cookie"), stateCookieName(req)) ?? "";
    const service = options.getGoogleAuthenticationService();
    const callbackUrl = callbackUrlFromRequest(req);
    clearStateCookie(req, res);
    if (!service || !callbackUrl || !state || req.query.error || !cookieState) { res.redirect(303, "/login/?google=failed"); return; }
    try {
      const result = await service.complete({
        cookieState, callbackState: state, callbackUrl,
        currentUserId: req.auth?.userId,
        metadata: { ipAddress: req.ip || "unknown", userAgent: req.get("user-agent") || undefined, previousSessionToken: readSessionCookie(req, secureRequest(req)) },
      });
      issueSession(req, res, result.sessionToken, result.csrfToken, result.expiresAt);
      logSecurityEvent("google_oauth.succeeded", result.userId);
      res.redirect(303, result.reauthenticated ? "/account/security/?reauth=complete" : result.needsProfileCompletion ? "/profile/complete/" : "/account/");
    } catch (error) {
      logSecurityEvent("google_oauth.failed");
      if (error instanceof GoogleAuthenticationFailure) { res.redirect(303, "/login/?google=failed"); return; }
      res.redirect(303, "/login/?google=failed");
    }
  });

  router.get("/profile/complete/", async (req: Request, res: Response) => {
    noStore(res);
    if (!customerOnly(req.auth)) { res.redirect(303, "/login/"); return; }
    const identity = await db.externalIdentity.findUnique({ where: { userId_provider: { userId: req.auth!.userId, provider: "google" } }, select: { profileCompleted: true } });
    if (!identity) { res.redirect(303, "/account/"); return; }
    if (identity.profileCompleted) { res.redirect(303, "/account/"); return; }
    const termsVersion = process.env.CUSTOMER_TERMS_VERSION?.trim() ?? "";
    const privacyVersion = process.env.CUSTOMER_PRIVACY_VERSION?.trim() ?? "";
    const legalDocumentsApproved = process.env.REGISTRATION_LEGAL_DOCUMENTS_APPROVED === "true" && Boolean(termsVersion && privacyVersion);
    res.status(legalDocumentsApproved ? 200 : 503).render("core/profile_complete", {
      currentPath: "/profile/complete/", csrfToken: sessionCsrfCookie(req) ?? "", errors: {}, values: {},
      termsVersion, privacyVersion, unavailable: !legalDocumentsApproved,
    });
  });

  router.post("/profile/complete/", async (req: Request, res: Response) => {
    noStore(res);
    if (!customerOnly(req.auth) || !checkSessionCsrf(req)) { res.status(403).send("Request could not be verified."); return; }
    const service = options.getGoogleAuthenticationService();
    if (!service) { res.redirect(303, "/profile/complete/?unavailable=1"); return; }
    try {
      await service.completeProfile(req.auth!.userId, req.body && typeof req.body === "object" ? req.body : {});
      logSecurityEvent("google_profile.completed", req.auth!.userId);
      res.redirect(303, "/account/");
    } catch (error) {
      if (error instanceof GoogleProfileValidationFailure) {
        const termsVersion = process.env.CUSTOMER_TERMS_VERSION?.trim() ?? "";
        const privacyVersion = process.env.CUSTOMER_PRIVACY_VERSION?.trim() ?? "";
        res.status(400).render("core/profile_complete", { currentPath: "/profile/complete/", csrfToken: sessionCsrfCookie(req) ?? "", errors: error.fields, values: req.body ?? {}, termsVersion, privacyVersion, unavailable: false });
        return;
      }
      res.redirect(303, "/profile/complete/?unavailable=1");
    }
  });

  router.post("/auth/google/unlink", async (req: Request, res: Response) => {
    noStore(res);
    if (!customerOnly(req.auth) || !checkSessionCsrf(req)) { res.status(403).send("Request could not be verified."); return; }
    const recentAuth = req.auth!.recentAuthAt?.getTime() ?? 0;
    if (recentAuth < Date.now() - 5 * 60_000 || recentAuth > Date.now() + 30_000) { res.redirect(303, "/account/security/?reauth=required#password"); return; }
    const service = options.getGoogleAuthenticationService();
    if (!service) { res.redirect(303, "/account/?google=unavailable"); return; }
    try {
      await service.unlinkGoogle(req.auth!.userId);
      logSecurityEvent("google_oauth.unlinked", req.auth!.userId);
      res.redirect(303, "/account/?google=unlinked");
    } catch { res.redirect(303, "/account/?google=unlink-failed"); }
  });

  return router;
}
