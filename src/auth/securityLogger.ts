export type SecurityEvent =
  | "authentication.succeeded"
  | "authentication.failed"
  | "authentication.rate_limited"
  | "session.created"
  | "session.revoked"
  | "authorization.denied"
  | "registration.succeeded"
  | "registration.duplicate_suppressed"
  | "registration.email_delivery_failed"
  | "registration.rate_limited"
  | "registration.database_unavailable";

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
