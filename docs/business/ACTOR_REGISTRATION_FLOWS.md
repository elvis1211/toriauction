# QUY TRÌNH ĐĂNG KÝ VÀ KHỞI TẠO TÀI KHOẢN TÁC NHÂN
## ACTOR REGISTRATION & ONBOARDING WORKFLOWS — AKATSUKI v0.7

- **Tài liệu:** Thiết kế Chi tiết Luồng Đăng ký, Xác minh và Phân quyền Tác nhân
- **Ngày lập:** 2026-11-12

---

## 1. CỔNG ĐĂNG KÝ TỔNG QUAN (REGISTRATION LANDING: `/register`)

Khi người dùng chưa đăng nhập truy cập `/register`, hệ thống hiển thị trang đích phân định 2 cánh cổng rõ ràng:

```
                  ┌───────────────────────────────┐
                  │    CỔNG ĐĂNG KÝ AKATSUKI      │
                  │         (/register)           │
                  └──────────────┬────────────────┘
                                 │
                 ┌───────────────┴───────────────┐
                 ▼                               ▼
     ┌───────────────────────┐       ┌───────────────────────┐
     │   ĐĂNG KÝ NGƯỜI MUA   │       │   ĐĂNG KÝ NGƯỜI BÁN   │
     │   (/register/buyer)   │       │   (/register/seller)  │
     ├───────────────────────┤       ├───────────────────────┤
     │ • Mua sắm trực tiếp   │       │ • Đăng bán sản phẩm   │
     │ • Tham gia đấu giá    │       │ • Kho hàng độc lập    │
     │ • Đặt cọc & Trả giá   │       │ • Ký gửi Online/Prem  │
     │ • Theo dõi đơn & ví   │       │ • Quản lý doanh thu   │
     ├───────────────────────┤       ├───────────────────────┤
     │ ⚠️ CẢNH BÁO QUY CHẾ:  │       │ ⚠️ CẢNH BÁO QUY CHẾ:  │
     │ Tài khoản Buyer KHÔNG │       │ Tài khoản Seller      │
     │ được đăng bán hoặc    │       │ KHÔNG được tham gia   │
     │ chuyển thành Seller!  │       │ đấu giá mua hàng!     │
     └───────────────────────┘       └───────────────────────┘
```

*Lưu ý an ninh:* Tuyệt đối không cung cấp tùy chọn đăng ký tài khoản Nhân viên (`STAFF`) hoặc Quản trị viên (`ADMIN`) tại các trang công khai.

---

## 2. LUỒNG ĐĂNG KÝ NGƯỜI MUA (BUYER REGISTRATION: `/register/buyer`)

```mermaid
sequenceDiagram
    autonumber
    actor Guest as Khách (Guest)
    participant Web as Frontend (/register/buyer)
    participant Auth as Auth Service
    participant DB as PostgreSQL DB
    participant Mail as Email Service

    Guest->>Web: Nhập Tên, Email, Mật khẩu
    Guest->>Web: Tự chọn checkbox Đồng ý Điều khoản & Chính sách quyền riêng tư
    Web->>Auth: POST /api/v1/auth/register/buyer
    Auth->>DB: Kiểm tra Email duy nhất
    Auth->>DB: Tạo User (Role: BUYER, Verified: FALSE)
    Auth->>DB: Lưu Policy Acceptance (TERMS_OF_SERVICE, BUYER_RULES)
    Auth->>DB: Tạo mã OTP 6 chữ số (TTL 300s)
    Auth->>Mail: Gửi Email chứa mã OTP
    Auth-->>Web: 200 OK (Chờ xác minh OTP)
    Web->>Web: Chuyển hướng sang màn hình Xác thực OTP
    Guest->>Web: Nhập mã OTP 6 chữ số
    Web->>Auth: POST /api/v1/auth/verify-otp
    Auth->>DB: Đánh dấu User Verified = TRUE
    Auth-->>Web: 200 OK (Kích hoạt thành công)
    Web->>Web: Chuyển hướng tới Cổng Người mua (/login/buyer)
    Guest->>Web: Đăng nhập thành công -> Buyer Welcome Guide -> Buyer Dashboard
```

---

## 3. LUỒNG ĐĂNG KÝ NGƯỜI BÁN (SELLER REGISTRATION: `/register/seller`)

Quy trình đăng ký Người bán trải qua các giai đoạn kiểm soát tư cách nghiêm ngặt:

```
[1. Điền thông tin Người bán & Chấp thuận Quy chế Người bán]
                     │
                     ▼
[2. Xác thực Email qua mã OTP 6 chữ số] ────> Trạng thái: EMAIL_VERIFIED
                     │
                     ▼
[3. Đăng nhập Cổng Người bán (/login/seller)]
                     │
                     ▼
[4. Nộp hồ sơ định danh KYC (CCCD/Hộ chiếu/Địa chỉ kho)] ────> Trạng thái: IDENTITY_PENDING
                     │
                     ▼
[5. Nhân viên REVIEW thẩm định hồ sơ]
                     ├── (Không đạt) ──> Trạng thái: REJECTED (Yêu cầu sửa hồ sơ)
                     └── (Phê duyệt) ──> Trạng thái: IDENTITY_VERIFIED & SELLER_ELIGIBLE
                     │
                     ▼
[6. Kích hoạt Kho hàng & Cho phép Đăng sản phẩm] ────> Trạng thái: SELLER_TRADING_ENABLED
```

*Quy tắc nghiệp vụ:* Trong thời gian chờ phê duyệt định danh (`IDENTITY_PENDING`), Người bán có thể truy cập Seller Dashboard để tìm hiểu hướng dẫn, nhưng nút "Thêm sản phẩm" và API tạo sản phẩm `POST /api/v1/seller/products` bị khóa hoàn toàn.

---

## 4. LUỒNG ĐĂNG NHẬP NỘI BỘ (INTERNAL LOGIN: `/internal/login`)

1. **Đối tượng:** Chỉ dành cho nhân sự thuộc 5 nhóm chuyên trách (`REVIEW`, `AUCTION`, `OPERATIONS`, `SUPPORT`, `FINANCE`) và Quản trị viên (`ADMIN`).
2. **Cơ chế Điều hướng Thông minh (Workspace Routing):**
   - Sau khi xác thực danh tính hợp lệ, hệ thống kiểm tra các nhóm quyền của nhân sự và điều hướng thẳng tới Không gian làm việc tương ứng:
     - Nhóm `REVIEW` $\rightarrow$ Điều hướng tới `/staff/review`.
     - Nhóm `AUCTION` $\rightarrow$ Điều hướng tới `/staff/auction`.
     - Nhóm `OPERATIONS` $\rightarrow$ Điều hướng tới `/staff/operations`.
     - Nhóm `SUPPORT` $\rightarrow$ Điều hướng tới `/staff/support`.
     - Nhóm `FINANCE` $\rightarrow$ Điều hướng tới `/staff/finance`.
     - Nhóm `ADMIN` $\rightarrow$ Điều hướng tới `/admin`.
   - Nhân sự được cấp nhiều nhóm có thể sử dụng thanh chuyển đổi không gian làm việc (Workspace Switcher).
3. **Từ chối Khách hàng:** Nếu một tài khoản `BUYER` hoặc `SELLER` cố tình đăng nhập qua `/internal/login`, hệ thống lập tức thông báo:  
   *"Tài khoản thương mại không có quyền truy cập Cổng Điều hành Nội bộ. Vui lòng sử dụng Cổng Khách hàng phù hợp."*
