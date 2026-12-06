-- =============================================================================
-- Akatsuki E-Commerce & Auction Platform — Business Specification v0.6 Schema
-- Flyway Migration: V4__akatsuki_v06_schema.sql
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- =============================================================================

-- 1. UPDATE & SEED THE 15 STANDARD SYSTEM CATEGORIES [CHỐT]
-- Update the initial seed categories (cat-01..04) from V2 to match Akatsuki v0.6 naming
UPDATE categories SET name = 'Đồng hồ', description = 'Đồng hồ đeo tay, đồng hồ quả lắc, đồng hồ cơ cổ điển và phiên bản sưu tầm', active = TRUE WHERE id = 'cat-01';
UPDATE categories SET name = 'Túi xách hàng hiệu', description = 'Túi xách cao cấp từ các thương hiệu thời trang quốc tế có serial/hóa đơn', active = TRUE WHERE id = 'cat-02';
UPDATE categories SET name = 'Trang sức & đá quý', description = 'Trang sức vàng, bạc, kim cương, đá quý nguyên bản kèm chứng thư giám định', active = TRUE WHERE id = 'cat-03';
UPDATE categories SET name = 'Sneakers', description = 'Giày thể thao giới hạn, bản hợp tác nghệ sĩ và mẫu giày sưu tầm nguyên hộp', active = TRUE WHERE id = 'cat-04';

-- Insert the remaining 11 standard system categories (cat-05..15)
INSERT INTO categories (id, name, description, active) VALUES
('cat-05', 'Trading Card', 'Thẻ bài Pokémon, Magic: The Gathering, Yu-Gi-Oh! và thẻ thể thao có phân hạng PSA/BGS', TRUE),
('cat-06', 'Figure & mô hình', 'Mô hình anime, tượng resin độc bản, mô hình nhân vật tỉ lệ và đồ chơi thiết kế', TRUE),
('cat-07', 'LEGO sưu tầm', 'Bộ LEGO ngừng sản xuất, phiên bản kỷ niệm và set mô hình kiến trúc hiếm', TRUE),
('cat-08', 'Đồ cổ', 'Cổ vật, đồ gốm men lam, đồ đồng, pháp lam và di vật lịch sử có niên đại', TRUE),
('cat-09', 'Tranh nghệ thuật', 'Tranh sơn mài, tranh thủy mặc, tranh sơn dầu và tác phẩm điêu khắc nghệ thuật', TRUE),
('cat-10', 'Máy ảnh & ống kính', 'Máy ảnh film cổ điển, ống kính quang học cao cấp và thân máy cơ sưu tầm', TRUE),
('cat-11', 'Nhạc cụ', 'Đàn guitar vintage, vĩ cầm thủ công, piano cơ và nhạc cụ truyền thống quý hiếm', TRUE),
('cat-12', 'Điện thoại', 'Điện thoại phiên bản giới hạn, điện thoại cổ điển nguyên bản và bản kỷ niệm', TRUE),
('cat-13', 'Laptop', 'Laptop phiên bản đặc biệt, máy trạm sưu tầm và thiết bị công nghệ kỷ niệm', TRUE),
('cat-14', 'Nước hoa cao cấp', 'Nước hoa niche độc bản, ấn bản giới hạn và các dòng hương thủ công cao cấp', TRUE),
('cat-15', 'Xe sưu tầm', 'Xe máy cổ, xe đạp vintage và mô hình siêu xe có giá trị sưu tầm cao', TRUE);

