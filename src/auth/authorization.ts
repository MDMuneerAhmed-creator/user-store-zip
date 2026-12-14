import { NextFunction, Request, Response } from "express";
import { AuthPrincipal } from "./sessionService.js";
import { logSecurityEvent } from "./securityLogger.js";
import type { RoutePolicyMatch } from "./routeAccessPolicy.js";

export type AuthRole = "CUSTOMER" | "ADMIN" | "SUPER_ADMIN";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPrincipal;
      authUnavailable?: boolean;
      routeAccess?: RoutePolicyMatch;
    }
  }
}

const ROLE_LEVEL: Record<AuthRole, number> = { CUSTOMER: 1, ADMIN: 2, SUPER_ADMIN: 3 };

function isAuthRole(role: string): role is AuthRole {
  return Object.prototype.hasOwnProperty.call(ROLE_LEVEL, role);
}

export function hasRole(principal: AuthPrincipal, required: AuthRole): boolean {
  if (principal.authContext === "CUSTOMER" && required !== "CUSTOMER") return false;
  if (principal.authContext === "ADMIN" && required === "CUSTOMER") return false;
  const requiredLevel = ROLE_LEVEL[required];
  return principal.roles.some((role) => isAuthRole(role) && ROLE_LEVEL[role] >= requiredLevel);
}

export function requireAuthenticated(req: Request, res: Response, next: NextFunction): void {
  if (!req.auth) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  next();
}

export function requireRole(...roles: AuthRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (!roles.some((role) => hasRole(req.auth!, role))) {
      logSecurityEvent("authorization.denied");
      res.status(403).json({ error: "Access denied." });
      return;
    }
    next();
  };
}
