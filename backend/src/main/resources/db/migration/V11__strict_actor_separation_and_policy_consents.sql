-- =============================================================================
-- Akatsuki E-Commerce & Auction Platform — Baseline v0.7
-- Flyway Migration: V11__strict_actor_separation_and_policy_consents.sql
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- =============================================================================

-- 1. BẢNG QUẢN LÝ CHÍNH SÁCH NỀN TẢNG (POLICY DOCUMENTS & VERSIONS)
CREATE TABLE IF NOT EXISTS policy_documents (
    id VARCHAR(36) PRIMARY KEY,
    policy_code VARCHAR(50) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL, -- GENERAL, COMMERCIAL, AUCTION, LOGISTICS, FINANCIAL, DISPUTE
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS policy_versions (
    id VARCHAR(36) PRIMARY KEY,
    policy_id VARCHAR(36) NOT NULL,
    version_tag VARCHAR(20) NOT NULL, -- e.g. v1.0, v1.1
    status VARCHAR(30) NOT NULL DEFAULT 'APPROVED' CHECK (status IN ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'DEPRECATED')),
    content_md TEXT NOT NULL,
    effective_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    approved_by VARCHAR(36),
    approval_notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pv_policy FOREIGN KEY (policy_id) REFERENCES policy_documents(id) ON DELETE CASCADE,
    CONSTRAINT uq_policy_version UNIQUE (policy_id, version_tag)
);

CREATE INDEX IF NOT EXISTS idx_pv_policy_status ON policy_versions(policy_id, status);

