-- =============================================================================
-- Akatsuki E-Commerce & Auction Platform — Business Specification v0.6 Sprint F
-- Flyway Migration: V9__sprint_f_hardening.sql
-- Modules: Financial Hardening, Policy Blocking, Return Inspection Tracking
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- =============================================================================

-- 1. ENRICH PAYOUT_RECORDS TABLE
ALTER TABLE payout_records ADD COLUMN IF NOT EXISTS fee_policy_status VARCHAR(50) DEFAULT 'BLOCKED_BY_POLICY';
ALTER TABLE payout_records ADD COLUMN IF NOT EXISTS is_settlement_blocked BOOLEAN DEFAULT TRUE;
ALTER TABLE payout_records ADD COLUMN IF NOT EXISTS fee_policy_notes TEXT;

-- 2. ENRICH RETURN_REQUESTS TABLE (Inspection Audit & Evidence)
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS inspection_passed BOOLEAN;
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS inspected_by VARCHAR(36);
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS inspected_at TIMESTAMP;
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS inspection_notes TEXT;
