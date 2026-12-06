# TORII — Thiết kế Cơ sở Dữ liệu & Sơ đồ Thực thể Kho Lưu ký (Database & ERD)

## 1. Chiến lược Migration (Additive-Only)
- Toàn bộ lược đồ WMS được triển khai qua hai migration bổ sung (additive-only):
  - `backend/src/main/resources/db/migration/V27__consignment_wms_module.sql` (11 bảng WMS + 2 kho + 22 khu vực + 74 ô lưu trữ + 5 quyền `OPERATIONS`).
  - `backend/src/main/resources/db/migration/V28__wms_integrity_and_rbac_hardening.sql` (mở rộng `custody_status` thêm `RETURNED_TO_SELLER`, backfill phiếu xuất trả người bán hiện có, bổ sung chỉ mục kiểm kê & chuyển động).
- **Không chỉnh sửa bất kỳ migration đã áp dụng nào (`V1`–`V25` và `V27`; lưu ý không có tệp `V26` trong lịch sử repository).**
- Tương thích song song trên cả **PostgreSQL 17** và **H2 (`MODE=PostgreSQL`)**.
- Giữ nguyên bảng di sản `warehouse_receipts` và `warehouse_movements` (V4/V6) để bảo toàn 100% tương thích ngược với các luồng và kiểm thử hiện hữu; đồng thời liên kết trực tiếp qua `warehouse_inventory_items.receipt_id` và ghi nhận đồng bộ mốc xuất/nhập.

## 2. Sơ đồ ERD Tổng thể

```mermaid
erDiagram
    warehouses ||--o{ warehouse_zones : contains
    warehouses ||--o{ warehouse_storage_locations : hosts
    warehouse_zones ||--o{ warehouse_zone_categories : restricts
    categories ||--o{ warehouse_zone_categories : mapped_to
    warehouse_zones ||--o{ warehouse_storage_locations : organizes

    consignment_requests ||--o| warehouse_inventory_items : tracked_by
    products ||--o{ warehouse_inventory_items : physical_copy
    users ||--o{ warehouse_inventory_items : owned_by_seller
    warehouse_storage_locations ||--o{ warehouse_inventory_items : stores
    warehouse_receipts ||--o| warehouse_inventory_items : initiated_by

    warehouse_inventory_items ||--o{ warehouse_inspections : inspected_in
    warehouse_inventory_items ||--o{ warehouse_evidence : documented_by
    warehouse_inspections ||--o{ warehouse_evidence : attaches
    warehouse_inventory_items ||--o{ warehouse_inventory_movements : moved_via
    warehouse_inventory_items ||--o{ warehouse_reconciliations : verified_by
    warehouse_inventory_items ||--o{ warehouse_outbound_records : released_via
    warehouse_inventory_items ||--o{ warehouse_audit_events : audited_in
```

## 3. Chi tiết 11 Bảng Mới & Ràng buộc Toàn vẹn (Constraints & Indexes)

