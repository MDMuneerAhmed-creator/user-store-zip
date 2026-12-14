# Phase 3 Authentication Final Security Audit

Audit date: 2026-12-14
Branch: `feat/phase-3-authentication`
Scope: Stages 15A–15F, including the Stage 15E centralized session and protected-route checkpoint.

## Result

Phase 3 authentication implementation is complete and suitable for pull-request review after the recorded final validation passes. Authentication is not ready for production activation: real HTTPS/proxy operations, email delivery, approved legal documents, Google credentials (if Google sign-in will be offered), and a production administrator provisioning procedure remain deployment gates. No production credentials are present in `.env.example`.

## Implemented authentication features

- Customer registration with Argon2id password hashes, email verification, generated customer IDs, CUSTOMER-only role assignment, and rate limiting.
- Customer sign-in with customer ID or mobile number and password, generic credential failures, and email-based password recovery.
- Google OAuth 2.0 Authorization Code Flow with OpenID Connect using `openid-client`, state, nonce, PKCE, signature/issuer/audience/expiry checks, and verified email claims. Google identities use the stable subject. Email matches never automatically link accounts.
- Google-only customers can complete a protected profile, accept configured legal document versions, retain an unverified mobile number, and establish a local password after recent authentication.
- Customer identity linking requires recent authentication; identity unlinking prevents removal of the last usable authentication method.
- Administrator provisioning and authentication with role assignment, mandatory TOTP MFA, encrypted TOTP secrets, and one-time hashed recovery codes. Public admin registration is absent.
- Separate customer and administrator session contexts, recent-authentication and recent-MFA gates, session inventory/revocation, customer resource ownership scopes, and authentication security events.
- CSRF tokens bound to session hashes, exact request-origin validation for unsafe requests, parameterized database access, bounded authentication rate limits, secure cookies, and private-response cache controls.

## Security architecture and audit findings

Session and CSRF tokens are cryptographically random opaque values. Only hashes are stored in PostgreSQL. Customer sessions use `SameSite=Lax` for the safe top-level return from Google's cross-site OIDC callback. Administrator session cookies and session-CSRF cookies use `SameSite=Strict`; unsafe requests still require both the session-bound CSRF token and exact same-origin validation. Production cookies use `Secure`, `HttpOnly`, host-only `__Host-` names. Authentication responses use `Cache-Control: no-store, private`.

Private authentication routes set `Referrer-Policy: strict-origin`. This preserves the origin required for browser request-origin checks while omitting URL paths, query strings, and fragments. Google authorization codes and state may appear in the callback URL, so that callback is handled as a non-cacheable authentication endpoint; the referrer policy does not transmit its path or query to other sites. Tokens and credentials are not written to the application security log. The mock browser harness logged only allow-listed event names and synthetic user IDs.

Mock OIDC is injected through test adapters in test code. There is no mock-provider environment switch or mock adapter selection in production startup. Production OIDC uses the configured Google discovery metadata and `openid-client`; missing or malformed Google credentials leave Google sign-in disabled. Production redirect URIs must be HTTPS and use the exact callback path.

The targeted review found and corrected four verified issues:

1. Legacy session-schema compatibility fallback could accept a customer session in production when new columns were missing. Fallback is now non-production-only; production propagates the schema error and protected access fails closed. A static regression test covers session resolution and rotation.
2. Customer session cookies set to `SameSite=Strict` were withheld on Google's cross-site top-level callback. Customer cookies now use `Lax`; administrator and CSRF cookies remain `Strict`. A local cross-site mock-provider Chrome flow passed.
3. Invalid MFA recovery-code-shaped guesses did not increment the MFA rate-limit bucket. These failures now record a generic, rate-limited MFA failure; genuine database failures are not converted into credential failures. A PostgreSQL regression test verifies blocking.
4. Google account linking could begin without recent authentication. The route now requires recent authentication and creates no OAuth transaction when the session is stale or future-skewed. A PostgreSQL regression test covers this case.

Authentication errors remain generic for invalid credentials. Database/infrastructure failures are handled separately and are not broadly caught as invalid credentials. CUSTOMER registration, Google authentication, account linking, and profile update paths create or preserve only CUSTOMER privileges. Role mutation remains administrator-authorized and protected from self-demotion; no seed creates an administrator.

## Database and migration audit

Phase 3 migration order:

1. `20261214150000_phase3_authentication_foundations`
2. `20261214170000_customer_registration_foundations`
3. `20261214210000_phone_verification_state`
4. `20261215090000_google_oidc_customer_identities`
5. `20261215100000_admin_mfa_and_session_assurance`
6. `20261215110000_session_management_ownership`

