import { Request, Response, Router } from "express";
import { PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { AuthenticationService, AuthenticationFailure } from "./authenticationService.js";
import { CustomerRegistrationService } from "./customerRegistration.js";
import { PasswordPolicyViolation, PasswordResetService } from "./passwordResetService.js";
import { clearSessionCookie, readSessionCookie, setSessionCookie } from "./cookies.js";
import { createPreAuthCsrfToken, readCookie, verifyPreAuthCsrf } from "./preAuthCsrf.js";
import { isValidCsrfToken } from "./csrf.js";
import { AuthPrincipal, SessionService } from "./sessionService.js";
import { logSecurityEvent } from "./securityLogger.js";
import { isGoogleOAuthConfigured } from "./googleOidc.js";
import { requestOriginAllowed } from "./authenticationMiddleware.js";
import { safeLocalRedirect } from "./routeAccessPolicy.js";

const PREAUTH_COOKIE = "UserStorePreAuth";
const PREAUTH_COOKIE_SECURE = "__Host-UserStorePreAuth";
const SESSION_CSRF_COOKIE = "UserStoreSessionCsrf";
const SESSION_CSRF_COOKIE_SECURE = "__Host-UserStoreSessionCsrf";

export interface CustomerAuthenticationRouteOptions {
  db?: PrismaClient;
  sessionService: SessionService;
  getAuthenticationService: () => AuthenticationService | undefined;
  getPasswordResetService: () => PasswordResetService | undefined;
  getRegistrationService: () => CustomerRegistrationService | undefined;
}

function secureRequest(req: Request): boolean {
  return process.env.NODE_ENV === "production" || req.secure;
}

function preAuthCookieName(req: Request): string { return secureRequest(req) ? PREAUTH_COOKIE_SECURE : PREAUTH_COOKIE; }
function sessionCsrfCookieName(req: Request): string { return secureRequest(req) ? SESSION_CSRF_COOKIE_SECURE : SESSION_CSRF_COOKIE; }

function noStore(res: Response): void {
  res.setHeader("Cache-Control", "no-store, private");
  // Preserve the origin signal Chrome sends on same-origin POST forms while
  // withholding paths and query strings from downstream referrers.
  res.setHeader("Referrer-Policy", "strict-origin");
}

function issuePreAuthCsrf(req: Request, res: Response): string {
  const generated = createPreAuthCsrfToken();
  res.cookie(preAuthCookieName(req), generated.cookie, {
    httpOnly: true, secure: secureRequest(req), sameSite: "strict", path: "/", maxAge: 30 * 60 * 1000,
  });
  return generated.formToken;
}

function clearPreAuthCsrf(req: Request, res: Response): void {
  res.clearCookie(preAuthCookieName(req), { httpOnly: true, secure: secureRequest(req), sameSite: "strict", path: "/" });
}

function originIsAllowed(req: Request): boolean {
  return requestOriginAllowed(req);
}

function validPreAuthRequest(req: Request): boolean {
  const token = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined;
  const cookie = readCookie(req.get("cookie"), preAuthCookieName(req));
  return originIsAllowed(req) && verifyPreAuthCsrf(cookie, token);
}

function renderLogin(req: Request, res: Response, error = "", unavailable = false): void {
  noStore(res);
  let csrfToken = "";
  try { csrfToken = issuePreAuthCsrf(req, res); } catch { unavailable = true; }
  const returnTo = safeLocalRedirect(req.body?.returnTo ?? req.query.returnTo);
  res.status(unavailable ? 503 : error ? 401 : 200).render("core/login", {
    currentPath: "/login/", csrfToken, error, unavailable, returnTo, googleAuthEnabled: isGoogleOAuthConfigured(),
    metaDescription: "Sign in to your User Store customer account.",
  });
}

function renderForgot(req: Request, res: Response, notice = "", error = "", unavailable = false): void {
  noStore(res);
  let csrfToken = "";
  try { csrfToken = issuePreAuthCsrf(req, res); } catch { unavailable = true; }
  res.status(error ? 400 : 200).render("core/forgot_password", {
    currentPath: "/forgot-password/", csrfToken, notice, error, unavailable,
  });
}

function renderReset(req: Request, res: Response, options: { error?: string; success?: boolean; unavailable?: boolean } = {}): void {
  noStore(res);
  let csrfToken = "";
  try { csrfToken = issuePreAuthCsrf(req, res); } catch { options.unavailable = true; }
  res.status(options.error ? 400 : 200).render("core/reset_password", {
    currentPath: "/reset-password/", csrfToken, error: options.error ?? "", success: options.success ?? false,
    unavailable: options.unavailable ?? false,
  });
}

function renderVerificationResend(req: Request, res: Response, notice = "", unavailable = false): void {
  noStore(res);
  let csrfToken = "";
  try { csrfToken = issuePreAuthCsrf(req, res); } catch { unavailable = true; }
  res.status(200).render("core/verification_resend", { currentPath: "/register/verify/resend/", csrfToken, notice, unavailable });
}

function isCustomer(principal: AuthPrincipal | undefined): boolean {
  return Boolean(principal && principal.roles.length === 1 && principal.roles[0] === "CUSTOMER");
}

export function createCustomerAuthenticationRouter(options: CustomerAuthenticationRouteOptions): Router {
  const router = Router();
  const db = options.db ?? (prisma as PrismaClient);

  router.get("/login/", (req: Request, res: Response) => {
    noStore(res);
    if (isCustomer(req.auth)) { res.redirect(303, "/account/"); return; }
    const googleStatus = req.query.password === "changed" ? "Your password has been updated. Sign in again with your new password." : req.query.google === "failed" ? "Google sign-in could not be completed. If you already have an account, sign in with it and link Google from your account." :
      req.query.google === "unavailable" ? "Google sign-in is not configured yet." : "";
    renderLogin(req, res, googleStatus, !options.getAuthenticationService());
  });

  router.post("/login/", async (req: Request, res: Response) => {
    noStore(res);
    if (!validPreAuthRequest(req)) { res.status(403).send("Request could not be verified."); return; }
    const service = options.getAuthenticationService();
    if (!service) { renderLogin(req, res, "Sign-in is temporarily unavailable.", true); return; }
    const identifier = typeof req.body?.identifier === "string" ? req.body.identifier : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    try {
      const result = await service.authenticateCustomerIdentifier(identifier, password, {
        ipAddress: req.ip || "unknown", userAgent: req.get("user-agent") || undefined,
        previousSessionToken: readSessionCookie(req, secureRequest(req)),
      });
      setSessionCookie(res, result.session.sessionToken, secureRequest(req), result.session.expiresAt.getTime() - Date.now());
      res.cookie(sessionCsrfCookieName(req), result.session.csrfToken, {
        httpOnly: true, secure: secureRequest(req), sameSite: "strict", path: "/", maxAge: result.session.expiresAt.getTime() - Date.now(),
      });
      clearPreAuthCsrf(req, res);
      res.redirect(303, safeLocalRedirect(req.body?.returnTo));
    } catch (error) {
      if (error instanceof AuthenticationFailure) { renderLogin(req, res, "Unable to sign in with those details."); return; }
      logSecurityEvent("authentication.infrastructure_failure");
      renderLogin(req, res, "Sign-in is temporarily unavailable.", true);
    }
  });

  router.get("/account/", async (req: Request, res: Response) => {
    noStore(res);
    if (!isCustomer(req.auth)) { res.redirect(303, "/login/"); return; }
    try {
      const user = await db.user.findUnique({
        where: { id: req.auth!.userId },
        select: { fullName: true, customerId: true, isEmailVerified: true, isPhoneVerified: true, isActive: true, passwordHash: true,
          externalIdentities: { select: { provider: true, profileCompleted: true } },
          roles: { select: { role: { select: { name: true } } } } },
      });
      if (!user || user.roles.length !== 1 || user.roles[0]?.role.name !== "CUSTOMER" || !user.isActive) {
        clearSessionCookie(res, secureRequest(req));
        res.redirect(303, "/login/");
        return;
      }
      const googleIdentity = user.externalIdentities.find((identity) => identity.provider === "google");
      if (googleIdentity && !googleIdentity.profileCompleted) { res.redirect(303, "/profile/complete/"); return; }
      const csrfToken = readCookie(req.get("cookie"), sessionCsrfCookieName(req)) ?? "";
      res.render("core/account", {
        currentPath: "/account/", customer: user, csrfToken,
        googleLinked: Boolean(googleIdentity),
        canUnlinkGoogle: Boolean(user.passwordHash || user.externalIdentities.some((identity) => identity.provider !== "google")),
        googleAuthEnabled: isGoogleOAuthConfigured(),
        googleNotice: req.query.google === "unlinked" ? "Google was disconnected from your account." : req.query.google === "failed" ? "Google could not be connected. Please try again." : "",
      });
    } catch {
      res.status(503).render("errors/500", { currentPath: "" });
    }
  });

  router.post("/logout/", async (req: Request, res: Response) => {
    noStore(res);
    if (!originIsAllowed(req) || !req.auth) { res.status(403).send("Request could not be verified."); return; }
    const csrfToken = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined;
    if (!isValidCsrfToken(req.auth.csrfTokenHash, csrfToken)) { res.status(403).send("Request could not be verified."); return; }
    const token = readSessionCookie(req, secureRequest(req));
    try { await options.sessionService.revoke(token); }
    catch { res.status(503).send("Sign-out is temporarily unavailable."); return; }
    clearSessionCookie(res, secureRequest(req));
    res.clearCookie(sessionCsrfCookieName(req), { httpOnly: true, secure: secureRequest(req), sameSite: "strict", path: "/" });
    logSecurityEvent("authentication.logged_out", req.auth.userId);
    res.redirect(303, "/");
  });

  router.get("/forgot-password/", (req: Request, res: Response) => renderForgot(req, res, "", "", !options.getPasswordResetService()));

  router.post("/forgot-password/", async (req: Request, res: Response) => {
    noStore(res);
    if (!validPreAuthRequest(req)) { res.status(403).send("Request could not be verified."); return; }
    const service = options.getPasswordResetService();
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    if (service) await service.requestReset(email, req.ip || "unknown");
    // The copy is identical for existing, missing, unverified and unavailable accounts.
    renderForgot(req, res, "If an eligible account matches that address, recovery instructions will be sent.");
  });

  router.get("/reset-password/", (req: Request, res: Response) => renderReset(req, res, { unavailable: !options.getPasswordResetService() }));

  router.post("/reset-password/", async (req: Request, res: Response) => {
    noStore(res);
    if (!validPreAuthRequest(req)) { res.status(403).send("Request could not be verified."); return; }
    const token = typeof req.body?.token === "string" ? req.body.token : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const confirmation = typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";
    if (password !== confirmation) { renderReset(req, res, { error: "Passwords do not match." }); return; }
    const service = options.getPasswordResetService();
    if (!service) { renderReset(req, res, { unavailable: true, error: "Password reset is temporarily unavailable." }); return; }
    try {
      const reset = await service.resetPassword(token, password);
      if (!reset) { renderReset(req, res, { error: "This reset link is invalid, expired, or already used." }); return; }
      res.clearCookie(preAuthCookieName(req), { httpOnly: true, secure: secureRequest(req), sameSite: "strict", path: "/" });
      renderReset(req, res, { success: true });
    } catch (error) {
      if (error instanceof PasswordPolicyViolation) { renderReset(req, res, { error: error.message }); return; }
      renderReset(req, res, { unavailable: true, error: "Password reset is temporarily unavailable." });
    }
  });

  router.get("/register/verify/resend/", (req: Request, res: Response) => renderVerificationResend(req, res));

  router.post("/register/verify/resend/", async (req: Request, res: Response) => {
    noStore(res);
    if (!validPreAuthRequest(req)) { res.status(403).send("Request could not be verified."); return; }
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    try { await options.getRegistrationService()?.requestResend(email, req.ip || "unknown"); }
    catch { /* Same response whether the account is missing, throttled, or mail is unavailable. */ }
    renderVerificationResend(req, res, "If the account is eligible, email verification instructions may be sent.");
  });

  return router;
}
