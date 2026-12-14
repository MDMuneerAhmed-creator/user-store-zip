# Customer registration (Stage 15B)

## Status and activation

The registration route and persistence foundation are implemented on `feat/phase-3-authentication`. Production activation is not ready: the repository intentionally has no production email provider. `UnconfiguredEmailDelivery` refuses account creation, and the UI reports that registration is unavailable until a provider is wired and configured. The test adapter is enabled only when `NODE_ENV=test` and `USER_STORE_REGISTRATION_TEST_EMAIL=1`; it captures verification messages in process memory and never sends email.

No customer login, password recovery, administrator registration, mobile OTP, payment, or government API route is added here. A new user remains inactive and email-unverified until a valid email token is consumed. Mobile numbers are normalized but are not marked verified.

## Registration flow and fields

`GET /register/` renders the responsive EJS form using the existing header, footer, design tokens, and WhatsApp link. `POST /register/` validates the allow-listed fields on the server, checks Origin and the signed pre-authentication CSRF cookie, consumes the HMAC-keyed rate limit, hashes the password with the Stage 15A Argon2id service, and creates the account, CUSTOMER assignment, verification token, and short-lived registration receipt in one Prisma transaction. Public request fields never control roles or account state.

Required fields are name, Indian mobile number, email, village/town, district, state, six-digit PIN, password, confirmation, and terms/privacy acceptance. State defaults to Assam. Address is optional. Email is NFC-normalized and lowercased; mobile is stored in canonical `+91##########` form. Registration does not ask for Aadhaar, PAN, bank details, government documents, biometrics, or OTPs.

Passwords require at least 15 Unicode code points, support spaces and Unicode, and are not trimmed or truncated. Inputs up to 1,024 UTF-8 bytes are accepted. There are no composition rules. A small local denylist rejects selected well-known weak strings; this is a starter mechanism and should be replaced by an approved maintained local compromised-password corpus before public launch.

## Customer IDs and database changes

Customer IDs use `US-` plus 16 Crockford Base32 characters generated from 10 cryptographically random bytes (80 bits). They contain no sequence or personal data. `users.customer_id` is nullable for legacy rows and has a unique database index. Collisions retry up to three times; uniqueness remains the final guard.

Migration `20261214170000_customer_registration_foundations` is additive. It adds nullable customer/location columns, a unique normalized-phone key, `email_verification_tokens`, and `registration_confirmations`. Existing users remain unchanged. The migration was applied to `user_store_test_db`; it must not be applied to `user_store_db` until separately approved.

## Transaction locking and duplicate protection

Registrations normalize mobile numbers to their final ten digits for duplicate checks and use a PostgreSQL transaction advisory lock keyed by those digits. Within the same Prisma interactive transaction and connection, a parameterized `$queryRaw` executes a `WITH advisory_lock AS MATERIALIZED (...) SELECT 1::integer` statement. The materialized CTE forces evaluation of the volatile `pg_advisory_xact_lock` call while returning an integer Prisma can decode. The lock releases automatically on commit or rollback. A concurrent attempt then checks legacy and normalized numbers before creating the user.

The first implementation called `pg_advisory_xact_lock` directly through `$queryRaw`, which returned PostgreSQL `void`; Prisma's PostgreSQL adapter could not deserialize it. `$executeRaw` is not used because the lock expression is a `SELECT`. A materialized CTE preserves the same transaction lock and returns an integer result. A two-connection regression test verifies the second connection blocks until the first transaction commits, and rollback coverage verifies the lock is released after failure. Unique indexes on normalized email (the existing email key with canonicalized new values), normalized mobile, and customer ID remain final concurrency protections.

Prisma represents adapter unique violations as `P2002`, but this PostgreSQL adapter wraps constraint details at `meta.driverAdapterError.cause.constraint.index`; it does not populate `meta.target`. The original classifier therefore missed the named `users_customer_id_key` collision, and the generic P2002 fallback incorrectly acknowledged it as a duplicate. The corrected classifier handles Prisma `P2002` metadata and PostgreSQL `23505` constraint names. It retries only the named customer ID unique constraint. Email and normalized-phone unique violations return the generic duplicate acknowledgement; unknown constraints and infrastructure failures propagate safely.

Each ID attempt creates a new interactive transaction. If the ID collides, PostgreSQL aborts that transaction; Prisma rolls it back before the service starts the next transaction. There are at most **three total attempts**. Exhaustion raises a generic `CustomerIdAllocationError`. The transaction nests `UserRole`, `EmailVerificationToken`, and `RegistrationConfirmation` creation with the `User`; failed attempts leave no partial records. Email delivery occurs only after a transaction commits, producing one message for each successfully created account. Tests cover single/consecutive collisions, collision limit exhaustion, concurrent ID collisions, concurrent duplicate email/mobile, rollback, lock release, and email counts. If delivery fails after commit, the account remains inactive and the receipt still allows that registering browser to view its customer ID. A later resend invalidates old tokens and issues a new one. Resend responses do not disclose whether an address exists.

## Email verification and receipt protection

Tokens use 256 random bits. Only SHA-256 token hashes are stored. Email verification tokens expire after 24 hours and are claimed with a conditional update so replay or concurrent consumption cannot verify twice. The account is activated only after successful proof of email ownership. Resend invalidates older tokens. Verification uses a POST protected by the same pre-auth CSRF and Origin checks; the email link itself does not mutate account state on GET.

