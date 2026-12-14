import { createHash, randomBytes } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";
import { LoginRateLimiter } from "./loginRateLimiter.js";
import { hashPassword } from "./passwordService.js";
import { createOpaqueToken, hashOpaqueToken } from "./tokens.js";
import { EmailVerificationDelivery } from "./emailDelivery.js";
import { SecurityLogEntry } from "./securityLogger.js";

export const REGISTRATION_CONFIRMATION_COOKIE = "UserStoreRegistrationReceipt";
export const REGISTRATION_CONFIRMATION_TTL_MS = 10 * 60 * 1000;
export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
export const EMAIL_VERIFICATION_COOKIE = "UserStoreEmailVerification";

const COMPROMISED_PASSWORDS = new Set([
  "123456789012345", "password1234567", "password12345678", "qwerty123456789",
  "letmein1234567", "welcome1234567", "iloveyou123456", "admin123456789",
]);
const BASE32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export interface RegistrationInput {
  fullName: string; mobileNumber: string; email: string; villageOrTown: string;
  district: string; state: string; pinCode: string; address?: string;
  password: string; confirmPassword: string; acceptTerms: boolean;
}
export interface NormalizedRegistration extends RegistrationInput {
  email: string; mobileNumber: string; state: string; fullName: string;
}
export type RegistrationFieldErrors = Partial<Record<keyof RegistrationInput, string>>;
export class RegistrationValidationError extends Error {
  constructor(public readonly fields: RegistrationFieldErrors) { super("Registration details need attention."); }
}
export class RegistrationUnavailableError extends Error { constructor() { super("Registration is temporarily unavailable."); } }
export class RegistrationRateLimitedError extends Error { constructor() { super("Registration is temporarily unavailable."); } }
export class CustomerIdAllocationError extends Error { constructor() { super("Registration could not be completed. Please try again later."); } }

export function normalizeIndianMobile(value: string): string {
  let digits = value.replace(/[\s()-]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.startsWith("0091")) digits = digits.slice(4);
  else if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  if (!/^\d{10}$/.test(digits) || !/^[6-9]/.test(digits)) throw new Error("invalid mobile");
  return `+91${digits}`;
}

export function generateCustomerId(): string {
  const bytes = randomBytes(10); // 80 bits of collision-resistant randomness.
  let value = BigInt(`0x${bytes.toString("hex")}`);
  let encoded = "";
  for (let i = 0; i < 16; i += 1) { encoded = BASE32[Number(value & 31n)] + encoded; value >>= 5n; }
  return `US-${encoded}`;
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, "").trim().replace(/\s+/g, " ").slice(0, max);
}

export function validateRegistrationInput(raw: Record<string, unknown>): NormalizedRegistration {
  const errors: RegistrationFieldErrors = {};
  const fullName = cleanText(raw.fullName, 120);
  const emailRaw = typeof raw.email === "string" ? raw.email.trim() : "";
  const email = emailRaw.normalize("NFC").toLowerCase();
  let mobileNumber = "";
  try { mobileNumber = normalizeIndianMobile(typeof raw.mobileNumber === "string" ? raw.mobileNumber : ""); } catch { errors.mobileNumber = "Enter a valid 10-digit Indian mobile number."; }
  const villageOrTown = cleanText(raw.villageOrTown, 100);
  const district = cleanText(raw.district, 100);
  const state = cleanText(raw.state || "Assam", 100);
  const pinCode = typeof raw.pinCode === "string" ? raw.pinCode.replace(/\s/g, "") : "";
  const address = cleanText(raw.address, 300);
  const password = typeof raw.password === "string" ? raw.password : "";
  const confirmPassword = typeof raw.confirmPassword === "string" ? raw.confirmPassword : "";
  const acceptTerms = raw.acceptTerms === "on" || raw.acceptTerms === "true" || raw.acceptTerms === true;
  if (fullName.length < 2) errors.fullName = "Enter your full name.";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
  if (!villageOrTown) errors.villageOrTown = "Enter your village or town.";
  if (!district) errors.district = "Enter your district.";
  if (!state) errors.state = "Enter your state.";
  if (!/^\d{6}$/.test(pinCode)) errors.pinCode = "Enter a valid 6-digit PIN code.";
  if (address.length > 300) errors.address = "Address must be 300 characters or fewer.";
  if (Array.from(password).length < 15) errors.password = "Use at least 15 characters.";
  if (Buffer.byteLength(password, "utf8") > 1024) errors.password = "Password is too long.";
  if (COMPROMISED_PASSWORDS.has(password.normalize("NFKC").toLowerCase())) errors.password = "Choose a password that is not commonly compromised.";
  if (password !== confirmPassword) errors.confirmPassword = "Passwords do not match.";
  if (!acceptTerms) errors.acceptTerms = "Accept the terms and privacy notice to continue.";
  if (Object.keys(errors).length) throw new RegistrationValidationError(errors);
  return { fullName, email, mobileNumber, villageOrTown, district, state, pinCode, address, password, confirmPassword, acceptTerms };
}

