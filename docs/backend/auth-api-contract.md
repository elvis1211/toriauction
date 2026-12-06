# Hợp đồng API Xác thực, Phiên & KYC (Auth & KYC API Contract)

**Dự án**: Nexus Personal Lab  
**Phiên bản API**: v1 (`/api/v1`)  
**Tài liệu tham chiếu**: `NEXUS_MASTER_BUSINESS_SPEC_v0.4.md`, `docs/backend/phase-2-auth-implementation.md`  
**Giao thức**: REST over HTTPS, JSON payload  

---

## 1. Chuẩn hóa Định dạng Dữ liệu (Common Schemas)

### 1.1. Phản hồi Thành công (`ApiResponse<T>`)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Thông điệp mô tả kết quả xử lý",
  "data": { ... },
  "timestamp": "2026-11-11T05:06:21.527Z",
  "correlationId": "0b297468-8096-46b6-9d57-62750be38ebc"
}
```

### 1.2. Phản hồi Lỗi Chuẩn hóa (`ErrorResponse`)
```json
{
  "statusCode": 400,
  "errorCode": "INVALID_REQUEST_PAYLOAD",
  "message": "Thông điệp lỗi chi tiết",
  "timestamp": "2026-11-11T05:06:21.527Z",
  "path": "/api/v1/auth/login",
  "correlationId": "0b297468-8096-46b6-9d57-62750be38ebc",
  "errors": [
    {
      "field": "password",
      "rejectedValue": "123",
      "message": "Mật khẩu phải chứa tối thiểu 8 ký tự"
    }
  ]
}
```

---

## 2. Danh mục API Xác thực (`/api/v1/auth`)

### 2.1. Đăng ký tài khoản (`POST /api/v1/auth/register`)
- **Mục đích**: Đăng ký tài khoản Buyer mới, lưu tài khoản ở trạng thái chưa kích hoạt (`verified = false`) và sinh mã OTP 6 số ngẫu nhiên gửi tới email.
- **Yêu cầu xác thực**: Không (Public).
- **Request Headers**: `Content-Type: application/json`
- **Request Body**:
```json
{
  "name": "Nguyễn Văn A",
  "email": "user@nexus.vn",
  "password": "SecurePassword123!"
}
```
- **Validation Rules**:
  - `name`: Bắt buộc, tối đa 150 ký tự.
  - `email`: Bắt buộc, đúng định dạng email tiêu chuẩn RFC 5322.
  - `password`: Bắt buộc, tối thiểu 8 ký tự, tối đa 100 ký tự.
- **Phản hồi Thành công (200 OK)**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Đăng ký tài khoản thành công. Vui lòng kiểm tra email để xác minh mã OTP.",
  "data": "Đăng ký tài khoản thành công. Vui lòng kiểm tra email để xác minh mã OTP.",
  "timestamp": "2026-11-11T05:06:22.222Z",
  "correlationId": "..."
}
```
- **Mã lỗi có thể xảy ra**:
  - `400 Bad Request` — `INVALID_REQUEST_PAYLOAD`: Lỗi định dạng dữ liệu đầu vào.
  - `409 Conflict` — `USER_ALREADY_EXISTS`: Địa chỉ email đã được đăng ký trong hệ thống.

---

### 2.2. Xác minh mã OTP kích hoạt (`POST /api/v1/auth/verify-otp`)
- **Mục đích**: Xác thực mã OTP 6 chữ số để kích hoạt tài khoản sang trạng thái hoạt động (`verified = true`).
- **Yêu cầu xác thực**: Không (Public).
- **Request Body**:
```json
{
  "email": "user@nexus.vn",
  "otp": "123456"
}
```
- **Phản hồi Thành công (200 OK)**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Xác minh tài khoản thành công. Bạn có thể đăng nhập ngay.",
  "data": "Xác minh tài khoản thành công. Bạn có thể đăng nhập ngay.",
  "timestamp": "...",
  "correlationId": "..."
}
```
- **Mã lỗi có thể xảy ra**:
  - `400 Bad Request` — `OTP_INVALID_OR_EXPIRED`: Mã OTP không đúng, đã hết hạn sau 300 giây, hoặc đã bị khóa do nhập sai quá 3 lần liên tiếp.
  - `404 Not Found` — `RESOURCE_NOT_FOUND`: Không tìm thấy người dùng với email tương ứng.

---

### 2.3. Yêu cầu gửi lại mã OTP (`POST /api/v1/auth/resend-otp`)
- **Mục đích**: Sinh mã OTP mới khi mã cũ hết hạn hoặc thất lạc, áp dụng chống spam cooldown 60 giây và chống quét dò tài khoản.
- **Yêu cầu xác thực**: Không (Public).
- **Request Body**:
```json
{
  "email": "user@nexus.vn"
}
```
- **Phản hồi Thành công (200 OK)**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Mã xác minh mới đã được gửi đến email của bạn.",
  "data": "Mã xác minh mới đã được gửi đến email của bạn.",
  "timestamp": "...",
  "correlationId": "..."
}
```
- **Mã lỗi có thể xảy ra**:
  - `429 Too Many Requests` — `OTP_COOLDOWN_ACTIVE`: Yêu cầu gửi lại trước khi hết thời gian chờ 60 giây.
  - `400 Bad Request` — `INVALID_REQUEST_PAYLOAD`: Vượt quá số lần gửi lại tối đa (5 lần) cho một phiên.

