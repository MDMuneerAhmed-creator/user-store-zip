# Role-based access control

`src/auth/permissions.ts` is the centralized deny-by-default permission map. `requirePermission()` checks the authenticated administrator context and role on each backend route; rendering or hiding controls is not an authorization boundary. Customer context cannot satisfy any administrator permission. Administrator sessions must also pass the session resolver's role and mandatory MFA checks.

| Role | Current Stage 15D access | Prepared permissions |
|---|---|---|
| CUSTOMER | Customer account only; no admin permission | Their own future applications, payments and documents |
| ADMIN | Temporary admin portal; no account/role management | Review/process applications; catalogue and assigned operations; customers, payments, reports |
| SUPER_ADMIN | Temporary admin portal | ADMIN permissions plus admin/role management, audit oversight, business and integration configuration |

Future application permissions are `applications:review` and `applications:process`. They are definitions only. No route currently changes application status, enters official reference numbers, uploads acknowledgements or sends notifications. Those actions must be implemented in later approved stages and protected individually.

Role-change operations must require `SUPER_ADMIN`, recent MFA, reject self-change, restrict assignable roles, preserve the last active super administrator, write an audit event and revoke affected sessions. No public route performs role changes in Stage 15D. New permissions default to no grant until explicitly assigned in this map.
