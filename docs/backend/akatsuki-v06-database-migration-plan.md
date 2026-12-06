# AKATSUKI v0.6 — KẾ HOẠCH & BÁO CÁO MIGRATION CƠ SỞ DỮ LIỆU (DATABASE MIGRATION PLAN)

**Dự án**: Nexus-Personal-Lab (Chuyển đổi sang Akatsuki Business Specification v0.6)  
**Phiên bản migration**: Flyway `V4__akatsuki_v06_schema.sql`  
**Ngày ban hành**: 11/11/2026  
**Môi trường tương thích**: PostgreSQL 17 (Production/Target) và H2 2.3+ in-memory (`MODE=PostgreSQL`) (Test)  
**Nguyên tắc bảo toàn**:
- **Tuyệt đối không sửa đổi** các migration đã áp dụng trước đó: `V1__init_schema.sql`, `V2__seed_initial_data.sql`, `V3__auth_sessions_and_otp_hardening.sql`.
- Mọi cấu trúc mở rộng cho Akatsuki v0.6 được đóng gói độc lập trong file di chuyển mới `V4__akatsuki_v06_schema.sql`.

---

## 1. TỔNG QUAN CÁC THAY ĐỔI SCHEMA TRONG V4

Migration V4 giải quyết toàn bộ các yêu cầu cấu trúc dữ liệu mới của Akatsuki v0.6:

```
┌────────────────────────────────────────────────────────────────────────┐
│             DANH MỤC CÁC BẢNG DỮ LIỆU ĐƯỢC BỔ SUNG TRONG V4            │
├──────────────────────────┬─────────────────────────────────────────────┤
│ Nhóm phân hệ             │ Tên bảng dữ liệu và vai trò nghiệp vụ       │
├──────────────────────────┼─────────────────────────────────────────────┤
│ 1. Danh mục chuẩn        │ categories (Cập nhật chuẩn hóa 15 danh mục) │
├──────────────────────────┼─────────────────────────────────────────────┤
│ 2. Nhóm quyền Staff      │ staff_permission_groups (5 nhóm chuyên môn) │
│                          │ staff_group_memberships (Phân quyền Staff)  │
│                          │ permissions (Catalog 24 Action Permissions) │
├──────────────────────────┼─────────────────────────────────────────────┤
│ 3. Hàng đợi chung        │ staff_tasks (Shared Queue & Task Lease)     │
│                          │ task_assignment_history (Lịch sử nhận/trả)  │
├──────────────────────────┼─────────────────────────────────────────────┤
│ 4. Phiên bản sản phẩm    │ product_revisions (Tách Active vs Revision) │
├──────────────────────────┼─────────────────────────────────────────────┤
│ 5. Ký gửi & Định giá     │ consignment_requests (Online / Premium)     │
│                          │ appraisal_proposals (Đề xuất giá có version)│
├──────────────────────────┼─────────────────────────────────────────────┤
│ 6. Kho vật lý Akatsuki   │ warehouse_receipts (Biên bản tiếp nhận hàng)│
│                          │ warehouse_movements (Lịch sử xuất/nhập kho) │
├──────────────────────────┼─────────────────────────────────────────────┤
│ 7. Tài chính & Giải ngân │ service_fee_payments (Thu phí ký gửi trước) │
│                          │ payout_records (Giữ tiền 7 ngày Escrow)     │
│                          │ reconciliation_records (Đối soát COD/VNPAY) │
└──────────────────────────┴─────────────────────────────────────────────┘
```

---

## 2. CHI TIẾT THIẾT KẾ SCHEMA CÁC BẢNG CỐT LÕI

### 2.1. Cập nhật 15 Danh Mục Hệ Thống Chuẩn (`categories`)
Sử dụng câu lệnh `MERGE INTO categories (id, name, description, active) KEY(id) VALUES (...)` để bảo đảm tính tương thích idempotency cao nhất trên cả H2 và PostgreSQL.
- `cat-01`: Đồng hồ
- `cat-02`: Túi xách hàng hiệu
- `cat-03`: Trang sức & đá quý
- `cat-04`: Sneakers
- `cat-05`: Trading Card
- `cat-06`: Figure & mô hình
- `cat-07`: LEGO sưu tầm
- `cat-08`: Đồ cổ
- `cat-09`: Tranh nghệ thuật
- `cat-10`: Máy ảnh & ống kính
- `cat-11`: Nhạc cụ
- `cat-12`: Điện thoại
- `cat-13`: Laptop
- `cat-14`: Nước hoa cao cấp
- `cat-15`: Xe sưu tầm

### 2.2. Phân Quyền Staff 5 Nhóm Chuyên Môn (`staff_permission_groups`, `staff_group_memberships`, `permissions`)
- Tạo bảng `staff_permission_groups` lưu 5 nhóm chuyên môn: `SUPPORT`, `REVIEW`, `AUCTION`, `OPERATIONS`, `FINANCE`.
- Tạo bảng `staff_group_memberships` để quản lý mối quan hệ đa nhóm giữa nhân viên và nhóm chuyên môn (Một Staff có thể thuộc nhiều nhóm).
- Tạo bảng `permissions` chứa 24 quyền hành động nghiệp vụ chi tiết (`SELLER_REVIEW_APPROVE`, `CONSIGNMENT_APPRAISE`, `AUCTION_CANCEL`, `WAREHOUSE_RECEIVE`, `PAYOUT_APPROVE`, v.v.).

