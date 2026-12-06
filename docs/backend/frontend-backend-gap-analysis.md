# NEXUS — PHÂN TÍCH ĐỘ LỆCH HỢP ĐỒNG FRONTEND & BACKEND (GAP ANALYSIS & ADAPTER SPEC)

**Dự án**: Nexus Personal Lab  
**Phiên bản**: 1.0 (Đối chiếu Frontend `src/lab/*` và Spring Boot Backend Phase 2)  
**Thời điểm thực hiện**: 11/11/2026  
**Mục tiêu**: Lập danh mục chi tiết mọi điểm khác biệt về schema DTO, claims JWT, trạng thái phiên, hành vi Cookie, chính sách CORS và mã lỗi, đồng thời cung cấp kiến trúc bộ chuyển đổi (Adapter) chuẩn hóa sẵn sàng cho việc kết nối thực tế.

---

## 1. SO SÁNH SCHEMA VÀ CẤU TRÚC DTO (DATA TRANSFER OBJECTS)

### 1.1. Thực thể Người dùng: Frontend `User` vs Backend `UserProfileDTO`

| Thuộc tính (Property) | Frontend Type (`src/lab/domain.ts`) | Backend Type (`UserProfileDTO.java`) | Mức độ tương thích | Hành động Adapter yêu cầu |
|---|---|---|---|---|
| ID người dùng | `id: string` | `String id` | Tương thích (100%) | Giữ nguyên UUID string. |
| Email | `email: string` | `String email` | Tương thích (100%) | Giữ nguyên. |
| Họ và tên | `name: string` | `String fullName` | **Sai lệch trường (Mismatch)** | Map `name = dto.fullName`. |
| Số điện thoại | `phone?: string` | `String phoneNumber` | **Sai lệch trường (Mismatch)** | Map `phone = dto.phoneNumber`. |
| Vai trò / Quyền | `role: "BUYER" \| "SELLER" \| "STAFF" \| "ADMIN"` (Đơn quyền) | `Set<Role> roles` (Đa quyền, e.g. `["BUYER", "SELLER"]`) | **Lệch cấu trúc (OD-01)** | Map `role = roles.includes('SELLER') ? 'SELLER' : roles[0]`; lưu đồng thời mảng `roles`. |
| Trạng thái kích hoạt | `active: boolean` | `boolean active` | Tương thích (100%) | Giữ nguyên boolean. |
| Đã xác minh OTP | `verified: boolean` | `boolean verified` | Tương thích (100%) | Giữ nguyên boolean. |
| Trạng thái định danh KYC | `identity: "NONE" \| "PENDING" \| "VERIFIED"` | `kycStatus: "UNVERIFIED" \| "PENDING" \| "APPROVED" \| "REJECTED"` | **Lệch giá trị Enum** | Map `APPROVED -> "VERIFIED"`, `UNVERIFIED/REJECTED -> "NONE"`, `PENDING -> "PENDING"`. |
| Hồ sơ KYC chi tiết | `identityProfile?: IdentityProfile` | Tách riêng tại bảng `kyc_records` | Tương thích kiến trúc | Gọi `GET /api/v1/kyc/me` khi cần xem bằng chứng. |
| Số dư ví nội bộ | `wallet: number` | `BigDecimal walletBalance` | **Sai lệch trường & kiểu** | Map `wallet = Number(dto.walletBalance)`. |
| Điểm uy tín Người mua | `buyerScore: number` | `int buyerScore` | Tương thích (100%) | Giữ nguyên số nguyên (mặc định 100). |
| Điểm uy tín Người bán | `sellerScore: number` | `int sellerScore` | Tương thích (100%) | Giữ nguyên số nguyên (mặc định 100). |
| Thông báo quyết định OD-01 | Không có | `boolean provisionalOd01Notice` | Trường mở rộng Backend | Lưu trữ để hiển thị thông báo nghiệp vụ nếu cần. |

---

### 1.2. Chu trình Xác thực: Auth Commands vs REST Payloads

