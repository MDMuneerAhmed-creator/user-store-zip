import { PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { EmailVerificationDelivery } from "./emailDelivery.js";
import { LoginRateLimiter } from "./loginRateLimiter.js";
import { hashPassword } from "./passwordService.js";
import { passwordPolicyError } from "./passwordPolicy.js";
import { createOpaqueToken, hashOpaqueToken } from "./tokens.js";
import { logSecurityEvent, SecurityLogSink } from "./securityLogger.js";

export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

export class PasswordPolicyViolation extends Error {
  constructor(message: string) { super(message); }
}

class ResetTokenRejected extends Error {}

export interface PasswordResetServiceOptions {
  db?: PrismaClient;
  limiter?: LoginRateLimiter;
  emailDelivery: EmailVerificationDelivery;
  appUrl: string;
  now?: () => Date;
  logSink?: SecurityLogSink;
}

export class PasswordResetService {
  private readonly db: PrismaClient;
  private readonly now: () => Date;

  constructor(private readonly options: PasswordResetServiceOptions) {
    this.db = options.db ?? (prisma as PrismaClient);
    this.now = options.now ?? (() => new Date());
  }

  async requestReset(emailInput: string, ipAddress: string): Promise<void> {
    const email = emailInput.normalize("NFC").trim().toLowerCase().slice(0, 254);
    try {
      if (!this.options.emailDelivery.isConfigured() || !this.options.limiter) return;
      const base = new URL(this.options.appUrl);
      if (base.protocol !== "https:" && process.env.NODE_ENV === "production") return;
      if (!['http:', 'https:'].includes(base.protocol)) return;
      const accountKey = `password-reset:${email || "invalid"}`;
      const ipKey = `password-reset:${ipAddress}`;
      if (await this.options.limiter.isBlocked(accountKey, ipKey, this.now())) return;
      await this.options.limiter.recordFailure(accountKey, ipKey, this.now());
      const user = email
        ? await this.db.user.findFirst({
            where: { email: { equals: email, mode: "insensitive" }, isActive: true, isEmailVerified: true, passwordHash: { not: null } },
            select: { id: true, email: true },
          })
        : null;
      if (!user) return;

      const token = createOpaqueToken();
      const tokenHash = hashOpaqueToken(token);
      await this.db.$transaction(async (tx) => {
        await tx.passwordResetToken.deleteMany({ where: { userId: user.id } });
        await tx.passwordResetToken.create({ data: { userId: user.id, tokenHash, expiresAt: new Date(this.now().getTime() + PASSWORD_RESET_TTL_MS) } });
      });

      const resetUrl = `${base.origin}/reset-password/#${token}`;
      try {
        await this.options.emailDelivery.sendPasswordResetEmail({ email: user.email, resetUrl });
        logSecurityEvent("password_reset.requested", undefined, this.options.logSink);
      } catch {
        logSecurityEvent("password_reset.delivery_failed", undefined, this.options.logSink);
      }
    } catch {
      // The HTTP response remains the same for unknown users, provider failures, and database outages.
      logSecurityEvent("password_reset.infrastructure_failure", undefined, this.options.logSink);
    }
  }

  async resetPassword(token: string, password: string): Promise<boolean> {
    if (!this.options.emailDelivery.isConfigured()) return false;
    const policyError = passwordPolicyError(password);
    if (policyError) throw new PasswordPolicyViolation(policyError);
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
    const tokenHash = hashOpaqueToken(token);
    const candidate = await this.db.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, isUsed: true, user: { select: { email: true, isActive: true, isEmailVerified: true, passwordHash: true } } },
    });
    if (!candidate || candidate.isUsed || candidate.expiresAt <= this.now() || !candidate.user.isActive || !candidate.user.isEmailVerified || !candidate.user.passwordHash) return false;

    const passwordHash = await hashPassword(password);
    try {
      await this.db.$transaction(async (tx) => {
        const claimed = await tx.passwordResetToken.updateMany({
          where: { id: candidate.id, isUsed: false, expiresAt: { gt: this.now() } },
          data: { isUsed: true },
        });
        if (claimed.count !== 1) throw new ResetTokenRejected();
        const updated = await tx.user.updateMany({
          where: { id: candidate.userId, isActive: true, isEmailVerified: true },
          data: { passwordHash },
        });
        if (updated.count !== 1) throw new ResetTokenRejected();
        await tx.session.updateMany({ where: { userId: candidate.userId, revokedAt: null }, data: { revokedAt: this.now() } });
        await tx.passwordResetToken.deleteMany({ where: { userId: candidate.userId, id: { not: candidate.id } } });
      });
    } catch (error) {
      if (error instanceof ResetTokenRejected) return false;
      throw error;
    }

    logSecurityEvent("password_reset.succeeded", candidate.userId, this.options.logSink);
    try {
      await this.options.emailDelivery.sendPasswordChangedEmail({ email: candidate.user.email });
    } catch {
      logSecurityEvent("password_reset.notification_failed", candidate.userId, this.options.logSink);
    }
    return true;
  }
}