### 2.3. Hàng Đợi Công Việc Chung (`staff_tasks` & `task_assignment_history`)
- Quản lý trạng thái: `PENDING`, `IN_PROGRESS`, `COMPLETED`, `RELEASED`, `EXPIRED`, `REASSIGNED`.
- Cơ chế chống nhận trùng (Double-Claim Prevention):
  - Khóa lạc quan (Optimistic Locking) thông qua cột `version BIGINT NOT NULL DEFAULT 0`.
  - Cột `lease_expires_at TIMESTAMP` và `lease_duration_minutes INT NOT NULL DEFAULT 120` (Thời hạn xử lý 2 giờ).
  - Khóa điều kiện khi nhận việc: Chỉ cập nhật khi `status = 'PENDING'` và `version = :currentVersion`.
- Bảng `task_assignment_history` lưu toàn bộ lịch sử: Tạo task, nhận task, trả lại task, hết hạn lease, chuyển giao điều phối, hoàn tất.

### 2.4. Phiên Bản Sản Phẩm Chỉnh Sửa (`product_revisions`)
- Tách biệt hoàn toàn bản đang niêm yết có hiệu lực (`products`) và các đề xuất chỉnh sửa quan trọng đang chờ duyệt (`product_revisions`).
- Tránh việc Seller sửa giá, mô tả, ảnh làm ảnh hưởng đến các đơn hàng hoặc phiên đấu giá đang diễn ra.

### 2.5. Ký Gửi & Thẩm Định Đề Xuất Giá (`consignment_requests` & `appraisal_proposals`)
- Bảng `consignment_requests` phân biệt rõ 2 loại dịch vụ: `ONLINE` (Seller giữ hàng) và `PREMIUM` (Akatsuki nhận hàng vào kho).
- Bảng `appraisal_proposals` quản lý lịch sử đề xuất giá có version (`version_number`): Giá thẩm định thị trường (`market_valuation`), Giá khởi điểm (`starting_price`), Giá bảo lưu (`reserve_price` bắt buộc), Giá mua ngay (`buy_now_price` tùy chọn), và Phí dịch vụ (`service_fee`).

### 2.6. Kho Vật Lý Akatsuki (`warehouse_receipts` & `warehouse_movements`)
- Phân biệt kho logic của Seller với kho vật lý Akatsuki do Operations quản lý.
- Bảng `warehouse_receipts` ghi nhận biên bản nhận hàng thực tế: Tình trạng ngoại quan (`condition_grade`), ghi chú phụ kiện, đường dẫn ảnh/video kiểm tra thực tế.
- Bảng `warehouse_movements` lưu vết toàn bộ dòng dịch chuyển vật phẩm: `INBOUND_PREMIUM`, `OUTBOUND_BUYER`, `OUTBOUND_RETURN_SELLER`, `INBOUND_RETURN_BUYER`.

### 2.7. Tài Chính & Giải Ngân 7 Ngày (`service_fee_payments`, `payout_records`, `reconciliation_records`)
- Bảng `service_fee_payments`: Ghi nhận thanh toán phí dịch vụ ký gửi Online/Premium trước khi phiên được xếp lịch.
- Bảng `payout_records`: Thực thi quy tắc **HOLD 7 ngày sau DELIVERED**. Có cột `requires_dual_approval` để chuẩn bị cho phê duyệt kép (giao dịch $\ge 50$ triệu), cột `dispute_reason` và trạng thái `DISPUTE_LOCKED` để lập tức đóng băng giải ngân khi phát sinh khiếu nại.
- Bảng `reconciliation_records`: Đối soát tiền thu hộ COD và đối soát cổng thanh toán trực tuyến.

---

## 3. CHIẾN LƯỢC TRIỂN KHAI & TÍNH KHẢ DỤNG

1. **Kiểm thử tự động trên H2**: Đã kiểm chứng tính tương thích câu lệnh SQL với chế độ `MODE=PostgreSQL`.
2. **Khả năng khôi phục (Rollback Strategy)**:
   - Trong môi trường phát triển, Flyway hỗ trợ chạy sạch lại từ V1 đến V4.
   - Các bảng mới được thiết kế khóa ngoại có điều kiện (`ON DELETE CASCADE` hoặc `ON DELETE SET NULL`) hợp lý để tránh cô lập dữ liệu.
3. **Hiệu năng chỉ mục (Index Optimization)**:
   - Toàn bộ các cột thường xuyên truy vấn theo trạng thái, người phụ trách và thời gian đều được đánh chỉ mục đơn và chỉ mục kết hợp (`idx_st_group_status`, `idx_st_lease`, `idx_pr_hold_until`...).
