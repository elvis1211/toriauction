# BÁO CÁO CHUẨN HÓA DASHBOARD & ĐIỀU HƯỚNG THEO VAI TRÒ — v0.7

**Phạm vi:** [Shell.tsx](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/frontend/src/lab/Shell.tsx), [AppRouter.tsx](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/frontend/src/app/router/AppRouter.tsx), [labService.ts](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/frontend/src/lab/services/labService.ts), [StaffHub.tsx](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/frontend/src/features/staff/StaffHub.tsx), [WalletPage.tsx](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/frontend/src/features/buyer/wallet/WalletPage.tsx).

---

## 1. Tách Biệt Điều Hướng & Quyền Hạn Theo Từng Actor (`Shell.tsx` & `AppRouter.tsx`)

| Vai trò | Điều hướng Chính (Header Nav) | Giỏ hàng (`/cart`) | Lối tắt Hồ sơ | Nguyên tắc Tách biệt |
|---|---|---|---|---|
| **Khách (Chưa đăng nhập)** | Marketplace, Đấu giá, Quy chế Đấu giá, Trợ giúp, Về Akatsuki | Có (ẩn số lượng 0 / dẫn về cart) | Đăng nhập / Tham gia Nexus | Nút Lab ẩn hoàn toàn ở Real Mode. |
| **Buyer (`BUYER`)** | Marketplace, Đấu giá, Quy chế, Đơn hàng, Ví, Thông báo, Trợ giúp | **Có** | `/account/profile` (chữ rõ `"Hồ sơ"`) | Tập trung mua sắm, đặt cọc, theo dõi đơn & ví. |
| **Seller (`SELLER`)** | Kênh Người Bán, Marketplace, Đấu giá, Ví & Doanh thu, Hồ sơ Cửa hàng, Thông báo | **Đã ẩn hoàn toàn** (`canShop = !user \|\| user.role === "BUYER"`) | `/seller/profile` & `/account/profile` | Đã xóa bỏ mục `"Đơn mua cá nhân"` và giỏ hàng Buyer khỏi thanh điều hướng Seller. Không hỗ trợ chuyển vai trò thành Buyer. |
| **Staff (`STAFF`)** | Trung tâm Vận hành / CSKH, Thông báo, Xem Marketplace, Xem Đấu giá | **Không có** | `/staff/profile` | Chỉ hiển thị đúng các tab thuộc `staffGroups` được Admin cấp quyền; bổ sung thanh hiển thị nhóm quyền hiệu lực trong `StaffHub.tsx`. |
| **Admin (`ADMIN`)** | Bảng Quản trị, Thông báo, Xem Marketplace, Xem Đấu giá | **Không có** | `/admin/profile` | Toàn bộ danh sách tài khoản, nhật ký kiểm toán và thao tác khóa/mở khóa tài khoản lấy trực tiếp từ Backend API. |

---

## 2. Đồng Bộ Dữ Liệu Thật Ở Real Mode (`labService.ts`)

1. **Loại bỏ ô nhiễm dữ liệu `seed()` trong Real Mode:** `real.snapshot()` không còn dùng mảng `users`, `orders`, `deposits`, `ledger`, `refunds`, `audit`, `notifications` từ `localStorage`/`seed()` khi chạy Real Mode.
2. **Nạp Capabilities & Quyền Staff thật:** Sau `authApi.getMe()`, `real.snapshot()` gọi `authApi.getCapabilities()` để gán `groups = staffGroups` chính xác cho Staff/Admin.
3. **Ví Buyer & Quản trị Admin thật:**
   - Với `BUYER`: Gọi `auctionApi.buyerGetWallet()` để cập nhật số dư ví khả dụng và khóa cọc thật.
   - Với `ADMIN`: Gọi `profileApi.adminGetAllUsers()` và `profileApi.adminGetAuditLogs()`, đồng thời ánh xạ lệnh `userActive` tới `PATCH /api/v1/users/{id}/active`.
