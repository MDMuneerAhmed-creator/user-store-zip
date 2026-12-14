import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { LoginRateLimiter } from "./loginRateLimiter.js";
import { hashPassword, verifyPassword } from "./passwordService.js";
import { createOpaqueToken, hashOpaqueToken } from "./tokens.js";
import { ADMIN_ABSOLUTE_TTL_MS, ADMIN_IDLE_TTL_MS, RotatedSession, SessionService } from "./sessionService.js";
import { decryptAdminTotpSecret, encryptAdminTotpSecret, hashRecoveryCode, newRecoveryCodes, validateTotp } from "./adminMfa.js";
import { logSecurityEvent, SecurityLogSink } from "./securityLogger.js";

const ADMIN_ROLES = new Set(["ADMIN", "SUPER_ADMIN"]);
const CHALLENGE_TTL_MS = 5 * 60_000;
const RECOVERY_CODES = 10;
const PASSWORD_MIN_LENGTH = 16;

export class AdminAuthenticationFailure extends Error {
  constructor() { super("Unable to authenticate with the provided credentials."); this.name = "AdminAuthenticationFailure"; }
}

export class AdminProvisioningError extends Error {}
class InvalidRecoveryCode extends Error {}

function normalizedEmail(email: string): string { return email.normalize("NFKC").trim().toLowerCase().slice(0, 254); }
function metadataIp(ip?: string): string { return ip?.slice(0, 64) || "unknown"; }
function strongPassword(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH && Buffer.byteLength(password, "utf8") <= 1024 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password);
}

export interface AdminChallengeResult { challengeToken: string; expiresAt: Date; }
export interface AdminSessionResult { session: RotatedSession; userId: number; fullName: string; role: "ADMIN" | "SUPER_ADMIN"; }

export class AdminAuthenticationService {
  constructor(private readonly db: PrismaClient = prisma as PrismaClient, private readonly options: {
    limiter?: LoginRateLimiter; sessions?: SessionService; logSink?: SecurityLogSink;
  } = {}) {}

  private get limiter(): LoginRateLimiter { return this.options.limiter ?? new LoginRateLimiter(this.db); }
  private get sessions(): SessionService { return this.options.sessions ?? new SessionService(this.db, this.options.logSink); }

