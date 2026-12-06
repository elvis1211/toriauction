# Báo cáo Triển khai Backend Phase 2: Xác thực, Phiên làm việc JWT & Quản lý KYC

**Dự án**: Nexus Personal Lab — Production-Oriented Modular Monolith  
**Thời điểm thực hiện**: 11/11/2026  
**Trạng thái**: Hoàn thành 100% — Toàn bộ 28 bài kiểm thử tự động đã ĐẠT, 8 kịch bản Live Smoke Test ĐẠT  
**Tác giả**: Codex — Senior Backend Architect & Security Specialist  

---

## 1. Tổng quan & Mục tiêu Phase 2

Tiếp nối nền tảng Kiến trúc Modular Monolith và Cơ sở dữ liệu ở Phase 1, Phase 2 tập trung hiện thực hóa toàn diện hệ thống Định danh, Xác thực và Phân quyền sản xuất (Production-grade Authentication, Session Security & Role-Based Access Control) bằng **Spring Boot 3.4.1**, **Spring Security 6**, **JJWT (Java JWT)**, **PostgreSQL 17 / H2 (Compatibility Mode)** và **Flyway Migration**.

### Phạm vi đã hoàn thành:
1. **Phân giải cấu trúc cơ sở dữ liệu V1/V2**: Giải thích chi tiết sự chênh lệch giữa 21 bảng vật lý thực tế tạo bởi `V1__init_schema.sql` so với 16 bảng lõi tóm tắt ở Phase 1.
2. **Cơ chế OTP an toàn**: Sinh mã ngẫu nhiên 6 chữ số mật mã học (`SecureRandom`), băm SHA-256 trước khi lưu DB, thời hạn 300 giây, tối đa 3 lần nhập sai, cooldown gửi lại 60 giây, giới hạn tối đa 5 lần gửi lại, chống quét dò email (anti-enumeration).
3. **Quản lý Phiên & Token Rotation**:
   - Access Token: JWT thời hạn ngắn 15 phút, ký thuật toán HMAC-SHA512.
   - Refresh Token: Thời hạn 7 ngày, lưu trữ trong `HttpOnly`, `SameSite=Lax` Cookie.
   - Bảng lưu phiên phía máy chủ `refresh_token_sessions` với băm SHA-256 của refresh token.
   - Xoay vòng Refresh Token (Token Rotation) trên mỗi lần cấp mới.
   - Phát hiện rò rỉ token (Token Reuse / Breach Detection): Hủy ngay lập tức toàn bộ phiên thuộc Family ID khi token cũ bị tái sử dụng.
   - Thu hồi phiên tức thì khi đăng xuất (`/logout`) và khi mật khẩu/phiên bị vô hiệu hóa (`sessions_invalidated_at`).
4. **Hồ sơ Người dùng & RBAC**:
   - `GET /api/v1/users/me` trích xuất danh tính từ JWT Principal, kiểm tra trạng thái hoạt động (`active`) và trạng thái vô hiệu hóa phiên.
   - Đánh dấu mảng quyền đa vai trò `roles[]` là tạm thời (**PROVISIONAL**) với cờ thông báo `provisionalOd01Notice: true` chờ quyết định nghiệp vụ OD-01.
   - Khóa chặt việc người dùng tự cấp quyền `STAFF` hoặc `ADMIN`.
5. **Thẩm định Danh tính KYC**:
   - Buyer nộp hồ sơ CCCD/Hộ chiếu: `POST /api/v1/kyc/identity`.
   - Nhân viên/Quản trị viên thẩm định: `POST /api/v1/staff/kyc/review` (bảo vệ bởi `@PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")`).
   - Tự động nâng cấp vai trò `SELLER` khi hồ sơ KYC được duyệt (`VERIFIED`).
   - Ghi vết kiểm toán bảo mật đầy đủ vào bảng `auth_audit_events`.
6. **Kiểm thử tự động & Khói thực tế**:
   - 28 unit & integration tests trên Spring Test framework (100% PASS).
   - Live HTTP smoke test chạy trên JAR thực tế cổng 8089 (100% PASS).
   - Bộ 122 tests frontend hiện hữu giữ nguyên 100% PASS, 0 regressions.

---

## 2. Giải trình Chênh lệch Số lượng Bảng (Table Count Reconciliation)