function uniqueConstraintName(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const candidate = error as { code?: unknown; meta?: unknown; constraint?: unknown };
  const isPrismaUnique = candidate.code === "P2002" || error instanceof Prisma.PrismaClientKnownRequestError;
  const isPostgresUnique = candidate.code === "23505";
  if (!isPrismaUnique && !isPostgresUnique) return undefined;
  const meta = candidate.meta && typeof candidate.meta === "object" ? candidate.meta as Record<string, unknown> : {};
  const adapter = meta.driverAdapterError && typeof meta.driverAdapterError === "object" ? meta.driverAdapterError as Record<string, unknown> : {};
  const cause = adapter.cause && typeof adapter.cause === "object" ? adapter.cause as Record<string, unknown> : {};
  const constraint = cause.constraint && typeof cause.constraint === "object" ? cause.constraint as Record<string, unknown> : {};
  const target = meta.target;
  const values = [constraint.index, candidate.constraint, target, ...(Array.isArray(target) ? target : [])];
  return values.find((value): value is string => typeof value === "string")?.toLowerCase();
}

function isCustomerIdCollision(error: unknown): boolean {
  const constraint = uniqueConstraintName(error);
  return constraint === "users_customer_id_key" || constraint === "customer_id" || constraint === "users_customer_id_key".toLowerCase();
}

function isDuplicateAccountConstraint(error: unknown): boolean {
  const constraint = uniqueConstraintName(error);
  return constraint === "users_email_key" || constraint === "email" ||
    constraint === "users_normalized_phone_number_key" || constraint === "normalized_phone_number";
}

export interface RegistrationServiceOptions {
  db?: PrismaClient; limiter?: LoginRateLimiter; emailDelivery: EmailVerificationDelivery;
  appUrl: string; logSink?: (entry: SecurityLogEntry) => void;
  now?: () => Date;
  generateCustomerId?: () => string;
}
export interface RegistrationResult { accepted: boolean; receiptToken?: string; customerId?: string; }

export class CustomerRegistrationService {
  private readonly db: PrismaClient;
  private readonly now: () => Date;
  constructor(private readonly options: RegistrationServiceOptions) {
    this.db = options.db ?? (prisma as PrismaClient);
    this.now = options.now ?? (() => new Date());
  }

  private log(event: SecurityLogEntry["event"]): void {
    this.options.logSink?.({ event, occurredAt: this.now().toISOString() });
  }

  private async ensureNotLimited(email: string, ipAddress: string): Promise<void> {
    if (!this.options.limiter) throw new RegistrationUnavailableError();
    if (await this.options.limiter.isBlocked(`registration:${email}`, `registration:${ipAddress}`, this.now())) throw new RegistrationRateLimitedError();
    // Count every attempt, including successful/duplicate requests, to bound anonymous work.
    await this.options.limiter.recordFailure(`registration:${email}`, `registration:${ipAddress}`, this.now());
  }

