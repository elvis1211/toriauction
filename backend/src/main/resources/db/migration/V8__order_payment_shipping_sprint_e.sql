-- =============================================================================
-- Akatsuki E-Commerce & Auction Platform — Business Specification v0.6
-- Flyway Migration: V8__order_payment_shipping_sprint_e.sql
-- Modules: Unified Order Domain, VNPay & COD, GHN Fulfillment, Returns & Payout
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- =============================================================================

-- 1. ENRICH ORDERS TABLE
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_type VARCHAR(30) DEFAULT 'FIXED';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_sla_breached BOOLEAN DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_orders_type_status ON orders(order_type, status);
CREATE INDEX IF NOT EXISTS idx_orders_seller_status ON orders(seller_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_status ON orders(buyer_id, status);

-- 2. ENRICH PAYMENT_ATTEMPTS
ALTER TABLE payment_attempts ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(100);
ALTER TABLE payment_attempts ADD COLUMN IF NOT EXISTS failure_reason TEXT;
ALTER TABLE payment_attempts ADD COLUMN IF NOT EXISTS raw_response TEXT;

CREATE INDEX IF NOT EXISTS idx_payment_order ON payment_attempts(order_id, status);

-- 3. GHN SHIPMENTS TABLE (Physical Carrier Tracking & State Machine) [CHỐT]
CREATE TABLE IF NOT EXISTS shipments (
    id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL UNIQUE,
    carrier VARCHAR(50) NOT NULL DEFAULT 'GHN',
    tracking_code VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'SHIPMENT_REQUESTED',
    fulfillment_actor VARCHAR(30) NOT NULL DEFAULT 'SELLER',
    label_created_at TIMESTAMP,
    handed_over_at TIMESTAMP,
    delivered_at TIMESTAMP,
    sla_deadline TIMESTAMP,
    is_sla_breached BOOLEAN NOT NULL DEFAULT FALSE,
    failure_reason TEXT,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_shipment_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_shipment_order ON shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_shipment_tracking ON shipments(tracking_code);
CREATE INDEX IF NOT EXISTS idx_shipment_status ON shipments(status);

-- 4. RETURN REQUESTS TABLE (7-Day Window & Valid Grounds Only) [CHỐT]
CREATE TABLE IF NOT EXISTS return_requests (
    id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL,
    buyer_id VARCHAR(36) NOT NULL,
    reason VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    evidence_urls TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',
    recipient_type VARCHAR(20) NOT NULL DEFAULT 'SELLER',
    reviewed_by VARCHAR(36),
    reviewed_at TIMESTAMP,
    staff_notes TEXT,
    received_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_return_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT fk_return_buyer FOREIGN KEY (buyer_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_return_order ON return_requests(order_id);
CREATE INDEX IF NOT EXISTS idx_return_status ON return_requests(status);

-- 5. ENRICH REFUNDS TABLE (Audit Trail & Idempotency)
ALTER TABLE refunds ADD COLUMN IF NOT EXISTS payment_attempt_id VARCHAR(36);
ALTER TABLE refunds ADD COLUMN IF NOT EXISTS return_request_id VARCHAR(36);
ALTER TABLE refunds ADD COLUMN IF NOT EXISTS failure_reason TEXT;
