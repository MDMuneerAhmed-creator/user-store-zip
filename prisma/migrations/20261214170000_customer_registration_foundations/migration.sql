-- Stage 15B customer registration. Existing user rows remain valid and unchanged.
ALTER TABLE "users"
  ADD COLUMN "customer_id" TEXT,
  ADD COLUMN "normalized_phone_number" TEXT,
  ADD COLUMN "village_or_town" TEXT,
  ADD COLUMN "district" TEXT,
  ADD COLUMN "state" TEXT,
  ADD COLUMN "postal_code" TEXT,
  ADD COLUMN "address" TEXT;

CREATE UNIQUE INDEX "users_customer_id_key" ON "users"("customer_id");
CREATE UNIQUE INDEX "users_normalized_phone_number_key" ON "users"("normalized_phone_number");

CREATE TABLE "email_verification_tokens" (
  "id" SERIAL NOT NULL,
  "user_id" INTEGER NOT NULL,
  "token_hash" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "used_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "email_verification_tokens_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "email_verification_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "email_verification_tokens_token_hash_key" ON "email_verification_tokens"("token_hash");
CREATE INDEX "email_verification_tokens_user_id_created_at_idx" ON "email_verification_tokens"("user_id", "created_at");
CREATE INDEX "email_verification_tokens_expires_at_idx" ON "email_verification_tokens"("expires_at");

CREATE TABLE "registration_confirmations" (
  "id" SERIAL NOT NULL,
  "user_id" INTEGER NOT NULL,
  "token_hash" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "registration_confirmations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "registration_confirmations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "registration_confirmations_token_hash_key" ON "registration_confirmations"("token_hash");
CREATE INDEX "registration_confirmations_expires_at_idx" ON "registration_confirmations"("expires_at");