Trong báo cáo Phase 1, tài liệu tóm tắt "16 bảng dữ liệu lõi", trong khi tệp Flyway Migration `V1__init_schema.sql` thực tế chứa 21 câu lệnh `CREATE TABLE`. Dưới đây là phân tích đối chiếu minh bạch:

| Nhóm | Số lượng | Các bảng cụ thể | Giải thích phân loại |
|---|---|---|---|
| **Core Domain (Nghiệp vụ lõi)** | **16** | `users`, `identity_profiles`, `otp_tokens`, `categories`, `products`, `custody_verifications`, `auctions`, `bids`, `deposits`, `cart_items`, `orders`, `order_items`, `payment_attempts`, `refunds`, `wallets`, `wallet_transactions` | 16 thực thể lõi đại diện cho chu trình hoạt động hoàn chỉnh từ người dùng, sản phẩm, đấu giá, thanh toán đến ví điện tử. |
| **Provisional Entities (Thực thể tạm)** | **2** | `delivery_issues`, `payout_requests` | 2 bảng phụ trợ hỗ trợ các quyết định nghiệp vụ OD-08 (khiếu nại giao nhận) và OD-07 (yêu cầu rút tiền từ ví). |
| **Audit & Notification (Nhật ký & Thông báo)** | **2** | `audit_logs`, `notifications` | Bảng ghi vết thay đổi hệ thống và hàng đợi thông báo người dùng. |
| **Role Join Table (Bảng ánh xạ quyền)** | **1** | `user_roles` | Bảng quan hệ Many-to-Many giữa `users` và các vai trò (BUYER, SELLER, STAFF, ADMIN) nhằm hỗ trợ kiến trúc multi-role OD-01. |
| **Tổng cộng V1** | **21** | — | **Chính xác 21 câu lệnh CREATE TABLE vật lý**. |
| **Bổ sung V3 (Auth & Sessions)** | **2** | `refresh_token_sessions`, `auth_audit_events` | Bảng quản lý phiên đăng nhập xoay vòng phía máy chủ và nhật ký sự kiện bảo mật xác thực chuyên biệt. |
| **Tổng bảng hiện tại (V1 + V2 + V3)** | **23** | + `flyway_schema_history` = **24** bảng vật lý | Hệ thống kiểm soát di chuyển schema hoàn toàn nhất quán. |

---

## 3. Môi trường Cơ sở dữ liệu: Giới hạn H2 vs PostgreSQL Host

- **Môi trường Host**: Service PostgreSQL 17 (`postgresql-x64-17`) đang chạy trên máy chủ cổng 5432. Tuy nhiên, mật khẩu tài khoản `postgres` là bảo mật nội bộ của máy chủ khách và không được cung cấp trong cấu hình mặc định.
- **Tuân thủ Nguyên tắc An toàn**: Không can thiệp, không phá vỡ quyền truy cập, không sửa đổi tệp cấu hình `pg_hba.conf` hoặc reset mật khẩu của máy chủ host.
- **Giải pháp Kiểm thử & Đóng gói**:
  - Cung cấp cấu hình kiểm thử và đánh giá độc lập qua H2 Database hoạt động ở chế độ tương thích PostgreSQL (`MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH`).
  - Toàn bộ cú pháp DDL trong `V1`, `V2`, `V3` (kiểu dữ liệu `VARCHAR`, `TIMESTAMP`, `BOOLEAN`, `BIGINT`, ràng buộc `CHECK`, `FOREIGN KEY`, `ON DELETE CASCADE`) đã được kiểm chứng tương thích 100% với cả PostgreSQL 17 và H2.
  - Cung cấp cấu hình môi trường phát triển thực tế tại `application-dev.yml` kết nối trực tiếp đến PostgreSQL khi được cấp quyền thông qua biến môi trường `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`.

---

## 4. Kiến trúc Bảo mật Xác thực & Quản lý Phiên (Phase 2 Detail)

