# Session management

## Lifecycle and storage

Customer and administrator sessions are separate authentication contexts. Both use opaque, cryptographically random tokens in HttpOnly, host-only cookies; PostgreSQL stores only SHA-256 hashes of session and CSRF tokens. Customer session cookies use SameSite=Lax so Google can return the browser to the top-level OAuth callback with its authenticated session. OAuth state remains bound to an HttpOnly, SameSite=Lax state cookie, and unsafe requests still require SameSite=Strict session-CSRF cookies plus exact origin validation. Administrator session cookies remain SameSite=Strict. Production uses `__Host-` cookie names and Secure cookies.

Successful customer login, administrator MFA completion, Google authentication, password changes, and Google reauthentication rotate session credentials. When a prior customer session token is supplied during login, it is revoked in the same transaction that creates the replacement session. CSRF tokens rotate with the session. Unsafe requests require a same-origin request and a token bound to the active session.

Customer sessions have a 30-minute idle timeout and a 12-hour absolute timeout. Administrator sessions have a 15-minute idle timeout and an 8-hour absolute timeout. Activity updates the idle expiry but cannot extend the absolute expiry. Administrator sessions require the ADMIN context, an administrator role, enabled MFA, assurance level 2, and a valid MFA timestamp. Customer sessions require exactly the CUSTOMER role. Context separation prevents a customer cookie from authenticating administrator routes.

Revocation is recorded in `revoked_at`; revoked sessions are rejected on the next resolution. A recent-authentication timestamp is refreshed on successful authentication and reauthentication. Sensitive actions such as password changes, Google identity linking, and administrator security changes require recent authentication; high-impact administrator changes also require recent MFA.

Authenticated responses receive `Cache-Control: no-store, private`. Public pages remain accessible when session resolution is unavailable, while protected routes fail closed. Security headers include CSP, frame denial, MIME sniffing protection, a restrictive referrer policy, and a permissions policy; HSTS is enabled only for secure production requests.

## Session inventory and revocation

Customers can view and revoke their own active sessions and sign out of other sessions. Administrator session management is restricted to authenticated administrators. Session records are shown using a bounded, sanitized device summary; user-agent strings are not displayed as trusted HTML. Resource lookups for customer-owned service applications and product orders include the authenticated `userId` in their query scope. Database foreign keys preserve optional ownership for existing public and guest-created records.

## Maintenance

The current local maintenance command is deliberately restricted to `user_store_test_db`:

```sh
DATA_SOURCE=postgres node --env-file=.env --import tsx scripts/auth-maintenance.ts
```

It removes expired sessions and authentication artifacts in bounded batches, retains recently revoked sessions for 30 days, and logs only aggregate completion counts. The optional hourly scheduler is controlled by `AUTH_MAINTENANCE_ENABLED=true`; it does not start in test mode. Before production use, replace the local database guard with an explicit production maintenance target, review retention and backup policy, and run it as a separately monitored job with least-privilege database access.

## Regression findings

1. A synthetic device fixture used `Macintosh` without the `Mac OS X` marker expected by the device summarizer, so the summary became generic. The fixture now uses a representative Mac OS X Safari user-agent and the summary remains bounded and sanitized.
2. The Google reauthentication test retained the old session ID after a successful session rotation. It now consumes the rotated session and CSRF cookies before testing the protected password-establishment action.
3. The customer login test helper selected the first of two `UserStoreSession` Set-Cookie values. Middleware refreshes the prior cookie before the login handler sets the rotated cookie, so the helper replayed the revoked token. It now applies Set-Cookie values in order and keeps the final cookie per name, matching browser behavior. The test asserts the replacement token differs from the old token, resolves to the customer, and renders the customer's own account page.
4. The legacy-schema administrator test double did not implement `session.updateMany`, which session rotation now uses before creating a replacement. The mock now implements that transaction method; the production compatibility logic is unchanged.
5. Chromium login POSTs failed with “Request could not be verified” while a same-origin HTTP reproduction returned successfully. Private authentication pages used `Referrer-Policy: no-referrer`; Chromium consequently sent `Origin: null` and omitted `Referer`, so the strict origin check rejected a legitimate form submission. Private auth pages now use `Referrer-Policy: strict-origin`, which preserves the origin needed for validation while withholding path and query details. The form token and pre-auth cookie were valid, requests used `POST` with URL-encoded form data, and the browser used one consistent `http://localhost:3105` origin. No CSRF or origin checks were relaxed.
6. The Stage 15F audit found that SameSite=Strict on customer session cookies prevented the browser from returning its authenticated customer session on Google's cross-site top-level OIDC callback. Customer session cookies now use SameSite=Lax, which permits that safe top-level GET callback. Administrator cookies and session-CSRF cookies remain Strict; unsafe requests still require an exact same-origin check and a session-bound CSRF token. A cross-site local mock-provider browser run passed the callback, profile completion, reauthentication, session rotation, and password-establishment flow.
7. Legacy customer-session compatibility handled missing session-schema columns in production. Compatibility fallback is now limited to non-production environments; production propagates the schema error and protected-route handling fails closed. A static regression test covers both session resolution and rotation.
8. Invalid MFA recovery-code-shaped values reached the recovery lookup without incrementing the MFA failure bucket. They now record the same rate-limited failure as other invalid MFA codes while genuine database failures continue to propagate. A PostgreSQL integration test confirms the bucket blocks the next attempt.
9. Google identity linking did not require recent authentication. The link route now requires recent authentication before starting OAuth; stale or future-skewed authentication is redirected to reauthentication. A PostgreSQL integration test verifies no OAuth transaction is created for a stale session.

