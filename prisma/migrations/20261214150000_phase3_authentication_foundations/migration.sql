-- Stage 15A authentication foundations. Additive only; existing account/session data is preserved.
ALTER TABLE "sessions"
  ADD COLUMN "csrf_token_hash" TEXT;

CREATE TABLE "login_attempt_buckets" (
  "key_hash" TEXT NOT NULL,
  "failures" INTEGER NOT NULL DEFAULT 0,
  "window_started_at" TIMESTAMP(3) NOT NULL,
  "blocked_until" TIMESTAMP(3),
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "login_attempt_buckets_pkey" PRIMARY KEY ("key_hash"),
  CONSTRAINT "login_attempt_buckets_failures_nonnegative_check" CHECK ("failures" >= 0)
);

CREATE INDEX "login_attempt_buckets_blocked_until_idx"
  ON "login_attempt_buckets"("blocked_until");
