# Báo cáo Kết quả Kiểm thử Bảo mật Tự động (Security Test Results)

**Dự án**: Nexus Personal Lab — Backend Phase 2  
**Thời điểm thực hiện**: 11/11/2026  
**Môi trường thực thi**: OpenJDK 25.0.3, Maven 3.10.0, Spring Boot Test, H2 In-Memory (MODE=PostgreSQL), MockMvc  
**Tổng số ca kiểm thử**: 28 automated tests  
**Kết quả tổng quan**: **28 Passed / 0 Failed / 0 Skipped (Tỷ lệ thành công: 100%)**  

---

## 1. Bảng Tổng hợp Kết quả Kiểm thử

| STT | Bộ kiểm thử (Test Suite) | Số test | Kết quả | Thời gian chạy | Phạm vi nghiệp vụ kiểm chứng |
|---|---|---|---|---|---|
| 1 | `ApiResponseTest` | 2 | **PASS** | 0.098s | Chuẩn hóa đóng gói ApiResponse & ErrorResponse theo API contract. |
| 2 | `SecurityConfigTest` | 2 | **PASS** | 1.450s | Endpoint công khai (/health) cho phép truy cập; Endpoint bảo vệ (/users/me) trả về 401 khi không có token. |
| 3 | `FlywayMigrationTest` | 2 | **PASS** | 1.627s | Schema migrations V1, V2, V3 khởi tạo sạch sẽ 24 bảng dữ liệu, nạp đúng 4 người dùng và 4 danh mục hạt giống. |
| 4 | `AuthIntegrationTest` | 10 | **PASS** | 3.719s | Toàn bộ chu trình Đăng ký, OTP (hết hạn, nhập sai, cooldown 60s, giới hạn số lần), và Đăng nhập bảo mật. |
| 5 | `JwtTokenSecurityTest` | 6 | **PASS** | 1.989s | Xác thực JWT, phát hiện token giả mạo, Token Rotation, chống tái sử dụng token (Breach Detection), thu hồi khi Logout, vô hiệu hóa phiên toàn diện (`sessionsInvalidatedAt`). |
| 6 | `UserKycSecurityTest` | 4 | **PASS** | 1.734s | Trích xuất Principal `/users/me`, RBAC guard chặn Buyer vào Staff endpoint (403), nộp KYC & Staff duyệt tự động cấp SELLER, từ chối KYC. |
| 7 | `HealthControllerTest` | 1 | **PASS** | 0.038s | Endpoint `/api/v1/system/health` kiểm tra kết nối DB và trạng thái UP. |
| 8 | `NexusBackendApplicationTests` | 1 | **PASS** | 0.021s | Khởi tạo Spring Application Context thành công. |
| **TỔNG** | **8 Suites** | **28** | **100% PASS** | **10.676s** | **Đạt toàn bộ tiêu chí nghiệm thu bảo mật Phase 2.** |

---

## 2. Chi tiết Từng Kịch bản Kiểm thử Bảo mật

