import { PrismaClient } from "@prisma/client";
import { logSecurityEvent } from "./securityLogger.js";

export const AUTH_MAINTENANCE_BATCH_SIZE = 100;
export const AUTH_MAINTENANCE_MAX_BATCHES = 10;
export const REVOKED_SESSION_RETENTION_MS = 30 * 24 * 60 * 60_000;
const RATE_LIMIT_RETENTION_MS = 30 * 24 * 60 * 60_000;

export interface MaintenanceResult { sessions: number; passwordResetTokens: number; emailVerificationTokens: number; oauthTransactions: number; registrationConfirmations: number; adminChallenges: number; expiredMfaEnrollments: number; rateLimitBuckets: number; }

type IdRow<Id extends number | string> = { id: Id };
async function drainBatches<Id extends number | string>(
  find: (take: number) => Promise<IdRow<Id>[]>,
  remove: (ids: Id[]) => Promise<{ count: number }>,
  batchSize: number,
  maxBatches: number,
): Promise<number> {
  let total = 0;
  for (let batch = 0; batch < maxBatches; batch++) {
    const rows = await find(batchSize);
    if (!rows.length) break;
    const result = await remove(rows.map(({ id }) => id));
    total += result.count;
    if (rows.length < batchSize) break;
  }
  return total;
}

export async function runAuthenticationMaintenance(
  db: PrismaClient,
  options: { now?: Date; batchSize?: number; maxBatches?: number; scopeUserIds?: number[]; rateLimitKeyHashes?: string[] } = {},
): Promise<MaintenanceResult> {
  const now = options.now ?? new Date();
  const batchSize = Math.max(1, Math.min(500, Math.floor(options.batchSize ?? AUTH_MAINTENANCE_BATCH_SIZE)));
  const maxBatches = Math.max(1, Math.min(20, Math.floor(options.maxBatches ?? AUTH_MAINTENANCE_MAX_BATCHES)));
  const revokedCutoff = new Date(now.getTime() - REVOKED_SESSION_RETENTION_MS);
  const rateCutoff = new Date(now.getTime() - RATE_LIMIT_RETENTION_MS);
  const ownerScope = options.scopeUserIds ? { userId: { in: options.scopeUserIds } } : {};
  const linkedOwnerScope = options.scopeUserIds ? { linkUserId: { in: options.scopeUserIds } } : {};
  const rateScope = options.rateLimitKeyHashes ? { keyHash: { in: options.rateLimitKeyHashes } } : {};
  const result: MaintenanceResult = {
    sessions: await drainBatches(
      (take) => db.session.findMany({ where: { ...ownerScope, OR: [{ expiresAt: { lte: now } }, { idleExpiresAt: { lte: now } }, { absoluteExpiresAt: { lte: now } }, { revokedAt: { lte: revokedCutoff } }] }, select: { id: true }, orderBy: { id: "asc" }, take }),
      (ids) => db.session.deleteMany({ where: { id: { in: ids }, ...ownerScope, OR: [{ expiresAt: { lte: now } }, { idleExpiresAt: { lte: now } }, { absoluteExpiresAt: { lte: now } }, { revokedAt: { lte: revokedCutoff } }] } }), batchSize, maxBatches),
    passwordResetTokens: await drainBatches(
      (take) => db.passwordResetToken.findMany({ where: { ...ownerScope, OR: [{ expiresAt: { lte: now } }, { isUsed: true, createdAt: { lte: revokedCutoff } }] }, select: { id: true }, orderBy: { id: "asc" }, take }),
      (ids) => db.passwordResetToken.deleteMany({ where: { id: { in: ids }, ...ownerScope, OR: [{ expiresAt: { lte: now } }, { isUsed: true, createdAt: { lte: revokedCutoff } }] } }), batchSize, maxBatches),
    emailVerificationTokens: await drainBatches(
      (take) => db.emailVerificationToken.findMany({ where: { ...ownerScope, OR: [{ expiresAt: { lte: now } }, { usedAt: { lte: revokedCutoff } }] }, select: { id: true }, orderBy: { id: "asc" }, take }),
      (ids) => db.emailVerificationToken.deleteMany({ where: { id: { in: ids }, ...ownerScope, OR: [{ expiresAt: { lte: now } }, { usedAt: { lte: revokedCutoff } }] } }), batchSize, maxBatches),
    oauthTransactions: await drainBatches(
      (take) => db.oAuthAuthorizationTransaction.findMany({ where: { ...linkedOwnerScope, OR: [{ expiresAt: { lte: now } }, { usedAt: { lte: revokedCutoff } }] }, select: { id: true }, orderBy: { id: "asc" }, take }),
      (ids) => db.oAuthAuthorizationTransaction.deleteMany({ where: { id: { in: ids }, ...linkedOwnerScope, OR: [{ expiresAt: { lte: now } }, { usedAt: { lte: revokedCutoff } }] } }), batchSize, maxBatches),
    registrationConfirmations: await drainBatches(
      (take) => db.registrationConfirmation.findMany({ where: { ...ownerScope, expiresAt: { lte: now } }, select: { id: true }, orderBy: { id: "asc" }, take }),
      (ids) => db.registrationConfirmation.deleteMany({ where: { id: { in: ids }, ...ownerScope, expiresAt: { lte: now } } }), batchSize, maxBatches),
    adminChallenges: await drainBatches(
      (take) => db.adminAuthChallenge.findMany({ where: { ...ownerScope, OR: [{ expiresAt: { lte: now } }, { consumedAt: { lte: revokedCutoff } }] }, select: { id: true }, orderBy: { id: "asc" }, take }),
      (ids) => db.adminAuthChallenge.deleteMany({ where: { id: { in: ids }, ...ownerScope, OR: [{ expiresAt: { lte: now } }, { consumedAt: { lte: revokedCutoff } }] } }), batchSize, maxBatches),
    expiredMfaEnrollments: await drainBatches(
      (take) => db.adminMfa.findMany({ where: { ...ownerScope, pendingExpiresAt: { lte: now }, pendingEncryptedSecret: { not: null } }, select: { userId: true }, orderBy: { userId: "asc" }, take }).then((rows) => rows.map(({ userId }) => ({ id: userId }))),
      (ids) => db.adminMfa.updateMany({ where: { userId: { in: ids }, pendingExpiresAt: { lte: now }, pendingEncryptedSecret: { not: null } }, data: { pendingEncryptedSecret: null, pendingExpiresAt: null, pendingStartedAt: null, updatedAt: now } }), batchSize, maxBatches),
    rateLimitBuckets: await drainBatches(
      (take) => db.loginAttemptBucket.findMany({ where: { ...rateScope, updatedAt: { lte: rateCutoff } }, select: { keyHash: true }, orderBy: { keyHash: "asc" }, take }).then((rows) => rows.map(({ keyHash }) => ({ id: keyHash }))),
      (ids) => db.loginAttemptBucket.deleteMany({ where: { keyHash: { in: ids }, updatedAt: { lte: rateCutoff } } }), batchSize, maxBatches),
  };
  return result;
}

export function startAuthenticationMaintenanceScheduler(db: PrismaClient, intervalMs = 60 * 60_000): NodeJS.Timeout {
  const run = () => { void runAuthenticationMaintenance(db).catch(() => logSecurityEvent("auth_maintenance.failed")); };
  run();
  const timer = setInterval(run, Math.max(60_000, intervalMs));
  timer.unref();
  return timer;
}
