import { NextFunction, Request, Response } from "express";
import { isValidCsrfToken } from "./csrf.js";
import { AuthPrincipal } from "./sessionService.js";
import { hasRecentMfa, requirePermission as permissionMiddleware, AdminPermission } from "./permissions.js";

const RECENT_AUTH_MAX_AGE_MS = 5 * 60_000;

export function isActivePrincipal(principal: AuthPrincipal | undefined): principal is AuthPrincipal {
  return Boolean(principal && principal.userId > 0 && principal.sessionId > 0 && principal.expiresAt.getTime() > Date.now());
}

export function requestOriginAllowed(req: Request): boolean {
  const configured = process.env.APP_URL?.trim();
  let expected: URL;
  try {
    if (process.env.NODE_ENV === "production" && (!configured || new URL(configured).protocol !== "https:")) return false;
    expected = new URL(configured || `${req.protocol}://${req.get("host") || ""}`);
  } catch { return false; }
  let origin = req.get("origin");
  if (!origin && req.get("referer")) { try { origin = new URL(req.get("referer")!).origin; } catch { return false; } }
  if (!origin || origin === "null") return false;
  try { return new URL(origin).origin === expected.origin; } catch { return false; }
}

export function optionalCustomerAuthentication(_req: Request, _res: Response, next: NextFunction): void { next(); }

export function requireCustomerAuthentication(req: Request, res: Response, next: NextFunction): void {
  if (req.authUnavailable) { res.status(503).send("Authentication is temporarily unavailable."); return; }
  if (!isActivePrincipal(req.auth) || req.auth.authContext !== "CUSTOMER" || req.auth.roles.length !== 1 || req.auth.roles[0] !== "CUSTOMER") {
    res.status(req.auth ? 403 : 401).send("Customer authentication required."); return;
  }
  next();
}

export function requireVerifiedCustomerEmail(req: Request, res: Response, next: NextFunction): void {
  requireCustomerAuthentication(req, res, () => {
    if (!req.auth?.isEmailVerified) { res.status(403).send("Verified email is required."); return; }
    next();
  });
}

export function requireCompletedCustomerProfile(req: Request, res: Response, next: NextFunction): void {
  requireCustomerAuthentication(req, res, () => {
    if (!req.auth?.profileCompleted) { res.redirect(303, "/profile/complete/"); return; }
    next();
  });
}

export function requireAdministratorAuthentication(req: Request, res: Response, next: NextFunction): void {
  if (req.authUnavailable) { res.status(503).send("Authentication is temporarily unavailable."); return; }
  if (!isActivePrincipal(req.auth) || req.auth.authContext !== "ADMIN" || !req.auth.roles.some((role) => role === "ADMIN" || role === "SUPER_ADMIN")) {
    res.status(req.auth ? 403 : 401).send("Administrator authentication required."); return;
  }
  if (req.auth.assuranceLevel < 2 || !req.auth.lastMfaAt) { res.status(403).send("Administrator MFA is required."); return; }
  next();
}

export function requirePermission(permission: AdminPermission) { return permissionMiddleware(permission); }

export function requireRecentAuthentication(maxAgeMs = RECENT_AUTH_MAX_AGE_MS) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const time = req.auth?.recentAuthAt?.getTime();
    if (!time || time < Date.now() - maxAgeMs || time > Date.now() + 30_000) { res.status(401).send("Recent authentication is required."); return; }
    next();
  };
}

export function requireRecentMfa(maxAgeMs = 5 * 60_000) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth || !hasRecentMfa(req.auth, Date.now(), maxAgeMs)) { res.status(403).send("Recent administrator MFA is required."); return; }
    next();
  };
}

export function requireSessionCsrf(req: Request, res: Response, next: NextFunction): void {
  const candidate = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : req.get("x-csrf-token");
  if (!requestOriginAllowed(req) || !req.auth || !isValidCsrfToken(req.auth.csrfTokenHash, candidate)) { res.status(403).send("Request could not be verified."); return; }
  next();
}