-- 2. STAFF PERMISSION GROUPS (5 Chuyên Môn Bắt Buộc) [CHỐT]
CREATE TABLE staff_permission_groups (
    id VARCHAR(36) PRIMARY KEY,
    group_code VARCHAR(50) NOT NULL UNIQUE,
    group_name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO staff_permission_groups (id, group_code, group_name, description) VALUES
('spg-support', 'SUPPORT', 'Chăm Sóc Khách Hàng (Support)', 'Tiếp nhận ticket, hỗ trợ Buyer/Seller, thu thập chứng cứ khiếu nại và chuyển cấp'),
('spg-review', 'REVIEW', 'Kiểm Duyệt Sản Phẩm & Hồ Sơ (Review)', 'Kiểm duyệt hồ sơ Seller, sản phẩm Kho bán trực tiếp, hồ sơ sản phẩm Kho ký gửi ban đầu'),
('spg-auction', 'AUCTION', 'Đấu Giá & Định Giá (Auction)', 'Thẩm định giá thị trường, lập đề xuất giá phiên, quản lý lịch đấu giá và chụp ảnh Studio'),
('spg-operations', 'OPERATIONS', 'Kho Vật Lý & Vận Chuyển (Operations)', 'Tiếp nhận hàng vật lý Premium, lập biên bản nhận, xuất kho giao Buyer, xuất trả Seller'),
('spg-finance', 'FINANCE', 'Tài Chính & Đối Soát (Finance)', 'Đối soát VNPAY/COD, xử lý ký quỹ, thực hiện bản ghi hoàn tiền và giải ngân Escrow 7 ngày');

-- 3. STAFF GROUP MEMBERSHIPS
CREATE TABLE staff_group_memberships (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    group_code VARCHAR(50) NOT NULL,
    granted_by VARCHAR(36),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sgm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_sgm_group FOREIGN KEY (group_code) REFERENCES staff_permission_groups(group_code) ON DELETE CASCADE,
    CONSTRAINT uq_user_group UNIQUE (user_id, group_code)
);

CREATE INDEX idx_sgm_user ON staff_group_memberships(user_id);
CREATE INDEX idx_sgm_group ON staff_group_memberships(group_code);

-- Gán nhóm quyền mẫu cho usr-staff-01 (Review và Auction)
INSERT INTO staff_group_memberships (id, user_id, group_code, granted_by) VALUES
('sgm-01', 'usr-staff-01', 'REVIEW', 'usr-admin-01'),
('sgm-02', 'usr-staff-01', 'AUCTION', 'usr-admin-01');

-- 4. ACTION PERMISSIONS CATALOG
CREATE TABLE permissions (
    id VARCHAR(36) PRIMARY KEY,
    permission_code VARCHAR(100) NOT NULL UNIQUE,
    group_code VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO permissions (id, permission_code, group_code, description) VALUES
('perm-01', 'SUPPORT_TICKET_VIEW', 'SUPPORT', 'Xem danh sách ticket khiếu nại khách hàng'),
('perm-02', 'SUPPORT_TICKET_CLAIM', 'SUPPORT', 'Tiếp nhận xử lý ticket từ hàng đợi hỗ trợ chung'),
('perm-03', 'SUPPORT_TICKET_ESCALATE', 'SUPPORT', 'Chuyển vụ việc khiếu nại vượt thẩm quyền lên cấp cao hơn'),
('perm-04', 'SELLER_REVIEW_APPROVE', 'REVIEW', 'Phê duyệt hồ sơ định danh KYC của Seller'),
('perm-05', 'SELLER_REVIEW_REJECT', 'REVIEW', 'Từ chối hoặc yêu cầu bổ sung hồ sơ định danh KYC'),
('perm-06', 'PRODUCT_REVIEW_APPROVE', 'REVIEW', 'Phê duyệt sản phẩm mới vào Kho bán trực tiếp hoặc Kho ký gửi'),
('perm-07', 'PRODUCT_REVIEW_REJECT', 'REVIEW', 'Từ chối duyệt sản phẩm đăng ký'),
('perm-08', 'PRODUCT_REVISION_REVIEW', 'REVIEW', 'Thẩm định các phiên bản chỉnh sửa thông tin quan trọng của sản phẩm'),
('perm-09', 'CONSIGNMENT_APPRAISE', 'AUCTION', 'Thẩm định giá thị trường và đề xuất Starting/Reserve/BuyNow phiên đấu giá'),
('perm-10', 'PREMIUM_CONTENT_EDIT', 'AUCTION', 'Chụp ảnh chuyên nghiệp tại Studio và biên tập mô tả Lot đấu giá Premium'),
('perm-11', 'AUCTION_SCHEDULE_MANAGE', 'AUCTION', 'Thiết lập thông số và lên lịch phiên đấu giá'),
('perm-12', 'AUCTION_CANCEL', 'AUCTION', 'Hủy phiên đấu giá vi phạm quy định (kèm lý do và bằng chứng bắt buộc)'),
('perm-13', 'WAREHOUSE_RECEIVE', 'OPERATIONS', 'Tiếp nhận hiện vật Premium vào kho Akatsuki và lập biên bản kiểm tra'),
('perm-14', 'WAREHOUSE_RELEASE_TO_BUYER', 'OPERATIONS', 'Đóng gói và xuất kho vật phẩm giao Buyer sau khi thanh toán hợp lệ'),
('perm-15', 'WAREHOUSE_RELEASE_TO_SELLER', 'OPERATIONS', 'Đóng gói và xuất trả vật phẩm cho Seller khi kết thúc/hủy dịch vụ'),
('perm-16', 'WAREHOUSE_RETURN_RECEIVE', 'OPERATIONS', 'Tiếp nhận kiện hàng hoàn trả từ Buyer và kiểm tra ngoại quan'),
('perm-17', 'SHIPMENT_CREATE', 'OPERATIONS', 'Tạo mã vận đơn và bàn giao hàng cho đơn vị vận chuyển GHN'),
('perm-18', 'PAYMENT_RECONCILE', 'FINANCE', 'Đối soát thanh toán trực tuyến VNPAY và đối soát tiền thu hộ COD'),
('perm-19', 'DEPOSIT_MANAGE', 'FINANCE', 'Xử lý hoàn cọc hoặc tịch thu/phân bổ tiền cọc đấu giá vi phạm'),
('perm-20', 'REFUND_EXECUTE', 'FINANCE', 'Thực hiện lệnh hoàn tiền mô phỏng theo phán quyết hợp lệ'),
('perm-21', 'PAYOUT_VIEW', 'FINANCE', 'Xem danh sách các khoản tiền bán hàng đang tạm giữ 7 ngày'),
('perm-22', 'PAYOUT_APPROVE', 'FINANCE', 'Phê duyệt lệnh giải ngân cho Seller sau 7 ngày không tranh chấp'),
('perm-23', 'STAFF_TASK_REASSIGN', 'SUPPORT', 'Thu hồi hoặc phân bổ lại task giữa các nhân viên trong nhóm'),
('perm-24', 'DISPUTE_RESOLVE', 'SUPPORT', 'Ban hành phán quyết cuối cùng giải quyết tranh chấp hợp đồng');

-- 5. SHARED TASK QUEUE & ATOMIC TASK ASSIGNMENT (Hàng Đợi Chung & Khóa Xử Lý) [CHỐT MỘT PHẦN]
CREATE TABLE staff_tasks (
    id VARCHAR(36) PRIMARY KEY,
    task_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(36) NOT NULL,
    permission_group VARCHAR(50) NOT NULL,
    required_permission VARCHAR(100),
    assigned_to VARCHAR(36),
    status VARCHAR(30) NOT NULL CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'RELEASED', 'EXPIRED', 'REASSIGNED')),
    claimed_at TIMESTAMP,
    lease_expires_at TIMESTAMP,
    lease_duration_minutes INT NOT NULL DEFAULT 120,
    priority INT NOT NULL DEFAULT 0,
    resolution_note TEXT,
    resolution_action VARCHAR(50),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_st_assignee FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_st_group FOREIGN KEY (permission_group) REFERENCES staff_permission_groups(group_code)
);

