import { Prisma, PrismaClient } from "@prisma/client";
import { AuthPrincipal } from "./sessionService.js";
import { hasRecentMfa, roleHasPermission } from "./permissions.js";
import { logSecurityEvent } from "./securityLogger.js";

export class AdminSecurityChangeDenied extends Error { constructor() { super("Administrator security change is not permitted."); } }

function authorized(actor: AuthPrincipal): boolean {
  return actor.authContext === "ADMIN" && hasRecentMfa(actor) && actor.roles.some((role) => roleHasPermission(role, "admins:manage"));
}

export async function changeAdministratorRole(db: PrismaClient, actor: AuthPrincipal, targetUserId: number, newRole: "ADMIN" | "SUPER_ADMIN"): Promise<void> {
  if (!authorized(actor) || actor.userId === targetUserId || !Number.isSafeInteger(targetUserId)) throw new AdminSecurityChangeDenied();
  try {
    await db.$transaction(async (tx) => {
      const target = await tx.user.findUnique({ where: { id: targetUserId }, select: { isActive: true, roles: { select: { role: { select: { id: true, name: true } } } } } });
      if (!target || target.roles.length !== 1 || !["ADMIN", "SUPER_ADMIN"].includes(target.roles[0]?.role.name ?? "")) throw new AdminSecurityChangeDenied();
      const previous = target.roles[0]!.role.name;
      if (previous === "SUPER_ADMIN" && newRole !== "SUPER_ADMIN" && target.isActive) {
        const activeSuperAdmins = await tx.userRole.count({ where: { role: { name: "SUPER_ADMIN" }, user: { isActive: true } } });
        if (activeSuperAdmins <= 1) throw new AdminSecurityChangeDenied();
      }
      const next = await tx.role.findUnique({ where: { name: newRole }, select: { id: true } });
      if (!next) throw new AdminSecurityChangeDenied();
      await tx.userRole.deleteMany({ where: { userId: targetUserId } });
      await tx.userRole.create({ data: { userId: targetUserId, roleId: next.id } });
      await tx.session.updateMany({ where: { userId: targetUserId, authContext: "ADMIN", revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.auditLog.create({ data: { userId: actor.userId, action: "ADMIN_ROLE_CHANGED", entityType: "administrator", entityId: targetUserId, oldValuesJson: JSON.stringify({ role: previous }), newValuesJson: JSON.stringify({ role: newRole }) } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    logSecurityEvent("admin.security_change", actor.userId);
  } catch (error) {
    if (error instanceof AdminSecurityChangeDenied) throw error;
    throw new AdminSecurityChangeDenied();
  }
}

export async function disableAdministrator(db: PrismaClient, actor: AuthPrincipal, targetUserId: number): Promise<void> {
  if (!authorized(actor) || actor.userId === targetUserId || !Number.isSafeInteger(targetUserId)) throw new AdminSecurityChangeDenied();
  try {
    await db.$transaction(async (tx) => {
      const target = await tx.user.findUnique({ where: { id: targetUserId }, select: { isActive: true, roles: { select: { role: { select: { name: true } } } } } });
      if (!target || target.roles.length !== 1 || !["ADMIN", "SUPER_ADMIN"].includes(target.roles[0]?.role.name ?? "")) throw new AdminSecurityChangeDenied();
      if (target.isActive && target.roles[0]?.role.name === "SUPER_ADMIN") {
        const activeSuperAdmins = await tx.userRole.count({ where: { role: { name: "SUPER_ADMIN" }, user: { isActive: true } } });
        if (activeSuperAdmins <= 1) throw new AdminSecurityChangeDenied();
      }
      await tx.user.update({ where: { id: targetUserId }, data: { isActive: false } });
      await tx.session.updateMany({ where: { userId: targetUserId, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.adminAuthChallenge.deleteMany({ where: { userId: targetUserId } });
      await tx.auditLog.create({ data: { userId: actor.userId, action: "ADMIN_ACCOUNT_DISABLED", entityType: "administrator", entityId: targetUserId, oldValuesJson: JSON.stringify({ active: target.isActive }), newValuesJson: JSON.stringify({ active: false }) } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    logSecurityEvent("admin.security_change", actor.userId);
  } catch (error) {
    if (error instanceof AdminSecurityChangeDenied) throw error;
    throw new AdminSecurityChangeDenied();
  }
}
