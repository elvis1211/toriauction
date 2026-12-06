-- =============================================================================
-- Nexus E-Commerce & Auction Platform — Production Security & RBAC Hardening
-- Flyway Migration: V10__production_security_and_permissions.sql
-- =============================================================================

-- 1. Thêm cờ đánh dấu tài khoản demo để cô lập an toàn trong môi trường Production
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo_account BOOLEAN DEFAULT FALSE;
UPDATE users SET is_demo_account = TRUE WHERE email IN ('admin@nexus.vn', 'staff@nexus.vn', 'seller@nexus.vn', 'buyer@nexus.vn');

-- 2. Bảng Phê duyệt Biểu phí Hoa hồng Chính thức (Approved Fee Policies)
-- Ngăn chặn Finance Staff tự ý nhập tỷ lệ tùy tiện (Loại bỏ lỗ hổng Zero-fee Fallback & Arbitrary Fee)
CREATE TABLE IF NOT EXISTS approved_fee_policies (
    id VARCHAR(36) PRIMARY KEY,
    policy_code VARCHAR(50) NOT NULL UNIQUE,
    service_type VARCHAR(50) NOT NULL, -- FIXED_PRICE, ONLINE_CONSIGNMENT, PREMIUM_CONSIGNMENT
    commission_rate NUMERIC(5, 4) NOT NULL, -- ví dụ: 0.0500 (5%), 0.0800 (8%), 0.1000 (10%)
    fixed_fee NUMERIC(15, 2) DEFAULT 0,
    effective_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expiry_date TIMESTAMP,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, SUSPENDED, SUPERSEDED
    approved_by VARCHAR(36) NOT NULL,
    approval_ref VARCHAR(100), -- Số quyết định/Nghị quyết HĐQT
    approval_notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_afp_service_status ON approved_fee_policies(service_type, status);

-- Khởi tạo các biểu phí đề xuất chính thức (Status: ACTIVE, có căn cứ số quyết định)
INSERT INTO approved_fee_policies (id, policy_code, service_type, commission_rate, fixed_fee, approved_by, approval_ref, approval_notes) VALUES
('pol-fix-01', 'POL-FIXED-2026-V1', 'FIXED_PRICE', 0.0500, 0, 'usr-admin-01', 'QD-HĐQT-2026-01', 'Biểu phí hoa hồng bán trực tiếp 5% theo Nghị quyết HĐQT v0.6'),
('pol-onl-01', 'POL-ONLINE-2026-V1', 'ONLINE_CONSIGNMENT', 0.0800, 0, 'usr-admin-01', 'QD-HĐQT-2026-02', 'Biểu phí hoa hồng ký gửi Online 8% kèm xác thực từ xa'),
('pol-prm-01', 'POL-PREMIUM-2026-V1', 'PREMIUM_CONSIGNMENT', 0.1000, 250000.00, 'usr-admin-01', 'QD-HĐQT-2026-03', 'Biểu phí hoa hồng ký gửi Premium 10% kèm phí dịch vụ thẩm định tại kho 250k');

-- 3. Bảng Quản trị Quyền Thao tác Rõ ràng (Explicit Action Permissions & Revocations)
CREATE TABLE IF NOT EXISTS user_action_permissions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    permission_code VARCHAR(100) NOT NULL,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    granted_by VARCHAR(36),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_uap_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_uap_perm FOREIGN KEY (permission_code) REFERENCES permissions(permission_code) ON DELETE CASCADE,
    CONSTRAINT uq_user_perm UNIQUE (user_id, permission_code)
);

CREATE INDEX IF NOT EXISTS idx_uap_user ON user_action_permissions(user_id);

-- 4. Bổ sung trường policy_id và policy_code vào payout_records để kiểm soát đối soát
ALTER TABLE payout_records ADD COLUMN IF NOT EXISTS fee_policy_id VARCHAR(36);
ALTER TABLE payout_records ADD COLUMN IF NOT EXISTS fee_policy_code VARCHAR(50);
