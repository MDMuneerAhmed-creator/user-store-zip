import { CookieOptions, Request, Response } from "express";

export const SESSION_COOKIE_NAME = "UserStoreSession";
export const PRODUCTION_SESSION_COOKIE_NAME = "__Host-UserStoreSession";
export const SESSION_COOKIE_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export function sessionCookieName(production = process.env.NODE_ENV === "production"): string {
  return production ? PRODUCTION_SESSION_COOKIE_NAME : SESSION_COOKIE_NAME;
}

export function sessionCookieOptions(production = process.env.NODE_ENV === "production"): CookieOptions {
  return {
    httpOnly: true,
    secure: production,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_COOKIE_MAX_AGE_MS,
  };
}

export function setSessionCookie(res: Response, sessionToken: string, production?: boolean): void {
  const isProduction = production ?? process.env.NODE_ENV === "production";
  res.cookie(sessionCookieName(isProduction), sessionToken, sessionCookieOptions(isProduction));
}

export function clearSessionCookie(res: Response, production?: boolean): void {
  const isProduction = production ?? process.env.NODE_ENV === "production";
  const options = sessionCookieOptions(isProduction);
  delete options.maxAge;
  res.clearCookie(sessionCookieName(isProduction), options);
}

export function readSessionCookie(req: Request, production = process.env.NODE_ENV === "production"): string | undefined {
  const target = `${sessionCookieName(production)}=`;
  const header = req.headers.cookie;
  if (!header) return undefined;
  const entry = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(target));
  const value = entry?.slice(target.length);
  return value && /^[A-Za-z0-9_-]{40,64}$/.test(value) ? value : undefined;
}
