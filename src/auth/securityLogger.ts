export type SecurityEvent =
  | "authentication.succeeded"
  | "authentication.failed"
  | "authentication.rate_limited"
  | "session.created"
  | "session.revoked"
  | "session.rotated"
  | "customer_session.revoked"
  | "customer_sessions.others_revoked"
  | "customer_password.changed"
  | "customer_auth.reauthenticated"
  | "customer_security.infrastructure_failure"
  | "customer_security.ownership_denied"
  | "admin_session.revoked"
  | "admin_sessions.others_revoked"
  | "admin_security.infrastructure_failure"
  | "auth_maintenance.failed"
  | "authorization.denied"
  | "registration.succeeded"
  | "registration.duplicate_suppressed"
  | "registration.email_delivery_failed"
  | "registration.rate_limited"
  | "registration.database_unavailable"
  | "authentication.logged_out"
  | "authentication.infrastructure_failure"
  | "password_reset.requested"
  | "password_reset.delivery_failed"
  | "password_reset.succeeded"
  | "password_reset.notification_failed"
  | "password_reset.infrastructure_failure"
  | "google_identity.linked"
  | "google_identity.unlinked"
  | "google_identity.customer_created"
  | "google_profile.completed"
  | "google_oauth.succeeded"
  | "google_oauth.failed"
  | "google_oauth.start_failed"
  | "google_oauth.link_start_failed"
  | "google_oauth.reauth_start_failed"
  | "google_oauth.unlinked"
  | "admin_auth.failed"
  | "admin_auth.rate_limited"
  | "admin_auth.challenge_created"
  | "admin_auth.mfa_failed"
  | "admin_auth.mfa_rate_limited"
  | "admin_auth.succeeded"
  | "admin_auth.provisioned"
  | "admin_auth.logged_out"
  | "admin_auth.infrastructure_failure"
  | "admin_auth.recovered"
  | "admin_mfa.enrollment_started"
  | "admin_mfa.enabled"
  | "admin_mfa.recovery_codes_regenerated"
  | "admin.security_change";

export interface SecurityLogEntry {
  event: SecurityEvent;
  occurredAt: string;
  userId?: number;
}

export type SecurityLogSink = (entry: SecurityLogEntry) => void;

const defaultSink: SecurityLogSink = (entry) => console.info(JSON.stringify(entry));

// Keep the log contract allow-listed. Never pass credentials, email, IP address, cookies, or headers.
export function logSecurityEvent(event: SecurityEvent, userId?: number, sink: SecurityLogSink = defaultSink): void {
  sink({ event, occurredAt: new Date().toISOString(), ...(userId === undefined ? {} : { userId }) });
}
