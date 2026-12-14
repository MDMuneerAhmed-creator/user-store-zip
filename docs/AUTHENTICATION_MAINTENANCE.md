# Authentication maintenance and operations

## Scheduled cleanup

`src/auth/authMaintenance.ts` deletes expired session, password reset, email verification, OAuth transaction, registration confirmation, administrator challenge, MFA enrollment, and old rate-limit records in bounded batches. It retains revoked sessions for 30 days. The scheduler is optional, runs hourly when `AUTH_MAINTENANCE_ENABLED=true`, and is not started when `NODE_ENV=test`.

The current `scripts/auth-maintenance.ts` command intentionally refuses any database other than `user_store_test_db`. Use it only for local test cleanup:

```sh
DATA_SOURCE=postgres node --env-file=.env --import tsx scripts/auth-maintenance.ts
```

It prints aggregate deletion counts and avoids identifiers, tokens, passwords, and provider credentials. The run is bounded; repeated scheduled runs continue draining eligible records. Session cleanup does not delete user records or audit history.

## Production operations before activation

- Select and document the production retention period, including revoked session and audit retention.
- Replace the test-database-only guard with a separately reviewed production job target; require least privilege and an explicit database identity assertion.
- Configure an independent secret of at least 32 bytes for `AUTH_RATE_LIMIT_HMAC_KEY` and `PREAUTH_CSRF_HMAC_KEY` using the production secret manager. Do not reuse test or development values.
- Configure `ADMIN_MFA_ENCRYPTION_KEY` before enabling administrator MFA provisioning. Store no plaintext TOTP secret or recovery code.
- Configure trusted proxy CIDRs and an HTTPS `APP_URL`; verify Secure, HttpOnly, SameSite, host-only cookies and HSTS at the public edge.
- Apply additive migrations through the approved production migration pipeline after backup and rollback review. The Stage 15E migration has only been applied to `user_store_test_db` in this work.
- Add operational monitoring for maintenance failures, authentication infrastructure failures, rate-limit pressure, session revocation, and database pool health without logging secrets or identifiers.
- Verify alert routing and a browser end-to-end run before enabling public authentication.

Do not run the local cleanup command against `user_store_db` or production: it is intentionally guarded and will reject the target. No database reset or destructive database command is part of this stage.

## Recorded validation

The automated rerun on 2026-12-14 passed Prisma generation/schema validation, TypeScript validation, production build, 87 static tests, 10 PostgreSQL integration tests, 11 authentication tests, 19 registration tests, 7 customer-auth tests, 8 mocked Google-auth tests, 17 administrator-auth tests, and 18 session-management tests (177 total). `npm audit` found zero vulnerabilities and `git diff --check` passed. The maintenance suite verifies bounded batches, concurrent-safe runs, owner scoping, 30-day recent-revocation retention, and preservation of unrelated user records.

Authenticated Chrome workflows then passed against `user_store_test_db` with a consistent local origin and test-only secrets. The browser initially rejected login because `Referrer-Policy: no-referrer` caused Chromium to send `Origin: null` without `Referer`; private authentication pages now use `strict-origin`. Customer and administrator sessions, MFA, password changes, revocation, logout, boundaries, expiry, and responsive/accessibility checks passed. The Google browser UI remained disabled without credentials; Google provider tests used mocks only. Screenshots and sanitized results are outside the repository in `/tmp/user-store-stage15e-browser`.

A separate actual browser flow targeted a local fake authorization endpoint and mock claim adapter to exercise Google login/callback, session creation, profile completion, fresh Google reauthentication, session/CSRF rotation, and local password establishment. It made no outbound Google request and used no live Google credentials.

Synthetic browser users had append-only audit rows, so PostgreSQL correctly rejected deleting those user rows. Cleanup instead disabled each synthetic account, cleared credentials/contact identifiers and roles, removed its active session/MFA state, and preserved append-only audit history. The test server was stopped. These local HTTP browser results do not validate HTTPS, trusted-proxy settings, production secrets, or live Google credentials; those remain activation requirements.

The final rerun initially encountered a primary-key collision after temporary browser fixtures were assigned explicit IDs. Only the `user_store_test_db` users sequence was advanced to its existing maximum ID; no rows were reset or deleted for this correction. The complete 177-test rerun then passed.