-- 2. BẢNG GHI NHẬN CHẤP THUẬN ĐIỀU KHOẢN (USER POLICY ACCEPTANCES)
CREATE TABLE IF NOT EXISTS user_policy_acceptances (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    policy_version_id VARCHAR(36) NOT NULL,
    policy_code VARCHAR(50) NOT NULL,
    version_tag VARCHAR(20) NOT NULL,
    applicable_role VARCHAR(30) NOT NULL, -- BUYER, SELLER, ALL
    accepted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    user_agent TEXT,
    acceptance_context VARCHAR(100) NOT NULL, -- REGISTRATION_BUYER, REGISTRATION_SELLER, FIRST_AUCTION_BID, RE_ACCEPTANCE
    CONSTRAINT fk_upa_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_upa_version FOREIGN KEY (policy_version_id) REFERENCES policy_versions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_upa_user_policy ON user_policy_acceptances(user_id, policy_code);

-- 3. BẢNG HÒA GIẢI TÀI KHOẢN KẾ THỪA CÓ HAI VAI TRÒ (LEGACY DUAL-ROLE RECONCILIATION)
CREATE TABLE IF NOT EXISTS legacy_dual_role_reconciliations (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    detected_roles VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING_ADMIN_DECISION' CHECK (status IN ('PENDING_ADMIN_DECISION', 'RESOLVED_AS_SELLER', 'RESOLVED_AS_BUYER', 'ARCHIVED')),
    reconciliation_notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    resolved_by VARCHAR(36),
    CONSTRAINT fk_ldrr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. PRE-FLIGHT AUDIT: Ghi nhận tài khoản hạt giống usr-seller-01 có cả BUYER + SELLER
INSERT INTO legacy_dual_role_reconciliations (id, user_id, detected_roles, status, reconciliation_notes)
VALUES ('rec-seed-01', 'usr-seller-01', 'BUYER,SELLER', 'PENDING_ADMIN_DECISION', 'Tài khoản seed lịch sử từ V2. Đóng băng các hành động Buyer mới; ưu tiên chức năng Seller theo Akatsuki v0.7.');

-- 5. SEED 12 CHÍNH SÁCH NỀN TẢNG TIÊU CHUẨN AKATSUKI v0.7
INSERT INTO policy_documents (id, policy_code, title, category, description) VALUES
('doc-01', 'TERMS_OF_SERVICE', 'Điều khoản Sử dụng Nền tảng Chung', 'GENERAL', 'Quy định khung về việc truy cập, quyền và nghĩa vụ của người dùng trên Akatsuki.'),
('doc-02', 'PRIVACY_POLICY', 'Chính sách Quyền Riêng tư & Bảo vệ Dữ liệu Cá nhân', 'GENERAL', 'Cam kết bảo vệ dữ liệu cá nhân theo quy định pháp luật Việt Nam.'),
('doc-03', 'BUYER_RULES', 'Quy chế Hoạt động dành cho Người mua', 'COMMERCIAL', 'Quy định về tìm kiếm, đặt hàng, thanh toán và quyền lợi của tài khoản Buyer.'),
('doc-04', 'SELLER_RULES', 'Quy chế Hoạt động dành cho Người bán', 'COMMERCIAL', 'Quy định về điều kiện mở kho, KYC định danh, nghĩa vụ bảo hành và tiêu chuẩn hàng hóa.'),
('doc-05', 'AUCTION_RULES', 'Quy chế Tham gia Đấu giá Trực tuyến', 'AUCTION', 'Quy định về tiền cọc 10%, bước giá 5%, anti-sniping 10m/3m và chế tài bỏ cọc 70/30.'),
('doc-06', 'CONSIGNMENT_POLICY', 'Chính sách Ký gửi Đấu giá Online & Premium', 'AUCTION', 'Quy trình thẩm định giá, lưu kho vật lý và biểu phí ký gửi được phê duyệt.'),
('doc-07', 'PAYMENT_POLICY', 'Chính sách Thanh toán, Tiền cọc & Số dư Ví', 'FINANCIAL', 'Quy chế sử dụng ví cá nhân, nạp tiền, giữ cọc và các kênh thanh toán VNPay/COD.'),
('doc-08', 'SHIPPING_POLICY', 'Chính sách Đóng gói & Vận chuyển Hàng hóa', 'LOGISTICS', 'Tiêu chuẩn giao hàng đối tác GHN, bảo hiểm hàng dễ vỡ và thời hạn cam kết SLA.'),
('doc-09', 'CANCELLATION_POLICY', 'Chính sách Hủy Đơn hàng & Xử lý Trách nhiệm', 'COMMERCIAL', 'Điều kiện và thời hạn hủy đơn hàng của Buyer trước khi Seller giao hàng.'),
('doc-10', 'RETURN_POLICY', 'Chính sách Đổi trả Hàng hóa & Hoàn tiền', 'COMMERCIAL', 'Quy trình khiếu nại sản phẩm lỗi, trả hàng về kho và lệnh hoàn tiền từ Finance.'),
('doc-11', 'SANCTION_POLICY', 'Chính sách Chế tài & Điểm Uy tín Vi phạm', 'GENERAL', 'Quy định trừ điểm uy tín, đình chỉ quyền đấu giá và khóa tài khoản vi phạm.'),
('doc-12', 'DISPUTE_POLICY', 'Quy trình Giải quyết Tranh chấp & Khiếu nại', 'DISPUTE', 'Cơ chế hòa giải công bằng thông qua bộ phận Support Staff và bằng chứng kiểm toán.');

-- 6. SEED PHIÊN BẢN v1.0 CHO 12 CHÍNH SÁCH
INSERT INTO policy_versions (id, policy_id, version_tag, status, content_md, approved_by, approval_notes) VALUES
('pv-01', 'doc-01', 'v1.0', 'APPROVED', '# ĐIỀU KHOẢN SỬ DỤNG CHUNG AKATSUKI\nChào mừng quý khách đến với sàn giao dịch thương mại điện tử và đấu giá Akatsuki. Khi đăng ký tài khoản, quý khách cam kết tuân thủ đầy đủ các điều khoản dưới đây...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-02', 'doc-02', 'v1.0', 'APPROVED', '# CHÍNH SÁCH BẢO MẬT VÀ DỮ LIỆU CÁ NHÂN\nAkatsuki tôn trọng và cam kết bảo vệ dữ liệu cá nhân của người dùng. Dữ liệu chỉ được thu thập phục vụ xác minh danh tính và xử lý đơn hàng...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-03', 'doc-03', 'v1.0', 'APPROVED', '# QUY CHẾ NGƯỜI MUA (BUYER RULES)\nTài khoản Buyer là tài khoản dành riêng cho cá nhân có nhu cầu mua sắm và tham gia đấu giá. Tài khoản Buyer không được phép đăng bán sản phẩm hoặc chuyển đổi sang Seller...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-04', 'doc-04', 'v1.0', 'APPROVED', '# QUY CHẾ NGƯỜI BÁN (SELLER RULES)\nNgười bán cam kết chỉ cung cấp thông tin trung thực về sản phẩm. Người bán bắt buộc hoàn tất xác minh KYC trước khi mở kho hàng và tuyệt đối không tham gia đấu giá...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-05', 'doc-05', 'v1.0', 'APPROVED', '# QUY CHẾ THAM GIA ĐẤU GIÁ (AUCTION RULES)\n1. Tiền cọc: 10% Starting Price.\n2. Bước giá: 5% Starting Price.\n3. Anti-sniping: gia hạn 3 phút nếu có bid trong 10 phút cuối.\n4. Bỏ cọc: Tịch thu 100% (70% Seller, 30% Sàn), trừ 20 điểm uy tín...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-06', 'doc-06', 'v1.0', 'APPROVED', '# CHÍNH SÁCH KÝ GỬI ONLINE & PREMIUM\nKý gửi Online: Người bán tự giữ hàng.\nKý gửi Premium: Hàng hóa bắt buộc bàn giao lưu kho vật lý tại kho Akatsuki có biên bản nghiệm thu...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-07', 'doc-07', 'v1.0', 'APPROVED', '# CHÍNH SÁCH THANH TOÁN VÀ TIỀN CỌC\nThanh toán trực tiếp qua cổng VNPay Sandbox, COD hoặc trừ số dư khả dụng ví cá nhân...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-08', 'doc-08', 'v1.0', 'APPROVED', '# CHÍNH SÁCH VẬN CHUYỂN GHN\nThời gian Người bán chuẩn bị hàng: 48h. Cam kết bàn giao đối tác vận chuyển GHN đúng thời hạn...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-09', 'doc-09', 'v1.0', 'APPROVED', '# CHÍNH SÁCH HỦY ĐƠN HÀNG\nBuyer có quyền yêu cầu hủy đơn hàng trước khi Người bán xác nhận hoặc gửi hàng. Khi có tranh chấp, bộ phận Support Staff sẽ vào cuộc...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-10', 'doc-10', 'v1.0', 'APPROVED', '# CHÍNH SÁCH ĐỔI TRẢ VÀ HOÀN TIỀN\nTrong vòng 48 giờ kể từ khi nhận hàng, nếu sản phẩm lỗi hoặc không đúng mô tả, Buyer có quyền lập yêu cầu đổi trả kèm hình ảnh bằng chứng...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-11', 'doc-11', 'v1.0', 'APPROVED', '# CHÍNH SÁCH CHẾ TÀI VÀ ĐIỂM UY TÍN\nMỗi tài khoản khởi đầu với 100 điểm uy tín. Hành vi bỏ cọc trừ 20 điểm. Điểm uy tín dưới 50 sẽ bị tạm đình chỉ giao dịch...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0'),
('pv-12', 'doc-12', 'v1.0', 'APPROVED', '# QUY TRÌNH GIẢI QUYẾT TRANH CHẤP\nMọi tranh chấp được hòa giải công khai dựa trên lịch sử sổ cái và bằng chứng kiểm toán bất biến trên hệ thống Akatsuki...', 'usr-admin-01', 'Bản phê duyệt chính thức v1.0');

-- 7. SEED CHẤP THUẬN BAN ĐẦU CHO CÁC TÀI KHOẢN MẪU
INSERT INTO user_policy_acceptances (id, user_id, policy_version_id, policy_code, version_tag, applicable_role, acceptance_context)
VALUES
('upa-buyer-01', 'usr-buyer-01', 'pv-01', 'TERMS_OF_SERVICE', 'v1.0', 'BUYER', 'SEED_ACCEPTANCE'),
('upa-buyer-02', 'usr-buyer-01', 'pv-03', 'BUYER_RULES', 'v1.0', 'BUYER', 'SEED_ACCEPTANCE'),
('upa-buyer-03', 'usr-buyer-01', 'pv-05', 'AUCTION_RULES', 'v1.0', 'BUYER', 'SEED_ACCEPTANCE'),
('upa-seller-01', 'usr-seller-01', 'pv-01', 'TERMS_OF_SERVICE', 'v1.0', 'SELLER', 'SEED_ACCEPTANCE'),
('upa-seller-02', 'usr-seller-01', 'pv-04', 'SELLER_RULES', 'v1.0', 'SELLER', 'SEED_ACCEPTANCE'),
('upa-seller-03', 'usr-seller-01', 'pv-06', 'CONSIGNMENT_POLICY', 'v1.0', 'SELLER', 'SEED_ACCEPTANCE');
