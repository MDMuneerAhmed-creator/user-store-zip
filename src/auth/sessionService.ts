import { PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { createOpaqueToken, hashOpaqueToken } from "./tokens.js";
import { logSecurityEvent, SecurityLogSink } from "./securityLogger.js";

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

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
}

export interface RotatedSession {
  sessionToken: string;
  csrfToken: string;
  expiresAt: Date;
  sessionId: number;
}

function bounded(value: string | undefined, maxLength: number): string | null {
  if (!value) return null;
  return value.slice(0, maxLength);
}

export class SessionService {
  constructor(
    private readonly db: PrismaClient = prisma as PrismaClient,
    private readonly logSink?: SecurityLogSink,
  ) {}

  async rotateForUser(userId: number, previousToken?: string, metadata: SessionRequestMetadata = {}): Promise<RotatedSession> {
    const sessionToken = createOpaqueToken();
    const csrfToken = createOpaqueToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const session = await this.db.$transaction(async (tx) => {
      if (previousToken) {
        await tx.session.deleteMany({ where: { userId, tokenHash: hashOpaqueToken(previousToken) } });
      }
      return tx.session.create({
        data: {
          userId,
          tokenHash: hashOpaqueToken(sessionToken),
          csrfTokenHash: hashOpaqueToken(csrfToken),
          ipAddress: bounded(metadata.ipAddress, 64),
          userAgent: bounded(metadata.userAgent, 512),
          expiresAt,
        },
        select: { id: true, expiresAt: true },
      });
    });
    logSecurityEvent("session.created", userId, this.logSink);
    return { sessionToken, csrfToken, expiresAt: session.expiresAt, sessionId: session.id };
  }

  async resolve(sessionToken: string | undefined, now = new Date()): Promise<AuthPrincipal | undefined> {
    if (!sessionToken || sessionToken.length > 128) return undefined;
    const session = await this.db.session.findUnique({
      where: { tokenHash: hashOpaqueToken(sessionToken) },
      select: {
        id: true,
        csrfTokenHash: true,
        expiresAt: true,
        user: {
          select: {
            id: true,
            fullName: true,
            isActive: true,
            isEmailVerified: true,
            roles: { select: { role: { select: { name: true } } } },
          },
        },
      },
    });
    if (!session) return undefined;
    if (session.expiresAt <= now || !session.user.isActive || !session.user.isEmailVerified) {
      await this.db.session.deleteMany({ where: { id: session.id } });
      return undefined;
    }
    return {
      userId: session.user.id,
      fullName: session.user.fullName,
      roles: session.user.roles.map(({ role }) => role.name),
      sessionId: session.id,
      expiresAt: session.expiresAt,
      csrfTokenHash: session.csrfTokenHash,
    };
  }

  async revoke(sessionToken: string | undefined): Promise<void> {
    if (!sessionToken || sessionToken.length > 128) return;
    const result = await this.db.session.deleteMany({ where: { tokenHash: hashOpaqueToken(sessionToken) } });
    if (result.count > 0) logSecurityEvent("session.revoked", undefined, this.logSink);
  }
}
