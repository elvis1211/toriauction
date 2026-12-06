# ĐỐI CHIẾU TIẾN ĐỘ HỢP ĐỒNG API & TRẠNG THÁI TRIỂN KHAI BACKEND
## (API CONTRACT MAPPING & IMPLEMENTATION STATUS)

> **Tài liệu tham chiếu chuẩn:**
> - [domain.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/domain.ts) (Tập hợp 44 lệnh nghiệp vụ của Lab)
> - [phase-4-production-readiness.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/phase-4-production-readiness.md) (Ma trận API Contract Matrix)
> - [phase-5-api-contract-blockers.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/phase-5-api-contract-blockers.md) (Phân vùng Green / Yellow / Red)
>
> **Ngày cập nhật:** 11/11/2026

---

## 1. BẢNG MA TRẬN ÁNH XẠ 44 LỆNH NGHIỆP VỤ SANG 32 REST ENDPOINTS

```mermaid
pie title Phân Bổ Trạng Thái 32 Endpoints
    "Vùng Xanh (Sẵn sàng triển khai)" : 24
    "Vùng Vàng (Triển khai kèm Safe-guard)" : 5
    "Vùng Đỏ (Khóa cứng chờ PO duyệt)" : 3
```

| STT | Lệnh Lab RPC (`domain.ts`) | Target Production REST Endpoint | HTTP Method | Phân Vùng | Quyền Hạn (RBAC) | Trạng Thái Triển Khai Trong Backend Foundation |
| :---: | :--- | :--- | :---: | :---: | :--- | :--- |
| 1 | `register` | `/api/v1/auth/register` | `POST` | **GREEN** | Public / GUEST | Schema bảng `users`, `otp_tokens` đã tạo; Security cho phép public. |
| 2 | `verify` | `/api/v1/auth/verify-otp` | `POST` | **GREEN** | Public / GUEST | Schema `otp_tokens` đã tạo; Security cho phép public. |
| 3 | `resend` | `/api/v1/auth/resend-otp` | `POST` | **GREEN** | Public / GUEST | Schema `otp_tokens` đã tạo; Security cho phép public. |
| 4 | `login` | `/api/v1/auth/login` | `POST` | **GREEN** | Public / GUEST | PasswordEncoder BCrypt đã cấu hình; Security cho phép public. |
| 5 | `logout` | `/api/v1/auth/logout` | `POST` | **GREEN** | Đã đăng nhập | Security Filter Chain stateless sẵn sàng tiếp nhận token revocation. |
| 6 | `identity` | `/api/v1/kyc/identity` | `POST` | **GREEN** | `BUYER` | Schema bảng `identity_profiles` đã tạo trong Flyway V1. |
| 7 | `identityReview` | `/api/v1/staff/kyc/review` | `POST` | **GREEN** | `STAFF` | Schema `identity_profiles.reviewed_by` đã sẵn sàng. |
| 8 | `product` | `/api/v1/seller/products` | `POST` | **GREEN** | `SELLER` | Schema bảng `products` hỗ trợ cả `FIXED` và `CONSIGNMENT`. |
| 9 | `pause` | `/api/v1/seller/products/:id/pause` | `PATCH` | **GREEN** | `SELLER` (Chính chủ) | Cột `products.paused` đã được tạo trong Flyway V1. |
| 10 | `moderate` | `/api/v1/staff/products/:id/moderate` | `POST` | **GREEN** | `STAFF` | Cột `products.moderation` và `rejection_note` đã sẵn sàng. |
| 11 | `cart` | `/api/v1/cart/items` | `PUT` | **GREEN** | `BUYER`, `SELLER` | Bảng `cart_items` có ràng buộc Unique `(user_id, product_id)`. |
| 12 | `confirm` | `/api/v1/seller/orders/:id/confirm` | `POST` | **GREEN** | `SELLER` (Chính chủ) | Schema `orders.confirmed_by` và `confirmed_at` đã tạo. |
| 13 | `rejectOrder` | `/api/v1/seller/orders/:id/reject` | `POST` | **GREEN** | `SELLER` (Chính chủ) | Schema `orders.status = 'CANCELLED'` đã sẵn sàng. |
| 14 | `cancelRequest` | `/api/v1/orders/:id/cancel-request` | `POST` | **GREEN** | `BUYER` (Chính chủ) | Cột `orders.cancellation_status = 'PENDING'` đã sẵn sàng. |
| 15 | `cancelReview` | `/api/v1/seller/orders/:id/cancel-review` | `POST` | **GREEN** | `SELLER` (Chính chủ) | Cột `orders.cancellation_status` đã tạo. |
| 16 | `shipping` | `/api/v1/orders/:id/shipping` | `POST` | **GREEN** | `SELLER` / `STAFF` | Các cột `shipping_status`, `tracking_code`, `handed_over_at` đã tạo. |
| 17 | `returnRequest` | `/api/v1/orders/:id/return-request` | `POST` | **GREEN** | `BUYER` (Chính chủ) | Các cột `returns_status`, `return_reason`, `return_evidence_url` đã tạo. |
| 18 | `returnReview` | `/api/v1/staff/orders/:id/return-review` | `POST` | **GREEN** | `STAFF` | Trạng thái `returns_status = 'APPROVED' / 'REJECTED'` đã tạo. |
| 19 | `returnSend` | `/api/v1/orders/:id/return-send` | `POST` | **GREEN** | `BUYER` (Chính chủ) | Bảng `return_shipments` đã tạo trong Flyway V1. |
| 20 | `returnReceived` | `/api/v1/staff/orders/:id/return-received` | `POST` | **GREEN** | `STAFF` | Bảng `refunds` liên kết đã tạo sẵn sàng lưu vết hoàn tiền. |
| 21 | `publishAuction` | `/api/v1/staff/auctions` | `POST` | **GREEN** | `STAFF` | Bảng `auctions` có ràng buộc bắt buộc `reserve_price >= start_price`. |
| 22 | `deposit` | `/api/v1/auctions/:id/deposits` | `POST` | **GREEN** | `BUYER`, `SELLER` | Bảng `deposits` và `wallets` đã có ràng buộc số dư $\ge 0$. |
| 23 | `bid` | `/api/v1/auctions/:id/bids` | `POST` | **GREEN** | `BUYER`, `SELLER` (Đã cọc) | Bảng `bids` có `idempotency_key` và chỉ mục sắp xếp giá giảm dần. |
| 24 | `buyNow` | `/api/v1/auctions/:id/buy-now` | `POST` | **GREEN** | `BUYER`, `SELLER` (Đã cọc) | Cột `auctions.buy_now_price` đã sẵn sàng. |
| 25 | *(Auction Detail)* | `/api/v1/auctions/:id` | `GET` | **YELLOW** | Public / Buyer | **Safe-guard:** Trả về `reserveMet: boolean`, ẩn con số tiền sàn cụ thể. |
| 26 | `checkout` | `/api/v1/orders/checkout` | `POST` | **YELLOW** | `BUYER`, `SELLER` | **Safe-guard:** Bắt buộc `seller_id` duy nhất; chặn giỏ hàng đa Seller. |
| 27 | *(Product Update)* | `/api/v1/seller/products/:id` | `PATCH` | **YELLOW** | `SELLER` (Chính chủ) | **Safe-guard:** Tách nhóm trường sửa tồn kho vs trường đưa về `PENDING`. |
| 28 | `defaultReview` | `/api/v1/staff/auctions/:id/default-review` | `POST` | **YELLOW** | `STAFF` | **Safe-guard:** Cấp Grace Period 24h nếu nguyên nhân do Provider/System. |
| 29 | *(Settlement)* | `/api/v1/orders/:id/settle` | `POST` | **YELLOW** | `SYSTEM` (Cron) | **Safe-guard:** Khấu trừ cố định 5% cho đơn Fixed và 8% cho đơn Auction. |
| 30 | *(Get Current User)*| `/api/v1/users/me` | `GET` | **RED** | Đã đăng nhập | **BỊ KHÓA:** Chờ PO chốt mảng `roles: Role[]` trong JWT payload (OD-01). |
| 31 | `deliveryIssue` | `/api/v1/orders/:id/delivery-resolution` | `POST` | **RED** | `STAFF` | **BỊ KHÓA:** Chờ PO chốt trách nhiệm phí hoàn GHN khi bùng COD (OD-03). |
| 32 | *(Payout Request)* | `/api/v1/wallet/payout-requests` | `POST` | **RED** | Đã đăng nhập | **BỊ KHÓA:** Chờ PO chốt quy trình đối soát kế toán rút tiền ví sàn (OD-08). |

---

## 2. NGUYÊN TẮC BẢO TOÀN PHẠM VI MVP v0.4

1. **Tuyệt đối loại trừ Auto Bid / Proxy Bid:**
   - Trong `auctions` và `bids`, không có trường dữ liệu `max_bid`, `auto_bid_enabled`, hay bảng `auto_bids`.
   - Nếu có request gửi tham số liên quan đến đấu giá tự động, hệ thống sẽ ném ngoại lệ `METHOD_NOT_ALLOWED` hoặc từ chối ở tầng validation DTO.
2. **Nguyên tắc Safe-guard Fallback đối với Nhóm Vàng (Yellow):**
   - Không được biến các giả định an toàn tạm thời thành chính sách kinh doanh vĩnh viễn khi chưa có phê duyệt chính thức từ Product Owner.
   - Các tham số tỷ lệ hoa hồng sàn, hạn mức rút tiền, và thời gian giữ ân hạn đều được tách vào biến môi trường cấu hình động (`application.yml`) để có thể điều chỉnh tức thì mà không cần sửa code.