  async beginLogin(emailInput: string, password: string, metadata: { ipAddress?: string; userAgent?: string } = {}, now = new Date()): Promise<AdminChallengeResult> {
    const email = normalizedEmail(emailInput);
    const ip = metadataIp(metadata.ipAddress);
    if (await this.limiter.isBlocked(`admin:${email}`, `admin:${ip}`, now)) {
      await verifyPassword(await this.dummyHash(), typeof password === "string" ? password.slice(0, 1024) : "");
      logSecurityEvent("admin_auth.rate_limited", undefined, this.options.logSink);
      throw new AdminAuthenticationFailure();
    }
    const user = email ? await this.db.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true, fullName: true, passwordHash: true, isActive: true, isEmailVerified: true, roles: { select: { role: { select: { name: true } } } }, adminMfa: { select: { userId: true, enabledAt: true } } },
    }) : null;
    const input = typeof password === "string" && Buffer.byteLength(password, "utf8") <= 1024 ? password : "";
    const match = await verifyPassword(user?.passwordHash ?? await this.dummyHash(), input);
    const names = user?.roles.map((r) => r.role.name) ?? [];
    const role = names.length === 1 && ADMIN_ROLES.has(names[0] ?? "") ? names[0] as "ADMIN" | "SUPER_ADMIN" : undefined;
    if (!user || !user.isActive || !user.isEmailVerified || !role || !match || !user.adminMfa?.enabledAt) {
      await this.limiter.recordFailure(`admin:${email || "invalid"}`, `admin:${ip}`, now);
      logSecurityEvent("admin_auth.failed", undefined, this.options.logSink);
      throw new AdminAuthenticationFailure();
    }
    await this.limiter.recordSuccess(`admin:${email}`);
    const challengeToken = createOpaqueToken();
    const expiresAt = new Date(now.getTime() + CHALLENGE_TTL_MS);
    await this.db.adminAuthChallenge.create({ data: { userId: user.id, tokenHash: hashOpaqueToken(challengeToken), expiresAt } });
    logSecurityEvent("admin_auth.challenge_created", user.id, this.options.logSink);
    return { challengeToken, expiresAt };
  }

  private dummyHashPromise?: Promise<string>;
  private dummyHash(): Promise<string> { this.dummyHashPromise ??= hashPassword(randomBytes(32).toString("base64url")); return this.dummyHashPromise; }

  async completeMfa(challengeToken: string, code: string, metadata: { ipAddress?: string; userAgent?: string } = {}, now = new Date()): Promise<AdminSessionResult> {
    const ip = metadataIp(metadata.ipAddress);
    if (await this.limiter.isBlocked(`admin-mfa:${hashOpaqueToken(challengeToken)}`, `admin-mfa:${ip}`, now)) {
      logSecurityEvent("admin_auth.mfa_rate_limited", undefined, this.options.logSink);
      throw new AdminAuthenticationFailure();
    }
    const challenge = await this.db.adminAuthChallenge.findUnique({ where: { tokenHash: hashOpaqueToken(challengeToken) }, select: { id: true, userId: true, expiresAt: true, consumedAt: true, user: { select: { id: true, fullName: true, isActive: true, isEmailVerified: true, roles: { select: { role: { select: { name: true } } } }, adminMfa: { select: { encryptedSecret: true, lastAcceptedStep: true, enabledAt: true } } } } } });
    const validUser = challenge && !challenge.consumedAt && challenge.expiresAt > now && challenge.user.isActive && challenge.user.isEmailVerified && challenge.user.adminMfa?.enabledAt && challenge.user.roles.length === 1 && ADMIN_ROLES.has(challenge.user.roles[0]?.role.name ?? "");
    let acceptedStep: number | null = null;
    if (validUser && challenge?.user.adminMfa) {
      const mfa = challenge.user.adminMfa;
      const secret = decryptAdminTotpSecret(mfa.encryptedSecret);
      const step = validateTotp(secret, code, now.getTime(), mfa.lastAcceptedStep === null ? null : Number(mfa.lastAcceptedStep));
      if (step !== null) acceptedStep = step;
      if (step === null && !/^[-A-Fa-f0-9]{20,64}$/.test(code)) {
        await this.limiter.recordFailure(`admin-mfa:${hashOpaqueToken(challengeToken)}`, `admin-mfa:${ip}`, now);
        logSecurityEvent("admin_auth.mfa_failed", undefined, this.options.logSink);
        throw new AdminAuthenticationFailure();
      }
      try {
        await this.db.$transaction(async (tx) => {
          const consumed = await tx.adminAuthChallenge.updateMany({ where: { id: challenge.id, consumedAt: null, expiresAt: { gt: now } }, data: { consumedAt: now } });
          if (!consumed.count) throw new AdminAuthenticationFailure();
          if (acceptedStep !== null) {
            const updated = await tx.adminMfa.updateMany({ where: { userId: challenge.userId, lastAcceptedStep: mfa.lastAcceptedStep }, data: { lastAcceptedStep: BigInt(acceptedStep) } });
            if (!updated.count) throw new AdminAuthenticationFailure();
          } else {
            const recovery = await tx.adminMfaRecoveryCode.updateMany({ where: { userId: challenge.userId, codeHash: hashRecoveryCode(code), usedAt: null }, data: { usedAt: now } });
            if (!recovery.count) throw new InvalidRecoveryCode();
          }
        });
      } catch (error) {
        if (!(error instanceof InvalidRecoveryCode)) throw error;
        await this.limiter.recordFailure(`admin-mfa:${hashOpaqueToken(challengeToken)}`, `admin-mfa:${ip}`, now);
        logSecurityEvent("admin_auth.mfa_failed", undefined, this.options.logSink);
        throw new AdminAuthenticationFailure();
      }
      const role = challenge.user.roles[0]!.role.name as "ADMIN" | "SUPER_ADMIN";
      const session = await this.sessions.rotateForUser(challenge.userId, undefined, metadata, { authContext: "ADMIN", assuranceLevel: 2, idleTtlMs: ADMIN_IDLE_TTL_MS, absoluteTtlMs: ADMIN_ABSOLUTE_TTL_MS, lastMfaAt: now });
      await this.limiter.recordSuccess(`admin-mfa:${hashOpaqueToken(challengeToken)}`);
      logSecurityEvent("admin_auth.succeeded", challenge.userId, this.options.logSink);
      return { session, userId: challenge.userId, fullName: challenge.user.fullName, role };
    }
    await this.limiter.recordFailure(`admin-mfa:${hashOpaqueToken(challengeToken)}`, `admin-mfa:${ip}`, now);
    logSecurityEvent("admin_auth.mfa_failed", undefined, this.options.logSink);
    throw new AdminAuthenticationFailure();
  }

  async provision(input: { email: string; fullName: string; password: string; role: "ADMIN" | "SUPER_ADMIN"; totpSecret: string; totpCode: string }, now = new Date()): Promise<{ userId: number; recoveryCodes: string[] }> {
    const email = normalizedEmail(input.email);
    if (!email || !/^\S+@\S+\.\S+$/.test(email) || !input.fullName.trim() || !strongPassword(input.password)) throw new AdminProvisioningError("Valid email, name and a strong password are required.");
    const step = validateTotp(input.totpSecret, input.totpCode, now.getTime());
    if (step === null) throw new AdminProvisioningError("MFA verification failed.");
    const recoveryCodes = newRecoveryCodes(RECOVERY_CODES);
    const userId = await this.db.$transaction(async (tx) => {
      // Serializable protects the first-super-admin invariant under concurrent local provisioning.
      const existing = await tx.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
      if (existing) throw new AdminProvisioningError("An account already exists for that address.");
      const superCount = await tx.userRole.count({ where: { role: { name: "SUPER_ADMIN" }, user: { isActive: true } } });
      if (input.role === "ADMIN" && superCount < 1) throw new AdminProvisioningError("An initial SUPER_ADMIN must be provisioned first.");
      if (input.role === "SUPER_ADMIN" && superCount > 0) throw new AdminProvisioningError("Initial SUPER_ADMIN already exists; elevate only through the authorized security process.");
      const role = await tx.role.findUnique({ where: { name: input.role }, select: { id: true } });
      if (!role) throw new AdminProvisioningError("Required administrator role is missing.");
      const user = await tx.user.create({ data: { email, fullName: input.fullName.trim().slice(0, 200), passwordHash: await hashPassword(input.password), isActive: true, isEmailVerified: true } });
      await tx.userRole.create({ data: { userId: user.id, roleId: role.id } });
      await tx.adminMfa.create({ data: { userId: user.id, encryptedSecret: encryptAdminTotpSecret(input.totpSecret), enabledAt: now, lastAcceptedStep: BigInt(step) } });
      await tx.adminMfaRecoveryCode.createMany({ data: recoveryCodes.map((code) => ({ userId: user.id, codeHash: hashRecoveryCode(code) })) });
      await tx.auditLog.create({ data: { userId: user.id, action: "ADMIN_ACCOUNT_PROVISIONED", entityType: "administrator", entityId: user.id, newValuesJson: JSON.stringify({ role: input.role, mfaEnabled: true }) } });
      return user.id;
    }, { isolationLevel: "Serializable" });
    logSecurityEvent("admin_auth.provisioned", userId, this.options.logSink);
    return { userId, recoveryCodes };
  }

  async createRecoveryCodes(userId: number, now = new Date()): Promise<string[]> {
    const codes = newRecoveryCodes(RECOVERY_CODES);
    await this.db.$transaction(async (tx) => {
      await tx.adminMfaRecoveryCode.deleteMany({ where: { userId, usedAt: null } });
      await tx.adminMfaRecoveryCode.createMany({ data: codes.map((code) => ({ userId, codeHash: hashRecoveryCode(code), createdAt: now })) });
      await tx.auditLog.create({ data: { userId, action: "ADMIN_RECOVERY_CODES_REGENERATED", entityType: "administrator", entityId: userId } });
    });
    return codes;
  }

  async recoverWithCode(emailInput: string, recoveryCode: string, newPassword: string, now = new Date()): Promise<boolean> {
    if (!strongPassword(newPassword)) throw new AdminProvisioningError("The new password does not meet the administrator password policy.");
    const user = await this.db.user.findFirst({ where: { email: { equals: normalizedEmail(emailInput), mode: "insensitive" } }, select: { id: true, roles: { select: { role: { select: { name: true } } } } } });
    if (!user || user.roles.length !== 1 || !ADMIN_ROLES.has(user.roles[0]?.role.name ?? "")) return false;
    const changed = await this.db.$transaction(async (tx) => {
      const consumed = await tx.adminMfaRecoveryCode.updateMany({ where: { userId: user.id, codeHash: hashRecoveryCode(recoveryCode), usedAt: null }, data: { usedAt: now } });
      if (!consumed.count) return false;
      await tx.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword) } });
      await tx.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: now } });
      await tx.adminAuthChallenge.deleteMany({ where: { userId: user.id } });
      await tx.adminMfaRecoveryCode.deleteMany({ where: { userId: user.id, usedAt: null } });
      await tx.auditLog.create({ data: { userId: user.id, action: "ADMIN_CREDENTIAL_RECOVERED", entityType: "administrator", entityId: user.id, newValuesJson: JSON.stringify({ sessionRevocation: true, method: "recovery_code" }) } });
      return true;
    });
    if (changed) logSecurityEvent("admin_auth.recovered", user.id, this.options.logSink);
    return changed;
  }
}