---

### 2.4. Đăng nhập (`POST /api/v1/auth/login`)
- **Mục đích**: Xác thực email và mật khẩu. Trả về Access Token (thời hạn 15 phút) trong payload và gán Refresh Token (thời hạn 7 ngày) vào `HttpOnly` Cookie.
- **Yêu cầu xác thực**: Không (Public).
- **Request Body**:
```json
{
  "email": "buyer@nexus.vn",
  "password": "Nexus@2026"
}
```
- **Phản hồi Thành công (200 OK)**:
  - **Set-Cookie Header**:
    `nexus_refresh_token=<token>; Path=/api/v1/auth; Max-Age=604800; HttpOnly; SameSite=Lax`
  - **Response Body**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Đăng nhập thành công",
  "data": {
    "tokenType": "Bearer",
    "accessToken": "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJ1c3ItYnV5ZXItMDE...",
    "expiresInSeconds": 900,
    "user": {
      "id": "usr-buyer-01",
      "name": "Nguyễn Thị Sưu Tầm",
      "email": "buyer@nexus.vn",
      "role": "BUYER",
      "roles": ["BUYER"],
      "verified": true,
      "identityStatus": "NONE",
      "buyerScore": 100,
      "sellerScore": 100,
      "provisionalOd01Notice": true
    }
  },
  "timestamp": "...",
  "correlationId": "..."
}
```
- **Mã lỗi có thể xảy ra**:
  - `401 Unauthorized` — `INVALID_CREDENTIALS`: Mật khẩu hoặc email không chính xác.
  - `403 Forbidden` — `ACCOUNT_NOT_VERIFIED`: Tài khoản chưa hoàn tất xác thực OTP kích hoạt.
  - `403 Forbidden` — `ACCOUNT_INACTIVE`: Tài khoản bị tạm khóa bởi quản trị viên.

---

### 2.5. Làm mới Access Token (`POST /api/v1/auth/refresh`)
- **Mục đích**: Thực hiện xoay vòng Refresh Token (Token Rotation), cấp Access Token mới và thay thế Refresh Token cũ bằng token mới.
- **Yêu cầu xác thực**: Refresh Token nằm trong Cookie `nexus_refresh_token`.
- **Phản hồi Thành công (200 OK)**:
  - **Set-Cookie Header**: Chứa Refresh Token mới đã xoay vòng.
  - **Response Body**: Trả về `AuthResponse` với `accessToken` mới và thông tin người dùng.
- **Mã lỗi có thể xảy ra**:
  - `401 Unauthorized` — `UNAUTHORIZED`: Không tìm thấy cookie hoặc token hết hạn.
  - `401 Unauthorized` — `TOKEN_REUSE_DETECTED`: Phát hiện token cũ đã xoay vòng bị sử dụng lại (kích hoạt hủy toàn bộ phiên).

---

### 2.6. Đăng xuất (`POST /api/v1/auth/logout`)
- **Mục đích**: Vô hiệu hóa phiên làm việc của Refresh Token trong cơ sở dữ liệu và xóa cookie trên trình duyệt khách.
- **Phản hồi Thành công (200 OK)**:
  - **Set-Cookie Header**: `nexus_refresh_token=; Path=/api/v1/auth; Max-Age=0; HttpOnly; SameSite=Lax`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Đăng xuất thành công.",
  "data": "Đăng xuất thành công.",
  "timestamp": "...",
  "correlationId": "..."
}
```

---

