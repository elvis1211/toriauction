# THIẾT KẾ CƠ SỞ DỮ LIỆU POSTGRESQL 17 & CHIẾN LƯỢC DI TRÚ FLYWAY
## (NEXUS PRODUCTION DATABASE ARCHITECTURE & FLYWAY MIGRATION STRATEGY)

> **Tài liệu tham chiếu chuẩn:**
> - [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md)
> - File Migration thực tế: [V1__init_schema.sql](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/resources/db/migration/V1__init_schema.sql), [V2__seed_initial_data.sql](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/backend/src/main/resources/db/migration/V2__seed_initial_data.sql)
>
> **Hệ quản trị CSDL:** PostgreSQL 17 (Tương thích chuẩn SQL:2016 / ACID Transactions)  
> **Ngày phê duyệt tài liệu:** 11/11/2026

---

## 1. SƠ ĐỒ MỐI QUAN HỆ THỰC THỂ (ENTITY-RELATIONSHIP DIAGRAM)

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    USERS ||--o| IDENTITY_PROFILES : submits
    USERS ||--o{ OTP_TOKENS : receives
    USERS ||--o{ PRODUCTS : sells
    USERS ||--o{ ORDERS : buys
    USERS ||--o| WALLETS : owns
    CATEGORIES ||--o{ PRODUCTS : categorizes
    PRODUCTS ||--o| AUCTIONS : auctioned_in
    PRODUCTS ||--o{ CUSTODY_VERIFICATIONS : verified_by
    PRODUCTS ||--o{ CART_ITEMS : in_cart
    PRODUCTS ||--o{ ORDER_ITEMS : ordered_in
    AUCTIONS ||--o{ BIDS : receives
    AUCTIONS ||--o{ DEPOSITS : locks
    ORDERS ||--o{ ORDER_ITEMS : contains
    ORDERS ||--o{ PAYMENT_ATTEMPTS : attempts
    ORDERS ||--o{ REFUNDS : refunded_via
    ORDERS ||--o| DELIVERY_ISSUES : reports
    ORDERS ||--o| RETURN_SHIPMENTS : returns
    WALLETS ||--o{ WALLET_TRANSACTIONS : logs
    USERS ||--o{ PAYOUT_REQUESTS : requests
```

---

## 2. ĐẶC TẢ CHI TIẾT 16 BẢNG DỮ LIỆU

### 2.1 Phân Hệ Người Dùng & Xác Thực (Users & Access Control)
1. **`users`:** Bảng tài khoản trung tâm.
   - `id` (VARCHAR(36) PK): Định danh duy nhất (UUID/CUID).
   - `name` (VARCHAR(150) NOT NULL): Tên hiển thị người dùng.
   - `email` (VARCHAR(255) NOT NULL UNIQUE): Địa chỉ email đăng nhập chuẩn hóa chữ thường.
   - `password_hash` (VARCHAR(255) NOT NULL): Mật khẩu băm một chiều bằng BCrypt.
   - `verified` (BOOLEAN DEFAULT FALSE): Đã hoàn tất xác minh OTP.
   - `active` (BOOLEAN DEFAULT TRUE): Trạng thái kích hoạt (Admin có quyền khóa).
   - `identity_status` (VARCHAR(20) DEFAULT 'NONE'): `NONE`, `PENDING`, `VERIFIED`, `REJECTED`.
   - `buyer_score` (INT DEFAULT 100), `seller_score` (INT DEFAULT 100): Điểm uy tín.
   - `created_at`, `updated_at`, `version` (BIGINT DEFAULT 0): Khóa lạc quan (Optimistic Lock).
2. **`user_roles`:** Bảng liên kết nhiều-nhiều vai trò (`OD-01`).
   - `(user_id, role)` là Khóa chính phức hợp (Composite PK).
   - `role`: CHECK (`role IN ('BUYER', 'SELLER', 'STAFF', 'ADMIN')`).
   - Xóa cascade theo `user_id`.
3. **`identity_profiles`:** Hồ sơ KYC nâng cấp Người bán.
   - `user_id` (FK UNIQUE): Một tài khoản chỉ có 1 hồ sơ hoạt động.
   - `evidence_url`: Đường dẫn ảnh CCCD/Hộ chiếu tải lên lưu trữ an toàn.
   - `reviewed_by` (FK tham chiếu `users(id)` của Staff duyệt).
4. **`otp_tokens`:** Quản lý mã OTP xác thực email và đặt lại mật khẩu.
   - `expires_at`: Hạn sử dụng (mặc định 5 phút).
   - `used`: Cờ đánh dấu đã sử dụng (chống tấn công Replay Attack).

### 2.2 Phân Hệ Hàng Hóa & Tồn Kho (Catalog & Inventory)
5. **`categories`:** Danh mục sản phẩm sàn.
   - `name` (VARCHAR(100) NOT NULL UNIQUE).
6. **`products`:** Quản lý hai kho hàng độc lập (`FIXED` và `CONSIGNMENT`).
   - `kind`: CHECK (`kind IN ('FIXED', 'CONSIGNMENT')`).
   - `requested_custody`, `custody`: CHECK (`IN ('SELLER', 'NEXUS')`).
   - `stock`, `reserved`, `allocated`, `sold`: Phân tách rạch ròi 4 trạng thái tồn kho.
   - **Ràng buộc toàn vẹn cốt lõi (Check Constraint):**  
     `CONSTRAINT chk_inventory_balance CHECK (stock >= reserved + allocated + sold)`.
   - `serial`: UNIQUE (nếu có số serial thì ràng buộc `stock = 1`).
7. **`custody_verifications`:** Biên bản tiếp nhận vật lý hàng ký gửi tại kho Akatsuki (`P0-02`).
   - Bắt buộc Staff xác nhận `approved = TRUE` kèm link ảnh chứng cứ nhập kho mới kích hoạt `custody = 'NEXUS'`.

### 2.3 Phân Hệ Đấu Giá & Đặt Giá (Auctions & Bidding)
8. **`auctions`:** Phiên đấu giá 1 Lot duy nhất (MVP v0.4).
   - `product_id` (FK UNIQUE): 1 sản phẩm chỉ được gắn với 1 phiên tại một thời điểm.
   - `reserve_price`: Bắt buộc (`reserve_price >= start_price`).
   - `buy_now_price`: Tùy chọn (`buy_now_price >= reserve_price`).
   - `status`: CHECK (`IN ('SCHEDULED', 'LIVE', 'SOLD', 'UNSOLD', 'DEFAULTED', 'CANCELLED')`).
   - `CONSTRAINT chk_auction_timeline CHECK (ends_at > opens_at)`.
9. **`bids`:** Sổ lệnh đặt giá thủ công (Manual Bidding).
   - `amount` (DECIMAL(15,2) NOT NULL CHECK (amount > 0)).
   - `idempotency_key` (VARCHAR(100) UNIQUE): Chống đặt giá trùng lặp do lag mạng.
   - Index: `idx_bids_auction ON bids(auction_id, amount DESC)`.
10. **`deposits`:** Quản lý tiền cọc 10% tham gia đấu giá.
    - `uq_deposit_auction_buyer UNIQUE (auction_id, buyer_id)`: Mỗi bidder chỉ cọc 1 lần/phiên.
    - `status`: `LOCKED`, `RETURNED`, `APPLIED`, `FORFEITED`.

### 2.4 Phân Hệ Giỏ Hàng & Đơn Hàng (Cart & Orders)
11. **`cart_items`:** Giỏ hàng người mua.
    - `uq_cart_user_product UNIQUE (user_id, product_id)`.
12. **`orders`:** Máy trạng thái vòng đời đơn hàng.
    - `method`: `COD`, `VNPAY`.
    - `status`: `PAYMENT_PENDING`, `AWAITING_SELLER`, `CONFIRMED`, `SHIPPING`, `DELIVERED`, `COMPLETED`, `CANCELLED`.
    - `payment_status`: `UNPAID`, `PENDING`, `FAILED`, `PAID`.
    - `reservation_status`: `NONE`, `ACTIVE`, `COMMITTED`, `EXPIRED`, `VERIFYING`, `RELEASED`.
    - `shipping_status`: `NONE`, `LABEL_CREATED`, `HANDED_OVER`, `DELIVERED`, `DELIVERY_FAILED`.
    - `settlement_status`: `HELD`, `BLOCKED`, `SETTLED`, `VOID`.
    - `commission_rate`, `commission_amount`, `net_payout_amount`: Phí sàn và thực nhận.
13. **`order_items`:** Chi tiết các mặt hàng trong đơn.

### 2.5 Phân Hệ Thanh Toán, Ký Quỹ & Hoàn Tiền (Payment & Escrow)
14. **`payment_attempts`:** Ghi nhận lịch sử các lần chuyển hướng thanh toán VNPay.
15. **`refunds`:** Bản ghi hoàn tiền (Refund Record) có tính idempotent cao.
16. **`wallets` & `wallet_transactions`:** Ví tiền nội bộ quản lý cọc và giải ngân.
    - `available_balance` $\ge 0$, `locked_balance` $\ge 0$.

### 2.6 Các Bảng Tạm Thời Cho Quyết Định Chưa Chốt (Provisional Tables)
17. **`delivery_issues` (`OD-03`):** Lưu trữ biên bản GHN báo giao hàng thất bại, bùng đơn COD hoặc mất hàng.
18. **`payout_requests` (`OD-08`):** Yêu cầu rút tiền từ ví sàn về tài khoản ngân hàng cá nhân.
19. **`audit_logs` & `notifications`:** Nhật ký kiểm toán không thể xóa và hệ thống thông báo.

---

## 3. CHIẾN LƯỢC KHÓA ĐỒNG THỜI (CONCURRENCY LOCKING STRATEGY)

Để bảo đảm tính toàn vẹn tuyệt đối khi có hàng ngàn người dùng thao tác đồng thời:

```mermaid
flowchart TD
    Req["Request Trừ Tồn Kho / Đặt Giá"] --> Lock["SELECT ... FOR UPDATE (Pessimistic Write Lock)"]
    Lock --> Check["Kiểm tra Ràng Buộc Nghiệp Vụ trong Transaction"]
    Check -->|"Đạt điều kiện"| Update["Thực thi Cập nhật DB"]
    Check -->|"Không đạt (Hết hàng/Outbid)"| Rollback["Rollback & Ném BusinessException"]
    Update --> Commit["Commit Transaction & Nhả Khóa"]
```

1. **Khóa Bi Quan (Pessimistic Locking - `SELECT ... FOR UPDATE`):**
   - Áp dụng trên hàng `products` khi thực hiện `checkout` để trừ tồn kho an toàn:
     ```java
     @Lock(LockModeType.PESSIMISTIC_WRITE)
     @Query("SELECT p FROM Product p WHERE p.id = :id")
     Optional<Product> findByIdForUpdate(@Param("id") String id);
     ```
   - Áp dụng trên hàng `auctions` khi người dùng gửi lệnh `bid`: Ngăn chặn 2 người đặt cùng một mức giá tại cùng một mili-giây.
2. **Khóa Lạc Quan (Optimistic Locking - `@Version`):**
   - Trường `version BIGINT` trên các bảng `users`, `products`, `orders`, `wallets`.
   - Ngăn chặn lỗi ghi đè dữ liệu cũ (Lost Update) khi người dùng mở nhiều tab hoặc sửa dữ liệu song song.

---

## 4. CHIẾN LƯỢC DI TRÚ FLYWAY (DATABASE MIGRATION)

1. **Nguyên tắc Quản lý Schema:**
   - Tuyệt đối không để Hibernate tự động sinh cấu trúc bảng (`hibernate.ddl-auto: validate`).
   - Mọi thay đổi cấu trúc bảng, thêm cột, tạo index bắt buộc phải viết bằng file script Flyway SQL có đánh số phiên bản tuần tự (`V1__...`, `V2__...`, `V3__...`).
2. **Hiện trạng các file Migration:**
   - **`V1__init_schema.sql`:** Khởi tạo toàn bộ 16 bảng dữ liệu, khóa chính, khóa ngoại, ràng buộc check, và chỉ mục tìm kiếm.
   - **`V2__seed_initial_data.sql`:** Nạp sẵn 4 danh mục demo, 4 tài khoản người dùng chuẩn đại diện cho 4 Actor (`admin@nexus.vn`, `staff@nexus.vn`, `seller@nexus.vn`, `buyer@nexus.vn`), phân quyền vai trò và nạp số dư ví ban đầu.
