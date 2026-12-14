# Administrator account recovery

## User-accessible controlled recovery

An administrator who still holds a one-time recovery code may run `npm run admin:recover` in an authorized, interactive local environment. The command refuses production mode, reads the new password and recovery code without terminal echo, consumes the recovery code atomically, stores the password using Argon2id, invalidates remaining recovery codes, revokes all user sessions and pending login challenges, and records `ADMIN_CREDENTIAL_RECOVERED` without secrets. The administrator must complete normal password plus MFA authentication after recovery.

Customer password recovery cannot change an administrator password. There is no mobile-number recovery, public MFA bypass, or administrator self-registration.

## Lost all factors

If no recovery code remains, do not disable MFA through a public route or directly edit the account without a controlled record. An authorized database operator must follow the organization's separately approved two-person identity verification, backup, change approval, secret delivery and audit process. This operator runbook is an activation prerequisite and is intentionally not automated in this stage.

Recovery and provisioning commands refuse production execution. Production recovery needs a distinct approved operating procedure, protected key management and an audited break-glass design before deployment.
