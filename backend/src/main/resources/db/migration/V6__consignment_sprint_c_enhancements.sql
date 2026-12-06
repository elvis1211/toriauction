-- =============================================================================
-- Akatsuki E-Commerce & Auction Platform — Business Specification v0.6 Sprint C
-- Flyway Migration: V6__consignment_sprint_c_enhancements.sql
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- =============================================================================

-- Add inbound tracking, physical custody, premium content & scheduling eligibility to consignment_requests
ALTER TABLE consignment_requests ADD COLUMN IF NOT EXISTS inbound_tracking_number VARCHAR(100);
ALTER TABLE consignment_requests ADD COLUMN IF NOT EXISTS inbound_carrier VARCHAR(50);
ALTER TABLE consignment_requests ADD COLUMN IF NOT EXISTS physical_custody BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE consignment_requests ADD COLUMN IF NOT EXISTS premium_title VARCHAR(255);
ALTER TABLE consignment_requests ADD COLUMN IF NOT EXISTS premium_description TEXT;
ALTER TABLE consignment_requests ADD COLUMN IF NOT EXISTS scheduling_eligible BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE consignment_requests ADD COLUMN IF NOT EXISTS fee_policy_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_POLICY';

-- Add quantity, serial, discrepancy and receipt_status to warehouse_receipts
ALTER TABLE warehouse_receipts ADD COLUMN IF NOT EXISTS quantity INT NOT NULL DEFAULT 1;
ALTER TABLE warehouse_receipts ADD COLUMN IF NOT EXISTS serial_number VARCHAR(100);
ALTER TABLE warehouse_receipts ADD COLUMN IF NOT EXISTS discrepancy_notes TEXT;
ALTER TABLE warehouse_receipts ADD COLUMN IF NOT EXISTS receipt_status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED';

-- Create supporting indexes
CREATE INDEX IF NOT EXISTS idx_cr_sched ON consignment_requests(scheduling_eligible);
CREATE INDEX IF NOT EXISTS idx_wr_status ON warehouse_receipts(receipt_status);