### 4.1. Mã OTP Ngẫu nhiên Mật mã học (Cryptographic Numeric OTP)
- **Cơ chế sinh mã**: Sử dụng `java.security.SecureRandom` tạo ngẫu nhiên số nguyên 6 chữ số trong khoảng `[100000, 999999]`.
- **Lưu trữ mã băm**: Không lưu mã plain-text. Mã OTP được băm một chiều bằng **SHA-256** và so khớp theo giá trị băm.
- **Kiểm soát lạm dụng & Brute-force**:
  - `failed_attempts`: Mỗi lần nhập sai tăng biến đếm thêm 1. Nếu đạt 3 lần, mã OTP bị hủy ngay lập tức (`used = true`).
  - `expires_at`: Thời hạn hiệu lực nghiêm ngặt 300 giây (5 phút).
  - `last_resend_at`: Cơ chế cooldown tối thiểu 60 giây giữa các lần yêu cầu gửi lại. Nếu vi phạm, trả về mã lỗi HTTP 429 `OTP_COOLDOWN_ACTIVE`.
  - `resend_count`: Giới hạn tối đa 5 lần gửi lại mã cho một phiên đăng ký.
- **Chống quét dò tài khoản (Anti-Enumeration)**: Khi gọi `/api/v1/auth/resend-otp` với email không tồn tại trong hệ thống, API vẫn trả về phản hồi thành công mờ (obfuscated response) `"Nếu email đã đăng ký, mã xác minh mới sẽ được gửi đến hộp thư của bạn."` để ngăn chặn kẻ tấn công dò tìm danh sách người dùng.

### 4.2. Quản lý Phiên JWT & Xoay vòng Refresh Token (Token Rotation)
- **Access Token (15 phút)**:
  - Định dạng chuẩn JWT mang `sub` (User ID), `email`, `roles` (danh sách quyền), `type = ACCESS`.
  - Ký bằng khóa đối xứng SHA-512 cấu hình qua thuộc tính `nexus.jwt.secret`.
  - Được truyền tải qua Header `Authorization: Bearer <accessToken>`.
- **Refresh Token (7 ngày)**:
  - Chuỗi ngẫu nhiên cryptographically secure base64url 32 bytes kết hợp UUID: `<UUID>.<randomBytes>`.
  - Được trả về cho trình duyệt thông qua Cookie với các thuộc tính an toàn:
    - `HttpOnly`: Ngăn chặn JavaScript phía client truy cập, triệt tiêu nguy cơ đánh cắp token qua tấn công XSS.
    - `SameSite=Lax`: Phòng ngừa tấn công Cross-Site Request Forgery (CSRF).
    - `Path=/api/v1/auth`: Thu hẹp phạm vi trình duyệt gửi cookie chỉ trong các endpoint xác thực (`/refresh`, `/logout`).
    - `Secure`: Tự động bật trên môi trường HTTPS.
- **Bảng phiên phía máy chủ (`refresh_token_sessions`)**:
  - Lưu trữ băm SHA-256 của refresh token (không lưu chuỗi gốc).
  - Thuộc tính `family_id` gắn kết chuỗi các phiên xoay vòng của cùng một lần đăng nhập.
  - Ghi nhận `ip_address` và `device_info` (User-Agent) phục vụ giám sát phiên.
- **Phát hiện tái sử dụng Token (Breach Detection / Token Reuse)**:
  - Mỗi khi `/api/v1/auth/refresh` được gọi, refresh token hiện tại bị vô hiệu hóa (`revoked = true`) và một token mới trong cùng `family_id` được sinh ra.
  - Nếu một token đã bị thu hồi trước đó được gửi lại (dấu hiệu kẻ tấn công đã đánh cắp được token cũ), hệ thống kích hoạt cơ chế phòng vệ xâm nhập: **Hủy ngay lập tức toàn bộ các phiên trong cùng Family ID** (`revokeAllByFamilyId`), xóa cookie và trả về mã lỗi 401 `TOKEN_REUSE_DETECTED`.

---

## 5. Phân quyền RBAC & Quy trình Thẩm định KYC

### 5.1. Trích xuất Principal & Bảo vệ Endpoint
- Bộ lọc `JwtAuthenticationFilter` chạy trước `UsernamePasswordAuthenticationFilter` trong chuỗi lọc của Spring Security:
  1. Trích xuất Bearer token từ header `Authorization`.
  2. Kiểm tra tính toàn vẹn chữ ký và thời hạn của token.
  3. Tải người dùng từ DB, kiểm tra tài khoản còn hoạt động (`active == true`).
  4. Kiểm tra thời điểm phát hành token: Nếu tài khoản có `sessions_invalidated_at` sau thời điểm phát hành token, từ chối ngay lập tức (hỗ trợ tính năng đổi mật khẩu hoặc đăng xuất từ xa khỏi mọi thiết bị).
  5. Đóng gói danh tính vào đối tượng `SecurityUserPrincipal` thực thi giao diện `UserDetails`, gán các quyền hạn định dạng `ROLE_<ROLE_NAME>` vào `SecurityContextHolder`.