All six migrations are applied in `user_store_test_db`. The preceding Phase 2 hardening migration is also applied there. The Phase 3 migrations create authentication tables and add columns/constraints to existing tables. The Google identity migration relaxes `users.password_hash` from NOT NULL to nullable for Google-only users; it does not delete or rewrite existing passwords or users. The migrations contain no table drops, truncations, or data-deletion statements.

Read-only checks found only the Phase 2 migration in `user_store_db`; none of the Phase 3 migrations are applied there. Catalogue counts match in both databases: 8 service categories, 144 services, 3 product categories, and 4 products. Do not apply Phase 3 migrations to `user_store_db` until a separately reviewed deployment plan and backup/rollback process are approved.

The seed is insert-only catalogue data and contains no administrator credentials or administrator accounts. Synthetic test users that generated append-only audit entries were retired in `user_store_test_db` by disabling them and removing credentials, roles, sessions, MFA state, and contact identifiers while preserving audit rows. They cannot authenticate. Audit history was not deleted. No test database was reset or dropped.

## Configuration checklist

`.env.example` contains placeholders only. Database URL values use clearly illustrative local credentials and must be replaced for each environment. No `.env` file, credentials, tokens, or private keys are tracked.

| Purpose | Variables | Activation requirements |
| --- | --- | --- |
| PostgreSQL | `DATA_SOURCE`, `DATABASE_URL`, `TEST_DATABASE_URL` | Production `DATABASE_URL` must point to the dedicated production database. `TEST_DATABASE_URL` must remain isolated and must never point to production. |
| Canonical HTTPS origin | `APP_URL` | Set to the public HTTPS origin; password recovery links use this value. |
| Proxy trust | `TRUSTED_PROXY_CIDRS` | Empty disables proxy trust. Configure only known ingress proxy CIDRs and verify client-IP handling before rate limiting is exposed. |
| Login/rate-limit HMAC | `AUTH_RATE_LIMIT_HMAC_KEY` | Generate a unique high-entropy key (at least 32 random bytes); keep stable across app instances and rotate through a reviewed procedure. |
| Anonymous CSRF HMAC | `PREAUTH_CSRF_HMAC_KEY` | Generate a separate high-entropy key (at least 32 random bytes); do not reuse the rate-limit key. |
| Administrator TOTP encryption | `ADMIN_MFA_ENCRYPTION_KEY` | Generate a separate 32-byte key using the documented encoding. Back it up securely; loss prevents decrypting enrolled MFA secrets. |
| Google OIDC | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Optional. Leave blank to keep Google disabled. Configure a Google Cloud OAuth client and exact HTTPS callback before enabling. |
| Email delivery | `EMAIL_DELIVERY_PROVIDER` | No production provider is implemented/configured. Registration verification and recovery delivery remain unavailable until a reviewed provider adapter and its secret configuration exist. Tests use only the test adapter. |
| Legal document versions | `REGISTRATION_LEGAL_DOCUMENTS_APPROVED`, `CUSTOMER_TERMS_VERSION`, `CUSTOMER_PRIVACY_VERSION` | Production registration stays closed until approved terms/privacy content and exact versions are published and configured. |
| Maintenance | `AUTH_MAINTENANCE_ENABLED` | Defaults false. Current maintenance CLI is restricted to local `user_store_test_db`; a production job and retention policy require separate review. |
| Session policy | No environment variables | Idle and absolute lifetimes are code-defined: customers 30 minutes/12 hours; administrators 15 minutes/8 hours. Tokens are random and hashed, so there is no session-signing secret. Change policy only through reviewed code changes. |

There are no mobile OTP/MSG91 settings and no Razorpay credentials or payment gateway configuration in this authentication stage.

## Administrator provisioning

There is no public administrator registration. `npm run admin:provision` is an interactive local-only utility: it refuses production mode and non-loopback database connections. Run it only against an explicitly selected local administrative database from a trusted TTY, choose `SUPER_ADMIN` for the initial account, set a unique strong password, enroll and verify TOTP, and store one-time recovery codes in an approved secure vault. Subsequent administrators must be provisioned by a `SUPER_ADMIN` through the protected management workflow. The local-only utility is **not** a production provisioning procedure. Before production activation, define and review a one-time operational provisioning method that never exposes credentials in shell arguments, logs, seeds, or source control.

## Google OAuth activation