### 2.1. Đăng ký & Cơ chế Mã OTP (`AuthIntegrationTest`)
- **TC-AUTH-01 (`testRegisterSuccess`)**: Đăng ký tài khoản Buyer hợp lệ -> HTTP 200 OK, tài khoản được lưu trong DB với `verified = false`, mật khẩu băm BCrypt cost 12, mã OTP 6 số ngẫu nhiên sinh ra và gửi qua `TestEmailSender`. -> **PASS**
- **TC-AUTH-02 (`testRegisterDuplicateEmail`)**: Đăng ký email trùng lặp với tài khoản đã có -> HTTP 409 Conflict, mã lỗi `USER_ALREADY_EXISTS`. -> **PASS**
- **TC-AUTH-03 (`testRegisterShortPassword`)**: Đăng ký với mật khẩu ngắn dưới 8 ký tự -> HTTP 400 Bad Request, bắt lỗi Bean Validation. -> **PASS**
- **TC-AUTH-04 (`testVerifyOtpSuccess`)**: Xác minh bằng mã OTP chính xác -> HTTP 200 OK, tài khoản chuyển sang `verified = true`, `active = true`, mã OTP đổi `used = true`. -> **PASS**
- **TC-AUTH-05 (`testVerifyOtpInvalidCode`)**: Nhập sai mã OTP -> HTTP 400 Bad Request, mã lỗi `OTP_INVALID_OR_EXPIRED`, biến đếm `failed_attempts` tăng từ 0 lên 1. -> **PASS**
- **TC-AUTH-06 (`testResendOtpCooldownAndSuccess`)**: Gửi lại OTP trong vòng dưới 60 giây -> HTTP 429 Too Many Requests, mã lỗi `OTP_COOLDOWN_ACTIVE`. Sau khi hết 60 giây -> HTTP 200 OK, sinh mã mới và tăng `resend_count`. -> **PASS**
- **TC-AUTH-07 (`testLoginSuccess`)**: Đăng nhập tài khoản hợp lệ -> HTTP 200 OK, trả về Access Token JWT trong body, Set-Cookie chứa `nexus_refresh_token` (`HttpOnly`, `SameSite=Lax`), lưu bản ghi phiên vào DB. -> **PASS**
- **TC-AUTH-08 (`testLoginInvalidPassword`)**: Đăng nhập sai mật khẩu -> HTTP 401 Unauthorized, mã lỗi `INVALID_CREDENTIALS`. -> **PASS**
- **TC-AUTH-09 (`testLoginUnverifiedUser`)**: Đăng nhập tài khoản chưa kích hoạt OTP (`verified = false`) -> HTTP 403 Forbidden, mã lỗi `ACCOUNT_NOT_VERIFIED`. -> **PASS**
- **TC-AUTH-10 (`testLoginInactiveUser`)**: Đăng nhập tài khoản bị khóa (`active = false`) -> HTTP 403 Forbidden, mã lỗi `ACCOUNT_INACTIVE`. -> **PASS**

### 2.2. JWT, Xoay vòng Token & Phát hiện Tái sử dụng (`JwtTokenSecurityTest`)
- **TC-JWT-01 (`testAccessWithValidToken`)**: Gọi `GET /api/v1/users/me` với Bearer JWT hợp lệ -> HTTP 200 OK, lấy đúng thông tin người dùng và quyền hạn. -> **PASS**
- **TC-JWT-02 (`testAccessWithTamperedToken`)**: Gọi với JWT bị sửa đổi chữ ký hoặc cấu trúc -> HTTP 401 Unauthorized, bị `JwtAuthenticationFilter` chặn đứng. -> **PASS**
- **TC-JWT-03 (`testRefreshTokenRotation`)**: Gọi `/api/v1/auth/refresh` với Cookie hợp lệ -> HTTP 200 OK, Access Token mới được cấp, Refresh Token mới được sinh ra, phiên cũ trong DB được đánh dấu `revoked = true`. -> **PASS**
- **TC-JWT-04 (`testTokenReuseDetectionRevokesFamily`)**: Giả lập kịch bản tấn công rò rỉ token (kẻ xấu sử dụng lại token cũ đã bị thu hồi) -> HTTP 401 Unauthorized, mã lỗi `TOKEN_REUSE_DETECTED`, kích hoạt cơ chế phòng thủ xâm nhập tự động hủy toàn bộ các phiên hoạt động của gia đình phiên (`family_id`). -> **PASS**
- **TC-JWT-05 (`testLogoutRevocation`)**: Gọi `/api/v1/auth/logout` với Cookie -> HTTP 200 OK, phiên trong DB bị thu hồi (`revoked = true`), Cookie bị xóa với `Max-Age=0`. -> **PASS**
- **TC-JWT-06 (`testSessionsInvalidatedAtRejectsOldTokens`)**: Cập nhật `sessions_invalidated_at` (đổi mật khẩu/đăng xuất từ xa) -> Toàn bộ Access Token cấp trước thời điểm đó bị từ chối với HTTP 401 Unauthorized dù chưa hết hạn 15 phút. -> **PASS**

