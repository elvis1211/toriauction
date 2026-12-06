# BÁO CÁO THIẾT KẾ LẠI HỆ THỐNG PROFILE FULL-STACK — v0.7

**Phạm vi thay đổi:** PostgreSQL + Flyway Migration `V13` + Spring Boot `com.nexus.modules.user` + Frontend `profileApi.ts`, `ProfilePage.tsx`, `CheckoutPage.tsx`.

---

## 1. Kiến trúc Cơ sở dữ liệu & Backend API (`V13`)

- **Flyway Migration (`V13__user_profile_addresses_and_settings.sql`):**
  - Mở rộng bảng `users` với các cột: `full_name`, `phone`, `phone_verified`, `avatar_url`, `bio`, `contact_address`, `shop_name`, `shop_description`, `return_policy_summary`, `bank_name`, `bank_account_number`, `bank_account_holder`, `notif_order_updates`, `notif_auction_bids`, `notif_security_alerts`, `notif_promotions`, `password_changed_at`.
  - Tạo bảng `buyer_addresses` (`id`, `user_id`, `recipient_name`, `phone`, `province`, `district`, `ward`, `street_address`, `address_type`, `is_default`, `created_at`, `updated_at`) kèm index `idx_buyer_addresses_user`.
  - Mở rộng constraint `auth_audit_events_event_type_check` ghi nhận `PASSWORD_CHANGED`, `SESSION_REVOKED`, `PROFILE_UPDATED`, `BANK_INFO_UPDATED`.
- **REST Endpoints (`/api/v1/users/**`):**
  - `GET /me`, `PUT /me/profile`, `PUT /me/preferences`, `POST /me/password`, `GET /me/summary` (trả thống kê tổng hợp trực tiếp từ DB theo vai trò).
  - `GET/POST/PUT/DELETE /me/addresses/**` và `PATCH /me/addresses/{id}/default` (chỉ dành cho `ROLE_BUYER`).
  - `GET /me/sessions`, `DELETE /me/sessions/{id}`, `GET /me/security-events`.
  - `GET /users`, `GET /users/audit-logs`, `PATCH /users/{id}/active` (dành riêng cho `ROLE_ADMIN`).
- **Bảo mật dữ liệu nhạy cảm:** Số tài khoản ngân hàng của Seller luôn được che định dạng `****XXXX` ở `UserProfileDTO.maskBankAccount()` khi trả về API; mật khẩu hiện tại được xác thực qua BCrypt trước khi cho phép đổi.

---

## 2. Cấu trúc Giao diện Profile Theo Từng Vai trò (`ProfilePage.tsx`)

- **Các route đồng bộ:** `/account`, `/account/profile`, `/seller/profile`, `/staff/profile`, `/admin/profile`.
- **Phần Đầu trang (Identity Header):** Hỗ trợ tải/gỡ ảnh đại diện (`JPEG/PNG/WebP`, tối đa `2MB`), hiển thị Tên đầy đủ, Tên hiển thị, Email kèm badge xác minh, SĐT kèm badge trạng thái xác minh OTP thực tế, Vai trò tài khoản, Trạng thái hoạt động, Ngày tham gia, Điểm uy tín và các lối tắt nghiệp vụ đúng vai trò.
- **5 Tab chuyên biệt:**
  1. **Tổng quan:** Hiển thị số liệu thực tế từ PostgreSQL (Buyer: đơn hàng, cọc, ví, địa chỉ; Seller: trạng thái KYC + lý do nếu bị từ chối, sản phẩm, đơn bán, quỹ giữ 7 ngày & đã giải ngân; Staff: các nhóm chuyên môn từ DB & số liệu xử lý tác vụ; Admin: số tài khoản, danh mục, chính sách, audit log) + lịch sử biến động điểm uy tín.
  2. **Thông tin cá nhân:** Chỉnh sửa `name`, `fullName`, `phone` (validate chuẩn SĐT Việt Nam), `contactAddress`, `bio`; khóa cứng Email và Vai trò kèm giải thích nguyên tắc không cho chuyển đổi Buyer ↔ Seller; cảnh báo thay đổi chưa lưu khi chuyển tab hoặc đóng trang.
  3. **Tab Chức năng Chuyên biệt theo Vai trò:**
     - **Buyer (`Sổ địa chỉ nhận hàng`):** CRUD đầy đủ địa chỉ nhận hàng (thêm/sửa/xóa/đặt mặc định) và liên kết tự động điền trực tiếp vào trang [CheckoutPage.tsx](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/frontend/src/features/buyer/checkout/CheckoutPage.tsx).
     - **Seller (`Hồ sơ Cửa hàng & Ngân hàng`):** Tách rõ khối thông tin cửa hàng công khai và thông tin ngân hàng giải ngân nội bộ (hiển thị số TK đã che `****1234`, ghi nhật ký bảo mật mỗi lần cập nhật).
     - **Staff (`Phân quyền & Tác nghiệp`):** Danh sách nhóm quyền và các quyền thao tác hiệu lực (chỉ đọc) + bảng lịch sử tác nghiệp gần đây.
     - **Admin (`Nhật ký Kiểm toán Cá nhân`):** Nhật ký hành động quản trị của chính Admin kèm ô lọc tìm kiếm nhanh.
  4. **Bảo mật & Đăng nhập:** Form đổi mật khẩu kèm thời điểm đổi gần nhất, danh sách và nút thu hồi từng phiên làm việc (`refresh_token_sessions`), bảng hoạt động bảo mật gần đây (`auth_audit_events`) và nút đăng xuất.
  5. **Cài đặt & Chính sách:** Bật/tắt 4 nhóm thông báo lưu trực tiếp vào DB + danh sách chính sách nền tảng đã chấp thuận (`/terms`).