In Google Cloud Console, create a Web application OAuth client, configure the consent screen, and register the exact production callback `https://<production-host>/auth/google/callback` as an authorized redirect URI. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` in the production secret manager. Configure only `openid`, `email`, and `profile`; the app does not request Gmail, Drive, contacts, or other scopes. First-time Google users must complete the protected profile and accept the configured legal versions. The mobile number remains unverified until a separately approved verification feature exists.

Tests and the recorded browser flow used mocked OIDC claims/local fake provider responses. No live Google authentication was performed. Google authentication remains disabled until the real client and callback are configured and a production-like HTTPS validation is completed.

## Email delivery requirements

No paid email service was configured. Production requires an approved email provider adapter, delivery credentials in a secret manager, verified sending domain, delivery-failure monitoring, safe retry policy, and a production test proving verification and recovery links work without logging them. Until then, registration is gated and password recovery cannot deliver messages. Mobile OTP is not implemented.

## Validation results

Final validation completed on 2026-12-14 after the Stage 15F corrections:

- Prisma Client generation (Prisma 7.10.1): pass.
- Prisma schema validation: pass.
- TypeScript validation (`tsc --noEmit`): pass.
- Production TypeScript build (`tsc`): pass.
- Static tests: 88/88 pass.
- PostgreSQL integration tests: 10/10 pass.
- Authentication foundation tests: 11/11 pass.
- Customer registration tests: 19/19 pass.
- Customer authentication tests: 7/7 pass.
- Google authentication tests: 9/9 pass.
- Administrator authentication tests: 18/18 pass.
- Session management tests: 18/18 pass.
- Total automated tests: 180/180 pass.
- `npm audit`: 0 vulnerabilities.
- `git diff --check`: pass.

All database-mutating integration suites ran against `user_store_test_db`. The migration status check found all six Phase 3 migrations applied there and none applied to `user_store_db`.

### Existing Stage 15E browser evidence

The previously recorded authenticated Chrome suite passed customer and administrator login and security workflows, session listing/revocation, recent-auth and recent-MFA enforcement, password changes, logout and protected-route denial, expired-session rejection, and role-context boundaries. Responsive checks passed for 15 page/viewport combinations at widths 320, 390, 768, 1024, and 1440 CSS pixels. See `docs/SESSION_MANAGEMENT.md` for the exact checklist and scope. That browser evidence used synthetic users, local/test configuration, and `user_store_test_db`; it does not validate production HTTPS, proxies, real email delivery, or live Google credentials.

The Stage 15F cross-site mock-provider Chrome flow also passed callback state processing, session creation, protected profile completion and legal acceptance, unverified mobile state, fresh Google reauthentication, session/CSRF rotation, and local password establishment. It used a local fake provider and made no Google network request.

## Known limitations and production activation blockers

- Production HTTPS, Secure cookies, trusted proxy CIDRs, and HSTS behavior need validation behind the actual production ingress.
- Phase 3 migrations have not been applied to `user_store_db` or production. Production migration/backup/rollback and least-privilege database procedures remain to be reviewed.
- Production email delivery and approved legal documents/versions are not configured; public customer registration and password recovery delivery are not production-ready.
- Live Google OAuth is not configured or tested. The customer account linking flow has mocked regression coverage only.
- Administrator provisioning is deliberately local-only. A secure production first-admin operational procedure must be approved.
- Alerting, log retention, incident response, key rotation/backups, and scheduled auth-artifact cleanup require deployment-specific configuration and operational review.
- No mobile OTP, paid service integration, Razorpay, government API, or Phase 4 feature was implemented.

## Pull-request and Phase 4 readiness

After all final validation items above pass, Stage 15F and the Phase 3 implementation are ready for pull-request review. This is not production activation approval. The production blockers above must be resolved before public authentication is enabled. Phase 4 has not started; Phase 3 is architecturally ready to hand off for pull-request review and subsequent planning, subject to reviewer approval.

## Google AI Studio handoff

For a code handoff, transfer the current source and review material from these project paths:

- `server.ts`, `src/`, `views/`, `public/`
- `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts`, `prisma.config.ts`
- `scripts/`, `tests/`, `docs/`
- `package.json`, `package-lock.json`, `tsconfig.json`, `.gitignore`, `.env.example`

Do not upload `.env` or any environment-specific env file, `node_modules/`, `dist/`, `.git/`, database dumps/backups, local PostgreSQL data or Docker volumes, temporary browser evidence, test logs, generated credentials, customer data, or production configuration. Never upload Google client secrets, email-provider secrets, database passwords/URLs, HMAC or MFA encryption keys, administrator passwords, TOTP seeds, recovery codes, session/OAuth tokens, signing keys, Razorpay credentials, or any other secret. `.env.example` is the safe configuration template; replace its illustrative database URL values with non-secret placeholders if the receiving workspace treats example credentials as sensitive.
