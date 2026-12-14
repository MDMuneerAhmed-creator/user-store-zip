# Google authentication for customers

## Status and activation gates

Google authentication is an optional customer authentication method in Stage 15C. It is available only when `DATA_SOURCE=postgres` and all three Google OAuth settings are valid. Missing or invalid settings hide the Google option and leave the existing customer ID/mobile plus password sign-in routes available.

Live Google authentication is **not ready or verified** in this workspace. No real Google OAuth credentials are configured and no live Google callback was attempted. Automated callback tests use a fake OIDC adapter and synthetic claims; they do not claim that Google Cloud is configured or that a live Google account authenticated.

New Google customers are only provisioned when approved terms and privacy policy versions are configured. First login creates an active CUSTOMER with a verified Google email, permanent customer ID and no local password hash, then directs the authenticated customer to mandatory profile completion. The customer must provide mobile and address details and explicitly accept the configured approved terms and privacy versions. Phone verification remains false.

## Google Cloud setup

1. In Google Cloud Console, select or create the project for User Store and configure the OAuth consent screen. Set the app name, support contact, authorized domains and privacy-policy link. Add test users while the consent screen is in testing; complete Google's app verification steps before public production use.
2. Create an OAuth client with application type **Web application**.
3. Add the exact callback URI to **Authorized redirect URIs**:
   - Production: `https://<public-host>/auth/google/callback`
   - Local development: `http://localhost:3000/auth/google/callback` (or the exact loopback host and port used by the local server).
4. Set the matching values in the private runtime environment. The redirect URI must match byte-for-byte, including scheme, host, path and trailing slash (this implementation uses no trailing slash).
5. Keep `REGISTRATION_LEGAL_DOCUMENTS_APPROVED=false` until the terms and privacy documents have been reviewed and approved. Then set it to `true` and set both approved document version variables.
6. Use HTTPS in production and keep the client secret out of source control, logs, screenshots, support requests and browser code. Rotate it through Google Cloud and the deployment's secret manager if exposed.

Google's OAuth documentation requires an exact redirect URI and the requested `openid`, `profile` and `email` scopes produce the relevant identity claims. See [Google OpenID Connect](https://developers.google.com/identity/openid-connect/reference) and [Google's OAuth code model](https://developers.google.com/identity/oauth2/web/guides/use-code-model). The login/register option follows the light Google button treatment with the standard multicolor G and the requested “Continue with Google” label; see [Google branding guidelines](https://developers.google.com/identity/branding-guidelines).

## Environment variables

| Variable | Purpose |
| --- | --- |
| `GOOGLE_CLIENT_ID` | Web OAuth client ID from Google Cloud. |
| `GOOGLE_CLIENT_SECRET` | Server-only OAuth client secret. Never expose it to a view or browser script. |
| `GOOGLE_REDIRECT_URI` | Exact registered callback URI, `/auth/google/callback`. Production must use HTTPS. |
| `REGISTRATION_LEGAL_DOCUMENTS_APPROVED` | Must be `true` before first-time Google customer accounts can be provisioned. |
| `CUSTOMER_TERMS_VERSION` | Version identifier saved when the customer accepts the approved terms. |
| `CUSTOMER_PRIVACY_VERSION` | Version identifier saved when the customer accepts the approved privacy policy. |

All are blank or disabled in `.env.example`. OAuth credentials, authorization codes, ID tokens, access tokens and refresh tokens are not checked in. The app does not request offline access and does not store provider access or refresh tokens.

## Protocol and identity architecture

The server uses the maintained `openid-client` v6 package and its Authorization Code Grant implementation. It discovers provider metadata from the hard-coded Google issuer (`https://accounts.google.com`) rather than a user-controlled URL. It requests only `openid email profile`.

For each attempt, the backend creates cryptographically random `state`, `nonce` and PKCE verifier values. The database stores only a SHA-256 hash of `state`, plus the short-lived nonce, verifier, intent, optional authenticated link target and expiration. A random state cookie is HttpOnly, SameSite=Lax, host-only, Secure in production and expires after ten minutes. The callback requires the cookie and returned state to match and atomically consumes the one-time transaction before exchanging the authorization code. Replay and expired state are rejected. The redirect URI used for token exchange comes from `GOOGLE_REDIRECT_URI`, never the request Host header.

`openid-client` validates the authorization response, code exchange, ID-token signature using discovered JWKS, issuer, client audience, expiry, nonce and PKCE verifier. The application also requires a non-empty stable `sub`, a syntactically valid email and `email_verified === true`. It does not call Google APIs or persist the returned token set.

`ExternalIdentity` is provider-neutral and uniquely identifies `(provider, subject)` while also allowing only one identity per provider for each user. Google subjects, not email addresses, identify returning Google accounts. A new subject whose email matches an existing User Store account is never attached automatically; the customer must first authenticate to that account and explicitly connect Google. Linking checks the authenticated CUSTOMER session and CSRF token, and rejects a subject already bound elsewhere or replacing a different Google identity. Unlinking is POST/CSRF protected and is rejected if it would leave the account without a password or another provider identity.

OAuth transactions and external identity rows are added through a new migration. `users.password_hash` is made nullable so Google-only accounts have no local password hash. Terms acceptance version/timestamp columns are nullable for existing accounts. Google authentication never assigns roles from claims or browser input; new records receive only the database's `CUSTOMER` role, and login rejects accounts without exactly that role. Administrator and SUPER_ADMIN identities cannot establish customer sessions.

Google-only accounts cannot use the local password-reset flow until they have a local password, and the current stage does not yet expose a password-creation flow for Google-only customers. They cannot disconnect their only Google identity. Those restrictions preserve the last-usable-authentication-method rule.

## Database migration and test isolation

Migration: `20261215090000_google_oidc_customer_identities` adds nullable password/consent fields, `external_identities` and `oauth_authorization_transactions`. It was applied only to `user_store_test_db` using the guarded test migration command. No database reset was performed, and `user_store_db` was not migrated or modified.

Google integration tests use a mock OIDC adapter; they never contact Google and never send email. They create and remove their own synthetic users and state records in `user_store_test_db`.

## Validation results

- `npm run db:generate` — passed (Prisma Client 7.10.1).
- `npm run db:validate` — passed.
- `npm run lint` — passed (TypeScript, no emit).
- `npm run build` — passed.
- `npm test` — passed, 80/80 static tests.
- `npm run test:integration` — passed, 10/10 PostgreSQL integration tests.
- `npm run test:auth:integration` — passed, 11/11 authentication foundation tests.
- `npm run test:registration:integration` — passed, 19/19 registration tests.
- `npm run test:customer-auth:integration` — passed, 7/7 customer authentication tests.
- `npm run test:google-auth:integration` — passed, 8/8 mocked Google authentication tests.
- `npm audit` — passed, 0 vulnerabilities across 296 reported dependencies.
- `git diff --check` — passed.

## Remaining activation work

- Configure a real Google Cloud web client, consent screen, approved domains and exact HTTPS callback URI in the deployment secret manager.
- Complete Google's consent-screen verification/publication steps as applicable.
- Supply the approved terms/privacy pages and version identifiers before enabling new Google customer provisioning.
- Perform a separately authorized live smoke test after configuration. Automated mocked tests are not a substitute for this.
- Provide Google-only customers a secure way to establish a local password or another identity before they can unlink Google.