  async consumeRegistrationAttempt(email: string, ipAddress: string): Promise<void> {
    if (!this.options.emailDelivery.isConfigured()) throw new RegistrationUnavailableError();
    await this.ensureNotLimited(email, ipAddress);
  }

  async register(input: NormalizedRegistration, ipAddress: string, attemptAlreadyCounted = false): Promise<RegistrationResult> {
    if (!this.options.emailDelivery.isConfigured()) throw new RegistrationUnavailableError();
    if (!attemptAlreadyCounted) await this.ensureNotLimited(input.email, ipAddress);
    try {
      const duplicateEmail = await this.db.user.findFirst({ where: { email: { equals: input.email, mode: "insensitive" } }, select: { id: true } });
      const mobileDigits = input.mobileNumber.slice(-10);
      const duplicatePhone = await this.db.$queryRaw<Array<{ id: number }>>`SELECT id FROM users WHERE RIGHT(regexp_replace(COALESCE(normalized_phone_number, phone_number, ''), '\\D', '', 'g'), 10) = ${mobileDigits} LIMIT 1`;
      if (duplicateEmail || duplicatePhone.length) {
        this.log("registration.duplicate_suppressed");
        return { accepted: true };
      }

      const passwordHash = await hashPassword(input.password);
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const customerId = this.options.generateCustomerId?.() ?? generateCustomerId();
        const emailToken = createOpaqueToken();
        const receiptToken = createOpaqueToken();
        const now = this.now();
        try {
          const user = await this.db.$transaction(async (tx) => {
            const mobileDigits = input.mobileNumber.slice(-10);
            // Serialize registrations by normalized mobile number so legacy phone_number rows
            // and concurrent new registrations are checked under the same transaction lock.
            // MATERIALIZED forces evaluation of the volatile lock call. The CTE returns
            // an integer for Prisma to decode while retaining transaction-scoped locking.
            const acquired = await tx.$queryRaw<Array<{ acquired: number }>>`
              WITH advisory_lock AS MATERIALIZED (
                SELECT pg_advisory_xact_lock(hashtextextended(${mobileDigits}, 741))
              )
              SELECT 1::integer AS acquired FROM advisory_lock
            `;
            if (acquired[0]?.acquired !== 1) throw new Error("Registration lock acquisition failed.");
            const existingMobile = await tx.$queryRaw<Array<{ id: number }>>`SELECT id FROM users WHERE RIGHT(regexp_replace(COALESCE(normalized_phone_number, phone_number, ''), '\\D', '', 'g'), 10) = ${mobileDigits} LIMIT 1`;
            if (existingMobile.length) return null;
            const role = await tx.role.upsert({ where: { name: "CUSTOMER" }, create: { name: "CUSTOMER", description: "Customer account" }, update: {}, select: { id: true } });
            const created = await tx.user.create({
              data: {
                email: input.email, passwordHash, fullName: input.fullName, phoneNumber: input.mobileNumber,
                normalizedPhoneNumber: input.mobileNumber, customerId, villageOrTown: input.villageOrTown,
                district: input.district, state: input.state, postalCode: input.pinCode, address: input.address || null,
                isActive: false, isEmailVerified: false,
                roles: { create: { role: { connect: { id: role.id } } } },
                emailVerificationTokens: { create: { tokenHash: hashOpaqueToken(emailToken), expiresAt: new Date(now.getTime() + EMAIL_VERIFICATION_TTL_MS) } },
                registrationConfirmations: { create: { tokenHash: hashOpaqueToken(receiptToken), expiresAt: new Date(now.getTime() + REGISTRATION_CONFIRMATION_TTL_MS) } },
              }, select: { id: true, email: true, customerId: true },
            });
            return created;
          });
          if (!user) {
            this.log("registration.duplicate_suppressed");
            return { accepted: true };
          }
          const verificationUrl = `${this.options.appUrl.replace(/\/$/, "")}/register/verify/?token=${encodeURIComponent(emailToken)}`;
          try {
            await this.options.emailDelivery.sendVerificationEmail({ email: user.email, verificationUrl });
          } catch {
            // Keep the account inactive and token stored; the generic response does not claim delivery.
            this.log("registration.email_delivery_failed");
            return { accepted: true, receiptToken, customerId: user.customerId ?? undefined };
          }
          this.log("registration.succeeded");
          return { accepted: true, receiptToken, customerId: user.customerId ?? undefined };
        } catch (error) {
          if (isCustomerIdCollision(error)) {
            if (attempt < 2) continue;
            throw new CustomerIdAllocationError();
          }
          if (isDuplicateAccountConstraint(error)) {
            this.log("registration.duplicate_suppressed");
            return { accepted: true };
          }
          throw error;
        }
      }
      throw new Error("Customer identifier generation exhausted collision retries.");
    } catch (error) {
      // Unknown unique violations and infrastructure errors must not masquerade as duplicates.
      throw error;
    }
  }

  async getConfirmation(receiptToken: string): Promise<{ customerId: string } | undefined> {
    if (!/^[A-Za-z0-9_-]{43}$/.test(receiptToken)) return undefined;
    const record = await this.db.registrationConfirmation.findFirst({
      where: { tokenHash: hashOpaqueToken(receiptToken), expiresAt: { gt: this.now() } },
      select: { user: { select: { customerId: true } } },
    });
    return record?.user.customerId ? { customerId: record.user.customerId } : undefined;
  }

  async verifyEmail(token: string): Promise<boolean> {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
    const tokenHash = hashOpaqueToken(token);
    return this.db.$transaction(async (tx) => {
      const record = await tx.emailVerificationToken.findUnique({ where: { tokenHash }, select: { id: true, userId: true, expiresAt: true, usedAt: true } });
      if (!record || record.usedAt || record.expiresAt <= this.now()) return false;
      const claimed = await tx.emailVerificationToken.updateMany({ where: { id: record.id, usedAt: null, expiresAt: { gt: this.now() } }, data: { usedAt: this.now() } });
      if (claimed.count !== 1) return false;
      await tx.user.update({ where: { id: record.userId }, data: { isEmailVerified: true, isActive: true } });
      await tx.emailVerificationToken.deleteMany({ where: { userId: record.userId, id: { not: record.id } } });
      return true;
    });
  }

  async requestResend(emailValue: string, ipAddress: string): Promise<void> {
    if (!this.options.emailDelivery.isConfigured() || !this.options.limiter) return;
    const email = emailValue.trim().normalize("NFC").toLowerCase();
    try {
      if (await this.options.limiter.isBlocked(`verification:${email}`, `verification:${ipAddress}`, this.now())) return;
      await this.options.limiter.recordFailure(`verification:${email}`, `verification:${ipAddress}`, this.now());
      const user = await this.db.user.findUnique({ where: { email }, select: { id: true, email: true, isEmailVerified: true, isActive: true } });
      if (!user || user.isEmailVerified || user.isActive) return;
      const token = createOpaqueToken();
      await this.db.$transaction(async (tx) => {
        await tx.emailVerificationToken.deleteMany({ where: { userId: user.id } });
        await tx.emailVerificationToken.create({ data: { userId: user.id, tokenHash: hashOpaqueToken(token), expiresAt: new Date(this.now().getTime() + EMAIL_VERIFICATION_TTL_MS) } });
      });
      try { await this.options.emailDelivery.sendVerificationEmail({ email: user.email, verificationUrl: `${this.options.appUrl.replace(/\/$/, "")}/register/verify/?token=${encodeURIComponent(token)}` }); }
      catch { /* Generic resend acknowledgement; delivery is not represented as successful. */ }
    } catch {
      // Do not expose whether the account exists or whether delivery/database work failed.
    }
  }
}

export function hashEmailToken(token: string): string { return createHash("sha256").update(token, "utf8").digest("hex"); }
