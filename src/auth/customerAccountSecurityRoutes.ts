import { PrismaClient } from "@prisma/client";
import { Request, Response, Router } from "express";
import { prisma } from "../db/client.js";
import { clearSessionCookie, readSessionCookie, setSessionCookie } from "./cookies.js";
import { readCookie } from "./preAuthCsrf.js";
import { requireCustomerAuthentication, requestOriginAllowed } from "./authenticationMiddleware.js";
import { CustomerAccountSecurityService, CustomerSecurityError } from "./customerAccountSecurity.js";
import { SessionService } from "./sessionService.js";
import { logSecurityEvent } from "./securityLogger.js";
import { isValidCsrfToken } from "./csrf.js";

const RECENT_AUTH_MS = 5 * 60_000;
export interface CustomerAccountSecurityRouteOptions { db?: PrismaClient; sessions: SessionService; service?: CustomerAccountSecurityService; }
function secure(req: Request): boolean { return process.env.NODE_ENV === "production" || req.secure; }
function csrfCookieName(req: Request): string { return secure(req) ? "__Host-UserStoreSessionCsrf" : "UserStoreSessionCsrf"; }
function noStore(res: Response): void { res.setHeader("Cache-Control", "no-store, private"); res.setHeader("Referrer-Policy", "strict-origin"); }
function csrfValid(req: Request): boolean {
  const token = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : req.get("x-csrf-token");
  return requestOriginAllowed(req) && Boolean(req.auth && isValidCsrfToken(req.auth.csrfTokenHash, token));
}
function freshAuth(req: Request): boolean {
  const at = req.auth?.recentAuthAt?.getTime();
  return Boolean(at && at >= Date.now() - RECENT_AUTH_MS && at <= Date.now() + 30_000);
}
function renderSecurityError(res: Response, status: number, message: string): void {
  res.status(status).send(message);
}

export function createCustomerAccountSecurityRouter(options: CustomerAccountSecurityRouteOptions): Router {
  const router = Router();
  const db = options.db ?? prisma as PrismaClient;
  const service = options.service ?? new CustomerAccountSecurityService(db, options.sessions);

  router.get("/account/security/", requireCustomerAuthentication, async (req, res) => {
    noStore(res);
    try {
      const account = await service.getAccountSecurity(req.auth!.userId, req.auth!.sessionId);
      res.render("core/account_security", {
        currentPath: "/account/security/", account, csrfToken: readCookie(req.get("cookie"), csrfCookieName(req)) ?? "",
        recentAuthentication: freshAuth(req), notice: req.query.reauth === "complete" ? "Your identity was verified. Sensitive account changes are now available for a short time." : "",
      });
    } catch {
      res.status(503).render("errors/500", { currentPath: "" });
    }
  });

  router.get("/account/sessions/", requireCustomerAuthentication, (_req, res) => { noStore(res); res.redirect(303, "/account/security/#sessions"); });

  router.post("/account/security/reauth/", requireCustomerAuthentication, async (req, res) => {
    noStore(res);
    if (!csrfValid(req)) { renderSecurityError(res, 403, "Request could not be verified."); return; }
    try {
      const token = readSessionCookie(req, secure(req));
      if (!token) { renderSecurityError(res, 401, "Sign in again to continue."); return; }
      const rotated = await service.reauthenticateWithPassword(req.auth!.userId, req.auth!.sessionId, token, typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "", options.sessions);
      setSessionCookie(res, rotated.sessionToken, secure(req), rotated.expiresAt.getTime() - Date.now());
      res.cookie(csrfCookieName(req), rotated.csrfToken, { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/", maxAge: rotated.expiresAt.getTime() - Date.now() });
      res.redirect(303, "/account/security/?reauth=complete");
    } catch (error) {
      if (error instanceof CustomerSecurityError) { renderSecurityError(res, 401, "Unable to verify your credentials."); return; }
      logSecurityEvent("customer_security.infrastructure_failure", req.auth!.userId);
      renderSecurityError(res, 503, "Account security is temporarily unavailable.");
    }
  });

  router.post("/account/security/password/", requireCustomerAuthentication, async (req, res) => {
    noStore(res);
    if (!csrfValid(req)) { renderSecurityError(res, 403, "Request could not be verified."); return; }
    if (!freshAuth(req)) { res.redirect(303, "/account/security/?reauth=required#password"); return; }
    try {
      const password = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
      const confirm = typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";
      if (password !== confirm) { renderSecurityError(res, 400, "Passwords do not match."); return; }
      await service.establishOrChangePassword(req.auth!.userId, req.auth!.sessionId, password);
      clearSessionCookie(res, secure(req));
      res.clearCookie(csrfCookieName(req), { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/" });
      res.redirect(303, "/login/?password=changed");
    } catch (error) {
      if (error instanceof CustomerSecurityError) { renderSecurityError(res, 400, error.message || "Unable to update your password."); return; }
      logSecurityEvent("customer_security.infrastructure_failure", req.auth!.userId);
      renderSecurityError(res, 503, "Password changes are temporarily unavailable.");
    }
  });

  router.post("/account/sessions/:sessionId/revoke/", requireCustomerAuthentication, async (req, res) => {
    noStore(res);
    if (!csrfValid(req)) { renderSecurityError(res, 403, "Request could not be verified."); return; }
    if (!freshAuth(req)) { res.redirect(303, "/account/security/?reauth=required#sessions"); return; }
    const sessionId = Number(req.params.sessionId);
    if (!Number.isSafeInteger(sessionId) || sessionId < 1) { res.status(404).send("Session not found."); return; }
    try {
      const revoked = await options.sessions.revokeSessionForUser(req.auth!.userId, sessionId, "CUSTOMER");
      if (!revoked) { res.status(404).send("Session not found."); return; }
      logSecurityEvent("customer_session.revoked", req.auth!.userId);
      if (sessionId === req.auth!.sessionId) {
        clearSessionCookie(res, secure(req));
        res.clearCookie(csrfCookieName(req), { httpOnly: true, secure: secure(req), sameSite: "strict", path: "/" });
        res.redirect(303, "/login/?session=revoked");
        return;
      }
      res.redirect(303, "/account/security/#sessions");
    } catch {
      logSecurityEvent("customer_security.infrastructure_failure", req.auth!.userId);
      renderSecurityError(res, 503, "Session management is temporarily unavailable.");
    }
  });

  router.post("/account/sessions/revoke-others/", requireCustomerAuthentication, async (req, res) => {
    noStore(res);
    if (!csrfValid(req)) { renderSecurityError(res, 403, "Request could not be verified."); return; }
    if (!freshAuth(req)) { res.redirect(303, "/account/security/?reauth=required#sessions"); return; }
    try {
      const count = await options.sessions.revokeOtherSessions(req.auth!.userId, req.auth!.sessionId, "CUSTOMER");
      logSecurityEvent("customer_sessions.others_revoked", req.auth!.userId);
      res.redirect(303, `/account/security/?sessionsRevoked=${count}#sessions`);
    } catch {
      logSecurityEvent("customer_security.infrastructure_failure", req.auth!.userId);
      renderSecurityError(res, 503, "Session management is temporarily unavailable.");
    }
  });

  return router;
}
