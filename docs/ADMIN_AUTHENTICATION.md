# Administrator authentication (Stage 15D)

## Scope and activation

The administrator routes are available only when `DATA_SOURCE=postgres`. There is no public administrator registration. Customer login, registration, password recovery and Google sign-in do not create administrator privileges. No production account has been created as part of this implementation. The portal is an authentication and security placeholder; business workflows remain out of scope.

Administrator access requires an active, verified account with exactly one `ADMIN` or `SUPER_ADMIN` role, a provisioned MFA record, successful password authentication, and a second factor. Initial provisioning and recovery scripts explicitly refuse `NODE_ENV=production` and require an interactive terminal.

## Local provisioning

1. Back up the local development database through the established database procedure.
2. Configure local `DATABASE_URL`, `DATA_SOURCE=postgres`, `AUTH_RATE_LIMIT_HMAC_KEY`, `PREAUTH_CSRF_HMAC_KEY`, and `ADMIN_MFA_ENCRYPTION_KEY` in the ignored `.env` file. Generate a separate MFA key with `openssl rand -base64 32`; do not reuse another key.
3. Run `npm run db:migrate:test` only when testing the schema. For an authorized local development account use `npm run admin:provision` with a development-only `DATABASE_URL`. Provisioning and recovery scripts require a loopback database connection and reject production mode.
4. The command accepts the password through hidden interactive input, requires a strong password, displays a terminal QR code and manual TOTP setup key, verifies a live code before inserting anything, and displays recovery codes once. Store them in an approved secret vault; do not paste them into logs or tickets.
5. The first account must be `SUPER_ADMIN`. Later `ADMIN` provisioning requires that an active super administrator already exists. The utility does not seed default credentials.

The provisioning utility refuses production mode. Production bootstrap must be designed and approved separately, with a controlled operator workflow and secret delivery procedure.

## Login and MFA

`GET/POST /admin/login/` accepts only email and password, uses a generic failure response and the account/IP HMAC rate limiter, then creates a five-minute one-use server-side challenge. It does not create a session. `POST /admin/mfa/verify/` accepts a current six-digit TOTP or an unused recovery code. TOTP secrets use AES-256-GCM at rest. The independent 32-byte key is `ADMIN_MFA_ENCRYPTION_KEY`; accepted time steps are stored and updated with compare-and-set in the database to reject replay. Recovery codes are high-entropy, SHA-256 hashed and atomically consumed once.

Authenticated administrators can rotate their authenticator after recent MFA at `/admin/mfa/enroll/`. The pending secret is encrypted, expires after ten minutes and replaces the active secret only after a valid code. The QR/manual setup key is rendered only to the authorized no-store session. Recovery-code regeneration and MFA-sensitive operations require recent MFA in the service layer when exposed.

## Sessions and cookies

Administrator sessions share PostgreSQL storage but use `auth_context=ADMIN`, assurance level 2, a 15-minute sliding idle timeout and an eight-hour absolute timeout. The browser receives a separate HttpOnly, SameSite=Strict cookie; HTTPS production uses the `__Host-` prefix and Secure. Session tokens are opaque and stored only as hashes. User disablement, role mismatch or missing MFA invalidates admin sessions. The session resolver refreshes the idle expiry and refuses customer/admin context crossover. State-changing routes validate origin and CSRF tokens.

If the new session columns or MFA tables are absent, customer session lookup falls back only for recognized Prisma missing-schema errors and only accepts a CUSTOMER role. Admin session resolution fails closed until the migration is present. A sandboxed loopback browser in test mode may send `Origin: null` without `Referer`; signed CSRF remains mandatory for that test-only exception. Production rejects this case and requires a configured HTTPS `APP_URL`.

## Recovery

Run `npm run admin:recover` from an authorized local terminal. It requires an unused recovery code and a new strong password through hidden prompts, consumes the code, invalidates remaining codes, revokes sessions/challenges and writes an audit event. It does not bypass MFA or use a mobile number. If all recovery codes are unavailable, stop and use an independently approved, audited database-operator procedure; there is no public reset or MFA bypass route.

## Database and audit

The additive migration `prisma/migrations/20261215100000_admin_mfa_and_session_assurance/migration.sql` adds authentication context/session assurance fields and the administrator MFA, challenge and recovery-code tables. Apply the migration for automated validation with `npm run db:migrate:test`; that command guards for `user_store_test_db`. This Stage 15D work does not apply migrations to `user_store_db`.

Audit rows record provisioning, recovery and security actions without passwords, TOTP material, recovery codes, session tokens or OAuth tokens. Security logs use an allow-listed event and optional user ID only.

## Validation and current limitations

## Validation results

- Prisma Client generation and schema validation: passed (Prisma 7.10.1).
- TypeScript validation and production build: passed.
- Existing test suites: 80 static + 10 PostgreSQL repository + 11 authentication + 19 registration + 7 customer authentication + 8 Google authentication tests passed (135 total).
- Administrator authentication suite: 17 tests passed against `user_store_test_db` (152 tests total).
- Browser verification: synthetic password login, MFA challenge, authenticator enrollment, protected portal and logout passed. Login and dashboard had no horizontal overflow at 320, 390, 768, 1024 and 1440 CSS pixels.
- Dependency audit: `npm audit` reported zero vulnerabilities.
- `git diff --check`: passed.

Live production activation, a production encryption key and secure key rotation/storage plan, a production bootstrap workflow, independent security review and all actual admin business modules remain required. The new migration was not applied to `user_store_db`; its existing customer sessions retain compatibility until that migration is separately approved. No live Google authentication was performed; Google credentials are not needed by administrator login. Synthetic audit records from integration runs remain append-only by design; their test identities are sanitized and their sessions, MFA rows, recovery codes and role assignments are cleaned up.
