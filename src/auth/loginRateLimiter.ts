import { createHmac } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../db/client.js";

export interface LoginRateLimitOptions {
  maxFailures?: number;
  windowMs?: number;
  blockMs?: number;
  hmacKey?: string;
}

export class LoginRateLimiter {
  private readonly maxFailures: number;
  private readonly windowMs: number;
  private readonly blockMs: number;
  private readonly hmacKey: string;

  constructor(private readonly db: PrismaClient = prisma as PrismaClient, options: LoginRateLimitOptions = {}) {
    this.maxFailures = options.maxFailures ?? 8;
    this.windowMs = options.windowMs ?? 15 * 60 * 1000;
    this.blockMs = options.blockMs ?? 15 * 60 * 1000;
    this.hmacKey = options.hmacKey ?? process.env.AUTH_RATE_LIMIT_HMAC_KEY ?? "";
    if (!Number.isInteger(this.maxFailures) || this.maxFailures < 1 || this.windowMs < 1000 || this.blockMs < 1000) {
      throw new Error("Authentication rate-limit settings are invalid.");
    }
    if (Buffer.byteLength(this.hmacKey, "utf8") < 32) {
      throw new Error("AUTH_RATE_LIMIT_HMAC_KEY must contain at least 32 bytes before authentication can be enabled.");
    }
  }

  private keyHash(kind: "account" | "ip", value: string): string {
    const normalized = kind === "account" ? value.trim().toLowerCase() : value.trim();
    return createHmac("sha256", this.hmacKey).update(`${kind}:${normalized || "unknown"}`).digest("hex");
  }

  private bucketHashes(email: string, ipAddress: string): [string, string] {
    return [this.keyHash("account", email), this.keyHash("ip", ipAddress)];
  }

  async isBlocked(email: string, ipAddress: string, now = new Date()): Promise<boolean> {
    const keys = this.bucketHashes(email, ipAddress);
    const count = await this.db.loginAttemptBucket.count({
      where: { keyHash: { in: keys }, blockedUntil: { gt: now } },
    });
    return count > 0;
  }

  async recordFailure(email: string, ipAddress: string, now = new Date()): Promise<boolean> {
    const keys = this.bucketHashes(email, ipAddress);
    // Persist UTC wall-clock timestamps explicitly. The schema uses PostgreSQL timestamp(3)
    // without time zone, so bind ISO-8601 UTC text and cast every date parameter in SQL.
    const nowUtc = now.toISOString();
    const windowStartUtc = new Date(now.getTime() - this.windowMs).toISOString();
    const blockedUntilUtc = new Date(now.getTime() + this.blockMs).toISOString();
    const resetBucket = Prisma.sql`(
      "login_attempt_buckets"."window_started_at" <= ${windowStartUtc}::timestamp(3)
      OR ("login_attempt_buckets"."blocked_until" IS NOT NULL
        AND "login_attempt_buckets"."blocked_until" <= ${nowUtc}::timestamp(3))
    )`;
    return this.db.$transaction(async (tx) => {
      let blocked = false;
      for (const keyHash of keys) {
        const rows = await tx.$queryRaw<Array<{ blocked_until: Date | null }>>(Prisma.sql`
          INSERT INTO "login_attempt_buckets" ("key_hash", "failures", "window_started_at", "blocked_until", "updated_at")
          VALUES (
            ${keyHash}, 1, ${nowUtc}::timestamp(3),
            CASE WHEN ${this.maxFailures} <= 1 THEN ${blockedUntilUtc}::timestamp(3) ELSE NULL::timestamp(3) END,
            ${nowUtc}::timestamp(3)
          )
          ON CONFLICT ("key_hash") DO UPDATE SET
            "failures" = CASE WHEN ${resetBucket}
              THEN 1 ELSE "login_attempt_buckets"."failures" + 1 END,
            "window_started_at" = CASE WHEN ${resetBucket}
              THEN ${nowUtc}::timestamp(3) ELSE "login_attempt_buckets"."window_started_at" END,
            "blocked_until" = CASE WHEN
              (CASE WHEN ${resetBucket}
                THEN 1 ELSE "login_attempt_buckets"."failures" + 1 END) >= ${this.maxFailures}
              THEN ${blockedUntilUtc}::timestamp(3) ELSE NULL::timestamp(3) END,
            "updated_at" = ${nowUtc}::timestamp(3)
          RETURNING "blocked_until"
        `);
        if (rows[0]?.blocked_until && rows[0].blocked_until > now) blocked = true;
      }
      return blocked;
    });
  }

  async recordSuccess(email: string): Promise<void> {
    await this.db.loginAttemptBucket.deleteMany({ where: { keyHash: this.keyHash("account", email) } });
  }
}
