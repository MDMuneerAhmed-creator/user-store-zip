-- Phone ownership is intentionally unverified until a separately approved mechanism exists.
ALTER TABLE "users"
  ADD COLUMN "is_phone_verified" BOOLEAN NOT NULL DEFAULT false;