### 2.3. RBAC & Thẩm định KYC (`UserKycSecurityTest`)
- **TC-KYC-01 (`testGetMeProfile`)**: Lấy hồ sơ cá nhân qua `/api/v1/users/me` -> Trả về đầy đủ thông tin định danh và cờ `provisionalOd01Notice: true`. -> **PASS**
- **TC-KYC-02 (`testBuyerCannotAccessStaffEndpoint`)**: Tài khoản vai trò BUYER cố tình gọi endpoint duyệt KYC `/api/v1/staff/kyc/review` -> Bị Spring Method Security chặn đứng với mã lỗi HTTP 403 Forbidden. -> **PASS**
- **TC-KYC-03 (`testKycSubmitAndStaffApprove`)**: Buyer nộp hồ sơ CCCD (`POST /api/v1/kyc/identity`) -> Hồ sơ chuyển sang `PENDING`. Tài khoản STAFF gọi `/api/v1/staff/kyc/review` duyệt hồ sơ -> Hồ sơ đổi thành `VERIFIED`, tài khoản Buyer tự động được bổ sung quyền `SELLER` vào bảng `user_roles`. -> **PASS**
- **TC-KYC-04 (`testKycSubmitAndStaffReject`)**: Staff từ chối hồ sơ kèm lý do cụ thể -> Hồ sơ đổi thành `REJECTED`, lưu rõ `rejectionReason`, tài khoản không được nâng cấp quyền SELLER. -> **PASS**

---

## 3. Bằng chứng Thực nghiệm Kiểm thử Khói Trực tiếp (Live HTTP Smoke Test)

Khởi chạy máy chủ độc lập từ file thực thi `backend/target/nexus-backend-1.0.0-SNAPSHOT.jar` trên cổng 8089, thực thi chuỗi kịch bản HTTP tự động qua PowerShell:

```
=== 1. TEST SYSTEM HEALTH ===
Health Status: UP DB: H2

=== 2. TEST REGISTER USER ===
Register Data: Đăng ký tài khoản thành công. Vui lòng kiểm tra email để xác minh mã OTP.

=== 3. TEST LOGIN SEEDED BUYER ===
Login Status: 200
Access Token (Prefix): eyJhbGciOiJIUzUxMiJ9.eyJzdWIiO...
User Email in Auth: buyer@nexus.vn
User Roles in Auth: BUYER

=== 4. TEST GET /api/v1/users/me WITH BEARER TOKEN ===
Profile Email: buyer@nexus.vn
Profile Roles: BUYER
Provisional OD-01 Notice: True

=== 5. TEST REFRESH TOKEN ROTATION ===
Refresh Status: 200
New Access Token (Prefix): eyJhbGciOiJIUzUxMiJ9.eyJzdWIiO...

=== 6. TEST ACCESS WITH NEW ROTATED TOKEN ===
Profile After Refresh Email: buyer@nexus.vn

=== 7. TEST LOGOUT ===
Logout Status: 200
Logout Message: Đăng xuất thành công.

=== 8. TEST PROTECTED ENDPOINT WITHOUT TOKEN (EXPECT 401) ===
Expected 401 Caught: 401

=== ALL 8 LIVE SMOKE TESTS COMPLETED SUCCESSFULLY ===
```

---

## 4. Kiểm tra Không Gây Ảnh hưởng Tiêu cực (Zero Regressions on Frontend)

- Bộ kiểm thử Frontend: Chạy Vitest trên toàn bộ 9 test suite (`tests/*.test.ts`).
- Kết quả: **122 passed | 15 todo (137 tests total)** — Thời gian 1.44s.
- TypeScript Compile: `tsc --noEmit` hoàn thành với 0 lỗi.
- Linter: `eslint src` hoàn thành với 0 cảnh báo/lỗi.