The temporary customer-ID receipt is a separate opaque 256-bit token. Only its hash is stored, it expires after 10 minutes, and the token is delivered in a `HttpOnly`, `SameSite=Strict` cookie. A duplicate acknowledgement receives an unpersisted random receipt with the same cookie shape. The completion URL contains no customer identifier.

## Security controls

- Registration fields are explicitly allow-listed; role and account-state input is ignored. User and role assignment are created atomically with CUSTOMER only.
- Password hashing uses the established Argon2id parameters from Stage 15A.
- Anonymous CSRF uses a random form token, HMAC-signed HttpOnly SameSite cookie, constant-time signature verification, and Origin/Referer validation.
- Registration and resend rate-limit identifiers are HMAC pseudonyms using `AUTH_RATE_LIMIT_HMAC_KEY`; raw email/IP values are not written to rate-limit rows or security logs.
- The default Express proxy trust is disabled. Configure only known proxy addresses/CIDRs through `TRUSTED_PROXY_CIDRS`.
- Cookies are Secure in production/HTTPS. Production `APP_URL` must be HTTPS.
- EJS output uses escaped interpolation. SQL uses Prisma parameterized templates.
- Audit events are allow-listed and omit names, email, phone, IP, passwords, tokens, cookies, and request bodies.
- Database failures produce a generic response; they are not converted into duplicate or invalid-credential responses.
- Existing public website routes remain separate from customer registration.

## Configuration

`.env.example` lists the non-secret configuration names. Before production activation, provide:

- `DATA_SOURCE=postgres` and the protected production `DATABASE_URL`.
- `APP_URL=https://<approved-host>`.
- `AUTH_RATE_LIMIT_HMAC_KEY` and `PREAUTH_CSRF_HMAC_KEY`, each generated as high-entropy secrets of at least 32 bytes (`openssl rand -hex 32`).
- `TRUSTED_PROXY_CIDRS` only if the deployment is behind known proxies; leave empty for direct connections.
- An approved email provider implementation and credentials in the deployment secret store. `EMAIL_DELIVERY_PROVIDER` is currently a placeholder and does not enable delivery by itself.

Never put real secrets in `.env.example` or commit `.env`. Do not enable registration in production until the provider is connected, delivery retries/monitoring are operational, and the actual terms/privacy documents are approved.

## Testing and limitations

Registration integration tests use only `user_store_test_db`, synthetic `.invalid` email addresses, synthetic phone numbers, and test-only delivery. Cleanup is scoped to synthetic account IDs/emails and HMAC bucket keys created by the run. Regression coverage includes concurrent email/mobile requests, unrelated signups, ID collision retry and exhaustion, unique constraints, rollback/orphan prevention, advisory-lock acquisition/release, token hash/expiry/replay, resend recovery after simulated delivery failure, generic duplicates, CSRF/Origin, rate limiting, and rendered assets.

### Actual validation results

Validation was run on 2026-12-14 against the updated local feature branch. The following passed:

- `npm run db:generate`: Prisma Client v7.10.1 generated.
- `npm run db:validate`: schema valid.
- `npm run lint`: TypeScript passed.
- `npm run build`: production TypeScript build passed.
- `npm test`: **80/80 static tests passed**.
- `npm run test:integration`: **10/10 PostgreSQL integration tests passed**.
- `npm run test:auth:integration`: **11/11 authentication foundation tests passed**.
- `npm run test:registration:integration`: **19/19 registration tests passed**.
- Browser at **320, 390, 768, 1024, and 1440 px**: no horizontal overflow. Keyboard focus order, both password visibility controls, mismatched-password validation, CSS/JS loading, and a synthetic test registration/confirmation were verified. The confirmation displayed a customer ID only with the receipt cookie and showed email verification pending.
- Existing `/`, `/shop/`, `/services/`, `/search/`, `/track/`, and `/contact/` routes returned HTTP 200 in the registration HTTP test; WhatsApp remained present.
- `npm audit`: **0 vulnerabilities**.
- `git diff --check`: passed after the final documentation update.

The CSS test now follows the linked external stylesheet, checks HTTP 200 and `text/css`, and asserts registration selectors and the responsive media query. It separately verifies the external registration JavaScript response.

## Production activation readiness

Implementation completion and production activation are separate. Registration checks `DATA_SOURCE=postgres`, `APP_URL`, both 32-byte HMAC secrets, a configured email adapter, and `REGISTRATION_LEGAL_DOCUMENTS_APPROVED=true`. The checked-in example keeps legal approval false. No production email adapter exists, so production delivery remains unavailable. The test adapter requires `NODE_ENV=test` and `USER_STORE_REGISTRATION_TEST_EMAIL=1`, and reports unconfigured in production. The browser run used only its in-memory adapter; no real email was sent.

The account remains inactive until email ownership is proven. `AuthenticationService` rejects inactive or unverified accounts. `is_phone_verified` is an explicit false-by-default field; no mobile ownership proof is claimed or implemented. The registration page identifies terms/privacy language as draft unless approved in production, and registration remains blocked by default.

Before activation, connect an approved mail provider, configure secrets through the deployment secret store, set a correct HTTPS `APP_URL`, configure only actual trusted proxy CIDRs, approve and publish terms/privacy documents, and set `REGISTRATION_LEGAL_DOCUMENTS_APPROVED=true` only after those approvals. The flag is an operator-controlled gate, not proof of approval.

Remaining limitations: no email provider is implemented; the local compromised-password denylist is deliberately small; customer login and password recovery remain later work; and neither Stage 15B migration may be applied to `user_store_db` in this stage.
