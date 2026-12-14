import { PrismaClient } from "@prisma/client";
import { NextFunction, Request, Response } from "express";
import { logSecurityEvent } from "./securityLogger.js";

export type CustomerResourceKind = "application" | "order" | "payment" | "document" | "notification" | "supportTicket";
export type OwnerScopedWhere = Record<string, unknown>;

export function customerResourceWhere(kind: CustomerResourceKind, userId: number, resourceId: number): OwnerScopedWhere {
  if (!Number.isSafeInteger(userId) || userId < 1 || !Number.isSafeInteger(resourceId) || resourceId < 1) return { id: -1 };
  switch (kind) {
    case "application": return { id: resourceId, userId };
    case "order": return { id: resourceId, userId };
    case "payment": return { id: resourceId, OR: [{ application: { userId } }, { productOrder: { userId } }] };
    case "document": return { id: resourceId, application: { userId } };
    case "notification": return { id: resourceId, userId };
    case "supportTicket": return { id: resourceId, userId };
  }
}

export async function customerOwnsResource(db: PrismaClient, kind: CustomerResourceKind, userId: number, resourceId: number): Promise<boolean> {
  const where = customerResourceWhere(kind, userId, resourceId);
  let result: { id: number } | null;
  switch (kind) {
    case "application": result = await db.serviceApplication.findFirst({ where: where as never, select: { id: true } }); break;
    case "order": result = await db.productOrder.findFirst({ where: where as never, select: { id: true } }); break;
    case "payment": result = await db.paymentTransaction.findFirst({ where: where as never, select: { id: true } }); break;
    case "document": result = await db.applicationDocument.findFirst({ where: where as never, select: { id: true } }); break;
    case "notification": result = await db.notification.findFirst({ where: where as never, select: { id: true } }); break;
    case "supportTicket": result = await db.supportTicket.findFirst({ where: where as never, select: { id: true } }); break;
  }
  return Boolean(result);
}

export function requireOwnedCustomerResource(db: PrismaClient, kind: CustomerResourceKind, paramName = "resourceId") {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.auth || req.auth.authContext !== "CUSTOMER" || req.auth.roles.length !== 1 || req.auth.roles[0] !== "CUSTOMER") {
      res.status(req.auth ? 403 : 401).send("Customer authentication required."); return;
    }
    const resourceId = Number(req.params[paramName]);
    if (!Number.isSafeInteger(resourceId) || resourceId < 1) { res.status(404).send("Resource not found."); return; }
    try {
      if (!(await customerOwnsResource(db, kind, req.auth.userId, resourceId))) {
        logSecurityEvent("customer_security.ownership_denied", req.auth.userId);
        res.status(404).send("Resource not found."); return;
      }
      next();
    } catch {
      res.status(503).send("Resource access is temporarily unavailable.");
    }
  };
}
