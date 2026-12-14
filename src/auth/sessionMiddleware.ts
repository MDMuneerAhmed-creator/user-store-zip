import { NextFunction, Request, Response } from "express";
import { readSessionCookie } from "./cookies.js";
import { SessionService } from "./sessionService.js";

export function loadSession(sessionService = new SessionService()) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      req.auth = await sessionService.resolve(readSessionCookie(req, process.env.NODE_ENV === "production" || req.secure));
      next();
    } catch (error) {
      next(error);
    }
  };
}
