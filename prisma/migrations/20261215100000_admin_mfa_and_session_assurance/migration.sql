-- Add administrator MFA, recovery codes, login challenges and session assurance metadata.
-- Existing customer sessions retain their CUSTOMER context and default assurance level.
ALTER TABLE "sessions"
  ADD COLUMN "auth_context" VARCHAR(16) NOT NULL DEFAULT 'CUSTOMER',
  ADD COLUMN "assurance_level" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "idle_expires_at" TIMESTAMP(3),
  ADD COLUMN "absolute_expires_at" TIMESTAMP(3),
  ADD COLUMN "last_activity_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "last_mfa_at" TIMESTAMP(3);
CREATE INDEX "sessions_user_id_auth_context_idx" ON "sessions"("user_id", "auth_context");

CREATE TABLE "admin_mfa" (
  "user_id" INTEGER NOT NULL,
  "encrypted_secret" TEXT NOT NULL,
  "enabled_at" TIMESTAMP(3) NOT NULL,
  "last_accepted_step" BIGINT,
  "pending_encrypted_secret" TEXT,
  "pending_expires_at" TIMESTAMP(3),
  "pending_started_at" TIMESTAMP(3),
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "admin_mfa_pkey" PRIMARY KEY ("user_id")
);
ALTER TABLE "admin_mfa" ADD CONSTRAINT "admin_mfa_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "admin_auth_challenges" (
  "id" SERIAL NOT NULL,
  "user_id" INTEGER NOT NULL,
  "token_hash" CHAR(64) NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "consumed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_auth_challenges_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "admin_auth_challenges_token_hash_key" ON "admin_auth_challenges"("token_hash");
CREATE INDEX "admin_auth_challenges_user_id_expires_at_idx" ON "admin_auth_challenges"("user_id", "expires_at");
ALTER TABLE "admin_auth_challenges" ADD CONSTRAINT "admin_auth_challenges_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "admin_mfa_recovery_codes" (
  "id" SERIAL NOT NULL,
  "user_id" INTEGER NOT NULL,
  "code_hash" CHAR(64) NOT NULL,
  "used_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_mfa_recovery_codes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "admin_mfa_recovery_codes_code_hash_key" ON "admin_mfa_recovery_codes"("code_hash");
CREATE INDEX "admin_mfa_recovery_codes_user_id_used_at_idx" ON "admin_mfa_recovery_codes"("user_id", "used_at");
ALTER TABLE "admin_mfa_recovery_codes" ADD CONSTRAINT "admin_mfa_recovery_codes_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
