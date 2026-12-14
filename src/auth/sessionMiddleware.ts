import { NextFunction, Request, Response } from "express";
import { readAdminSessionCookie, readSessionCookie, setAdminSessionCookie, setSessionCookie } from "./cookies.js";
import { readCookie } from "./preAuthCsrf.js";
import { SessionService } from "./sessionService.js";

export function loadSession(sessionService = new SessionService()) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const secure = process.env.NODE_ENV === "production" || req.secure;
      const adminPath = req.path === "/admin" || req.path.startsWith("/admin/");
      const adminToken = adminPath ? readAdminSessionCookie(req, secure) : undefined;
      req.auth = await sessionService.resolve(adminPath ? adminToken : readSessionCookie(req, secure), new Date(), adminPath ? "ADMIN" : "CUSTOMER");
      if (adminPath && adminToken && req.auth) {
        const remaining = Math.max(0, req.auth.expiresAt.getTime() - Date.now());
        setAdminSessionCookie(res, adminToken, remaining, secure);
        const csrfName = secure ? "__Host-UserStoreAdminSessionCsrf" : "UserStoreAdminSessionCsrf";
        const csrf = readCookie(req.get("cookie"), csrfName);
        if (csrf) res.cookie(csrfName, csrf, { httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: remaining });
      } else if (!adminPath && req.auth?.authContext === "CUSTOMER") {
        const customerToken = readSessionCookie(req, secure);
        if (customerToken) setSessionCookie(res, customerToken, secure, Math.max(0, req.auth.expiresAt.getTime() - Date.now()));
        const csrfName = secure ? "__Host-UserStoreSessionCsrf" : "UserStoreSessionCsrf";
        const csrf = readCookie(req.get("cookie"), csrfName);
        if (csrf) res.cookie(csrfName, csrf, { httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: Math.max(0, req.auth.expiresAt.getTime() - Date.now()) });
      }
      next();
    } catch {
      req.auth = undefined;
      req.authUnavailable = true;
      next();
    }
  };
}
