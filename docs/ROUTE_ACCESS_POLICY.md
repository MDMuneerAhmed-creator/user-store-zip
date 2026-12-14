# Route access policy

`src/auth/routeAccessPolicy.ts` classifies every request before route handlers. Unknown routes fail closed: API paths return 404 JSON and other paths render the 404 page. Public routes are explicitly allow-listed; guest routes are authentication entry points; all other recognized routes require an authentication context and role.

| Policy | Access |
| --- | --- |
| `PUBLIC` | Public catalogue, homepage, search, contact, tracking, health/readiness, static assets, and selected public GET routes. |
| `GUEST` | Customer login, registration, verification and password-reset pages, administrator login/MFA verification, and Google authorization callbacks. |
| `CUSTOMER` | Account, logout, profile completion, Google link/unlink/reauth, account security, and customer session routes. Exactly one CUSTOMER role in a CUSTOMER session is required. |
| `ADMIN` | `/admin/` routes and administrator session routes. ADMIN or SUPER_ADMIN role in an ADMIN session plus completed MFA is required. |
| `SUPER_ADMIN` | Administrator security, administrator provisioning/role management, and privileged role operations. Only SUPER_ADMIN may proceed. |

Customer GET requests that require authentication redirect to `/login/` with a validated local `returnTo`. Customer writes fail with an authentication response; CSRF checks require same-origin requests and a session-bound CSRF token. An authenticated but incomplete Google customer profile is sent to `/profile/complete/` until completion. Customer and administrator contexts use separate cookies and cannot be interchanged.

`safeLocalRedirect` rejects absolute, protocol-relative, backslash, newline, overlong, and login-loop redirect targets. Customer resource access must include `userId` in the database predicate through the ownership helpers in `src/auth/resourceOwnership.ts`; authentication alone does not authorize access to another customer's record. User-facing responses for protected routes are marked `no-store, private`.

## Regression coverage

`tests/route_access_policy.test.ts` covers representative policy classification, unknown-route behavior, safe redirect handling, and access separation. The PostgreSQL session suite covers unauthenticated denial, protected customer settings, role/context checks, and cache protection. The complete 2026-12-14 rerun passed 87 static tests, 10 PostgreSQL tests, 11 authentication tests, 19 registration tests, 7 customer-auth tests, 8 mocked Google-auth tests, 17 administrator-auth tests, and 18 session tests (177 total).

The authenticated Chrome run passed customer and administrator login, security/session routes, revocation, logout, expired-session rejection, customer/administrator boundary checks, and no-credential Google UI behavior. A separate browser flow against a local mock OIDC provider passed Google initiation/callback, customer session creation, profile completion, reauthentication, session rotation, and local password establishment without contacting Google. Responsive/accessibility checks passed for customer security settings, administrator session management, and administrator login at 320, 390, 768, 1024, and 1440 CSS pixels. The initial browser POST rejection was traced to `Referrer-Policy: no-referrer` causing `Origin: null` with no `Referer`; switching private auth responses to `strict-origin` restored normal origin headers while preserving strict same-origin validation. See [SESSION_MANAGEMENT.md](SESSION_MANAGEMENT.md) for exact workflows and production activation requirements.