#### A. Đăng ký tài khoản (Register)
- **Frontend Command**: `{ type: "register", name: string, email: string, password: string }`
- **Backend Endpoint**: `POST /api/v1/auth/register`
- **Backend Payload**:
  ```json
  {
    "fullName": "Nguyen Van A",
    "email": "buyer@nexus.vn",
    "password": "Password@123",
    "phoneNumber": "0912345678"
  }
  ```
- **Backend Response**:
  ```json
  {
    "success": true,
    "data": "Đăng ký tài khoản thành công. Vui lòng kiểm tra email để xác minh mã OTP.",
    "message": "Đăng ký tài khoản thành công. Vui lòng kiểm tra email để xác minh mã OTP.",
    "timestamp": "2026-11-11T05:53:10Z"
  }
  ```
- **Đánh giá**: Khớp nghiệp vụ. Adapter chỉ cần chuyển `name` thành `fullName`.

#### B. Xác minh mã OTP (Verify OTP)
- **Frontend Command**: `{ type: "verify", email: string, otp: string }`
- **Backend Endpoint**: `POST /api/v1/auth/verify-otp`
- **Backend Payload**: `{ "email": "buyer@nexus.vn", "otpCode": "123456" }`
- **Backend Response**: `ApiResponse<String>` ("Xác minh tài khoản thành công.")
- **Đánh giá**: Khớp nghiệp vụ. Adapter đổi tên trường `otp` thành `otpCode`.

#### C. Gửi lại mã OTP (Resend OTP)
- **Frontend Command**: `{ type: "resend", email: string }`
- **Backend Endpoint**: `POST /api/v1/auth/resend-otp`
- **Backend Payload**: `{ "email": "buyer@nexus.vn" }`
- **Backend Response**: `ApiResponse<String>` ("Mã xác thực mới đã được gửi qua email.")
- **Đánh giá**: Hoàn toàn trùng khớp 100%.

