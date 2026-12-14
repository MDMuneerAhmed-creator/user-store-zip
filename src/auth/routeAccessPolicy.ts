import { NextFunction, Request, Response } from "express";
import { AuthPrincipal } from "./sessionService.js";
import { logSecurityEvent } from "./securityLogger.js";

export type RouteAccess = "PUBLIC" | "GUEST" | "CUSTOMER" | "ADMIN" | "SUPER_ADMIN";
export type RoutePolicyMatch = RouteAccess | "UNCLASSIFIED";

const GUEST_EXACT = new Set([
  "/login/", "/register/", "/register/complete/", "/register/verify/", "/register/verify/resend/",
  "/forgot-password/", "/reset-password/", "/admin/login/", "/admin/mfa/verify/", "/auth/google", "/auth/google/callback",
]);
const CUSTOMER_EXACT = new Set([
  "/account/", "/logout/", "/profile/complete/", "/auth/google/link", "/auth/google/unlink", "/auth/google/reauth",
  "/account/security/", "/account/security/reauth/", "/account/security/password/", "/account/sessions/",
]);
const PUBLIC_EXACT = new Set([
  "/", "/shop/", "/services/", "/services/csc/", "/services/rto/", "/services/id-cards/", "/services/printing/",
  "/services/card-pdf/", "/services/banking-utility/", "/services/agriculture/", "/track/", "/contact/", "/search/",
  "/api/search", "/api/health", "/api/ready", "/sitemap.xml", "/robots.txt", "/cards-pdf/", "/payments/webhook/",
]);

export function classifyRouteAccess(method: string, inputPath: string): RoutePolicyMatch {
  const path = inputPath.split("?")[0] || "/";
  const verb = method.toUpperCase();
  if (GUEST_EXACT.has(path)) return "GUEST";
  if (CUSTOMER_EXACT.has(path) || path.startsWith("/account/sessions/") || path.startsWith("/account/security/")) return "CUSTOMER";
  if (path === "/admin/security/" || path.startsWith("/admin/security/") || path.startsWith("/admin/admins/") || path.startsWith("/admin/roles/")) return "SUPER_ADMIN";
  if (path === "/admin/" || path.startsWith("/admin/")) return "ADMIN";
  if (((verb === "GET" || verb === "HEAD") || (path === "/payments/webhook/" && verb === "POST")) && PUBLIC_EXACT.has(path)) return "PUBLIC";
  if ((verb === "GET" || verb === "HEAD") && (path.startsWith("/services/") || path === "/services")) return "PUBLIC";
  if ((verb === "GET" || verb === "HEAD") && (path.startsWith("/track/") || path === "/track")) return "PUBLIC";
  if (path.startsWith("/register/") && (verb === "GET" || verb === "POST")) return "GUEST";
  if (path === "/logout/" && verb === "POST") return "CUSTOMER";
  return "UNCLASSIFIED";
}

export function safeLocalRedirect(candidate: unknown, fallback = "/account/"): string {
  if (typeof candidate !== "string" || candidate.length > 2048 || !candidate.startsWith("/") || candidate.startsWith("//") || /[\\\r\n]/.test(candidate)) return fallback;
  try {
    const parsed = new URL(candidate, "http://user-store.invalid");
    if (parsed.origin !== "http://user-store.invalid" || parsed.pathname.startsWith("/login") || parsed.pathname.startsWith("/admin/login")) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch { return fallback; }
}

function authenticatedFor(access: RouteAccess, principal: AuthPrincipal | undefined): boolean {
  if (access === "PUBLIC" || access === "GUEST") return true;
  if (!principal) return false;
  if (access === "CUSTOMER") return principal.authContext === "CUSTOMER" && principal.roles.length === 1 && principal.roles[0] === "CUSTOMER";
  if (principal.authContext !== "ADMIN" || principal.roles.length !== 1) return false;
  return access === "SUPER_ADMIN" ? principal.roles[0] === "SUPER_ADMIN" : principal.roles[0] === "ADMIN" || principal.roles[0] === "SUPER_ADMIN";
}

export function enforceRouteAccess(req: Request, res: Response, next: NextFunction): void {
  const access = classifyRouteAccess(req.method, req.path);
  req.routeAccess = access;
  if (access === "UNCLASSIFIED") {
    if (req.path.startsWith("/api/")) { res.status(404).json({ error: "Endpoint not found" }); return; }
    res.status(404).render("errors/404", { currentPath: req.path });
    return;
  }
  if (access === "PUBLIC" || access === "GUEST") { next(); return; }
  if (req.authUnavailable) { res.setHeader("Cache-Control", "no-store"); res.status(503).send("Authentication is temporarily unavailable."); return; }
  if (!req.auth) {
    logSecurityEvent("authorization.denied");
    if (req.method === "GET" && access === "CUSTOMER") {
      const returnTo = encodeURIComponent(`${req.path}${req.originalUrl.includes("?") ? req.originalUrl.slice(req.originalUrl.indexOf("?")) : ""}`);
      res.redirect(303, `/login/?returnTo=${returnTo}`);
      return;
    }
    res.status(401).send("Authentication required.");
    return;
  }
  if (!authenticatedFor(access, req.auth)) {
    logSecurityEvent("authorization.denied", req.auth.userId);
    res.status(403).send("Access denied.");
    return;
  }
  if (access === "CUSTOMER" && req.path !== "/profile/complete/" && !req.auth.profileCompleted) { res.redirect(303, "/profile/complete/"); return; }
  res.setHeader("Cache-Control", "no-store, private");
  next();
}
