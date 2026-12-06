-- =============================================================================
-- Nexus E-Commerce & Auction Platform — Initial Database Schema Migration
-- Flyway Migration: V1__init_schema.sql
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- =============================================================================

-- 1. USERS & ACCESS CONTROL MODULE
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    identity_status VARCHAR(20) NOT NULL DEFAULT 'NONE' CHECK (identity_status IN ('NONE', 'PENDING', 'VERIFIED', 'REJECTED')),
    buyer_score INT NOT NULL DEFAULT 100,
    seller_score INT NOT NULL DEFAULT 100,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE user_roles (
    user_id VARCHAR(36) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('BUYER', 'SELLER', 'STAFF', 'ADMIN')),
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE identity_profiles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    document_type VARCHAR(50) NOT NULL,
    document_number VARCHAR(100) NOT NULL,
    evidence_url TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    rejection_reason TEXT,
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP,
    reviewed_by VARCHAR(36),
    CONSTRAINT fk_identity_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_identity_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

CREATE TABLE otp_tokens (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    otp_code VARCHAR(20) NOT NULL,
    token_type VARCHAR(30) NOT NULL CHECK (token_type IN ('REGISTRATION', 'PASSWORD_RESET', 'LOGIN_MFA')),
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_otp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 2. CATALOG & INVENTORY MODULE
CREATE TABLE categories (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id VARCHAR(36) PRIMARY KEY,
    seller_id VARCHAR(36) NOT NULL,
    category_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    condition VARCHAR(50) NOT NULL,
    brand VARCHAR(100),
    serial VARCHAR(100) UNIQUE,
    image_url TEXT NOT NULL,
    price DECIMAL(15,2) NOT NULL CHECK (price >= 0),
    stock INT NOT NULL DEFAULT 1 CHECK (stock >= 0),
    reserved INT NOT NULL DEFAULT 0 CHECK (reserved >= 0),
    allocated INT NOT NULL DEFAULT 0 CHECK (allocated >= 0),
    sold INT NOT NULL DEFAULT 0 CHECK (sold >= 0),
    kind VARCHAR(20) NOT NULL CHECK (kind IN ('FIXED', 'CONSIGNMENT')),
    requested_custody VARCHAR(20) CHECK (requested_custody IN ('SELLER', 'NEXUS')),
    custody VARCHAR(20) CHECK (custody IN ('SELLER', 'NEXUS')),
    custody_status VARCHAR(20) NOT NULL DEFAULT 'NONE' CHECK (custody_status IN ('NONE', 'REQUESTED', 'VERIFIED', 'REJECTED')),
    moderation VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (moderation IN ('PENDING', 'APPROVED', 'REJECTED')),
    rejection_note TEXT,
    paused BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_product_seller FOREIGN KEY (seller_id) REFERENCES users(id),
    CONSTRAINT fk_product_category FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT chk_inventory_balance CHECK (stock >= reserved + allocated + sold)
);

CREATE TABLE custody_verifications (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL,
    verified_by VARCHAR(36) NOT NULL,
    evidence_url TEXT NOT NULL,
    note TEXT NOT NULL,
    approved BOOLEAN NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_custody_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_custody_staff FOREIGN KEY (verified_by) REFERENCES users(id)
);

-- 3. AUCTIONS & MANUAL BIDDING MODULE (MVP v0.4)
CREATE TABLE auctions (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL UNIQUE,
    start_price DECIMAL(15,2) NOT NULL CHECK (start_price > 0),
    reserve_price DECIMAL(15,2) NOT NULL CHECK (reserve_price >= start_price),
    buy_now_price DECIMAL(15,2) CHECK (buy_now_price IS NULL OR buy_now_price >= reserve_price),
    opens_at TIMESTAMP NOT NULL,
    ends_at TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'LIVE', 'SOLD', 'UNSOLD', 'DEFAULTED', 'CANCELLED')),
    winner_id VARCHAR(36),
    final_price DECIMAL(15,2),
    pay_by TIMESTAMP,
    paid BOOLEAN NOT NULL DEFAULT FALSE,
    default_cause VARCHAR(20) CHECK (default_cause IN ('BUYER', 'PROVIDER', 'SYSTEM', 'UNRESOLVED')),
    default_note TEXT,
    cancel_reason TEXT,
    cancelled_by VARCHAR(36),
    cancelled_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_auction_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_auction_winner FOREIGN KEY (winner_id) REFERENCES users(id),
    CONSTRAINT chk_auction_timeline CHECK (ends_at > opens_at)
);

