import { PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { createOpaqueToken, hashOpaqueToken } from "./tokens.js";
import { logSecurityEvent, SecurityLogSink } from "./securityLogger.js";

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
export const CUSTOMER_IDLE_TTL_MS = 30 * 60 * 1000;
export const ADMIN_IDLE_TTL_MS = 15 * 60 * 1000;
export const ADMIN_ABSOLUTE_TTL_MS = 8 * 60 * 60 * 1000;
export type AuthenticationContext = "CUSTOMER" | "ADMIN";

export interface SessionRequestMetadata {
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthPrincipal {
  userId: number;
  fullName: string;
  roles: string[];
  sessionId: number;
  expiresAt: Date;
  csrfTokenHash: string | null;
  authContext: AuthenticationContext;
  assuranceLevel: number;
  lastMfaAt: Date | null;
  lastActivityAt: Date;
  recentAuthAt: Date | null;
  isEmailVerified: boolean;
  profileCompleted: boolean;
}

export interface RotatedSession {
  sessionToken: string;
  csrfToken: string;
  expiresAt: Date;
  sessionId: number;
}

export interface SessionSecurityOptions {
  authContext?: AuthenticationContext;
  assuranceLevel?: number;
  idleTtlMs?: number;
  absoluteTtlMs?: number;
  lastMfaAt?: Date;
  recentAuthAt?: Date;
}

interface ResolvedSessionRecord {
  id: number;
  csrfTokenHash: string | null;
  expiresAt: Date;
  authContext: string;
  assuranceLevel: number;
  idleExpiresAt: Date | null;
  absoluteExpiresAt: Date | null;
  lastActivityAt: Date;
  lastMfaAt: Date | null;
  recentAuthAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  user: {
    id: number;
    fullName: string;
    isActive: boolean;
    isEmailVerified: boolean;
    roles: Array<{ role: { name: string } }>;
    adminMfa: { enabledAt: Date } | null;
    externalIdentities: Array<{ profileCompleted: boolean }>;
  };
}

function bounded(value: string | undefined, maxLength: number): string | null {
  if (!value) return null;
  return value.slice(0, maxLength);
}

function isAdminSchemaCompatibilityError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("code" in error) || (error as { code?: unknown }).code !== "P2022" && (error as { code?: unknown }).code !== "P2021") return false;
  const detail = `${JSON.stringify((error as { meta?: unknown }).meta ?? "")} ${error instanceof Error ? error.message : ""}`.toLowerCase();
  return /auth_context|assurance_level|idle_expires_at|absolute_expires_at|last_activity_at|last_mfa_at|recent_auth_at|revoked_at|admin_mfa/.test(detail);
}

export class SessionService {
  constructor(
    private readonly db: PrismaClient = prisma as PrismaClient,
    private readonly logSink?: SecurityLogSink,
  ) {}

  async rotateForUser(userId: number, previousToken?: string, metadata: SessionRequestMetadata = {}, security: SessionSecurityOptions = {}): Promise<RotatedSession> {
    const sessionToken = createOpaqueToken();
    const csrfToken = createOpaqueToken();
    const now = new Date();
    const authContext = security.authContext ?? "CUSTOMER";
    const absoluteExpiresAt = new Date(now.getTime() + (security.absoluteTtlMs ?? (authContext === "ADMIN" ? ADMIN_ABSOLUTE_TTL_MS : SESSION_TTL_MS)));
    const idleTtlMs = security.idleTtlMs ?? (authContext === "ADMIN" ? ADMIN_IDLE_TTL_MS : CUSTOMER_IDLE_TTL_MS);
    const idleExpiresAt = new Date(Math.min(absoluteExpiresAt.getTime(), now.getTime() + idleTtlMs));
    const expiresAt = idleExpiresAt;
    let session: { id: number; expiresAt: Date };
    try {
      session = await this.db.$transaction(async (tx) => {
        if (previousToken) await tx.session.updateMany({ where: { userId, tokenHash: hashOpaqueToken(previousToken), revokedAt: null }, data: { revokedAt: now } });
        return tx.session.create({
          data: {
            userId, tokenHash: hashOpaqueToken(sessionToken), csrfTokenHash: hashOpaqueToken(csrfToken),
            ipAddress: bounded(metadata.ipAddress, 64), userAgent: bounded(metadata.userAgent, 512), expiresAt,
            authContext, assuranceLevel: security.assuranceLevel ?? (authContext === "ADMIN" ? 2 : 1),
            idleExpiresAt, absoluteExpiresAt, lastActivityAt: now, lastMfaAt: security.lastMfaAt,
            recentAuthAt: security.recentAuthAt ?? now,
          },
          select: { id: true, expiresAt: true },
        });
      });
    } catch (error) {
      if (process.env.NODE_ENV === "production" || authContext !== "CUSTOMER" || !isAdminSchemaCompatibilityError(error)) throw error;
      // Keep existing customer login working on local databases awaiting the additive migration.
      session = await this.db.$transaction(async (tx) => {
        if (previousToken) await tx.session.deleteMany({ where: { userId, tokenHash: hashOpaqueToken(previousToken) } });
        return tx.session.create({
          data: {
            userId, tokenHash: hashOpaqueToken(sessionToken), csrfTokenHash: hashOpaqueToken(csrfToken),
            ipAddress: bounded(metadata.ipAddress, 64), userAgent: bounded(metadata.userAgent, 512), expiresAt,
          },
          select: { id: true, expiresAt: true },
        });
      });
    }
    logSecurityEvent("session.created", userId, this.logSink);
    return { sessionToken, csrfToken, expiresAt: session.expiresAt, sessionId: session.id };
  }

