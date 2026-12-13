# User Store — Database Security & Data Governance Architecture

**Security Standard**: Defense-in-depth, least privilege, zero plaintext secrets, parameterization, and audit logging.

---

## 1. Credential & Secret Protection
- **Passwords**: Stored exclusively as secure cryptographic hashes (`password_hash`) via bcrypt/argon2 equivalents. Plaintext passwords are never stored or logged.
- **API Credentials & Keys**: Third-party API keys and integration secrets are encrypted at rest (`credentials_encrypted`) using environment-bound encryption keys.
- **Tokens & Sessions**: Session tokens and password reset tokens are stored as secure hashes (`token_hash`), preventing token exposure in the event of database read access.
- **Sensitive Identity Information**: PII (such as Aadhaar or PAN numbers) is strictly kept off citizen application forms and never persisted or stored in the database.

---

## 2. Query Parameterization & Injection Defense
- **Prisma ORM**: All database queries are constructed using Prisma's strongly typed query builder, which uses parameterized SQL statements under the hood to prevent SQL injection vulnerabilities.
- **Raw SQL Sanitization**: Any raw queries (`$queryRaw`) utilize explicit tagged template parameters rather than string concatenation.

---

## 3. Audit Logging & Redaction
- **Administrative Audits**: Significant operations (price updates, inventory changes, application status transitions, refunds) are recorded in the `audit_logs` table.
- **Automatic Redaction**: Before audit events or background job payloads are persisted, `redactSecrets()` strips passwords, tokens, API keys, and sensitive tokens.

---

## 4. Error Handling & Information Leakage Prevention
- **Generic Public Responses**: Database connection errors, schema faults, or internal query failures never leak stack traces or connection strings to public HTTP clients.
- **Controlled 503 Responses**: When database connectivity is interrupted in production, clean HTTP `503 Service Unavailable` responses are returned.
