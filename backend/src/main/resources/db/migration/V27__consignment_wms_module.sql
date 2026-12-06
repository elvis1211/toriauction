-- =============================================================================
-- TORII Phase J — Consignment Warehouse Management System (WMS)
-- Flyway Migration: V26__consignment_wms_module.sql
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- Additive only: preserves all existing warehouse_receipts, warehouse_movements,
-- consignment_requests, products, auctions, orders, and historical data.
-- =============================================================================

-- 1. WAREHOUSES (Kho hàng vật lý cấu hình được)
CREATE TABLE IF NOT EXISTS warehouses (
    id VARCHAR(36) PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    synthetic_region_label VARCHAR(150),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'MAINTENANCE')),
    created_by VARCHAR(36),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0
);

-- 2. WAREHOUSE ZONES (Gian / Khu vực theo danh mục hoặc khu chức năng)
CREATE TABLE IF NOT EXISTS warehouse_zones (
    id VARCHAR(36) PRIMARY KEY,
    warehouse_id VARCHAR(36) NOT NULL,
    code VARCHAR(20) NOT NULL,
    name VARCHAR(120) NOT NULL,
    storage_type VARCHAR(30) NOT NULL CHECK (storage_type IN (
        'PROTECTED_COMPARTMENT', 'STANDARD_SHELF', 'LARGE_BAY', 'OVERSIZED_BAY',
        'SECURE_VAULT', 'INSPECTION_AREA', 'INBOUND_STAGING', 'QUARANTINE_AREA', 'OUTBOUND_STAGING'
    )),
    max_capacity INT NOT NULL DEFAULT 20 CHECK (max_capacity > 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wz_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    CONSTRAINT uq_wz_wh_code UNIQUE (warehouse_id, code)
);

CREATE INDEX IF NOT EXISTS idx_wz_warehouse ON warehouse_zones(warehouse_id, active);

-- 3. ZONE-TO-CATEGORY MAPPING (Ánh xạ Khu vực <-> Danh mục sản phẩm được phép)
CREATE TABLE IF NOT EXISTS warehouse_zone_categories (
    zone_id VARCHAR(36) NOT NULL,
    category_id VARCHAR(36) NOT NULL,
    PRIMARY KEY (zone_id, category_id),
    CONSTRAINT fk_wzc_zone FOREIGN KEY (zone_id) REFERENCES warehouse_zones(id) ON DELETE CASCADE,
    CONSTRAINT fk_wzc_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_wzc_category ON warehouse_zone_categories(category_id);

-- 4. WAREHOUSE STORAGE LOCATIONS (Kệ -> Tầng -> Ô lưu trữ; Mã chuẩn WH01-Z01-R01-S01-C01)
CREATE TABLE IF NOT EXISTS warehouse_storage_locations (
    id VARCHAR(36) PRIMARY KEY,
    warehouse_id VARCHAR(36) NOT NULL,
    zone_id VARCHAR(36) NOT NULL,
    location_code VARCHAR(60) NOT NULL UNIQUE,
    rack_code VARCHAR(16) NOT NULL,
    shelf_code VARCHAR(16) NOT NULL,
    cell_code VARCHAR(16) NOT NULL,
    location_type VARCHAR(30) NOT NULL CHECK (location_type IN (
        'PROTECTED_COMPARTMENT', 'STANDARD_SHELF', 'LARGE_BAY', 'OVERSIZED_BAY',
        'SECURE_VAULT', 'INSPECTION_AREA', 'INBOUND_STAGING', 'QUARANTINE_AREA', 'OUTBOUND_STAGING'
    )),
    capacity INT NOT NULL DEFAULT 1 CHECK (capacity > 0),
    current_occupancy INT NOT NULL DEFAULT 0 CHECK (current_occupancy >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'RESERVED', 'OCCUPIED', 'UNAVAILABLE')),
    last_verified_at TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_wsl_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    CONSTRAINT fk_wsl_zone FOREIGN KEY (zone_id) REFERENCES warehouse_zones(id) ON DELETE CASCADE,
    CONSTRAINT uq_wsl_zone_pos UNIQUE (zone_id, rack_code, shelf_code, cell_code),
    CONSTRAINT chk_wsl_occupancy CHECK (current_occupancy <= capacity)
);

CREATE INDEX IF NOT EXISTS idx_wsl_zone_status ON warehouse_storage_locations(zone_id, status);
CREATE INDEX IF NOT EXISTS idx_wsl_wh_status ON warehouse_storage_locations(warehouse_id, status);

-- 5. WAREHOUSE INVENTORY ITEMS (Bản ghi lưu ký vật lý trung tâm gắn với ConsignmentRequest)
CREATE TABLE IF NOT EXISTS warehouse_inventory_items (
    id VARCHAR(36) PRIMARY KEY,
    consignment_request_id VARCHAR(36) NOT NULL UNIQUE,
    product_id VARCHAR(36) NOT NULL,
    seller_id VARCHAR(36) NOT NULL,
    category_id VARCHAR(36) NOT NULL,
    warehouse_id VARCHAR(36),
    zone_id VARCHAR(36),
    location_id VARCHAR(36),
    receipt_id VARCHAR(36),
    expected_quantity INT NOT NULL DEFAULT 1 CHECK (expected_quantity > 0),
    received_quantity INT NOT NULL DEFAULT 0 CHECK (received_quantity >= 0),
    physical_quantity INT NOT NULL DEFAULT 0 CHECK (physical_quantity >= 0),
    custody_status VARCHAR(30) NOT NULL DEFAULT 'AWAITING_INBOUND' CHECK (custody_status IN (
        'AWAITING_INBOUND', 'RECEIVED', 'STORED', 'IN_MOVEMENT', 'OUTBOUND_PREP', 'RELEASED', 'RETURNED'
    )),
    inspection_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_INSPECTION' CHECK (inspection_status IN (
        'PENDING_INSPECTION', 'INSPECTED', 'REINSPECTION_REQUIRED', 'DISCREPANCY_DETECTED', 'QUARANTINED'
    )),
    condition_grade VARCHAR(50),
    condition_notes TEXT,
    accessories_notes TEXT,
    serial_number VARCHAR(100),
    responsible_staff_id VARCHAR(36),
    received_at TIMESTAMP,
    stored_at TIMESTAMP,
    last_verified_at TIMESTAMP,
    released_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_wii_consignment FOREIGN KEY (consignment_request_id) REFERENCES consignment_requests(id) ON DELETE CASCADE,
    CONSTRAINT fk_wii_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_wii_seller FOREIGN KEY (seller_id) REFERENCES users(id),
    CONSTRAINT fk_wii_category FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT fk_wii_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
    CONSTRAINT fk_wii_zone FOREIGN KEY (zone_id) REFERENCES warehouse_zones(id),
    CONSTRAINT fk_wii_location FOREIGN KEY (location_id) REFERENCES warehouse_storage_locations(id),
    CONSTRAINT fk_wii_receipt FOREIGN KEY (receipt_id) REFERENCES warehouse_receipts(id),
    CONSTRAINT fk_wii_staff FOREIGN KEY (responsible_staff_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_wii_wh_custody ON warehouse_inventory_items(warehouse_id, custody_status);
CREATE INDEX IF NOT EXISTS idx_wii_location ON warehouse_inventory_items(location_id);
CREATE INDEX IF NOT EXISTS idx_wii_seller ON warehouse_inventory_items(seller_id);
CREATE INDEX IF NOT EXISTS idx_wii_product ON warehouse_inventory_items(product_id);
CREATE INDEX IF NOT EXISTS idx_wii_category_insp ON warehouse_inventory_items(category_id, inspection_status);

-- 6. WAREHOUSE INSPECTIONS (Lịch sử kiểm tra tình trạng vật lý - bất biến, không ghi đè)
CREATE TABLE IF NOT EXISTS warehouse_inspections (
    id VARCHAR(36) PRIMARY KEY,
    inventory_item_id VARCHAR(36) NOT NULL,
    inspection_type VARCHAR(30) NOT NULL CHECK (inspection_type IN (
        'INTAKE', 'PERIODIC', 'REINSPECTION', 'PRE_OUTBOUND', 'RETURN_CHECK'
    )),
    inspector_id VARCHAR(36) NOT NULL,
    condition_grade VARCHAR(50) NOT NULL,
    packaging_condition VARCHAR(100),
    accessories_verified BOOLEAN NOT NULL DEFAULT TRUE,
    observations TEXT,
    discrepancy_summary TEXT,
    outcome VARCHAR(30) NOT NULL CHECK (outcome IN (
        'PASSED', 'REINSPECTION_REQUIRED', 'DISCREPANCY_DETECTED', 'QUARANTINED'
    )),
    inspected_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wi_item FOREIGN KEY (inventory_item_id) REFERENCES warehouse_inventory_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_wi_inspector FOREIGN KEY (inspector_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_wi_item_time ON warehouse_inspections(inventory_item_id, inspected_at DESC);

-- 7. WAREHOUSE EVIDENCE (Ảnh chứng cứ kiểm định nội bộ - tách biệt hoàn toàn ảnh marketing sản phẩm)
CREATE TABLE IF NOT EXISTS warehouse_evidence (
    id VARCHAR(36) PRIMARY KEY,
    inventory_item_id VARCHAR(36) NOT NULL,
    inspection_id VARCHAR(36),
    evidence_type VARCHAR(30) NOT NULL CHECK (evidence_type IN (
        'INBOUND_PACKAGING', 'FRONT_VIEW', 'REAR_VIEW', 'SIDE_VIEW', 'SERIAL_MODEL',
        'ACCESSORIES', 'VISIBLE_DAMAGE', 'INSPECTION_DETAIL', 'OUTBOUND_PACKAGING', 'RETURN_CONDITION'
    )),
    file_url TEXT NOT NULL,
    mime_type VARCHAR(50),
    file_size_bytes BIGINT,
    caption TEXT,
    seller_visible BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_by VARCHAR(36) NOT NULL,
    uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_we_item FOREIGN KEY (inventory_item_id) REFERENCES warehouse_inventory_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_we_insp FOREIGN KEY (inspection_id) REFERENCES warehouse_inspections(id) ON DELETE SET NULL,
    CONSTRAINT fk_we_uploader FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_we_item_time ON warehouse_evidence(inventory_item_id, uploaded_at DESC);

-- 8. WAREHOUSE INVENTORY MOVEMENTS (Lịch sử điều chuyển nội bộ, xếp kho, cách ly, xuất kho)
CREATE TABLE IF NOT EXISTS warehouse_inventory_movements (
    id VARCHAR(36) PRIMARY KEY,
    inventory_item_id VARCHAR(36) NOT NULL,
    from_location_id VARCHAR(36),
    to_location_id VARCHAR(36),
    movement_type VARCHAR(30) NOT NULL CHECK (movement_type IN (
        'INBOUND_PUTAWAY', 'INTERNAL_RELOCATION', 'QUARANTINE_MOVE',
        'OUTBOUND_PREP', 'OUTBOUND_RELEASE', 'RETURN_TO_SELLER', 'BUYER_RETURN_INTAKE'
    )),
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    reason TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('PENDING', 'COMPLETED', 'CANCELLED')),
    performed_by VARCHAR(36) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wim_item FOREIGN KEY (inventory_item_id) REFERENCES warehouse_inventory_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_wim_from FOREIGN KEY (from_location_id) REFERENCES warehouse_storage_locations(id),
    CONSTRAINT fk_wim_to FOREIGN KEY (to_location_id) REFERENCES warehouse_storage_locations(id),
    CONSTRAINT fk_wim_actor FOREIGN KEY (performed_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_wim_item_time ON warehouse_inventory_movements(inventory_item_id, created_at DESC);

-- 9. WAREHOUSE RECONCILIATIONS (Kiểm kê kho & xử lý sai lệch có kiểm toán)
CREATE TABLE IF NOT EXISTS warehouse_reconciliations (
    id VARCHAR(36) PRIMARY KEY,
    inventory_item_id VARCHAR(36) NOT NULL,
    location_id VARCHAR(36),
    expected_quantity INT NOT NULL,
    counted_quantity INT NOT NULL CHECK (counted_quantity >= 0),
    location_matched BOOLEAN NOT NULL DEFAULT TRUE,
    condition_changed BOOLEAN NOT NULL DEFAULT FALSE,
    discrepancy_type VARCHAR(30) NOT NULL DEFAULT 'NONE' CHECK (discrepancy_type IN (
        'NONE', 'QUANTITY_MISMATCH', 'WRONG_LOCATION', 'CONDITION_CHANGE', 'MISSING_ACCESSORIES', 'INVESTIGATION_REQUIRED'
    )),
    status VARCHAR(30) NOT NULL DEFAULT 'VERIFIED' CHECK (status IN (
        'VERIFIED', 'DISCREPANCY_OPEN', 'REINSPECTION_REQUESTED', 'INVESTIGATION_FLAGGED', 'RESOLVED'
    )),
    notes TEXT,
    resolution_notes TEXT,
    verified_by VARCHAR(36) NOT NULL,
    resolved_by VARCHAR(36),
    verified_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    CONSTRAINT fk_wrec_item FOREIGN KEY (inventory_item_id) REFERENCES warehouse_inventory_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_wrec_loc FOREIGN KEY (location_id) REFERENCES warehouse_storage_locations(id),
    CONSTRAINT fk_wrec_ver FOREIGN KEY (verified_by) REFERENCES users(id),
    CONSTRAINT fk_wrec_res FOREIGN KEY (resolved_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_wrec_item_time ON warehouse_reconciliations(inventory_item_id, verified_at DESC);

-- 10. WAREHOUSE OUTBOUND RECORDS (Chuẩn bị xuất kho, kiểm tra lại, bàn giao & giải phóng lưu ký)
CREATE TABLE IF NOT EXISTS warehouse_outbound_records (
    id VARCHAR(36) PRIMARY KEY,
    inventory_item_id VARCHAR(36) NOT NULL,
    outbound_type VARCHAR(30) NOT NULL CHECK (outbound_type IN ('ORDER_FULFILLMENT', 'RETURN_TO_SELLER')),
    order_id VARCHAR(36),
    shipment_id VARCHAR(36),
    status VARCHAR(30) NOT NULL DEFAULT 'PICKING' CHECK (status IN ('PICKING', 'PACKED', 'HANDED_OVER', 'RELEASED', 'CANCELLED')),
    picked_by VARCHAR(36),
    packed_by VARCHAR(36),
    released_by VARCHAR(36),
    condition_recheck_passed BOOLEAN NOT NULL DEFAULT FALSE,
    packing_evidence_url TEXT,
    handover_reference VARCHAR(100),
    notes TEXT,
    picked_at TIMESTAMP,
    packed_at TIMESTAMP,
    released_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wor_item FOREIGN KEY (inventory_item_id) REFERENCES warehouse_inventory_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_wor_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT fk_wor_shipment FOREIGN KEY (shipment_id) REFERENCES shipments(id)
);

CREATE INDEX IF NOT EXISTS idx_wor_item ON warehouse_outbound_records(inventory_item_id, status);
CREATE INDEX IF NOT EXISTS idx_wor_order ON warehouse_outbound_records(order_id);

-- 11. WAREHOUSE AUDIT EVENTS (Nhật ký kiểm toán riêng cho toàn bộ biến động kho)
CREATE TABLE IF NOT EXISTS warehouse_audit_events (
    id VARCHAR(36) PRIMARY KEY,
    warehouse_id VARCHAR(36),
    inventory_item_id VARCHAR(36),
    actor_id VARCHAR(36) NOT NULL,
    actor_role VARCHAR(30) NOT NULL,
    event_type VARCHAR(60) NOT NULL,
    summary TEXT NOT NULL,
    details TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wae_wh FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL,
    CONSTRAINT fk_wae_item FOREIGN KEY (inventory_item_id) REFERENCES warehouse_inventory_items(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_wae_wh_time ON warehouse_audit_events(warehouse_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wae_item_time ON warehouse_audit_events(inventory_item_id, created_at DESC);

-- 12. SUPPLEMENTAL WMS ACTION PERMISSIONS (Tích hợp chuẩn RBAC Akatsuki v0.6+)
INSERT INTO permissions (id, permission_code, group_code, description) VALUES
('perm-wms-01', 'WAREHOUSE_INSPECT', 'OPERATIONS', 'Kiểm tra tình trạng vật lý và lập hồ sơ kiểm định hiện vật tại kho'),
('perm-wms-02', 'WAREHOUSE_ALLOCATE', 'OPERATIONS', 'Phân bổ vị trí lưu trữ (Kệ/Tầng/Ô) phù hợp danh mục và sức chứa'),
('perm-wms-03', 'WAREHOUSE_MOVE', 'OPERATIONS', 'Điều chuyển hiện vật giữa các ô lưu trữ nội bộ trong cùng kho'),
('perm-wms-04', 'WAREHOUSE_RECONCILE', 'OPERATIONS', 'Kiểm kê định kỳ, ghi nhận và xử lý sai lệch tồn kho có kiểm toán'),
('perm-wms-05', 'WAREHOUSE_OUTBOUND', 'OPERATIONS', 'Soạn hàng, kiểm tra trước xuất, đóng gói và giải phóng lưu ký hợp lệ');

-- 13. SEED CONFIGURABLE WAREHOUSE MATRIX (Bố cục cấu hình mẫu cho 15 danh mục + khu chức năng)
-- Lưu ý: Không bịa đặt địa chỉ vật lý thực tế; nhãn khu vực chỉ phục vụ cấu hình trình diễn/QA.
INSERT INTO warehouses (id, code, name, description, synthetic_region_label, status, created_by) VALUES
('wh-01', 'WH01', 'Kho Lưu Ký Bảo An Trung Tâm', 'Kho chính quản lý lưu ký hiện vật đấu giá Premium phân khu theo 15 danh mục sản phẩm.', 'Cụm kho trình diễn Trung Tâm (cấu hình mẫu)', 'ACTIVE', 'usr-admin-01'),
('wh-02', 'WH02', 'Kho Chuyên Dụng & Hiện Vật Cỡ Lớn', 'Kho mở rộng dành cho nhạc cụ lớn, tranh khổ lớn và khoang trưng bày xe sưu tập.', 'Cụm kho trình diễn Mở Rộng (cấu hình mẫu)', 'ACTIVE', 'usr-admin-01');

-- 15 Khu vực theo danh mục tại WH01 + 4 Khu chức năng vận hành + 2 Khu cỡ lớn tại WH02
INSERT INTO warehouse_zones (id, warehouse_id, code, name, storage_type, max_capacity, active, description) VALUES
('zone-wh01-z01', 'wh-01', 'Z01', 'Khu Đồng hồ Bảo An', 'SECURE_VAULT', 16, TRUE, 'Tủ két kiểm soát truy cập dành riêng cho đồng hồ cơ và phiên bản sưu tầm.'),
('zone-wh01-z02', 'wh-01', 'Z02', 'Khu Túi xách Hàng hiệu', 'PROTECTED_COMPARTMENT', 16, TRUE, 'Ngăn bảo quản giữ phom, kiểm soát độ ẩm cho túi xách da cao cấp.'),
('zone-wh01-z03', 'wh-01', 'Z03', 'Khu Trang sức & Đá quý', 'SECURE_VAULT', 16, TRUE, 'Két bảo an chuyên dụng cho trang sức vàng bạc, kim cương và đá quý.'),
('zone-wh01-z04', 'wh-01', 'Z04', 'Khu Sneakers Nguyên hộp', 'STANDARD_SHELF', 24, TRUE, 'Kệ tiêu chuẩn bảo quản giày thể thao sưu tầm nguyên hộp.'),
('zone-wh01-z05', 'wh-01', 'Z05', 'Khu Trading Card Sưu tầm', 'PROTECTED_COMPARTMENT', 32, TRUE, 'Ngăn riêng chống ẩm và chống tia UV cho thẻ bài sưu tầm phân hạng.'),
('zone-wh01-z06', 'wh-01', 'Z06', 'Khu Figure & Mô hình', 'STANDARD_SHELF', 20, TRUE, 'Kệ bảo quản mô hình anime, Nendoroid và tượng sưu tầm.'),
('zone-wh01-z07', 'wh-01', 'Z07', 'Khu LEGO Sưu tầm', 'LARGE_BAY', 12, TRUE, 'Khoang cỡ lớn dành cho các bộ LEGO hộp lớn và phiên bản UCS.'),
('zone-wh01-z08', 'wh-01', 'Z08', 'Khu Đồ cổ & Di vật', 'SECURE_VAULT', 12, TRUE, 'Khu bảo an chống rung chấn cho gốm sứ, đồ đồng và cổ vật.'),
('zone-wh01-z09', 'wh-01', 'Z09', 'Khu Tranh Nghệ thuật', 'LARGE_BAY', 12, TRUE, 'Giá đứng đệm bảo vệ cho tranh khung và tác phẩm mỹ thuật.'),
('zone-wh01-z10', 'wh-01', 'Z10', 'Khu Máy ảnh & Ống kính', 'PROTECTED_COMPARTMENT', 16, TRUE, 'Tủ chống ẩm quang học dành cho thân máy và ống kính chuyên nghiệp.'),
('zone-wh01-z11', 'wh-01', 'Z11', 'Khu Nhạc cụ', 'LARGE_BAY', 10, TRUE, 'Khoang bảo quản đàn guitar, violin, kèn và nhạc cụ ổn định độ ẩm.'),
('zone-wh01-z12', 'wh-01', 'Z12', 'Khu Điện thoại Sưu tầm', 'PROTECTED_COMPARTMENT', 24, TRUE, 'Ngăn niêm phong chống tĩnh điện cho điện thoại nguyên hộp và bản đặc biệt.'),
('zone-wh01-z13', 'wh-01', 'Z13', 'Khu Laptop & Thiết bị', 'PROTECTED_COMPARTMENT', 16, TRUE, 'Ngăn chống sốc chuyên dụng cho laptop cao cấp và máy trạm.'),
('zone-wh01-z14', 'wh-01', 'Z14', 'Khu Nước hoa Cao cấp', 'PROTECTED_COMPARTMENT', 20, TRUE, 'Ngăn kín tránh ánh sáng trực tiếp và dao động nhiệt cho nước hoa niche.'),
('zone-wh01-z15', 'wh-01', 'Z15', 'Khoang Xe Sưu tầm (Cỡ lớn)', 'OVERSIZED_BAY', 4, TRUE, 'Khoang lưu trữ cỡ lớn có rào bảo vệ, không dùng chung ô nhỏ với hàng phổ thông.'),
('zone-wh01-inb', 'wh-01', 'INB', 'Khu Tiếp nhận Tạm thời', 'INBOUND_STAGING', 12, TRUE, 'Khu vực tập kết kiện hàng ký gửi mới đến chờ kiểm đếm.'),
('zone-wh01-ins', 'wh-01', 'INS', 'Khu Kiểm định & Chụp chứng cứ', 'INSPECTION_AREA', 8, TRUE, 'Bàn kiểm tra ngoại quan, đối chiếu phụ kiện và chụp ảnh bằng chứng.'),
('zone-wh01-qrt', 'wh-01', 'QRT', 'Khu Cách ly & Sai lệch', 'QUARANTINE_AREA', 8, TRUE, 'Khu cách ly bắt buộc đối với hiện vật sai khác, hư hại hoặc chờ điều tra.'),
('zone-wh01-out', 'wh-01', 'OUT', 'Khu Chuẩn bị Xuất kho', 'OUTBOUND_STAGING', 12, TRUE, 'Khu soạn hàng, kiểm tra lại tình trạng và đóng gói bàn giao vận chuyển.'),
('zone-wh02-z15', 'wh-02', 'Z15', 'Khoang Trưng bày Xe Sưu tầm WH02', 'OVERSIZED_BAY', 6, TRUE, 'Khoang cỡ lớn chuyên biệt dành cho xe sưu tập và hiện vật quá khổ.'),
('zone-wh02-z11', 'wh-02', 'Z11', 'Khoang Đại dương cầm & Nhạc cụ lớn', 'OVERSIZED_BAY', 4, TRUE, 'Khoang bảo quản piano cơ và nhạc cụ kích thước lớn.'),
('zone-wh02-qrt', 'wh-02', 'QRT', 'Khu Cách ly WH02', 'QUARANTINE_AREA', 4, TRUE, 'Khu cách ly tạm giữ tại kho mở rộng WH02.');

-- Liên kết chính xác 15 danh mục sản phẩm vào từng Khu vực tương ứng
INSERT INTO warehouse_zone_categories (zone_id, category_id) VALUES
('zone-wh01-z01', 'cat-01'),
('zone-wh01-z02', 'cat-02'),
('zone-wh01-z03', 'cat-03'),
('zone-wh01-z04', 'cat-04'),
('zone-wh01-z05', 'cat-05'),
('zone-wh01-z06', 'cat-06'),
('zone-wh01-z07', 'cat-07'),
('zone-wh01-z08', 'cat-08'),
('zone-wh01-z09', 'cat-09'),
('zone-wh01-z10', 'cat-10'),
('zone-wh01-z11', 'cat-11'),
('zone-wh01-z12', 'cat-12'),
('zone-wh01-z13', 'cat-13'),
('zone-wh01-z14', 'cat-14'),
('zone-wh01-z15', 'cat-15'),
('zone-wh02-z15', 'cat-15'),
('zone-wh02-z11', 'cat-11');

-- Seed ô lưu trữ (Rack -> Shelf -> Cell) cho đủ 15 danh mục + khu chức năng
INSERT INTO warehouse_storage_locations (id, warehouse_id, zone_id, location_code, rack_code, shelf_code, cell_code, location_type, capacity, current_occupancy, status) VALUES
-- Z01 Đồng hồ (2 racks x 2 shelves x 2 cells = 8 cells)
('loc-wh01-z01-01', 'wh-01', 'zone-wh01-z01', 'WH01-Z01-R01-S01-C01', 'R01', 'S01', 'C01', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z01-02', 'wh-01', 'zone-wh01-z01', 'WH01-Z01-R01-S01-C02', 'R01', 'S01', 'C02', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z01-03', 'wh-01', 'zone-wh01-z01', 'WH01-Z01-R01-S02-C01', 'R01', 'S02', 'C01', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z01-04', 'wh-01', 'zone-wh01-z01', 'WH01-Z01-R01-S02-C02', 'R01', 'S02', 'C02', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z01-05', 'wh-01', 'zone-wh01-z01', 'WH01-Z01-R02-S01-C01', 'R02', 'S01', 'C01', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z01-06', 'wh-01', 'zone-wh01-z01', 'WH01-Z01-R02-S01-C02', 'R02', 'S01', 'C02', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
-- Z02 Túi xách hàng hiệu
('loc-wh01-z02-01', 'wh-01', 'zone-wh01-z02', 'WH01-Z02-R01-S01-C01', 'R01', 'S01', 'C01', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
('loc-wh01-z02-02', 'wh-01', 'zone-wh01-z02', 'WH01-Z02-R01-S01-C02', 'R01', 'S01', 'C02', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
('loc-wh01-z02-03', 'wh-01', 'zone-wh01-z02', 'WH01-Z02-R01-S02-C01', 'R01', 'S02', 'C01', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
('loc-wh01-z02-04', 'wh-01', 'zone-wh01-z02', 'WH01-Z02-R01-S02-C02', 'R01', 'S02', 'C02', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
-- Z03 Trang sức & đá quý
('loc-wh01-z03-01', 'wh-01', 'zone-wh01-z03', 'WH01-Z03-R01-S01-C01', 'R01', 'S01', 'C01', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z03-02', 'wh-01', 'zone-wh01-z03', 'WH01-Z03-R01-S01-C02', 'R01', 'S01', 'C02', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z03-03', 'wh-01', 'zone-wh01-z03', 'WH01-Z03-R01-S02-C01', 'R01', 'S02', 'C01', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z03-04', 'wh-01', 'zone-wh01-z03', 'WH01-Z03-R01-S02-C02', 'R01', 'S02', 'C02', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
-- Z04 Sneakers
('loc-wh01-z04-01', 'wh-01', 'zone-wh01-z04', 'WH01-Z04-R01-S01-C01', 'R01', 'S01', 'C01', 'STANDARD_SHELF', 2, 0, 'AVAILABLE'),
('loc-wh01-z04-02', 'wh-01', 'zone-wh01-z04', 'WH01-Z04-R01-S01-C02', 'R01', 'S01', 'C02', 'STANDARD_SHELF', 2, 0, 'AVAILABLE'),
('loc-wh01-z04-03', 'wh-01', 'zone-wh01-z04', 'WH01-Z04-R01-S02-C01', 'R01', 'S02', 'C01', 'STANDARD_SHELF', 2, 0, 'AVAILABLE'),
('loc-wh01-z04-04', 'wh-01', 'zone-wh01-z04', 'WH01-Z04-R01-S02-C02', 'R01', 'S02', 'C02', 'STANDARD_SHELF', 2, 0, 'AVAILABLE'),
-- Z05 Trading Card
('loc-wh01-z05-01', 'wh-01', 'zone-wh01-z05', 'WH01-Z05-R01-S01-C01', 'R01', 'S01', 'C01', 'PROTECTED_COMPARTMENT', 4, 0, 'AVAILABLE'),
('loc-wh01-z05-02', 'wh-01', 'zone-wh01-z05', 'WH01-Z05-R01-S01-C02', 'R01', 'S01', 'C02', 'PROTECTED_COMPARTMENT', 4, 0, 'AVAILABLE'),
('loc-wh01-z05-03', 'wh-01', 'zone-wh01-z05', 'WH01-Z05-R01-S02-C01', 'R01', 'S02', 'C01', 'PROTECTED_COMPARTMENT', 4, 0, 'AVAILABLE'),
('loc-wh01-z05-04', 'wh-01', 'zone-wh01-z05', 'WH01-Z05-R01-S02-C02', 'R01', 'S02', 'C02', 'PROTECTED_COMPARTMENT', 4, 0, 'AVAILABLE'),
-- Z06 Figure & mô hình
('loc-wh01-z06-01', 'wh-01', 'zone-wh01-z06', 'WH01-Z06-R01-S01-C01', 'R01', 'S01', 'C01', 'STANDARD_SHELF', 2, 0, 'AVAILABLE'),
('loc-wh01-z06-02', 'wh-01', 'zone-wh01-z06', 'WH01-Z06-R01-S01-C02', 'R01', 'S01', 'C02', 'STANDARD_SHELF', 2, 0, 'AVAILABLE'),
('loc-wh01-z06-03', 'wh-01', 'zone-wh01-z06', 'WH01-Z06-R01-S02-C01', 'R01', 'S02', 'C01', 'STANDARD_SHELF', 2, 0, 'AVAILABLE'),
('loc-wh01-z06-04', 'wh-01', 'zone-wh01-z06', 'WH01-Z06-R01-S02-C02', 'R01', 'S02', 'C02', 'STANDARD_SHELF', 2, 0, 'AVAILABLE'),
-- Z07 LEGO sưu tầm
('loc-wh01-z07-01', 'wh-01', 'zone-wh01-z07', 'WH01-Z07-R01-S01-C01', 'R01', 'S01', 'C01', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z07-02', 'wh-01', 'zone-wh01-z07', 'WH01-Z07-R01-S01-C02', 'R01', 'S01', 'C02', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z07-03', 'wh-01', 'zone-wh01-z07', 'WH01-Z07-R01-S02-C01', 'R01', 'S02', 'C01', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z07-04', 'wh-01', 'zone-wh01-z07', 'WH01-Z07-R01-S02-C02', 'R01', 'S02', 'C02', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
-- Z08 Đồ cổ
('loc-wh01-z08-01', 'wh-01', 'zone-wh01-z08', 'WH01-Z08-R01-S01-C01', 'R01', 'S01', 'C01', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z08-02', 'wh-01', 'zone-wh01-z08', 'WH01-Z08-R01-S01-C02', 'R01', 'S01', 'C02', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z08-03', 'wh-01', 'zone-wh01-z08', 'WH01-Z08-R01-S02-C01', 'R01', 'S02', 'C01', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
('loc-wh01-z08-04', 'wh-01', 'zone-wh01-z08', 'WH01-Z08-R01-S02-C02', 'R01', 'S02', 'C02', 'SECURE_VAULT', 1, 0, 'AVAILABLE'),
-- Z09 Tranh nghệ thuật
('loc-wh01-z09-01', 'wh-01', 'zone-wh01-z09', 'WH01-Z09-R01-S01-C01', 'R01', 'S01', 'C01', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z09-02', 'wh-01', 'zone-wh01-z09', 'WH01-Z09-R01-S01-C02', 'R01', 'S01', 'C02', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z09-03', 'wh-01', 'zone-wh01-z09', 'WH01-Z09-R01-S02-C01', 'R01', 'S02', 'C01', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z09-04', 'wh-01', 'zone-wh01-z09', 'WH01-Z09-R01-S02-C02', 'R01', 'S02', 'C02', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
-- Z10 Máy ảnh & ống kính
('loc-wh01-z10-01', 'wh-01', 'zone-wh01-z10', 'WH01-Z10-R01-S01-C01', 'R01', 'S01', 'C01', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
('loc-wh01-z10-02', 'wh-01', 'zone-wh01-z10', 'WH01-Z10-R01-S01-C02', 'R01', 'S01', 'C02', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
('loc-wh01-z10-03', 'wh-01', 'zone-wh01-z10', 'WH01-Z10-R01-S02-C01', 'R01', 'S02', 'C01', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
('loc-wh01-z10-04', 'wh-01', 'zone-wh01-z10', 'WH01-Z10-R01-S02-C02', 'R01', 'S02', 'C02', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
-- Z11 Nhạc cụ
('loc-wh01-z11-01', 'wh-01', 'zone-wh01-z11', 'WH01-Z11-R01-S01-C01', 'R01', 'S01', 'C01', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z11-02', 'wh-01', 'zone-wh01-z11', 'WH01-Z11-R01-S01-C02', 'R01', 'S01', 'C02', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z11-03', 'wh-01', 'zone-wh01-z11', 'WH01-Z11-R01-S02-C01', 'R01', 'S02', 'C01', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z11-04', 'wh-01', 'zone-wh01-z11', 'WH01-Z11-R01-S02-C02', 'R01', 'S02', 'C02', 'LARGE_BAY', 1, 0, 'AVAILABLE'),
-- Z12 Điện thoại
('loc-wh01-z12-01', 'wh-01', 'zone-wh01-z12', 'WH01-Z12-R01-S01-C01', 'R01', 'S01', 'C01', 'PROTECTED_COMPARTMENT', 2, 0, 'AVAILABLE'),
('loc-wh01-z12-02', 'wh-01', 'zone-wh01-z12', 'WH01-Z12-R01-S01-C02', 'R01', 'S01', 'C02', 'PROTECTED_COMPARTMENT', 2, 0, 'AVAILABLE'),
('loc-wh01-z12-03', 'wh-01', 'zone-wh01-z12', 'WH01-Z12-R01-S02-C01', 'R01', 'S02', 'C01', 'PROTECTED_COMPARTMENT', 2, 0, 'AVAILABLE'),
('loc-wh01-z12-04', 'wh-01', 'zone-wh01-z12', 'WH01-Z12-R01-S02-C02', 'R01', 'S02', 'C02', 'PROTECTED_COMPARTMENT', 2, 0, 'AVAILABLE'),
-- Z13 Laptop
('loc-wh01-z13-01', 'wh-01', 'zone-wh01-z13', 'WH01-Z13-R01-S01-C01', 'R01', 'S01', 'C01', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
('loc-wh01-z13-02', 'wh-01', 'zone-wh01-z13', 'WH01-Z13-R01-S01-C02', 'R01', 'S01', 'C02', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
('loc-wh01-z13-03', 'wh-01', 'zone-wh01-z13', 'WH01-Z13-R01-S02-C01', 'R01', 'S02', 'C01', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
('loc-wh01-z13-04', 'wh-01', 'zone-wh01-z13', 'WH01-Z13-R01-S02-C02', 'R01', 'S02', 'C02', 'PROTECTED_COMPARTMENT', 1, 0, 'AVAILABLE'),
-- Z14 Nước hoa cao cấp
('loc-wh01-z14-01', 'wh-01', 'zone-wh01-z14', 'WH01-Z14-R01-S01-C01', 'R01', 'S01', 'C01', 'PROTECTED_COMPARTMENT', 2, 0, 'AVAILABLE'),
('loc-wh01-z14-02', 'wh-01', 'zone-wh01-z14', 'WH01-Z14-R01-S01-C02', 'R01', 'S01', 'C02', 'PROTECTED_COMPARTMENT', 2, 0, 'AVAILABLE'),
('loc-wh01-z14-03', 'wh-01', 'zone-wh01-z14', 'WH01-Z14-R01-S02-C01', 'R01', 'S02', 'C01', 'PROTECTED_COMPARTMENT', 2, 0, 'AVAILABLE'),
('loc-wh01-z14-04', 'wh-01', 'zone-wh01-z14', 'WH01-Z14-R01-S02-C02', 'R01', 'S02', 'C02', 'PROTECTED_COMPARTMENT', 2, 0, 'AVAILABLE'),
-- Z15 Xe sưu tập (Oversized bays only, capacity = 1)
('loc-wh01-z15-01', 'wh-01', 'zone-wh01-z15', 'WH01-Z15-B01-S01-C01', 'B01', 'S01', 'C01', 'OVERSIZED_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z15-02', 'wh-01', 'zone-wh01-z15', 'WH01-Z15-B01-S01-C02', 'B01', 'S01', 'C02', 'OVERSIZED_BAY', 1, 0, 'AVAILABLE'),
('loc-wh01-z15-03', 'wh-01', 'zone-wh01-z15', 'WH01-Z15-B02-S01-C01', 'B02', 'S01', 'C01', 'OVERSIZED_BAY', 1, 0, 'AVAILABLE'),
-- Operational Staging Zones in WH01 (INB, INS, QRT, OUT)
('loc-wh01-inb-01', 'wh-01', 'zone-wh01-inb', 'WH01-INB-R01-S01-C01', 'R01', 'S01', 'C01', 'INBOUND_STAGING', 4, 0, 'AVAILABLE'),
('loc-wh01-inb-02', 'wh-01', 'zone-wh01-inb', 'WH01-INB-R01-S01-C02', 'R01', 'S01', 'C02', 'INBOUND_STAGING', 4, 0, 'AVAILABLE'),
('loc-wh01-ins-01', 'wh-01', 'zone-wh01-ins', 'WH01-INS-R01-S01-C01', 'R01', 'S01', 'C01', 'INSPECTION_AREA', 2, 0, 'AVAILABLE'),
('loc-wh01-ins-02', 'wh-01', 'zone-wh01-ins', 'WH01-INS-R01-S01-C02', 'R01', 'S01', 'C02', 'INSPECTION_AREA', 2, 0, 'AVAILABLE'),
('loc-wh01-qrt-01', 'wh-01', 'zone-wh01-qrt', 'WH01-QRT-R01-S01-C01', 'R01', 'S01', 'C01', 'QUARANTINE_AREA', 2, 0, 'AVAILABLE'),
('loc-wh01-qrt-02', 'wh-01', 'zone-wh01-qrt', 'WH01-QRT-R01-S01-C02', 'R01', 'S01', 'C02', 'QUARANTINE_AREA', 2, 0, 'AVAILABLE'),
('loc-wh01-out-01', 'wh-01', 'zone-wh01-out', 'WH01-OUT-R01-S01-C01', 'R01', 'S01', 'C01', 'OUTBOUND_STAGING', 4, 0, 'AVAILABLE'),
('loc-wh01-out-02', 'wh-01', 'zone-wh01-out', 'WH01-OUT-R01-S01-C02', 'R01', 'S01', 'C02', 'OUTBOUND_STAGING', 4, 0, 'AVAILABLE'),
-- WH02 Oversized Bays & Quarantine
('loc-wh02-z15-01', 'wh-02', 'zone-wh02-z15', 'WH02-Z15-B01-S01-C01', 'B01', 'S01', 'C01', 'OVERSIZED_BAY', 1, 0, 'AVAILABLE'),
('loc-wh02-z15-02', 'wh-02', 'zone-wh02-z15', 'WH02-Z15-B01-S01-C02', 'B01', 'S01', 'C02', 'OVERSIZED_BAY', 1, 0, 'AVAILABLE'),
('loc-wh02-z11-01', 'wh-02', 'zone-wh02-z11', 'WH02-Z11-B01-S01-C01', 'B01', 'S01', 'C01', 'OVERSIZED_BAY', 1, 0, 'AVAILABLE'),
('loc-wh02-z11-02', 'wh-02', 'zone-wh02-z11', 'WH02-Z11-B01-S01-C02', 'B01', 'S01', 'C02', 'OVERSIZED_BAY', 1, 0, 'AVAILABLE'),
('loc-wh02-qrt-01', 'wh-02', 'zone-wh02-qrt', 'WH02-QRT-R01-S01-C01', 'R01', 'S01', 'C01', 'QUARANTINE_AREA', 2, 0, 'AVAILABLE');
