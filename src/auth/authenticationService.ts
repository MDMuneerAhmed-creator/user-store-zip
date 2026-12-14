import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { AuthRole } from "./authorization.js";
import { LoginRateLimiter } from "./loginRateLimiter.js";
import { hashPassword, verifyPassword } from "./passwordService.js";
import { logSecurityEvent, SecurityLogSink } from "./securityLogger.js";
import { RotatedSession, SessionRequestMetadata, SessionService } from "./sessionService.js";
import { normalizeIndianMobile } from "./customerRegistration.js";

export const GENERIC_AUTHENTICATION_ERROR = "Unable to authenticate with the provided credentials.";

export class AuthenticationFailure extends Error {
  constructor() {
    super(GENERIC_AUTHENTICATION_ERROR);
    this.name = "AuthenticationFailure";
  }
}

export interface AuthenticationResult {
  session: RotatedSession;
  principal: {
    userId: number;
    fullName: string;
    roles: AuthRole[];
  };
}

function normalizeEmail(email: string): string {
  return email.normalize("NFKC").trim().toLowerCase().slice(0, 254);
}

let dummyHashPromise: Promise<string> | undefined;
function dummyPasswordHash(): Promise<string> {
  dummyHashPromise ??= hashPassword(randomBytes(32).toString("base64url"));
  return dummyHashPromise;
}

const ALLOWED_ROLES = new Set<AuthRole>(["CUSTOMER", "ADMIN", "SUPER_ADMIN"]);

export class AuthenticationService {
  private readonly limiter: LoginRateLimiter;
  private readonly sessions: SessionService;

  constructor(
    private readonly db: PrismaClient = prisma as PrismaClient,
    options: {
      rateLimiter?: LoginRateLimiter;
      sessionService?: SessionService;
      logSink?: SecurityLogSink;
    } = {},
  ) {
    this.limiter = options.rateLimiter ?? new LoginRateLimiter(db);
    this.sessions = options.sessionService ?? new SessionService(db, options.logSink);
    this.logSink = options.logSink;
  }

  private readonly logSink?: SecurityLogSink;

  async authenticate(
    emailInput: string,
    password: string,
    metadata: SessionRequestMetadata & { previousSessionToken?: string } = {},
  ): Promise<AuthenticationResult> {
    const email = typeof emailInput === "string" ? normalizeEmail(emailInput) : "";
    const ipAddress = metadata.ipAddress ?? "unknown";
    if (await this.limiter.isBlocked(email, ipAddress)) {
      await verifyPassword(await dummyPasswordHash(), typeof password === "string" ? password.slice(0, 1024) : "");
      logSecurityEvent("authentication.rate_limited", undefined, this.logSink);
      throw new AuthenticationFailure();
    }

    const user = email
      ? await this.db.user.findFirst({
          where: { email: { equals: email, mode: "insensitive" } },
          select: {
            id: true,
            email: true,
            passwordHash: true,
            fullName: true,
            isActive: true,
            isEmailVerified: true,
            roles: { select: { role: { select: { name: true } } } },
          },
        })
      : null;

    const inputWithinLimit = typeof password === "string" && Buffer.byteLength(password, "utf8") <= 1024;
    const matches = await verifyPassword(
      user?.passwordHash ?? (await dummyPasswordHash()),
      inputWithinLimit ? password : "",
    );
    const roles = user?.roles.map(({ role }) => role.name).filter((role): role is AuthRole => ALLOWED_ROLES.has(role as AuthRole)) ?? [];

    if (!user || !user.isActive || !user.isEmailVerified || !matches || roles.length === 0) {
      await this.limiter.recordFailure(email, ipAddress);
      logSecurityEvent("authentication.failed", undefined, this.logSink);
      throw new AuthenticationFailure();
    }

    await this.limiter.recordSuccess(email);
    const session = await this.sessions.rotateForUser(user.id, metadata.previousSessionToken, metadata);
    logSecurityEvent("authentication.succeeded", user.id, this.logSink);
    return { session, principal: { userId: user.id, fullName: user.fullName, roles } };
  }

  async authenticateCustomerIdentifier(
    identifierInput: string,
    password: string,
    metadata: SessionRequestMetadata & { previousSessionToken?: string } = {},
  ): Promise<AuthenticationResult> {
    const ipAddress = metadata.ipAddress ?? "unknown";
    const rawIdentifier = typeof identifierInput === "string" ? identifierInput.normalize("NFKC").trim() : "";
    let customerId = "";
    let mobileNumber = "";
    if (/^US-[0-9A-HJKMNP-TV-Z]{16}$/i.test(rawIdentifier)) customerId = rawIdentifier.toUpperCase();
    else {
      try { mobileNumber = normalizeIndianMobile(rawIdentifier); } catch { /* Generic authentication failure below. */ }
    }
    const rateLimitIdentifier = customerId || mobileNumber || rawIdentifier.slice(0, 254).toLowerCase() || "invalid";

    if (await this.limiter.isBlocked(rateLimitIdentifier, ipAddress)) {
      await verifyPassword(await dummyPasswordHash(), typeof password === "string" ? password.slice(0, 1024) : "");
      logSecurityEvent("authentication.rate_limited", undefined, this.logSink);
      throw new AuthenticationFailure();
    }

    let userId: number | undefined;
    if (customerId) {
      const match = await this.db.user.findUnique({ where: { customerId }, select: { id: true } });
      userId = match?.id;
    } else if (mobileNumber) {
      const digits = mobileNumber.slice(-10);
      const matches = await this.db.$queryRaw<Array<{ id: number }>>`
        SELECT id FROM users
        WHERE RIGHT(regexp_replace(COALESCE(normalized_phone_number, phone_number, ''), '\\D', '', 'g'), 10) = ${digits}
        ORDER BY id ASC
        LIMIT 2
      `;
      if (matches.length === 1) userId = matches[0]?.id;
    }

    const user = userId ? await this.db.user.findUnique({
      where: { id: userId },
      select: {
        id: true, passwordHash: true, fullName: true, isActive: true, isEmailVerified: true,
        roles: { select: { role: { select: { name: true } } } },
      },
    }) : null;
    const inputWithinLimit = typeof password === "string" && Buffer.byteLength(password, "utf8") <= 1024;
    const matches = await verifyPassword(user?.passwordHash ?? (await dummyPasswordHash()), inputWithinLimit ? password : "");
    const roleNames = user?.roles.map(({ role }) => role.name) ?? [];
    const customerOnly = roleNames.length === 1 && roleNames[0] === "CUSTOMER";

    if (!user || !user.isActive || !user.isEmailVerified || !customerOnly || !matches) {
      await this.limiter.recordFailure(rateLimitIdentifier, ipAddress);
      logSecurityEvent("authentication.failed", undefined, this.logSink);
      throw new AuthenticationFailure();
    }

    await this.limiter.recordSuccess(rateLimitIdentifier);
    const session = await this.sessions.rotateForUser(user.id, metadata.previousSessionToken, metadata);
    logSecurityEvent("authentication.succeeded", user.id, this.logSink);
    return { session, principal: { userId: user.id, fullName: user.fullName, roles: ["CUSTOMER"] } };
  }
}