## 3. Danh mục API Quản lý Người dùng & KYC

### 3.1. Lấy thông tin người dùng hiện tại (`GET /api/v1/users/me`)
- **Mục đích**: Lấy thông tin cá nhân và quyền hạn của người dùng đang đăng nhập.
- **Yêu cầu xác thực**: Bắt buộc — Header `Authorization: Bearer <accessToken>`.
- **Phản hồi Thành công (200 OK)**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Lấy thông tin người dùng thành công",
  "data": {
    "id": "usr-buyer-01",
    "name": "Nguyễn Thị Sưu Tầm",
    "email": "buyer@nexus.vn",
    "role": "BUYER",
    "roles": ["BUYER"],
    "verified": true,
    "identityStatus": "NONE",
    "buyerScore": 100,
    "sellerScore": 100,
    "provisionalOd01Notice": true
  },
  "timestamp": "...",
  "correlationId": "..."
}
```
- **Mã lỗi có thể xảy ra**:
  - `401 Unauthorized`: Token không hợp lệ, hết hạn, hoặc được phát hành trước khi phiên bị vô hiệu hóa (`sessions_invalidated_at`).

---

### 3.2. Nộp hồ sơ định danh KYC (`POST /api/v1/kyc/identity`)
- **Mục đích**: Buyer gửi thông tin CCCD/Hộ chiếu để yêu cầu cấp quyền Người bán (SELLER).
- **Yêu cầu xác thực**: Bắt buộc — Vai trò `BUYER`.
- **Request Headers**: `Authorization: Bearer <accessToken>`, `Content-Type: application/json`
- **Request Body**:
```json
{
  "fullName": "Nguyễn Thị Sưu Tầm",
  "address": "123 Nguyễn Huệ, Quận 1, TP Hồ Chí Minh",
  "documentType": "CCCD",
  "documentNumber": "012345678901",
  "evidenceUrl": "https://storage.nexus.local/kyc/cccd-mock.jpg"
}
```
- **Phản hồi Thành công (200 OK)**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Nộp hồ sơ định danh KYC thành công. Vui lòng chờ nhân viên kiểm duyệt.",
  "data": {
    "id": "c1f7a4e2-...",
    "userId": "usr-buyer-01",
    "fullName": "Nguyễn Thị Sưu Tầm",
    "address": "123 Nguyễn Huệ, Quận 1, TP Hồ Chí Minh",
    "documentType": "CCCD",
    "documentNumber": "012345678901",
    "evidenceUrl": "https://storage.nexus.local/kyc/cccd-mock.jpg",
    "status": "PENDING",
    "submittedAt": "2026-11-11T05:06:25.100Z"
  },
  "timestamp": "...",
  "correlationId": "..."
}
```

---

### 3.3. Thẩm định hồ sơ KYC (`POST /api/v1/staff/kyc/review`)
- **Mục đích**: Nhân viên thẩm định hoặc Quản trị viên duyệt hoặc từ chối hồ sơ KYC của người dùng.
- **Yêu cầu xác thực**: Bắt buộc — Vai trò `STAFF` hoặc `ADMIN`. Buyer cố tình truy cập sẽ nhận mã lỗi `403 Forbidden`.
- **Request Headers**: `Authorization: Bearer <staffAccessToken>`, `Content-Type: application/json`
- **Request Body (Phê duyệt)**:
```json
{
  "userId": "usr-buyer-01",
  "approve": true,
  "reason": "Hồ sơ CCCD hợp lệ, hình ảnh rõ nét"
}
```
- **Request Body (Từ chối)**:
```json
{
  "userId": "usr-buyer-01",
  "approve": false,
  "reason": "Ảnh chụp CCCD bị mờ, không đọc được số giấy tờ"
}
```
- **Phản hồi Thành công (200 OK)**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Thành công",
  "data": "Duyệt hồ sơ KYC thành công. Đã nâng cấp vai trò Người bán cho tài khoản.",
  "timestamp": "...",
  "correlationId": "..."
}
```
*(Nếu từ chối: `data: "Đã từ chối hồ sơ KYC với lý do: Ảnh chụp CCCD bị mờ, không đọc được số giấy tờ"`)*
- **Tác động dữ liệu khi duyệt**:
  - `identity_profiles.status = 'VERIFIED'`
  - `users.identity_status = 'VERIFIED'`
  - Bổ sung bản ghi `SELLER` vào bảng `user_roles` cho người dùng đó.