CREATE INDEX idx_st_group_status ON staff_tasks(permission_group, status);
CREATE INDEX idx_st_assignee ON staff_tasks(assigned_to, status);
CREATE INDEX idx_st_resource ON staff_tasks(resource_id);
CREATE INDEX idx_st_lease ON staff_tasks(status, lease_expires_at);

-- Bảng lưu vết chuyển giao và nhận trả nhiệm vụ (Task Assignment History)
CREATE TABLE task_assignment_history (
    id VARCHAR(36) PRIMARY KEY,
    task_id VARCHAR(36) NOT NULL,
    action VARCHAR(50) NOT NULL CHECK (action IN ('CREATED', 'CLAIMED', 'RELEASED', 'EXPIRED', 'REASSIGNED', 'COMPLETED')),
    from_user_id VARCHAR(36),
    to_user_id VARCHAR(36),
    reason TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tah_task FOREIGN KEY (task_id) REFERENCES staff_tasks(id) ON DELETE CASCADE
);

CREATE INDEX idx_tah_task ON task_assignment_history(task_id, created_at);

-- 6. PRODUCT REVISIONS (Tách Active Approved Version vs Pending Revision) [CHỐT]
CREATE TABLE product_revisions (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL,
    version_number INT NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('PENDING_REVIEW', 'APPROVED', 'REJECTED')),
    name VARCHAR(255) NOT NULL,
    description VARCHAR(500) NOT NULL,
    images TEXT NOT NULL,
    price DECIMAL(15, 2),
    condition_grade VARCHAR(50),
    rejection_reason TEXT,
    reviewed_by VARCHAR(36),
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_prev_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_prev_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

