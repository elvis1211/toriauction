-- =============================================================================
-- Nexus E-Commerce & Auction Platform — Authentication, Session & OTP Hardening
-- Flyway Migration: V3__auth_sessions_and_otp_hardening.sql
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- =============================================================================

-- 1. REFRESH TOKEN SESSIONS TABLE (Server-side Session & Token Rotation)
CREATE TABLE refresh_token_sessions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    family_id VARCHAR(36) NOT NULL,
    device_info VARCHAR(255),
    ip_address VARCHAR(50),
    expires_at TIMESTAMP NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    revoked_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_session_user ON refresh_token_sessions(user_id);
CREATE INDEX idx_session_token_hash ON refresh_token_sessions(token_hash);
CREATE INDEX idx_session_family ON refresh_token_sessions(family_id);
CREATE INDEX idx_session_expires ON refresh_token_sessions(expires_at, revoked);

-- 2. HARDEN OTP TOKENS TABLE (Add Attempt Tracking & Resend Rate Limiting)
ALTER TABLE otp_tokens ALTER COLUMN otp_code TYPE VARCHAR(64);
ALTER TABLE otp_tokens ADD COLUMN failed_attempts INT NOT NULL DEFAULT 0;
ALTER TABLE otp_tokens ADD COLUMN resend_count INT NOT NULL DEFAULT 0;
ALTER TABLE otp_tokens ADD COLUMN last_resend_at TIMESTAMP;

-- 3. HARDEN USERS TABLE (Add Session Invalidation & Password Lifecycle)
ALTER TABLE users ADD COLUMN password_changed_at TIMESTAMP;
ALTER TABLE users ADD COLUMN sessions_invalidated_at TIMESTAMP;

-- 4. AUTHENTICATION AUDIT EVENTS TABLE (Detailed Security Event Logging)
CREATE TABLE auth_audit_events (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    email VARCHAR(255) NOT NULL,
    event_type VARCHAR(50) NOT NULL CHECK (event_type IN (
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
        'LOGOUT'
    )),
    ip_address VARCHAR(50),
    user_agent VARCHAR(255),
    details TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auth_audit_user ON auth_audit_events(user_id, created_at);
CREATE INDEX idx_auth_audit_email ON auth_audit_events(email, created_at);
CREATE INDEX idx_auth_audit_event_type ON auth_audit_events(event_type, created_at);
