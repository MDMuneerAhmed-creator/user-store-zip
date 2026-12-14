import { Request, Response, Router } from "express";
import { clearAdminSessionCookie } from "./cookies.js";
import { readCookie } from "./preAuthCsrf.js";
import { isValidCsrfToken } from "./csrf.js";
import { requireAdministratorAuthentication, requireRecentMfa, requestOriginAllowed } from "./authenticationMiddleware.js";
import { SessionService } from "./sessionService.js";
import { logSecurityEvent } from "./securityLogger.js";
import { summarizeUserAgent } from "./deviceSummary.js";

export function createAdminSessionRouter(sessions: SessionService): Router {
  const router = Router();
  const guard = [requireAdministratorAuthentication, requireRecentMfa()];
  const csrfName = (req: Request) => process.env.NODE_ENV === "production" || req.secure ? "__Host-UserStoreAdminSessionCsrf" : "UserStoreAdminSessionCsrf";
  const noStore = (res: Response) => { res.setHeader("Cache-Control", "no-store, private"); res.setHeader("Referrer-Policy", "strict-origin"); };
  const validCsrf = (req: Request) => {
    const token = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : req.get("x-csrf-token");
    return requestOriginAllowed(req) && Boolean(req.auth && isValidCsrfToken(req.auth.csrfTokenHash, token));
  };

  router.get("/admin/sessions/", ...guard, async (req, res) => {
    noStore(res);
    try {
      const sessionsList = await sessions.listActiveSessions(req.auth!.userId, "ADMIN");
      const csrfToken = readCookie(req.get("cookie"), csrfName(req)) ?? "";
      res.render("admin/sessions", { currentPath: "/admin/sessions/", csrfToken, sessions: sessionsList.map((session) => ({
        ...session, current: session.id === req.auth!.sessionId, device: summarizeUserAgent(session.userAgent),
      })) });
    } catch {
      logSecurityEvent("admin_security.infrastructure_failure", req.auth!.userId);
      res.status(503).send("Session management is temporarily unavailable.");
    }
  });

  router.post("/admin/sessions/:sessionId/revoke/", ...guard, async (req, res) => {
    noStore(res);
    if (!validCsrf(req)) { res.status(403).send("Request could not be verified."); return; }
    const id = Number(req.params.sessionId);
    if (!Number.isSafeInteger(id) || id < 1) { res.status(404).send("Session not found."); return; }
    try {
      if (!(await sessions.revokeSessionForUser(req.auth!.userId, id, "ADMIN"))) { res.status(404).send("Session not found."); return; }
      logSecurityEvent("admin_session.revoked", req.auth!.userId);
      if (id === req.auth!.sessionId) {
        const secure = process.env.NODE_ENV === "production" || req.secure;
        clearAdminSessionCookie(res, secure);
        res.clearCookie(csrfName(req), { httpOnly: true, secure, sameSite: "strict", path: "/" });
        res.redirect(303, "/admin/login/");
      } else res.redirect(303, "/admin/sessions/");
    } catch {
      logSecurityEvent("admin_security.infrastructure_failure", req.auth!.userId);
      res.status(503).send("Session management is temporarily unavailable.");
    }
  });

  router.post("/admin/sessions/revoke-others/", ...guard, async (req, res) => {
    noStore(res);
    if (!validCsrf(req)) { res.status(403).send("Request could not be verified."); return; }
    try {
      await sessions.revokeOtherSessions(req.auth!.userId, req.auth!.sessionId, "ADMIN");
      logSecurityEvent("admin_sessions.others_revoked", req.auth!.userId);
      res.redirect(303, "/admin/sessions/");
    } catch {
      logSecurityEvent("admin_security.infrastructure_failure", req.auth!.userId);
      res.status(503).send("Session management is temporarily unavailable.");
    }
  });
  return router;
}