CREATE INDEX idx_prev_product ON product_revisions(product_id, version_number);
CREATE INDEX idx_prev_status ON product_revisions(status);

-- 7. CONSIGNMENT REQUESTS & APPRAISAL PROPOSALS (Ký Gửi Online & Premium) [CHỐT]
CREATE TABLE consignment_requests (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL UNIQUE,
    seller_id VARCHAR(36) NOT NULL,
    service_type VARCHAR(20) NOT NULL CHECK (service_type IN ('ONLINE', 'PREMIUM')),
    status VARCHAR(30) NOT NULL CHECK (status IN (
        'DRAFT', 'SUBMITTED', 'PROPOSAL_PENDING', 'PROPOSAL_ACCEPTED', 
        'FEE_PAID', 'SCHEDULED', 'ACTIVE', 'UNSOLD', 'SETTLED', 'CANCELLED', 'WITHDRAWN'
    )),
    target_price DECIMAL(15, 2),
    inspection_fee DECIMAL(15, 2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cr_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_cr_seller FOREIGN KEY (seller_id) REFERENCES users(id)
);

CREATE INDEX idx_cr_seller ON consignment_requests(seller_id, status);
CREATE INDEX idx_cr_type_status ON consignment_requests(service_type, status);

CREATE TABLE appraisal_proposals (
    id VARCHAR(36) PRIMARY KEY,
    consignment_request_id VARCHAR(36) NOT NULL,
    version_number INT NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('DRAFT', 'SUBMITTED', 'ACCEPTED', 'SUPERSEDED', 'REJECTED')),
    market_valuation DECIMAL(15, 2) NOT NULL,
    starting_price DECIMAL(15, 2) NOT NULL,
    reserve_price DECIMAL(15, 2) NOT NULL,
    buy_now_price DECIMAL(15, 2),
    service_fee DECIMAL(15, 2) NOT NULL,
    appraiser_id VARCHAR(36) NOT NULL,
    appraiser_notes TEXT,
    seller_feedback TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP,
    CONSTRAINT fk_ap_request FOREIGN KEY (consignment_request_id) REFERENCES consignment_requests(id) ON DELETE CASCADE,
    CONSTRAINT fk_ap_appraiser FOREIGN KEY (appraiser_id) REFERENCES users(id)
);

CREATE INDEX idx_ap_request ON appraisal_proposals(consignment_request_id, version_number);

-- 8. WAREHOUSE PHYSICAL RECEIPTS & MOVEMENTS (Kho Vật Lý Akatsuki) [CHỐT]
CREATE TABLE warehouse_receipts (
    id VARCHAR(36) PRIMARY KEY,
    consignment_request_id VARCHAR(36) NOT NULL,
    product_id VARCHAR(36) NOT NULL,
    received_by VARCHAR(36) NOT NULL,
    condition_grade VARCHAR(50) NOT NULL,
    condition_notes TEXT,
    accessories_notes TEXT,
    photo_evidence_urls TEXT,
    received_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wr_cr FOREIGN KEY (consignment_request_id) REFERENCES consignment_requests(id),
    CONSTRAINT fk_wr_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_wr_staff FOREIGN KEY (received_by) REFERENCES users(id)
);

