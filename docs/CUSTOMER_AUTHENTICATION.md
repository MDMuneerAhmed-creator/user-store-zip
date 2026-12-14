# Customer authentication (Stage 15C)

## Scope and activation

Stage 15C adds customer sign-in, sign-out, a minimal protected account landing page, and password recovery. It does not add administrator sign-in, the full customer dashboard, mobile OTP, payments, or government API integrations.

Authentication routes are mounted only when `DATA_SOURCE=postgres`. The service fails closed if the PostgreSQL client or `AUTH_RATE_LIMIT_HMAC_KEY` is unavailable. Production reset links require a valid HTTPS `APP_URL`. Email delivery remains unconfigured in production until an approved provider is implemented; password recovery does not create tokens or claim delivery when the adapter is unavailable. The test email adapter is enabled only in `NODE_ENV=test`.

Implementation readiness and production activation readiness are separate: implementation readiness depends on the complete validation results below; production activation additionally requires a private PostgreSQL deployment, generated secrets, trusted proxy configuration, approved customer terms/privacy, and a configured and tested email provider.

## Customer login architecture

`POST /login/` accepts either the permanent `US-…` customer ID or the registered Indian mobile number, together with the password. Mobile values are normalized using the Stage 15B normalization helper. The mobile is only an identifier; authentication always also requires the Argon2id password. Unverified-email, inactive, missing, duplicate-mobile, and non-customer accounts are rejected with the same generic credentials response. Administrator roles cannot use this customer route.

The existing `AuthenticationService`, `LoginRateLimiter`, `SessionService`, and `Session` table are reused. Rate-limit account and source-IP identifiers are HMAC-derived. Failed password checks use the Argon2id dummy hash path, and authentication logs contain only allow-listed event names and synthetic database user IDs.

While adding threshold-one coverage, the rate limiter's first-bucket `INSERT` was found to leave `blocked_until` null unconditionally; the threshold was applied only by later conflict updates. The insert now uses a parameterized timestamp `CASE` expression, matching the atomic update semantics for a bucket's first failed attempt.

Anonymous login, recovery, and verification-resend forms use a signed double-submit CSRF token and same-origin `Origin`/`Referer` validation. Passwords are never logged or returned to the browser after submission. Customer views send `Cache-Control: no-store, private` and `Referrer-Policy: no-referrer`.

## Session lifecycle and logout

Successful authentication rotates the session, creating a cryptographically random opaque cookie value and persisting only its SHA-256 token hash. The session has a 12-hour expiry, a session-bound hashed CSRF token, and `HttpOnly`, `SameSite=Strict`, host-only cookie settings. Production cookies use the `__Host-` prefix and `Secure`. Existing session rotation is constrained to the same customer.

`GET /account/` resolves the session and selects details by the authenticated database user ID; it does not accept an account ID from the URL. The temporary page shows the customer name, customer ID, email verification state, and active/suspended state, plus service/store navigation. It contains no fabricated activity or payment data.

Logout is POST-only, validates the session-bound CSRF token and same-origin request, revokes the server-side session, and clears session cookies. Revoked and expired sessions no longer resolve.

## Password recovery

`POST /forgot-password/` only issues recovery instructions for active users with verified email addresses. Existing, missing, unverified, rate-limited, unavailable, and failed-delivery requests receive the same user-facing confirmation. The request limiter HMACs account and IP identifiers.

Reset tokens are cryptographically random, stored only as hashes, expire after 30 minutes, and replace prior outstanding tokens. Reset URLs are built from configured `APP_URL`, never the request `Host`. The opaque token is sent in the URL fragment (`/reset-password/#…`) so browsers do not send it in HTTP requests or referrer headers. Client code copies the fragment to the POST form and removes it from the address bar before submission.

Reset consumption uses a conditional database update inside a transaction. A successful reset applies the existing password policy and Argon2id hash, marks the token used, revokes all sessions, and removes other reset tokens. Concurrent replay fails. The user must sign in normally afterward. A password-changed notification is sent through the delivery abstraction; notification failure is safely logged and does not roll back the password change. Delivery failure leaves the account unverified by no additional mechanism; the user can request a fresh token when delivery recovers.

## Database changes

No Prisma model or migration change was needed. Existing `User`, `Role`, `UserRole`, `Session`, `PasswordResetToken`, and `AuditLog` models were reviewed and reused. Tests mutate only the isolated `user_store_test_db` and delete only their synthetic user, session, reset-token, and rate-limit records.

## Environment configuration

- `DATA_SOURCE=postgres` enables authentication routes.
- `DATABASE_URL` points the application at its PostgreSQL database. Integration tests use only `TEST_DATABASE_URL` and enforce the `user_store_test_db` name.
- `APP_URL` is the canonical public base URL used for reset links. Production requires HTTPS.
- `AUTH_RATE_LIMIT_HMAC_KEY` and `PREAUTH_CSRF_HMAC_KEY` must each be private random values of at least 32 bytes. Never commit them.
- `TRUSTED_PROXY_CIDRS` should contain only known proxy addresses when the app is behind a proxy.
- `EMAIL_DELIVERY_PROVIDER` remains blank until a reviewed provider adapter is configured. `TestEmailDelivery` is test-only.
- `REGISTRATION_LEGAL_DOCUMENTS_APPROVED` remains a separate Stage 15B production registration gate.

## Validation results

Validation was run against the isolated `user_store_test_db`; no migration was pending and no change was made to `user_store_db`.

- `npm run db:generate` — passed (Prisma Client 7.10.1).
- `npm run db:validate` — passed.
- `npm run lint` — passed (TypeScript, no emit).
- `npm run build` — passed.
- `npm test` — passed, 80/80 static tests.
- `npm run test:integration` — passed, 10/10 PostgreSQL integration tests.
- `npm run test:auth:integration` — passed, 11/11 authentication foundation tests.
- `npm run test:registration:integration` — passed, 19/19 registration tests.
- `npm run test:customer-auth:integration` — passed, 7/7 customer authentication tests.
- `npm audit` — passed, 0 vulnerabilities across 293 reported dependencies.
- `git diff --check` — passed.

Browser inspection covered the login page at 320, 390, 768, 1024, and 1440 px; forgot-password, reset-password, and registration at mobile widths; password visibility; responsive navigation; floating WhatsApp control; and the existing homepage, shop, services, search, tracking, and contact routes. The login submission in the embedded browser was rejected with “Request could not be verified.” A same-origin HTTP flow using the issued CSRF cookie and token successfully authenticated and redirected to `/account/`, and the automated route/integration tests passed. However, successful interactive login/logout and password-recovery completion were not verified in a normal browser session, so the requested end-to-end browser validation remains outstanding.

The Stage 15C automated validation total is 127 passing tests (80 static, 10 PostgreSQL, 11 Stage 15A, 19 Stage 15B, and 7 new customer authentication tests). The browser limitation above means this result alone does not satisfy every requested validation item.

## Remaining limitations

- Production email delivery has not been configured, so production password recovery remains unavailable by design.
- Customer registration production activation still depends on approved terms/privacy documents and production email setup.
- There is no administrator authentication route, full customer dashboard, mobile OTP, payment gateway, or government integration in this stage.
