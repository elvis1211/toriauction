-- =============================================================================
-- Akatsuki v0.6 — Sprint D Real Auction Engine Schema Enhancements
-- Flyway Migration: V7__auction_sprint_d_enhancements.sql
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- =============================================================================

-- 1. Thêm các cột hỗ trợ Anti-sniping, Bước giá và Ký gửi vào bảng auctions
ALTER TABLE auctions ADD COLUMN consignment_request_id VARCHAR(36);
ALTER TABLE auctions ADD COLUMN min_increment DECIMAL(15,2);
ALTER TABLE auctions ADD COLUMN extension_count INT NOT NULL DEFAULT 0;
ALTER TABLE auctions ADD COLUMN original_ends_at TIMESTAMP;

-- Khóa ngoại từ auctions sang consignment_requests
ALTER TABLE auctions ADD CONSTRAINT fk_auction_consignment 
    FOREIGN KEY (consignment_request_id) REFERENCES consignment_requests(id);

-- 2. Bảng ghi nhận lịch sử gia hạn Anti-sniping (10 phút cuối + 3 phút)
CREATE TABLE auction_extensions (
    id VARCHAR(36) PRIMARY KEY,
    auction_id VARCHAR(36) NOT NULL,
    bid_id VARCHAR(36),
    extension_seconds INT NOT NULL DEFAULT 180,
    old_ends_at TIMESTAMP NOT NULL,
    new_ends_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ext_auction FOREIGN KEY (auction_id) REFERENCES auctions(id) ON DELETE CASCADE
);

-- 3. Bảng nghĩa vụ thanh toán của Người thắng cuộc (Winner Payment Obligation)
CREATE TABLE winner_payment_obligations (
    id VARCHAR(36) PRIMARY KEY,
    auction_id VARCHAR(36) NOT NULL UNIQUE,
    winner_id VARCHAR(36) NOT NULL,
    winning_price DECIMAL(15,2) NOT NULL CHECK (winning_price > 0),
    deposit_credited DECIMAL(15,2) NOT NULL CHECK (deposit_credited >= 0),
    remaining_amount DECIMAL(15,2) NOT NULL CHECK (remaining_amount >= 0),
    payment_deadline TIMESTAMP NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID', 'DEFAULTED')),
    paid_at TIMESTAMP,
    forfeited_at TIMESTAMP,
    seller_compensation_amount DECIMAL(15,2),
    platform_fee_amount DECIMAL(15,2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wpo_auction FOREIGN KEY (auction_id) REFERENCES auctions(id),
    CONSTRAINT fk_wpo_winner FOREIGN KEY (winner_id) REFERENCES users(id)
);

-- 4. Bảng ghi nhật ký biến động điểm uy tín (Reputation Event Logs)
CREATE TABLE reputation_logs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    score_change INT NOT NULL,
    reason VARCHAR(100) NOT NULL,
    reference_id VARCHAR(36),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rep_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. Chỉ mục tối ưu hóa hiệu năng truy vấn Auction & Ledger
CREATE INDEX idx_auctions_status_timeline ON auctions(status, opens_at, ends_at);
CREATE INDEX idx_bids_auction_amount ON bids(auction_id, amount DESC);
CREATE INDEX idx_deposits_auction_status ON deposits(auction_id, status);
CREATE INDEX idx_extensions_auction ON auction_extensions(auction_id);
CREATE INDEX idx_rep_user_created ON reputation_logs(user_id, created_at DESC);