## Validation results

On 2026-12-14, Stage 15E validation completed on `feat/phase-3-authentication` at uncommitted checkpoint `625268c400ea4af62e61416ed04fce1b7c14db04`:

- Prisma Client generation and schema validation: pass (Prisma 7.10.1).
- TypeScript validation (`npm run lint`): pass.
- Production build (`npm run build`): pass.
- Static tests: 87/87 pass.
- PostgreSQL integration tests: 10/10 pass.
- Authentication foundation: 11/11 pass.
- Customer registration: 19/19 pass.
- Customer authentication: 7/7 pass.
- Google authentication: 8/8 pass (mocked provider responses; no live Google sign-in claimed).
- Administrator authentication: 17/17 pass.
- Session management: 18/18 pass.
- Total automated tests: 177/177 pass.
- `npm audit`: zero vulnerabilities.
- `git diff --check`: pass.

All database-mutation suites and the browser fixture used `user_store_test_db`. The Stage 15E migration is additive and was applied to that test database only. The development database `user_store_db` was not migrated or modified.

## Authenticated browser results

On 2026-12-14, headless Google Chrome executed real navigation, form submissions, redirects, cookie handling, and database-backed session checks at `http://localhost:3105`. The server used `NODE_ENV=test`, a matching `APP_URL`, temporary test-only HMAC/MFA keys, and `user_store_test_db`; production configuration was not changed. No session cookie was injected. Diagnostics recorded only request origin, referer origin, fetch-site, content type, and cookie names.

Customer checks passed: customer-ID login; mobile/password login; account identity; security settings; active session inventory; individual revocation verified in a second browser context; revocation of all other sessions; recent-auth enforcement and reauthentication with session-cookie rotation; password change and invalidation of other sessions; login with the changed password; logout; protected-route denial and browser back-navigation after logout; expired-session rejection; and denial of customer access to administrator session routes.

Administrator checks passed: password login followed by TOTP verification; authenticator re-enrollment using a synthetic account; dashboard access; administrator session listing and individual revocation from another browser context; recent-MFA enforcement; expired-session rejection; administrator logout; and denial across administrator/customer route boundaries. TOTP was generated only for the synthetic administrator. The regular app remained unconfigured for Google, and the separate eight-test mocked provider suite passed. An early browser mock-harness draft followed a provider redirect with an invalid placeholder client ID and received Google's `invalid_client` page; it used no real credentials and created no provider session. The final successful mock browser harness redirects to a local fake provider and makes no Google network request; no live Google sign-in is claimed.

A separate Chrome run used a local mock authorization endpoint and injected OIDC claims; it made no request to Google. Browser navigation verified Google authorization initiation with only `openid email profile`, callback/state-cookie processing, session creation, Google-only account creation, protected profile completion, required policy acceptance, and unverified mobile status. A second mocked callback exercised fresh Google reauthentication, session and CSRF rotation, and local password establishment. The mock callback/profile and reauthentication flows passed; screenshots `google-login-mocked.png` and `google-profile-completion.png` are stored in the temporary evidence directory. This validates the application flow with a mock provider, not Google's live OIDC configuration.

Responsive checks passed at 320, 390, 768, 1024, and 1440 CSS pixels for customer security settings, administrator session management, and administrator login (15 viewport/page combinations). Checks found no horizontal overflow, verified accessible labels on visible form fields, and confirmed the WhatsApp link on customer-facing pages. Keyboard-only Tab focus was visible on customer security and administrator login pages. Password visibility controls were exercised on customer login. Sanitized screenshots and `browser-results.json` were saved outside the repository under `/tmp/user-store-stage15e-browser`; no password, TOTP secret, recovery code, or raw token was captured.

A separate real-browser check completed logout, confirmed the session cookie was cleared, navigated to the protected account URL, observed the login redirect, and captured `protected-route-rejection-after-logout.png` in the same temporary evidence directory.

Cleanup encountered an append-only audit-history trigger when deleting synthetic users. The test users were therefore retired in `user_store_test_db`: disabled, credentials and roles removed, contact identifiers cleared, sessions/MFA state removed, and audit rows preserved. No other user rows were targeted.

## Production activation requirements

Production activation still requires HTTPS and Secure-cookie validation behind the deployed proxy, independently managed CSRF and rate-limit HMAC keys, a reviewed production migration/maintenance procedure, monitoring and alerting, and a production-like browser run. The local browser used HTTP only in test mode; it does not establish HTTPS/proxy readiness. Do not enable public authentication until those checks are complete.