CREATE TABLE bids (
    id VARCHAR(36) PRIMARY KEY,
    auction_id VARCHAR(36) NOT NULL,
    buyer_id VARCHAR(36) NOT NULL,
    amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
    bid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    idempotency_key VARCHAR(100) NOT NULL UNIQUE,
    CONSTRAINT fk_bid_auction FOREIGN KEY (auction_id) REFERENCES auctions(id),
    CONSTRAINT fk_bid_buyer FOREIGN KEY (buyer_id) REFERENCES users(id)
);

CREATE TABLE deposits (
    id VARCHAR(36) PRIMARY KEY,
    auction_id VARCHAR(36) NOT NULL,
    buyer_id VARCHAR(36) NOT NULL,
    amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'LOCKED' CHECK (status IN ('LOCKED', 'RETURNED', 'APPLIED', 'FORFEITED')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_deposit_auction FOREIGN KEY (auction_id) REFERENCES auctions(id),
    CONSTRAINT fk_deposit_buyer FOREIGN KEY (buyer_id) REFERENCES users(id),
    CONSTRAINT uq_deposit_auction_buyer UNIQUE (auction_id, buyer_id)
);

-- 4. CART & ORDERS MODULE
CREATE TABLE cart_items (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    product_id VARCHAR(36) NOT NULL,
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_cart_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT uq_cart_user_product UNIQUE (user_id, product_id)
);

CREATE TABLE orders (
    id VARCHAR(36) PRIMARY KEY,
    buyer_id VARCHAR(36) NOT NULL,
    seller_id VARCHAR(36) NOT NULL,
    total DECIMAL(15,2) NOT NULL CHECK (total >= 0),
    deposit_credit DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (deposit_credit >= 0),
    method VARCHAR(20) NOT NULL CHECK (method IN ('COD', 'VNPAY')),
    status VARCHAR(30) NOT NULL DEFAULT 'PAYMENT_PENDING' CHECK (status IN ('PAYMENT_PENDING', 'AWAITING_SELLER', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'COMPLETED', 'CANCELLED')),
    payment_status VARCHAR(20) NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PENDING', 'FAILED', 'PAID')),
    reservation_status VARCHAR(20) NOT NULL DEFAULT 'NONE' CHECK (reservation_status IN ('NONE', 'ACTIVE', 'COMMITTED', 'EXPIRED', 'VERIFYING', 'RELEASED')),
    reservation_expires_at TIMESTAMP,
    shipping_status VARCHAR(30) NOT NULL DEFAULT 'NONE' CHECK (shipping_status IN ('NONE', 'LABEL_CREATED', 'HANDED_OVER', 'DELIVERED', 'DELIVERY_FAILED')),
    tracking_code VARCHAR(100),
    label_created_at TIMESTAMP,
    handed_over_at TIMESTAMP,
    delivered_at TIMESTAMP,
    cancellation_status VARCHAR(20) NOT NULL DEFAULT 'NONE' CHECK (cancellation_status IN ('NONE', 'PENDING', 'APPROVED', 'REJECTED')),
    cancel_reason TEXT,
    returns_status VARCHAR(20) NOT NULL DEFAULT 'NONE' CHECK (returns_status IN ('NONE', 'PENDING', 'APPROVED', 'REJECTED', 'RECEIVED')),
    return_reason TEXT,
    return_description TEXT,
    return_evidence_url TEXT,
    settlement_status VARCHAR(20) NOT NULL DEFAULT 'HELD' CHECK (settlement_status IN ('HELD', 'BLOCKED', 'SETTLED', 'VOID')),
    commission_rate DECIMAL(5,4) NOT NULL DEFAULT 0.05,
    commission_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
    net_payout_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
    recipient_name VARCHAR(150) NOT NULL,
    recipient_phone VARCHAR(20) NOT NULL,
    recipient_address TEXT NOT NULL,
    confirmed_by VARCHAR(20) CHECK (confirmed_by IN ('SELLER', 'SYSTEM')),
    confirmed_at TIMESTAMP,
    auction_id VARCHAR(36),
    idempotency_key VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_order_buyer FOREIGN KEY (buyer_id) REFERENCES users(id),
    CONSTRAINT fk_order_seller FOREIGN KEY (seller_id) REFERENCES users(id),
    CONSTRAINT fk_order_auction FOREIGN KEY (auction_id) REFERENCES auctions(id)
);

CREATE TABLE order_items (
    id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL,
    product_id VARCHAR(36) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    price DECIMAL(15,2) NOT NULL CHECK (price >= 0),
    image_url TEXT NOT NULL,
    CONSTRAINT fk_order_item_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_item_product FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 5. PAYMENT, WALLET & REFUNDS MODULE
CREATE TABLE payment_attempts (
    id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL,
    method VARCHAR(20) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'FAILED', 'PAID')),
    gateway_transaction_no VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payment_order FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE TABLE refunds (
    id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL,
    amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
    reason TEXT NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('REFUND_PENDING', 'REFUNDED_SIMULATED', 'REFUND_FAILED', 'REFUNDED_GATEWAY')),
    processed_by VARCHAR(36),
    idempotency_key VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    CONSTRAINT fk_refund_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT fk_refund_processor FOREIGN KEY (processed_by) REFERENCES users(id)
);

