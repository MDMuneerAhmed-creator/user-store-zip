import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { generateCustomerId, normalizeIndianMobile } from "./customerRegistration.js";
import { GoogleOidcAdapter, GoogleVerifiedClaims, GOOGLE_PROVIDER, readGoogleOAuthConfig } from "./googleOidc.js";
import { AuthRole } from "./authorization.js";
import { SessionRequestMetadata, SessionService } from "./sessionService.js";
import { hashOpaqueToken } from "./tokens.js";
import { logSecurityEvent, SecurityLogSink } from "./securityLogger.js";

export const GOOGLE_OAUTH_TRANSACTION_TTL_MS = 10 * 60 * 1000;
export class GoogleAuthenticationFailure extends Error {
  constructor() { super("Google authentication could not be completed."); }
}
export class GoogleProfileValidationFailure extends Error {
  constructor(public readonly fields: Record<string, string>) { super("Profile details need attention."); }
}
export interface GoogleAuthenticationOptions {
  db?: PrismaClient;
  oidc: GoogleOidcAdapter;
  sessions?: SessionService;
  now?: () => Date;
  logSink?: SecurityLogSink;
  termsVersion?: string;
  privacyVersion?: string;
  legalDocumentsApproved?: boolean;
}
export interface GoogleAuthorizationStart { state: string; authorizationUrl: string; }
export interface GoogleCallbackResult { sessionToken: string; csrfToken: string; expiresAt: Date; sessionId: number; userId: number; needsProfileCompletion: boolean; reauthenticated: boolean; }

function stateMatches(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8"); const b = Buffer.from(right, "utf8");
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}
function getCustomerRoleNames(roles: Array<{ role: { name: string } }>): string[] { return roles.map((row) => row.role.name); }
function customerOnly(roleNames: string[]): boolean { return roleNames.length === 1 && roleNames[0] === "CUSTOMER"; }
function normalizeProfileText(value: unknown, max: number): string {
  return typeof value === "string" ? value.normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, "").trim().replace(/\s+/g, " ").slice(0, max) : "";
}

export class GoogleAuthenticationService {
  private readonly db: PrismaClient;
  private readonly sessions: SessionService;
  private readonly now: () => Date;
  private readonly termsVersion: string;
  private readonly privacyVersion: string;
  private readonly legalDocumentsApproved: boolean;

  constructor(private readonly options: GoogleAuthenticationOptions) {
    this.db = options.db ?? (prisma as PrismaClient);
    this.sessions = options.sessions ?? new SessionService(this.db, options.logSink);
    this.now = options.now ?? (() => new Date());
    this.termsVersion = options.termsVersion ?? process.env.CUSTOMER_TERMS_VERSION ?? "";
    this.privacyVersion = options.privacyVersion ?? process.env.CUSTOMER_PRIVACY_VERSION ?? "";
    this.legalDocumentsApproved = options.legalDocumentsApproved ?? process.env.REGISTRATION_LEGAL_DOCUMENTS_APPROVED === "true";
  }

  async begin(purpose: "login" | "link" | "reauth", linkUserId?: number): Promise<GoogleAuthorizationStart> {
    const config = readGoogleOAuthConfig();
    if (!config || (purpose !== "login" && !linkUserId)) throw new GoogleAuthenticationFailure();
    const state = randomBytes(32).toString("base64url");
    const nonce = randomBytes(32).toString("base64url");
    const codeVerifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(codeVerifier).digest("base64url");
    const now = this.now();
    await this.db.$transaction(async (tx) => {
      await tx.oAuthAuthorizationTransaction.deleteMany({ where: { provider: GOOGLE_PROVIDER, expiresAt: { lte: now } } });
      await tx.oAuthAuthorizationTransaction.create({ data: {
        provider: GOOGLE_PROVIDER, stateHash: createHash("sha256").update(state).digest("hex"), nonce, codeVerifier,
        purpose, linkUserId: purpose !== "login" ? linkUserId : null,
        expiresAt: new Date(now.getTime() + GOOGLE_OAUTH_TRANSACTION_TTL_MS),
      } });
    });
    const authorizationUrl = await this.options.oidc.createAuthorizationUrl({ redirectUri: config.redirectUri, state, nonce, codeChallenge: challenge });
    return { state, authorizationUrl };
  }

