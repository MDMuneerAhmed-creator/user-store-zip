import { NextFunction, Request, Response } from "express";
import { AuthRole } from "./authorization.js";

export type AdminPermission =
  | "portal:access" | "applications:review" | "applications:process" | "catalogue:manage"
  | "operations:manage" | "customers:manage" | "payments:manage" | "reports:read"
  | "audit:read" | "integrations:manage" | "business:configure" | "admins:manage" | "roles:manage";

const GRANTS: Readonly<Record<AuthRole, ReadonlySet<AdminPermission>>> = Object.freeze({
  CUSTOMER: new Set<AdminPermission>(),
  ADMIN: new Set<AdminPermission>(["portal:access", "applications:review", "applications:process", "catalogue:manage", "operations:manage", "customers:manage", "payments:manage", "reports:read"]),
  SUPER_ADMIN: new Set<AdminPermission>(["portal:access", "applications:review", "applications:process", "catalogue:manage", "operations:manage", "customers:manage", "payments:manage", "reports:read", "audit:read", "integrations:manage", "business:configure", "admins:manage", "roles:manage"]),
});

export function roleHasPermission(role: string, permission: AdminPermission): boolean {
  return Object.hasOwn(GRANTS, role) && GRANTS[role as AuthRole].has(permission);
}

export function requirePermission(permission: AdminPermission) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth || req.auth.authContext !== "ADMIN" || req.auth.assuranceLevel < 2 || !req.auth.lastMfaAt || !req.auth.roles.some((role) => roleHasPermission(role, permission))) {
      res.status(req.auth ? 403 : 401).send("Access denied.");
      return;
    }
    next();
  };
}

export function hasRecentMfa(principal: { authContext: string; lastMfaAt: Date | null }, now = Date.now(), maxAgeMs = 5 * 60_000): boolean {
  return principal.authContext === "ADMIN" && principal.lastMfaAt instanceof Date && principal.lastMfaAt.getTime() >= now - maxAgeMs && principal.lastMfaAt.getTime() <= now;
}