  async resolve(sessionToken: string | undefined, now = new Date(), expectedContext: AuthenticationContext = "CUSTOMER"): Promise<AuthPrincipal | undefined> {
    if (!sessionToken || sessionToken.length > 128) return undefined;
    let session: ResolvedSessionRecord | null;
    try {
    session = await this.db.session.findUnique({
      where: { tokenHash: hashOpaqueToken(sessionToken) },
      select: {
        id: true,
        csrfTokenHash: true,
        expiresAt: true,
        authContext: true,
        assuranceLevel: true,
        idleExpiresAt: true,
        absoluteExpiresAt: true,
        lastActivityAt: true,
        lastMfaAt: true,
        recentAuthAt: true,
        revokedAt: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            fullName: true,
            isActive: true,
            isEmailVerified: true,
            roles: { select: { role: { select: { name: true } } } },
            adminMfa: { select: { enabledAt: true } },
            externalIdentities: { select: { profileCompleted: true } },
          },
        },
      },
    });
    } catch (error) {
      if (process.env.NODE_ENV === "production" || !isAdminSchemaCompatibilityError(error)) throw error;
      if (expectedContext === "ADMIN") return undefined;
      const legacy = await this.db.session.findUnique({
        where: { tokenHash: hashOpaqueToken(sessionToken) },
        select: {
          id: true, csrfTokenHash: true, expiresAt: true, createdAt: true,
          user: { select: { id: true, fullName: true, isActive: true, isEmailVerified: true, roles: { select: { role: { select: { name: true } } } } } },
        },
      });
      if (!legacy || legacy.expiresAt <= now || !legacy.user.isActive || !legacy.user.isEmailVerified) return undefined;
      const roles = legacy.user.roles.map(({ role }) => role.name);
      if (roles.length !== 1 || roles[0] !== "CUSTOMER") return undefined;
      return { userId: legacy.user.id, fullName: legacy.user.fullName, roles, sessionId: legacy.id, expiresAt: legacy.expiresAt, csrfTokenHash: legacy.csrfTokenHash, authContext: "CUSTOMER", assuranceLevel: 1, lastMfaAt: null, lastActivityAt: legacy.createdAt, recentAuthAt: null, isEmailVerified: legacy.user.isEmailVerified, profileCompleted: true };
    }
    if (!session) return undefined;
    if (session.authContext !== expectedContext) return undefined;
    const roleNames = session.user.roles.map(({ role }) => role.name);
    const customerRoleValid = session.authContext !== "CUSTOMER" || (roleNames.length === 1 && roleNames[0] === "CUSTOMER");
    const adminRoleValid = roleNames.length === 1 && (roleNames[0] === "ADMIN" || roleNames[0] === "SUPER_ADMIN");
    const adminMfaValid = session.authContext !== "ADMIN" || (adminRoleValid && session.assuranceLevel >= 2 && Boolean(session.lastMfaAt) && Boolean(session.user.adminMfa?.enabledAt));
    const adminExpired = session.authContext === "ADMIN" && (!session.idleExpiresAt || !session.absoluteExpiresAt || session.idleExpiresAt <= now || session.absoluteExpiresAt <= now);
    const absoluteExpiresAt = session.absoluteExpiresAt ?? session.expiresAt;
    const idleExpiresAt = session.idleExpiresAt ?? new Date(Math.min(session.expiresAt.getTime(), session.createdAt.getTime() + (session.authContext === "ADMIN" ? ADMIN_IDLE_TTL_MS : CUSTOMER_IDLE_TTL_MS)));
    const contextExpired = session.authContext === "ADMIN"
      ? adminExpired
      : idleExpiresAt <= now || absoluteExpiresAt <= now;
    if (session.revokedAt || session.expiresAt <= now || contextExpired || !customerRoleValid || !adminMfaValid || !session.user.isActive || !session.user.isEmailVerified) {
      if (!session.revokedAt) await this.db.session.updateMany({ where: { id: session.id, revokedAt: null }, data: { revokedAt: now } });
      return undefined;
    }
    const nextIdleExpiry = new Date(Math.min(absoluteExpiresAt.getTime(), now.getTime() + (session.authContext === "ADMIN" ? ADMIN_IDLE_TTL_MS : CUSTOMER_IDLE_TTL_MS)));
    const activityUpdate = await this.db.session.updateMany({ where: { id: session.id, authContext: session.authContext, revokedAt: null }, data: { idleExpiresAt: nextIdleExpiry, absoluteExpiresAt, expiresAt: nextIdleExpiry, lastActivityAt: now } });
    if (activityUpdate.count !== 1) return undefined;
    session.expiresAt = nextIdleExpiry;
    return {
      userId: session.user.id,
      fullName: session.user.fullName,
      roles: roleNames,
      sessionId: session.id,
      expiresAt: session.expiresAt,
      csrfTokenHash: session.csrfTokenHash,
      authContext: session.authContext as AuthenticationContext,
      assuranceLevel: session.assuranceLevel,
      lastMfaAt: session.lastMfaAt,
      lastActivityAt: session.authContext === "ADMIN" ? now : session.lastActivityAt,
      recentAuthAt: session.recentAuthAt,
      isEmailVerified: session.user.isEmailVerified,
      profileCompleted: session.user.externalIdentities.every((identity) => identity.profileCompleted),
    };
  }

  async revoke(sessionToken: string | undefined): Promise<void> {
    if (!sessionToken || sessionToken.length > 128) return;
    const result = await this.db.session.updateMany({ where: { tokenHash: hashOpaqueToken(sessionToken), revokedAt: null }, data: { revokedAt: new Date() } });
    if (result.count > 0) logSecurityEvent("session.revoked", undefined, this.logSink);
  }

  async revokeSessionForUser(userId: number, sessionId: number, authContext: AuthenticationContext): Promise<boolean> {
    const result = await this.db.session.updateMany({ where: { id: sessionId, userId, authContext, revokedAt: null }, data: { revokedAt: new Date() } });
    if (result.count) logSecurityEvent("session.revoked", userId, this.logSink);
    return result.count === 1;
  }

  async revokeOtherSessions(userId: number, currentSessionId: number, authContext: AuthenticationContext): Promise<number> {
    const result = await this.db.session.updateMany({ where: { userId, id: { not: currentSessionId }, authContext, revokedAt: null }, data: { revokedAt: new Date() } });
    if (result.count) logSecurityEvent("session.revoked", userId, this.logSink);
    return result.count;
  }

  async listActiveSessions(userId: number, authContext: AuthenticationContext, now = new Date()): Promise<Array<{ id: number; createdAt: Date; lastActivityAt: Date; expiresAt: Date; userAgent: string | null }>> {
    const records = await this.db.session.findMany({
      where: { userId, authContext, revokedAt: null, expiresAt: { gt: now }, OR: [{ idleExpiresAt: null }, { idleExpiresAt: { gt: now } }], absoluteExpiresAt: { gt: now } },
      select: { id: true, createdAt: true, lastActivityAt: true, expiresAt: true, userAgent: true },
      orderBy: { lastActivityAt: "desc" }, take: 50,
    });
    return records;
  }

  async rotateCurrentSession(sessionId: number, currentToken: string, userId: number, authContext: AuthenticationContext, recentAuthAt = new Date()): Promise<RotatedSession> {
    const sessionToken = createOpaqueToken();
    const csrfToken = createOpaqueToken();
    const now = new Date();
    const updated = await this.db.session.updateMany({
      where: { id: sessionId, userId, authContext, tokenHash: hashOpaqueToken(currentToken), revokedAt: null, expiresAt: { gt: now } },
      data: { tokenHash: hashOpaqueToken(sessionToken), csrfTokenHash: hashOpaqueToken(csrfToken), recentAuthAt, lastActivityAt: now },
    });
    if (updated.count !== 1) throw new Error("Session could not be refreshed.");
    const current = await this.db.session.findUniqueOrThrow({ where: { id: sessionId }, select: { expiresAt: true } });
    logSecurityEvent("session.rotated", userId, this.logSink);
    return { sessionToken, csrfToken, expiresAt: current.expiresAt, sessionId };
  }
}
