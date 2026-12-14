-- Google OIDC customer identities and first-login profile completion.
-- Additive and safe for existing customer accounts.
ALTER TABLE "users" ALTER COLUMN "password_hash" DROP NOT NULL;
ALTER TABLE "users" ADD COLUMN "terms_accepted_at" TIMESTAMP(3),
  ADD COLUMN "terms_version" TEXT,
  ADD COLUMN "privacy_version" TEXT;

CREATE TABLE "external_identities" (
  "id" SERIAL NOT NULL,
  "user_id" INTEGER NOT NULL,
  "provider" VARCHAR(32) NOT NULL,
  "subject" VARCHAR(255) NOT NULL,
  "profile_completed" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "external_identities_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "external_identities_provider_subject_key" ON "external_identities"("provider", "subject");
CREATE UNIQUE INDEX "external_identities_user_id_provider_key" ON "external_identities"("user_id", "provider");
CREATE INDEX "external_identities_user_id_idx" ON "external_identities"("user_id");
ALTER TABLE "external_identities" ADD CONSTRAINT "external_identities_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "oauth_authorization_transactions" (
  "id" SERIAL NOT NULL,
  "provider" VARCHAR(32) NOT NULL,
  "state_hash" CHAR(64) NOT NULL,
  "nonce" VARCHAR(128) NOT NULL,
  "code_verifier" VARCHAR(128) NOT NULL,
  "purpose" VARCHAR(16) NOT NULL,
  "link_user_id" INTEGER,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "used_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "oauth_authorization_transactions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "oauth_authorization_transactions_state_hash_key" ON "oauth_authorization_transactions"("state_hash");
CREATE INDEX "oauth_authorization_transactions_expires_at_idx" ON "oauth_authorization_transactions"("expires_at");
ALTER TABLE "oauth_authorization_transactions" ADD CONSTRAINT "oauth_authorization_transactions_link_user_id_fkey"
  FOREIGN KEY ("link_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