| # | Tên bảng | Khóa chính & Khóa ngoại | Ràng buộc Toàn vẹn (`CHECK` / `UNIQUE`) | Chỉ mục (Indexes) |
|---|---|---|---|---|
| 1 | `warehouses` | PK `id` | `UNIQUE(code)`, `status IN ('ACTIVE','INACTIVE','MAINTENANCE')`, `@Version` | PK + unique `code` |
| 2 | `warehouse_zones` | PK `id`, FK `warehouse_id -> warehouses` | `UNIQUE(warehouse_id, code)`, `max_capacity > 0`, `storage_type` enum check | `idx_wh_zones_wh` |
| 3 | `warehouse_zone_categories` | Composite PK `(zone_id, category_id)` | FK `zone_id -> warehouse_zones (ON DELETE CASCADE)`, FK `category_id -> categories` | `idx_wh_zone_cat_cat` |
| 4 | `warehouse_storage_locations` | PK `id`, FK `warehouse_id`, `zone_id` | `UNIQUE(location_code)`, `UNIQUE(zone_id, rack_code, shelf_code, cell_code)`, `CHECK(capacity > 0)`, `CHECK(current_occupancy >= 0 AND current_occupancy <= capacity)`, `@Version` | `idx_wh_loc_wh_status`, `idx_wh_loc_zone` |
| 5 | `warehouse_inventory_items` | PK `id`, FK `consignment_request_id`, `product_id`, `seller_id`, `category_id`, `warehouse_id`, `zone_id`, `location_id`, `receipt_id` | `UNIQUE(consignment_request_id)`, `CHECK(expected_quantity > 0)`, `CHECK(received_quantity >= 0)`, `CHECK(physical_quantity >= 0)`, `custody_status` & `inspection_status` checks, `@Version` | `idx_wh_inv_wh_status`, `idx_wh_inv_loc`, `idx_wh_inv_cat`, `idx_wh_inv_seller`, `idx_wh_inv_insp` |
| 6 | `warehouse_inspections` | PK `id`, FK `inventory_item_id`, `inspector_id` | `inspection_type` & `outcome` enum checks | `idx_wh_insp_item` |
| 7 | `warehouse_evidence` | PK `id`, FK `inventory_item_id`, `inspection_id`, `uploaded_by` | `evidence_type` enum check, `seller_visible BOOLEAN NOT NULL DEFAULT TRUE` | `idx_wh_ev_item` |
| 8 | `warehouse_inventory_movements` | PK `id`, FK `inventory_item_id`, `from_location_id`, `to_location_id`, `performed_by` | `CHECK(quantity > 0)`, `movement_type` enum check | `idx_wh_mov_item` |
| 9 | `warehouse_reconciliations` | PK `id`, FK `inventory_item_id`, `location_id`, `verified_by`, `resolved_by` | `CHECK(expected_quantity >= 0 AND counted_quantity >= 0)`, `discrepancy_type` & `status` checks | `idx_wh_rec_item`, `idx_wh_rec_status` |
| 10 | `warehouse_outbound_records` | PK `id`, FK `inventory_item_id`, `order_id`, `shipment_id` | `outbound_type` & `status` checks | `idx_wh_out_item`, `idx_wh_out_order` |
| 11 | `warehouse_audit_events` | PK `id`, FK `warehouse_id`, `inventory_item_id`, `actor_id` | Append-only audit trail | `idx_wh_audit_wh`, `idx_wh_audit_item`, `idx_wh_audit_created` |

## 4. Dữ liệu Khởi tạo Cấu hình Mặc định (`V27` + `V28`)
- **2 Kho hàng:** `wh-01` (`WH01` — Kho Lưu Ký Trung Tâm A) và `wh-02` (`WH02` — Kho Lưu Ký Hàng Lớn & Chuyên Dụng B).
- **22 Khu vực (khớp chính xác 15 danh mục chuẩn của `V4__akatsuki_v06_schema.sql`):**
  - `WH01`: 15 khu danh mục (`Z01` Đồng hồ `SECURE_VAULT`, `Z02` Túi xách hàng hiệu `PROTECTED_COMPARTMENT`, `Z03` Trang sức & đá quý `SECURE_VAULT`, `Z04` Sneakers `STANDARD_SHELF`, `Z05` Trading Card `PROTECTED_COMPARTMENT`, `Z06` Figure & mô hình `STANDARD_SHELF`, `Z07` LEGO sưu tầm `LARGE_BAY`, `Z08` Đồ cổ `PROTECTED_COMPARTMENT`, `Z09` Tranh nghệ thuật `LARGE_BAY`, `Z10` Máy ảnh & ống kính `PROTECTED_COMPARTMENT`, `Z11` Nhạc cụ `LARGE_BAY`, `Z12` Điện thoại `SECURE_VAULT`, `Z13` Laptop `PROTECTED_COMPARTMENT`, `Z14` Nước hoa cao cấp `PROTECTED_COMPARTMENT`, `Z15` Xe sưu tầm `OVERSIZED_BAY`) + 4 khu vận hành (`INB`, `INS`, `QRT`, `OUT`).
  - `WH02`: 2 khu hàng lớn/quá khổ (`Z11` Nhạc cụ `LARGE_BAY`, `Z15` Xe sưu tầm `OVERSIZED_BAY`) + 1 khu cách ly (`QRT`).
- **74 Ô lưu trữ cấu hình sẵn** trải đều trên 22 khu vực, sẵn sàng vận hành ngay sau khi migrate.
- **5 Quyền nghiệp vụ mới trong bảng `permissions` (nhóm `OPERATIONS`):**
  `WAREHOUSE_INSPECT`, `WAREHOUSE_ALLOCATE`, `WAREHOUSE_MOVE`, `WAREHOUSE_RECONCILE`, `WAREHOUSE_OUTBOUND` (bổ sung cùng `WAREHOUSE_RECEIVE` đã có).
