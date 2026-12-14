ALTER TABLE "sessions"
  ADD COLUMN "recent_auth_at" TIMESTAMP(3),
  ADD COLUMN "revoked_at" TIMESTAMP(3);

UPDATE "sessions"
SET "recent_auth_at" = "created_at",
    "absolute_expires_at" = COALESCE("absolute_expires_at", "expires_at"),
    "idle_expires_at" = COALESCE(
      "idle_expires_at",
      LEAST("expires_at", "last_activity_at" + INTERVAL '30 minutes')
    );

CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");
CREATE INDEX "sessions_revoked_at_idx" ON "sessions"("revoked_at");

ALTER TABLE "service_applications"
  ADD COLUMN "user_id" INTEGER REFERENCES "users"("id") ON DELETE SET NULL;
CREATE INDEX "service_applications_user_id_idx" ON "service_applications"("user_id");

ALTER TABLE "product_orders"
  ADD COLUMN "user_id" INTEGER REFERENCES "users"("id") ON DELETE SET NULL;
CREATE INDEX "product_orders_user_id_idx" ON "product_orders"("user_id");