  private async consumeTransaction(cookieState: string, callbackState: string): Promise<{ nonce: string; codeVerifier: string; purpose: string; linkUserId: number | null }> {
    if (!/^[A-Za-z0-9_-]{43}$/.test(cookieState) || !stateMatches(cookieState, callbackState)) throw new GoogleAuthenticationFailure();
    const stateHash = createHash("sha256").update(callbackState).digest("hex");
    const now = this.now();
    try {
      const record = await this.db.$transaction(async (tx) => {
        const candidate = await tx.oAuthAuthorizationTransaction.findUnique({ where: { stateHash } });
        if (!candidate || candidate.provider !== GOOGLE_PROVIDER || candidate.usedAt || candidate.expiresAt <= now) return null;
        const claimed = await tx.oAuthAuthorizationTransaction.updateMany({ where: { id: candidate.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
        return claimed.count === 1 ? candidate : null;
      });
      if (!record) throw new GoogleAuthenticationFailure();
      await this.db.oAuthAuthorizationTransaction.deleteMany({ where: { id: record.id } });
      return { nonce: record.nonce, codeVerifier: record.codeVerifier, purpose: record.purpose, linkUserId: record.linkUserId };
    } catch (error) {
      if (error instanceof GoogleAuthenticationFailure) throw error;
      throw new GoogleAuthenticationFailure();
    }
  }

  async complete(input: { cookieState: string; callbackState: string; callbackUrl: URL; currentUserId?: number; metadata?: SessionRequestMetadata & { previousSessionToken?: string } }): Promise<GoogleCallbackResult> {
    const config = readGoogleOAuthConfig();
    if (!config) throw new GoogleAuthenticationFailure();
    const transaction = await this.consumeTransaction(input.cookieState, input.callbackState);
    if (!["login", "link", "reauth"].includes(transaction.purpose)) throw new GoogleAuthenticationFailure();
    if (transaction.purpose !== "login" && (!input.currentUserId || input.currentUserId !== transaction.linkUserId)) throw new GoogleAuthenticationFailure();
    let claims: GoogleVerifiedClaims;
    try {
      claims = await this.options.oidc.verifyCallback({ callbackUrl: input.callbackUrl, redirectUri: config.redirectUri, state: input.callbackState, nonce: transaction.nonce, codeVerifier: transaction.codeVerifier });
    } catch { throw new GoogleAuthenticationFailure(); }
    if (!claims.emailVerified || !claims.subject || claims.subject.length > 255 || !/^[A-Za-z0-9_-]+$/.test(claims.subject) ||
      !claims.email || claims.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(claims.email)) throw new GoogleAuthenticationFailure();

    let userId: number;
    let needsProfileCompletion = false;
    if (transaction.purpose === "link" || transaction.purpose === "reauth") {
      userId = transaction.linkUserId!;
      try {
        await this.db.$transaction(async (tx) => {
          const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, isActive: true, roles: { select: { role: { select: { name: true } } } } } });
          if (!user?.isActive || !customerOnly(getCustomerRoleNames(user.roles))) throw new GoogleAuthenticationFailure();
          const existing = await tx.externalIdentity.findUnique({ where: { provider_subject: { provider: GOOGLE_PROVIDER, subject: claims.subject } }, select: { userId: true } });
          if (existing && existing.userId !== userId) throw new GoogleAuthenticationFailure();
          const currentProvider = await tx.externalIdentity.findUnique({ where: { userId_provider: { userId, provider: GOOGLE_PROVIDER } }, select: { subject: true } });
          if (currentProvider && currentProvider.subject !== claims.subject) throw new GoogleAuthenticationFailure();
          if (transaction.purpose === "reauth" && (!currentProvider || currentProvider.subject !== claims.subject)) throw new GoogleAuthenticationFailure();
          if (transaction.purpose === "link") {
            if (currentProvider) await tx.externalIdentity.update({ where: { userId_provider: { userId, provider: GOOGLE_PROVIDER } }, data: { profileCompleted: true } });
            else await tx.externalIdentity.create({ data: { userId, provider: GOOGLE_PROVIDER, subject: claims.subject, profileCompleted: true } });
          }
        });
      } catch { throw new GoogleAuthenticationFailure(); }
      if (transaction.purpose === "link") logSecurityEvent("google_identity.linked", userId, this.options.logSink);
    } else {
      const identity = await this.db.externalIdentity.findUnique({
        where: { provider_subject: { provider: GOOGLE_PROVIDER, subject: claims.subject } },
        select: { userId: true, profileCompleted: true, user: { select: { id: true, isActive: true, isEmailVerified: true, roles: { select: { role: { select: { name: true } } } } } } },
      });
      if (identity) {
        if (!identity.user.isActive || !identity.user.isEmailVerified || !customerOnly(getCustomerRoleNames(identity.user.roles))) throw new GoogleAuthenticationFailure();
        userId = identity.userId;
        needsProfileCompletion = !identity.profileCompleted;
      } else {
        const existingByEmail = await this.db.user.findFirst({ where: { email: { equals: claims.email.normalize("NFC").trim().toLowerCase(), mode: "insensitive" } }, select: { id: true } });
        // Matching email never links identities automatically; the customer must authenticate and link explicitly.
        if (existingByEmail || !this.legalDocumentsApproved || !this.termsVersion || !this.privacyVersion) throw new GoogleAuthenticationFailure();
        try {
          const created = await this.db.$transaction(async (tx) => {
            const role = await tx.role.upsert({ where: { name: "CUSTOMER" }, create: { name: "CUSTOMER", description: "Customer account" }, update: {}, select: { id: true } });
            const user = await tx.user.create({ data: {
              email: claims.email.normalize("NFC").trim().toLowerCase(), passwordHash: null,
              fullName: normalizeProfileText(claims.name, 120) || "Google customer", customerId: generateCustomerId(),
              isActive: true, isEmailVerified: true, isPhoneVerified: false,
              roles: { create: { roleId: role.id } },
              externalIdentities: { create: { provider: GOOGLE_PROVIDER, subject: claims.subject, profileCompleted: false } },
            }, select: { id: true } });
            return user;
          });
          userId = created.id;
          needsProfileCompletion = true;
          logSecurityEvent("google_identity.customer_created", userId, this.options.logSink);
        } catch (error) {
          if (error instanceof GoogleAuthenticationFailure || error instanceof Prisma.PrismaClientKnownRequestError) throw new GoogleAuthenticationFailure();
          throw error;
        }
      }
    }

    const reauthenticated = transaction.purpose === "reauth";
    const session = await this.sessions.rotateForUser(userId, input.metadata?.previousSessionToken, input.metadata, { recentAuthAt: this.now() });
    return { sessionToken: session.sessionToken, csrfToken: session.csrfToken, expiresAt: session.expiresAt, sessionId: session.sessionId, userId, needsProfileCompletion, reauthenticated };
  }

