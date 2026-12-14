# Authentication Architecture — Phase 3, Stage 15A

## Scope and activation boundary

Stage 15A adds server-side building blocks only. It does not add login, registration, logout, password recovery, admin provisioning routes, forms, templates, or navigation. `server.ts` does not mount the authentication middleware, so the existing public website and routes remain unchanged. The services are usable only by internal application code and the isolated test suite until Stage 15B adds reviewed routes and UI.

## Existing identity data

- `User` stores a unique email, full name, `password_hash`, active and email-verification flags.
- `Role` and `UserRole` provide a many-to-many role assignment. Valid authorization roles are `CUSTOMER`, `ADMIN`, and `SUPER_ADMIN`.
- `Session` stores a unique SHA-256 hash of a 256-bit opaque cookie token, optional client metadata, expiry, and a SHA-256 hash of the session-bound CSRF token. Neither raw token is stored.
- `PasswordResetToken` already stores only a unique token hash, expiry, and one-use state. Stage 15A does not issue or redeem these tokens.
- `LoginAttemptBucket` stores HMAC-SHA-256 account/IP bucket keys, counters, and lockout times. Email addresses and IPs are not persisted in the limiter table.

The additive migration adds the nullable CSRF hash to existing sessions and creates the rate-limit table. It does not delete or rewrite existing users, roles, sessions, reset tokens, or catalogue data. Old sessions without a CSRF hash cannot authorize state-changing requests and should be reauthenticated when routes are activated.

## Passwords and authentication responses

Passwords are hashed with Argon2id using 19,456 KiB memory, 2 iterations, and parallelism 1. Argon2 generates a unique salt and stores parameters with the encoded hash. Password inputs are bounded to 1,024 UTF-8 bytes. Password verification accepts Argon2id hashes only. Unknown, disabled, unverified, roleless, rate-limited, and wrong-password cases share one generic authentication error. A dummy Argon2 hash is verified for unknown accounts to reduce timing differences.

The parameters meet OWASP Password Storage Cheat Sheet's minimum Argon2id configuration: <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>.

## Sessions, cookies, rotation, and CSRF

Session and CSRF values use 32 cryptographically random bytes encoded as base64url. Session lookup hashes the submitted opaque token with SHA-256 and checks expiry and the user's active status. A successful authentication creates a new session and deletes the presented previous session hash in the same transaction, preventing session fixation. The session lifetime is 12 hours.

Cookies are HttpOnly, SameSite=Strict, Path=/, and have no Domain attribute. Production uses a `__Host-` cookie name and always sets Secure; development uses a non-prefixed cookie over local HTTP. The production deployment must serve the site over HTTPS. The CSRF token is returned only to trusted server-side route code for inclusion in a form or response header; the browser must send it in `X-CSRF-Token`. CSRF middleware rejects state-changing methods without a session-bound token and uses a constant-time hash comparison. Safe methods are GET, HEAD, and OPTIONS.

Session and CSRF guidance: <https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html> and <https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html>.

## Roles and privilege boundaries

Role checks use database-loaded role names, never client claims. The role hierarchy is `CUSTOMER` < `ADMIN` < `SUPER_ADMIN`; higher roles satisfy lower-level route requirements. There is no public registration or role-assignment route, no password-derived privilege, and no request field that can set roles. Stage 15B must keep administrator provisioning as an audited, out-of-band operation; only an existing SUPER_ADMIN may approve an administrator role change, and SUPER_ADMIN bootstrap must use a one-time operational procedure rather than public signup.

## Login throttling and security logs

The PostgreSQL limiter enforces eight failed attempts per account and per client-address key within 15 minutes, followed by a 15-minute block. Keys are HMAC-SHA-256 pseudonyms using `AUTH_RATE_LIMIT_HMAC_KEY`, which must be a high-entropy secret of at least 32 bytes. Generate one with `openssl rand -hex 32`, keep it in the ignored `.env` or deployment secret store, and rotate it only with a planned limiter-key migration/expiry strategy. No auth route is active yet; configure the key before Stage 15B.

### PostgreSQL timestamp correction and regression coverage

The first integration run exposed PostgreSQL error `42804`: the `ON CONFLICT` upsert assigned a bound `blocked_until` parameter and an untyped `NULL` inside a `CASE`, while the column is `timestamp(3) without time zone`. The PostgreSQL adapter supplied the parameter as text, leaving the `CASE` result typed as text. The fix keeps parameterized SQL and explicitly casts every date parameter, the `NULL` arm, and the composed reset predicate to `timestamp(3)`. JavaScript timestamps are serialized with `toISOString()` and treated as UTC wall-clock timestamps; the Prisma model explicitly declares `@db.Timestamp(3)`, matching the already-applied additive migration. Window counters reset at the UTC window boundary, and a block-expiry attempt begins a new window. The `INSERT ... ON CONFLICT DO UPDATE` keeps increments atomic under concurrency.

Authentication foundation regression tests cover initial bucket creation, repeated failures, independent account/IP blocking, HMAC-only storage, exact block expiry, UTC window reset, concurrent counter updates, successful-login account-counter clearing, generic invalid-credential errors, infrastructure-error propagation, and session rotation with hashed session/CSRF tokens. Test-created users and sessions are removed by the test user's ID and cascade; only roles created by the test and HMAC bucket hashes derived from its unique email/IP fixtures are cleaned up. No broad table cleanup is used.

Final Stage 15A validation passed: Prisma Client generation, Prisma schema validation, TypeScript validation, production build, 80/80 static tests, 10/10 existing PostgreSQL integration tests, 11/11 authentication foundation tests, `npm audit` (zero vulnerabilities), and `git diff --check`. All database mutation tests target `user_store_test_db`; no test database reset is used.

Structured authentication logs use an allow-listed event name, timestamp, and optional numeric user ID. Passwords, email addresses, IPs, session/CSRF tokens, cookies, and request headers are excluded. The shared redactor also treats session, CSRF, cookie, and token-hash fields as sensitive.

OWASP recommends generic authentication failures and login throttling to reduce account enumeration and password guessing: <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html>.

## Customer identifiers and recovery plan

When customer accounts are introduced, add a separate opaque public identifier (for example, a collision-checked, cryptographically random 128-bit value with a non-sensitive prefix). Keep the existing integer primary key for relations; never expose sequential database IDs as customer-facing references. Add the new field as unique and backfill existing accounts before enabling registration.

Email recovery should use the existing `PasswordResetToken` table: generate a 256-bit random one-time token, store only its SHA-256 hash, expire it quickly, return the same generic response whether the email exists, and consume it atomically with the password change and session revocation. Send the raw token only to the verified email address over HTTPS links, avoid logging it, and rate-limit issuance and redemption. Mobile OTP is explicitly out of scope.

## Stage 15B work

1. Define and review customer registration, email verification, login, logout, and email-recovery routes and templates; keep admin creation disabled.
2. Add request validation, trusted-proxy configuration, Origin/Referer policy, login route throttling, and production HTTPS enforcement.
3. Add the opaque customer public ID migration with collision-safe backfill.
4. Add email delivery through a configured provider without logging recovery URLs or tokens.
5. Decide session revocation policy for password changes, role changes, and account deactivation; add expiry cleanup and operational monitoring for rate-limit buckets.
6. Security-review admin bootstrap, audit retention, session lifetime, and production secret rotation before activating auth routes.