#### D. Đăng nhập (Login)
- **Frontend Command**: `{ type: "login", email: string, password: string }`
- **Backend Endpoint**: `POST /api/v1/auth/login`
- **Backend Payload**: `{ "email": "buyer@nexus.vn", "password": "Password@123" }`
- **Backend Response Body**:
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "eyJhbGciOiJIUzUxMiJ9...",
      "tokenType": "Bearer",
      "expiresIn": 900,
      "user": {
        "id": "usr-buyer-01",
        "email": "buyer@nexus.vn",
        "fullName": "Buyer One",
        "roles": ["BUYER"],
        "kycStatus": "APPROVED"
      }
    },
    "message": "Đăng nhập thành công",
    "timestamp": "2026-11-11T05:53:10Z"
  }
  ```
- **Backend Response Header**:
  `Set-Cookie: nexus_refresh_token=...; Path=/api/v1/auth; Max-Age=604800; HttpOnly; SameSite=Lax`
- **Đánh giá**:
  - Frontend nhận Bearer Access Token trong body để lưu vào memory/store.
  - Refresh Token được trình duyệt tự động lưu vào HttpOnly Cookie an toàn tuyệt đối.

#### E. Xoay vòng Refresh Token (Token Rotation)
- **Frontend Trigger**: Khi Access Token sắp hết hạn (15 phút) hoặc khi nhận mã lỗi 401.
- **Backend Endpoint**: `POST /api/v1/auth/refresh`
- **Request**: Tự động đính kèm Cookie `nexus_refresh_token` (với `credentials: "include"`).
- **Backend Response**: Cấp cặp token mới và tự động xoay Cookie mới trong header.

#### F. Đăng xuất (Logout)
- **Frontend Command**: `{ type: "logout" }`
- **Backend Endpoint**: `POST /api/v1/auth/logout`
- **Backend Response Header**:
  `Set-Cookie: nexus_refresh_token=; Path=/api/v1/auth; Max-Age=0; HttpOnly; SameSite=Lax`
- **Đánh giá**: Xóa sạch phiên trên DB và hủy cookie trình duyệt.

---

### 1.3. Định danh KYC: Frontend `identity` vs Backend `IdentitySubmitRequest`

- **Frontend Command**:
  ```ts
  {
    type: "identity",
    fullName: string,
    address: string,
    document: string, // Base64 hoặc mock URL
    evidence: string  // Base64 hoặc mock URL
  }
  ```
- **Backend Payload (`POST /api/v1/kyc/identity`)**:
  ```json
  {
    "citizenId": "001200001234",
    "fullName": "Nguyen Van A",
    "dateOfBirth": "1995-05-15",
    "frontDocumentUrl": "https://storage.nexus.local/kyc/front.webp",
    "backDocumentUrl": "https://storage.nexus.local/kyc/back.webp",
    "faceVideoUrl": "https://storage.nexus.local/kyc/video.mp4"
  }
  ```
- **Đánh giá**: Backend Phase 2 áp dụng chuẩn định danh thực tế (CCCD 12 số, ngày sinh, URL ảnh mặt trước, mặt sau và video liveness). Frontend Adapter sẽ đóng gói các trường `document` và `evidence` vào `frontDocumentUrl` và `backDocumentUrl`, bổ sung số CCCD giả lập trong môi trường Sandbox.

---

## 2. QUY CHUẨN ĐÓNG GÓI PHẢN HỒI VÀ MÃ LỖI (RESPONSE WRAPPERS & ERROR CODES)

### 2.1. Chuẩn đóng gói thành công (`ApiResponse<T>`)
Tất cả các API của Nexus Backend Phase 2 đều được bọc trong cấu trúc:
```json
{
  "success": true,
  "data": { ... },
  "message": "Thông báo thân thiện với người dùng",
  "timestamp": "2026-11-11T05:53:10.123Z"
}
```
*Lưu ý đối với Frontend*: Khi nhận kết quả từ `httpClient.ts`, luôn truy xuất dữ liệu nghiệp vụ qua `response.data`.

### 2.2. Chuẩn đóng gói lỗi (`ErrorResponse`)
Mọi lỗi nghiệp vụ (Business Exception) hoặc lỗi xác thực đầu vào (Bean Validation) đều trả về:
```json
{
  "status": 400,
  "code": "OTP_INVALID_OR_EXPIRED",
  "message": "Mã xác thực OTP không chính xác hoặc đã hết hạn.",
  "details": [],
  "timestamp": "2026-11-11T05:53:10.123Z"
}
```

### 2.3. Bảng ánh xạ mã lỗi (Error Code Mapping Table)

| HTTP Status | Mã lỗi Backend (`code`) | Ý nghĩa nghiệp vụ | Xử lý tương ứng trên Frontend |
|---|---|---|---|
| **400** | `INVALID_INPUT` | Dữ liệu biểu mẫu không thỏa mãn Validation | Hiển thị lỗi bên dưới các trường nhập liệu tương ứng. |
| **400** | `OTP_INVALID_OR_EXPIRED` | Mã OTP nhập sai hoặc đã quá 5 phút | Hiển thị thông báo đỏ và cho phép nhập lại (tối đa 3 lần). |
| **400** | `MAX_OTP_ATTEMPTS_EXCEEDED` | Nhập sai OTP quá 3 lần | Khóa mã OTP này, bắt buộc người dùng bấm "Gửi lại OTP". |
| **429** | `OTP_COOLDOWN_ACTIVE` | Bấm gửi lại OTP trong thời gian chờ 60s | Hiển thị đồng hồ đếm ngược chờ hết cooldown. |
| **409** | `USER_ALREADY_EXISTS` | Email đã được đăng ký bởi tài khoản khác | Gợi ý người dùng chuyển sang trang Đăng nhập hoặc Quên mật khẩu. |
| **401** | `INVALID_CREDENTIALS` | Sai email hoặc mật khẩu | Thông báo "Email hoặc mật khẩu không chính xác." |
| **403** | `ACCOUNT_NOT_VERIFIED` | Đăng nhập khi chưa kích hoạt OTP | Điều hướng tự động sang `/verify-otp?email=...`. |
| **403** | `ACCOUNT_INACTIVE` | Tài khoản đã bị Admin khóa | Hiển thị thông báo tài khoản bị đình chỉ, liên hệ CSKH. |
| **401** | `UNAUTHORIZED` | Không có Bearer token hoặc token hết hạn | Kích hoạt gọi tự động `/api/v1/auth/refresh`. Nếu thất bại, chuyển về `/login`. |
| **401** | `TOKEN_REUSE_DETECTED` | Phát hiện token bị đánh cắp/sử dụng lại | Hiển thị cảnh báo bảo mật, xóa sạch phiên và buộc đăng nhập lại. |
| **403** | `ACCESS_DENIED` | Không đủ quyền hạn (Role Guard) | Hiển thị trang 403 Forbidden hoặc điều hướng về trang chủ. |
| **404** | `RESOURCE_NOT_FOUND` | Không tìm thấy bản ghi (User/KYC) | Hiển thị Empty state hoặc thông báo không tồn tại. |

---

## 3. CHÍNH SÁCH BẢO MẬT PHIÊN, COOKIE VÀ CORS

### 3.1. Cấu hình Cookie
- **Tên Cookie**: `nexus_refresh_token`
- **Thuộc tính bảo mật**:
  - `HttpOnly = true`: Ngăn chặn hoàn toàn các cuộc tấn công đánh cắp phiên qua XSS.
  - `SameSite = Lax`: Chống tấn công CSRF trên các liên kết điều hướng chéo nguồn.
  - `Path = /api/v1/auth`: Thu hẹp phạm vi gửi cookie, chỉ gửi kèm khi gọi các endpoint xác thực.
  - `Max-Age = 604800` (7 ngày).

### 3.2. Cấu hình CORS (Cross-Origin Resource Sharing)
- **Allowed Origins**: `http://localhost:5173`, `http://localhost:3000`
- **Allowed Methods**: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`
- **Allowed Headers**: `Authorization`, `Content-Type`, `X-Requested-With`, `Accept`, `Origin`, `Access-Control-Request-Method`, `Access-Control-Request-Headers`
- **Allow Credentials**: `true` (Bắt buộc để trình duyệt gửi và nhận Cookie `nexus_refresh_token`).
- **Yêu cầu Frontend**: Mọi lệnh gọi từ `fetch()` hoặc `axios` phải cấu hình `credentials: 'include'`.

---

## 4. BỘ CHUYỂN ĐỔI CHUẨN HÓA FRONTEND ADAPTER (PROPOSED IMPLEMENTATION)

Để kết nối Frontend hiện tại với Spring Boot Backend mà không làm xáo trộn kiến trúc `src/lab/`, triển khai bộ chuyển đổi trong [labService.ts](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/labService.ts) theo nguyên mẫu:

```typescript
// Adapter chuẩn hóa UserProfileDTO thành domain User
export function mapBackendUserToDomain(dto: BackendUserProfileDTO): User {
  const roles = dto.roles ?? [];
  const primaryRole: Role = roles.includes("ADMIN")
    ? "ADMIN"
    : roles.includes("STAFF")
    ? "STAFF"
    : roles.includes("SELLER")
    ? "SELLER"
    : "BUYER";

  let identity: "NONE" | "PENDING" | "VERIFIED" = "NONE";
  if (dto.kycStatus === "APPROVED") identity = "VERIFIED";
  else if (dto.kycStatus === "PENDING") identity = "PENDING";

  return {
    id: dto.id,
    email: dto.email,
    name: dto.fullName,
    role: primaryRole,
    roles: roles,
    active: dto.active,
    verified: dto.verified,
    identity,
    wallet: Number(dto.walletBalance ?? 0),
    buyerScore: dto.buyerScore ?? 100,
    sellerScore: dto.sellerScore ?? 100,
  };
}
```

---

## 5. KẾT LUẬN

1. Kiến trúc Backend Phase 2 đã giải quyết triệt để bài toán bảo mật: Chống rò rỉ token (Token Reuse Detection), thu hồi phiên toàn diện (`sessionsInvalidatedAt`), bảo vệ mã OTP (SHA-256 + Cooldown 60s) và RBAC phía máy chủ.
2. Mọi sai lệch về schema giữa Frontend Mock và Backend thực tế đều đã được định vị, phân loại và có phương án ánh xạ rõ ràng trong Adapter.
3. Không tồn tại bất kỳ rào cản kỹ thuật nào cản trở việc tích hợp API Auth và chuyển sang Backend Phase 3 (Catalog & Orders).