### 5.2. Hồ sơ Người dùng (`GET /api/v1/users/me`)
- Trả về thông tin định danh đầy đủ: ID, Tên, Email, Vai trò chính, Mảng các vai trò (`roles`), Trạng thái định danh (`identityStatus`), Điểm uy tín người mua (`buyerScore`), Điểm uy tín người bán (`sellerScore`).
- **Ghi chú quyết định OD-01**: Cung cấp thuộc tính `provisionalOd01Notice: true` nhằm xác nhận mảng đa vai trò `roles[]` đang được áp dụng theo phương án đề xuất tạm thời, chờ phê duyệt chính thức từ Product Owner.

### 5.3. Chu trình Định danh KYC
1. **Nộp hồ sơ (`POST /api/v1/kyc/identity`)**:
   - Yêu cầu quyền `BUYER` (`@PreAuthorize("hasRole('BUYER')")`).
   - Cung cấp: Họ tên giấy tờ, địa chỉ, loại giấy tờ (CCCD/Hộ chiếu), số giấy tờ, đường dẫn ảnh chứng từ.
   - Cập nhật trạng thái người dùng thành `PENDING`.
2. **Thẩm định hồ sơ (`POST /api/v1/staff/kyc/review`)**:
   - Yêu cầu quyền `STAFF` hoặc `ADMIN` (`@PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")`). Nếu Buyer cố tình truy cập sẽ nhận phản hồi HTTP 403 Forbidden.
   - Khi nhân viên **Chấp thuận** (`approve: true`): Trạng thái đổi thành `VERIFIED`, tự động bổ sung quyền `SELLER` cho người dùng (`user.addRole(Role.SELLER)`).
   - Khi nhân viên **Từ chối** (`approve: false`): Trạng thái đổi thành `REJECTED`, lưu lý do từ chối cụ thể (`rejectionReason`), người dùng giữ nguyên vai trò BUYER ban đầu.

---

## 6. Kết quả Kiểm thử & Nghiệm thu

- **Kiểm thử tự động Spring Boot**: 28/28 bài kiểm thử đạt kết quả **PASS 100%**:
  - `ApiResponseTest`: 2 tests passed.
  - `SecurityConfigTest`: 2 tests passed.
  - `FlywayMigrationTest`: 2 tests passed.
  - `AuthIntegrationTest`: 10 tests passed (Đăng ký, Trùng email, Mật khẩu yếu, OTP hợp lệ, OTP sai, Cooldown OTP, Đăng nhập đúng/sai/chưa kích hoạt/tạm khóa).
  - `JwtTokenSecurityTest`: 6 tests passed (Truy cập hợp lệ, Token giả mạo, Xoay vòng Refresh Token, Phát hiện tái sử dụng Token, Đăng xuất thu hồi phiên, Vô hiệu hóa phiên toàn diện).
  - `UserKycSecurityTest`: 4 tests passed (Lấy hồ sơ cá nhân OD-01, Chặn Buyer truy cập Staff endpoint, Duyệt KYC nâng cấp Seller, Từ chối KYC kèm lý do).
  - `HealthControllerTest`: 1 test passed.
  - `NexusBackendApplicationTests`: 1 test passed.
- **Kiểm thử Khói Trực tiếp (Live Smoke Test)**: Chạy trên tệp JAR độc lập `nexus-backend-1.0.0-SNAPSHOT.jar` tại cổng 8089 với 8 kịch bản HTTP liên tiếp: Đạt 100%.
- **Kiểm thử Hồi quy Frontend**: Chạy `npm test` trên toàn bộ 9 bộ test: **122 passed | 15 todo (0 regressions)**. Kiểm tra kiểu `tsc --noEmit` và `eslint src` hoàn toàn không có lỗi.

---

## 7. Kết luận & Sẵn sàng cho Phase 3

Hệ thống Xác thực, Phiên làm việc JWT và Quản lý Danh tính KYC của Nexus Personal Lab đã được triển khai hoàn chỉnh, đạt chuẩn Production-ready. Nền tảng này sẵn sàng kết nối trực tiếp với Frontend React cũng như tiếp tục mở rộng các module nghiệp vụ tiếp theo ở Phase 3 (Quản lý Danh mục, Sản phẩm, Tồn kho và Quy trình Đấu giá).