  async completeProfile(userId: number, raw: Record<string, unknown>): Promise<void> {
    if (!this.legalDocumentsApproved || !this.termsVersion || !this.privacyVersion) throw new GoogleAuthenticationFailure();
    const fullName = normalizeProfileText(raw.fullName, 120);
    const villageOrTown = normalizeProfileText(raw.villageOrTown, 100);
    const district = normalizeProfileText(raw.district, 100);
    const state = normalizeProfileText(raw.state, 100);
    const postalCode = typeof raw.postalCode === "string" ? raw.postalCode.replace(/\s/g, "") : "";
    const address = normalizeProfileText(raw.address, 300);
    let mobileNumber = "";
    try { mobileNumber = normalizeIndianMobile(typeof raw.mobileNumber === "string" ? raw.mobileNumber : ""); } catch { /* validation response below */ }
    const acceptedTerms = raw.acceptTerms === "on" || raw.acceptTerms === "true" || raw.acceptTerms === true;
    const fields: Record<string, string> = {};
    if (fullName.length < 2) fields.fullName = "Enter your full name.";
    if (!mobileNumber) fields.mobileNumber = "Enter a valid 10-digit Indian mobile number.";
    if (!villageOrTown) fields.villageOrTown = "Enter your village or town.";
    if (!district) fields.district = "Enter your district.";
    if (!state) fields.state = "Enter your state.";
    if (!/^\d{6}$/.test(postalCode)) fields.postalCode = "Enter a valid 6-digit PIN code.";
    if (address.length > 300) fields.address = "Address must be 300 characters or fewer.";
    if (!acceptedTerms) fields.acceptTerms = "Accept the approved terms and privacy policy to continue.";
    if (Object.keys(fields).length) throw new GoogleProfileValidationFailure(fields);

    await this.db.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, roles: { select: { role: { select: { name: true } } } } } });
      if (!user || !customerOnly(getCustomerRoleNames(user.roles))) throw new GoogleAuthenticationFailure();
      const conflictingPhone = await tx.$queryRaw<Array<{ id: number }>>`
        SELECT id FROM users
        WHERE id <> ${userId}
          AND RIGHT(regexp_replace(COALESCE(normalized_phone_number, phone_number, ''), '\\D', '', 'g'), 10) = ${mobileNumber.slice(-10)}
        LIMIT 1
      `;
      if (conflictingPhone.length) throw new GoogleProfileValidationFailure({ mobileNumber: "This mobile number cannot be used for this account." });
      const updated = await tx.user.updateMany({ where: { id: userId }, data: {
        fullName, phoneNumber: mobileNumber, normalizedPhoneNumber: mobileNumber,
        villageOrTown, district, state, postalCode, address: address || null,
        isPhoneVerified: false, termsAcceptedAt: this.now(), termsVersion: this.termsVersion, privacyVersion: this.privacyVersion,
      } });
      if (updated.count !== 1) throw new GoogleAuthenticationFailure();
      await tx.externalIdentity.updateMany({ where: { userId, provider: GOOGLE_PROVIDER, profileCompleted: false }, data: { profileCompleted: true } });
    });
  }

  async unlinkGoogle(userId: number): Promise<void> {
    await this.db.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId }, select: { passwordHash: true, externalIdentities: { select: { id: true, provider: true } }, roles: { select: { role: { select: { name: true } } } } } });
      if (!user || !customerOnly(getCustomerRoleNames(user.roles))) throw new GoogleAuthenticationFailure();
      const google = user.externalIdentities.find((identity) => identity.provider === GOOGLE_PROVIDER);
      const otherProvider = user.externalIdentities.some((identity) => identity.provider !== GOOGLE_PROVIDER);
      if (!google || (!user.passwordHash && !otherProvider)) throw new GoogleAuthenticationFailure();
      await tx.externalIdentity.delete({ where: { id: google.id } });
    });
    logSecurityEvent("google_identity.unlinked", userId, this.options.logSink);
  }
}
