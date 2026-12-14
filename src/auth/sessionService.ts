import { PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { createOpaqueToken, hashOpaqueToken } from "./tokens.js";
import { logSecurityEvent, SecurityLogSink } from "./securityLogger.js";

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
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
  user: {
    id: number;
    fullName: string;
    isActive: boolean;
    isEmailVerified: boolean;
    roles: Array<{ role: { name: string } }>;
    adminMfa: { enabledAt: Date } | null;
  };
}

function bounded(value: string | undefined, maxLength: number): string | null {
  if (!value) return null;
  return value.slice(0, maxLength);
}

function isAdminSchemaCompatibilityError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("code" in error) || (error as { code?: unknown }).code !== "P2022" && (error as { code?: unknown }).code !== "P2021") return false;
  const detail = `${JSON.stringify((error as { meta?: unknown }).meta ?? "")} ${error instanceof Error ? error.message : ""}`.toLowerCase();
  return /auth_context|assurance_level|idle_expires_at|absolute_expires_at|last_activity_at|last_mfa_at|admin_mfa/.test(detail);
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
    const absoluteExpiresAt = authContext === "ADMIN" ? new Date(now.getTime() + (security.absoluteTtlMs ?? ADMIN_ABSOLUTE_TTL_MS)) : null;
    const idleExpiresAt = authContext === "ADMIN" ? new Date(Math.min(absoluteExpiresAt!.getTime(), now.getTime() + (security.idleTtlMs ?? ADMIN_IDLE_TTL_MS))) : null;
    const expiresAt = authContext === "ADMIN" ? idleExpiresAt! : new Date(now.getTime() + SESSION_TTL_MS);
    let session: { id: number; expiresAt: Date };
    try {
      session = await this.db.$transaction(async (tx) => {
        if (previousToken) await tx.session.deleteMany({ where: { userId, tokenHash: hashOpaqueToken(previousToken) } });
        return tx.session.create({
          data: {
            userId, tokenHash: hashOpaqueToken(sessionToken), csrfTokenHash: hashOpaqueToken(csrfToken),
            ipAddress: bounded(metadata.ipAddress, 64), userAgent: bounded(metadata.userAgent, 512), expiresAt,
            authContext, assuranceLevel: security.assuranceLevel ?? (authContext === "ADMIN" ? 2 : 1),
            idleExpiresAt, absoluteExpiresAt, lastActivityAt: now, lastMfaAt: security.lastMfaAt,
          },
          select: { id: true, expiresAt: true },
        });
      });
    } catch (error) {
      if (authContext !== "CUSTOMER" || !isAdminSchemaCompatibilityError(error)) throw error;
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
        user: {
          select: {
            id: true,
            fullName: true,
            isActive: true,
            isEmailVerified: true,
            roles: { select: { role: { select: { name: true } } } },
            adminMfa: { select: { enabledAt: true } },
          },
        },
      },
    });
    } catch (error) {
      if (!isAdminSchemaCompatibilityError(error)) throw error;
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
      return { userId: legacy.user.id, fullName: legacy.user.fullName, roles, sessionId: legacy.id, expiresAt: legacy.expiresAt, csrfTokenHash: legacy.csrfTokenHash, authContext: "CUSTOMER", assuranceLevel: 1, lastMfaAt: null, lastActivityAt: legacy.createdAt };
    }
    if (!session) return undefined;
    if (session.authContext !== expectedContext) return undefined;
    const roleNames = session.user.roles.map(({ role }) => role.name);
    const adminRoleValid = roleNames.length === 1 && (roleNames[0] === "ADMIN" || roleNames[0] === "SUPER_ADMIN");
    const adminMfaValid = session.authContext !== "ADMIN" || (adminRoleValid && session.assuranceLevel >= 2 && Boolean(session.lastMfaAt) && Boolean(session.user.adminMfa?.enabledAt));
    const adminExpired = session.authContext === "ADMIN" && (!session.idleExpiresAt || !session.absoluteExpiresAt || session.idleExpiresAt <= now || session.absoluteExpiresAt <= now);
    if (session.expiresAt <= now || adminExpired || !adminMfaValid || !session.user.isActive || !session.user.isEmailVerified) {
      await this.db.session.deleteMany({ where: { id: session.id } });
      return undefined;
    }
    if (session.authContext === "ADMIN") {
      const idleExpiresAt = new Date(Math.min(session.absoluteExpiresAt!.getTime(), now.getTime() + ADMIN_IDLE_TTL_MS));
      await this.db.session.updateMany({ where: { id: session.id, authContext: "ADMIN" }, data: { idleExpiresAt, expiresAt: idleExpiresAt, lastActivityAt: now } });
      session.expiresAt = idleExpiresAt;
    }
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
    };
  }

  async revoke(sessionToken: string | undefined): Promise<void> {
    if (!sessionToken || sessionToken.length > 128) return;
    const result = await this.db.session.deleteMany({ where: { tokenHash: hashOpaqueToken(sessionToken) } });
    if (result.count > 0) logSecurityEvent("session.revoked", undefined, this.logSink);
  }
}
