-- =============================================================================
-- Nexus E-Commerce & Auction Platform — Initial Seed Data
-- Flyway Migration: V2__seed_initial_data.sql
-- =============================================================================

-- Seed System Categories
INSERT INTO categories (id, name, description, active) VALUES
('cat-01', 'Đồ cổ & Gốm sứ', 'Cổ vật, đồ gốm men lam, đồ đồng và di vật lịch sử có chứng nhận thẩm định', TRUE),
('cat-02', 'Tranh & Tác phẩm Nghệ thuật', 'Tranh sơn mài, tranh thủy mặc, tượng điêu khắc độc bản của nghệ nhân', TRUE),
('cat-03', 'Đồng hồ & Trang sức Quý hiếm', 'Đồng hồ cổ điển, trang sức vàng bạc đá quý nguyên bản kèm serial kiểm định', TRUE),
('cat-04', 'Vật phẩm Sưu tầm Độc bản', 'Tiền cổ, tem thư hiếm, kỷ vật chiến tranh và ấn bản giới hạn', TRUE);

-- Seed Initial Users (Password: Nexus@2026 for all demo accounts)
-- BCrypt Cost 12 Hash: $2a$12$9LANkXQ6eV//BfVBeovEkOM0HaY71B4diguIrQ71HIL/BPBgWq/Ku
INSERT INTO users (id, name, email, password_hash, verified, active, identity_status, buyer_score, seller_score) VALUES
('usr-admin-01', 'Quản Trị Viên Nexus', 'admin@nexus.vn', '$2a$12$9LANkXQ6eV//BfVBeovEkOM0HaY71B4diguIrQ71HIL/BPBgWq/Ku', TRUE, TRUE, 'VERIFIED', 100, 100),
('usr-staff-01', 'Nhân Viên Thẩm Định', 'staff@nexus.vn', '$2a$12$9LANkXQ6eV//BfVBeovEkOM0HaY71B4diguIrQ71HIL/BPBgWq/Ku', TRUE, TRUE, 'VERIFIED', 100, 100),
('usr-seller-01', 'Trần Văn Cổ Ngoạn', 'seller@nexus.vn', '$2a$12$9LANkXQ6eV//BfVBeovEkOM0HaY71B4diguIrQ71HIL/BPBgWq/Ku', TRUE, TRUE, 'VERIFIED', 100, 100),
('usr-buyer-01', 'Nguyễn Thị Sưu Tầm', 'buyer@nexus.vn', '$2a$12$9LANkXQ6eV//BfVBeovEkOM0HaY71B4diguIrQ71HIL/BPBgWq/Ku', TRUE, TRUE, 'NONE', 100, 100);

-- Assign User Roles
INSERT INTO user_roles (user_id, role) VALUES
('usr-admin-01', 'ADMIN'),
('usr-staff-01', 'STAFF'),
('usr-seller-01', 'SELLER'),
('usr-seller-01', 'BUYER'),
('usr-buyer-01', 'BUYER');

-- Initialize Wallets for Users
INSERT INTO wallets (id, user_id, available_balance, locked_balance) VALUES
('wal-admin-01', 'usr-admin-01', 0, 0),
('wal-staff-01', 'usr-staff-01', 0, 0),
('wal-seller-01', 'usr-seller-01', 5000000.00, 0),
('wal-buyer-01', 'usr-buyer-01', 15000000.00, 0);

-- Initial Ledger Transactions
INSERT INTO wallet_transactions (id, wallet_id, amount, type, reference_type, reference_id) VALUES
('wtx-01', 'wal-seller-01', 5000000.00, 'TOPUP', 'MANUAL_DEPOSIT', 'INIT_SEED'),
('wtx-02', 'wal-buyer-01', 15000000.00, 'TOPUP', 'MANUAL_DEPOSIT', 'INIT_SEED');
