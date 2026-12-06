-- Expand auth_audit_events event_type check constraint for portal isolation audit events (ACTOR-EXCL-01..03)
ALTER TABLE auth_audit_events DROP CONSTRAINT IF EXISTS auth_audit_events_event_type_check;
ALTER TABLE auth_audit_events ADD CONSTRAINT auth_audit_events_event_type_check CHECK (event_type IN (
    'REGISTER_SUCCESS',
    'REGISTER_FAILED',
    'OTP_SENT',
    'OTP_VERIFIED',
    'OTP_FAILED',
    'OTP_EXPIRED',
    'LOGIN_SUCCESS',
    'LOGIN_FAILED',
    'ACCOUNT_LOCKED',
    'TOKEN_REFRESH_SUCCESS',
    'TOKEN_REUSE_DETECTED',
    'LOGOUT',
    'PORTAL_ACCESS_DENIED',
    'INTERNAL_PORTAL_DENIED'
));
