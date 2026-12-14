import { PrismaClient } from "@prisma/client";
import { passwordPolicyError } from "./passwordPolicy.js";
import { hashPassword, verifyPassword } from "./passwordService.js";
import { SessionService } from "./sessionService.js";
import { logSecurityEvent } from "./securityLogger.js";
import { summarizeUserAgent } from "./deviceSummary.js";

export class CustomerSecurityError extends Error {}
const RECENT_AUTH_MS = 5 * 60_000;

export class CustomerAccountSecurityService {
  constructor(private readonly db: PrismaClient, private readonly sessions: SessionService) {}

  async getAccountSecurity(userId: number, currentSessionId: number) {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: {
        id: true, customerId: true, isEmailVerified: true, isPhoneVerified: true,
        isActive: true, passwordHash: true,
        roles: { select: { role: { select: { name: true } } } },
        externalIdentities: { select: { provider: true, profileCompleted: true } },
      },
    });
    if (!user || !user.isActive || user.roles.length !== 1 || user.roles[0]?.role.name !== "CUSTOMER") throw new CustomerSecurityError();
    const sessions = await this.sessions.listActiveSessions(userId, "CUSTOMER");
    return {
      customerId: user.customerId,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
      hasLocalPassword: Boolean(user.passwordHash),
      authenticationMethods: [...(user.passwordHash ? ["Password"] : []), ...user.externalIdentities.map((identity) => identity.provider === "google" ? "Google" : "External provider")],
      sessions: sessions.map((session) => ({
        id: session.id,
        current: session.id === currentSessionId,
        createdAt: session.createdAt,
        lastActivityAt: session.lastActivityAt,
        expiresAt: session.expiresAt,
        device: summarizeUserAgent(session.userAgent),
      })),
    };
  }

  async establishOrChangePassword(userId: number, sessionId: number, newPassword: string, now = new Date()): Promise<void> {
    const policyError = passwordPolicyError(newPassword);
    if (policyError) throw new CustomerSecurityError(policyError);
    const passwordHash = await hashPassword(newPassword);
    await this.db.$transaction(async (tx) => {
      const recent = await tx.session.findFirst({ where: {
        id: sessionId, userId, authContext: "CUSTOMER", revokedAt: null,
        recentAuthAt: { gte: new Date(now.getTime() - RECENT_AUTH_MS), lte: now }, expiresAt: { gt: now },
      }, select: { id: true } });
      if (!recent) throw new CustomerSecurityError("Recent authentication is required.");
      const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, isActive: true, roles: { select: { role: { select: { name: true } } } } } });
      if (!user?.isActive || user.roles.length !== 1 || user.roles[0]?.role.name !== "CUSTOMER") throw new CustomerSecurityError();
      await tx.user.update({ where: { id: userId }, data: { passwordHash } });
      await tx.session.updateMany({ where: { userId, authContext: "CUSTOMER", revokedAt: null }, data: { revokedAt: now } });
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      await tx.auditLog.create({ data: { userId, action: "CUSTOMER_PASSWORD_CHANGED", entityType: "customer", entityId: userId, newValuesJson: JSON.stringify({ sessionsRevoked: true }) } });
    });
    logSecurityEvent("customer_password.changed", userId);
  }

  async reauthenticateWithPassword(userId: number, sessionId: number, sessionToken: string, password: string, sessions: SessionService) {
    const user = await this.db.user.findUnique({ where: { id: userId }, select: { passwordHash: true, isActive: true, roles: { select: { role: { select: { name: true } } } } } });
    if (!user?.passwordHash || !user.isActive || user.roles.length !== 1 || user.roles[0]?.role.name !== "CUSTOMER") throw new CustomerSecurityError();
    if (!(await verifyPassword(user.passwordHash, password))) throw new CustomerSecurityError("Unable to verify your credentials.");
    const rotated = await sessions.rotateCurrentSession(sessionId, sessionToken, userId, "CUSTOMER", new Date());
    logSecurityEvent("customer_auth.reauthenticated", userId);
    return rotated;
  }
}