CREATE TABLE wallets (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    available_balance DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (available_balance >= 0),
    locked_balance DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (locked_balance >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_wallet_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE wallet_transactions (
    id VARCHAR(36) PRIMARY KEY,
    wallet_id VARCHAR(36) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    type VARCHAR(30) NOT NULL CHECK (type IN ('TOPUP', 'DEPOSIT_LOCK', 'DEPOSIT_RELEASE', 'DEPOSIT_APPLIED', 'DEPOSIT_FORFEIT_SELLER', 'DEPOSIT_FORFEIT_PLATFORM', 'SETTLEMENT_PAYOUT', 'REFUND')),
    reference_type VARCHAR(50),
    reference_id VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wallet_tx_wallet FOREIGN KEY (wallet_id) REFERENCES wallets(id)
);

-- 6. PROVISIONAL TABLES (Marked for Open Business Decisions OD-03 & OD-08)
-- OD-03: Failed Delivery & Carrier Issues
CREATE TABLE delivery_issues (
    id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL UNIQUE,
    reason VARCHAR(30) NOT NULL CHECK (reason IN ('BUYER_REFUSED', 'RETURNED_TO_SENDER', 'LOST_IN_TRANSIT', 'CARRIER_FAILED')),
    carrier_note TEXT,
    evidence_url TEXT,
    reported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    resolution_decision TEXT,
    resolved_by VARCHAR(36),
    CONSTRAINT fk_delivery_issue_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT fk_delivery_issue_staff FOREIGN KEY (resolved_by) REFERENCES users(id)
);

-- OD-08: Wallet Payout Requests (Pending PO sign-off)
CREATE TABLE payout_requests (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    amount DECIMAL(15,2) NOT NULL CHECK (amount >= 100000),
    bank_code VARCHAR(30) NOT NULL,
    bank_account_number VARCHAR(50) NOT NULL,
    bank_account_holder VARCHAR(150) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED')),
    transaction_ref VARCHAR(100),
    processed_by VARCHAR(36),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    CONSTRAINT fk_payout_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_payout_processor FOREIGN KEY (processed_by) REFERENCES users(id)
);

-- 7. AUDITING & NOTIFICATIONS
CREATE TABLE audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    actor_id VARCHAR(36) NOT NULL,
    actor_role VARCHAR(30) NOT NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id VARCHAR(100) NOT NULL,
    details TEXT,
    ip_address VARCHAR(50),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notifications (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    reference_type VARCHAR(50),
    reference_id VARCHAR(100),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- INDEXES FOR PERFORMANCE & QUERY ACCELERATION
CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_moderation ON products(moderation);
CREATE INDEX idx_auctions_status ON auctions(status);
CREATE INDEX idx_auctions_timeline ON auctions(opens_at, ends_at);
CREATE INDEX idx_bids_auction ON bids(auction_id, amount DESC);
CREATE INDEX idx_orders_buyer ON orders(buyer_id);
CREATE INDEX idx_orders_seller ON orders(seller_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_wallet_tx_wallet ON wallet_transactions(wallet_id);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id, created_at);