CREATE INDEX idx_wr_cr ON warehouse_receipts(consignment_request_id);
CREATE INDEX idx_wr_product ON warehouse_receipts(product_id);

CREATE TABLE warehouse_movements (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL,
    movement_type VARCHAR(50) NOT NULL CHECK (movement_type IN ('INBOUND_PREMIUM', 'OUTBOUND_BUYER', 'OUTBOUND_RETURN_SELLER', 'INBOUND_RETURN_BUYER')),
    reference_id VARCHAR(36) NOT NULL,
    performed_by VARCHAR(36) NOT NULL,
    tracking_number VARCHAR(100),
    carrier VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wm_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_wm_staff FOREIGN KEY (performed_by) REFERENCES users(id)
);

CREATE INDEX idx_wm_product ON warehouse_movements(product_id);
CREATE INDEX idx_wm_ref ON warehouse_movements(reference_id);

-- 9. SERVICE FEE PAYMENTS & ESCROW PAYOUT RECORDS (Tài Chính & Giải Ngân 7 Ngày) [CHỐT]
CREATE TABLE service_fee_payments (
    id VARCHAR(36) PRIMARY KEY,
    consignment_request_id VARCHAR(36) NOT NULL,
    fee_type VARCHAR(50) NOT NULL CHECK (fee_type IN ('ONLINE_SERVICE_FEE', 'PREMIUM_SERVICE_FEE', 'INSPECTION_FEE')),
    amount DECIMAL(15, 2) NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('PENDING', 'PAID', 'REFUNDED')),
    payment_method VARCHAR(50) NOT NULL DEFAULT 'SANDBOX',
    paid_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sfp_cr FOREIGN KEY (consignment_request_id) REFERENCES consignment_requests(id)
);

CREATE INDEX idx_sfp_cr ON service_fee_payments(consignment_request_id, status);

CREATE TABLE payout_records (
    id VARCHAR(36) PRIMARY KEY,
    order_id VARCHAR(36) NOT NULL,
    seller_id VARCHAR(36) NOT NULL,
    gross_amount DECIMAL(15, 2) NOT NULL,
    platform_fee_amount DECIMAL(15, 2) NOT NULL,
    fixed_fee_amount DECIMAL(15, 2) NOT NULL DEFAULT 0,
    net_payout_amount DECIMAL(15, 2) NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('HOLDING_7_DAYS', 'PENDING_APPROVAL', 'APPROVED', 'DISPUTE_LOCKED', 'PAID', 'CANCELLED')),
    hold_until TIMESTAMP NOT NULL,
    dispute_reason TEXT,
    requires_dual_approval BOOLEAN NOT NULL DEFAULT FALSE,
    approved_by VARCHAR(36),
    second_approved_by VARCHAR(36),
    paid_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pr_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT fk_pr_seller FOREIGN KEY (seller_id) REFERENCES users(id),
    CONSTRAINT fk_pr_approver FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE INDEX idx_pr_order ON payout_records(order_id);
CREATE INDEX idx_pr_seller_status ON payout_records(seller_id, status);
CREATE INDEX idx_pr_hold_until ON payout_records(status, hold_until);

CREATE TABLE reconciliation_records (
    id VARCHAR(36) PRIMARY KEY,
    reference_type VARCHAR(50) NOT NULL CHECK (reference_type IN ('ORDER_COD', 'VNPAY_ONLINE', 'AUCTION_DEPOSIT', 'PAYOUT')),
    reference_id VARCHAR(36) NOT NULL,
    expected_amount DECIMAL(15, 2) NOT NULL,
    collected_amount DECIMAL(15, 2) NOT NULL,
    discrepancy DECIMAL(15, 2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL CHECK (status IN ('MATCHED', 'DISCREPANCY', 'PENDING_EVIDENCE', 'RESOLVED')),
    reconciled_by VARCHAR(36) NOT NULL,
    reconciled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    CONSTRAINT fk_rr_staff FOREIGN KEY (reconciled_by) REFERENCES users(id)
);

CREATE INDEX idx_rr_ref ON reconciliation_records(reference_type, reference_id);
