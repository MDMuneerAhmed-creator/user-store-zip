import { timingSafeEqual } from "node:crypto";
import { NextFunction, Request, Response } from "express";
import { hashOpaqueToken } from "./tokens.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function isValidCsrfToken(expectedHash: string | null | undefined, providedToken: string | undefined): boolean {
  if (!expectedHash || !providedToken || !/^[A-Za-z0-9_-]{40,64}$/.test(providedToken) || !/^[a-f0-9]{64}$/.test(expectedHash)) return false;
  const actual = Buffer.from(hashOpaqueToken(providedToken), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return timingSafeEqual(actual, expected);
}

// Mount only on future authenticated state-changing routes. Public Phase 2 routes are deliberately unchanged.
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }
  if (!req.auth || !isValidCsrfToken(req.auth.csrfTokenHash, req.get("x-csrf-token"))) {
    res.status(403).json({ error: "Request could not be verified." });
    return;
  }
  next();
}
