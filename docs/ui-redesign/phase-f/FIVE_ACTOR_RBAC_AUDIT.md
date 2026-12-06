# TORII — PHASE F: FIVE-ACTOR RBAC & MULTI-ROLE AUDIT

- **Ngày kiểm toán:** 20/11/2026
- **Phạm vi:** Xác minh đầy đủ 5 vai trò chính (`GUEST`, `BUYER`, `SELLER`, `STAFF` với 5 nhóm quyền `REVIEW / AUCTION / OPERATIONS / SUPPORT / FINANCE`, `ADMIN`) cùng hành vi vai trò kép `BUYER + SELLER` và ràng buộc KYC.

---

## 1. Ma trận kiểm chứng 5 vai trò

| Vai trò | Phạm vi được phép | Ràng buộc chặn / Không được phép | Bằng chứng kiểm thử | Phân loại |
| --- | --- | --- | --- | --- |
| **1. GUEST** | `/`, `/products`, `/products/:id`, `/auctions`, `/auctions/:id` (chỉ xem), `/about`, `/help`, `/policies`, `/terms`, `/auction-rules`, `/login*`, `/register*` | Bị chuyển hướng về `/login?next=...` khi truy cập `/cart`, `/checkout`, `/orders`, `/seller`, `/staff`, `/admin`; không thấy nút đặt giá hay khóa cọc | `torii-demo-browser.mjs`, `torii-route-browser.mjs` (24 public routes × 7 widths), `verify-phase-d.mjs`, `verify-phase-e.mjs` | **PASS — Real Backend** & **PASS — Mock Mode** |
| **2. BUYER** | `/products`, `/products/:id` (thêm giỏ, mua ngay), `/cart`, `/checkout`, `/checkout/vnpay-return`, `/orders`, `/orders/:id`, `/auctions/:id` (đọc `AUCTION_RULES`, khóa cọc, đặt giá, mua ngay khi đủ điều kiện), `/wallet`, `/account/profile` | Bị chặn `"Không có quyền truy cập"` tại `/seller`, `/staff`, `/admin`; chặn tự vượt giá cao nhất (`HIGHEST_BIDDER_CANNOT_OUTBID_SELF`); chặn mua ngay trước khi khóa cọc (`BUG-F-001` đã sửa đồng bộ FE+BE) | `torii-demo-browser.mjs`, `commerce-regression.mjs`, `torii-route-browser.mjs` (`buyer01`), `AuctionIntegrationTest`, `phase3-authorization-negative.test.ts` (29 tests) | **PASS — Real Backend** & **PASS — Mock Mode** |
| **3. SELLER** | `/seller` (`?tab=inventory\|consignment\|orders\|finance`), `/seller/onboarding` (dark theme), `/seller/profile`, `/orders/:id` (đơn bán của mình), xem `/products` & `/auctions` ở chế độ quan sát | Bị chặn mua hàng (`ACTOR-EXCL`), bị khóa đặt cọc/đặt giá trên `/auctions/:id` (hiện thẻ chế độ quan sát), chuyển hướng `/orders` → `/seller?tab=orders`, bị chặn thao tác sản phẩm/ký gửi của Seller khác (`403 ACCESS_DENIED`), bị chặn `/staff` & `/admin` | `torii-demo-browser.mjs`, `torii-route-browser.mjs` (`seller01`), `verify-phase-d.mjs`, `verify-phase-e.mjs`, `phase-e-seller.test.ts`, `ProductCatalogIntegrationTest` | **PASS — Real Backend** & **PASS — Mock Mode** |
| **4. STAFF (5 nhóm)** | `/staff`, `/staff/profile`, và đúng trung tâm nhóm được cấp (`REVIEW`, `AUCTION`, `OPERATIONS`, `SUPPORT`, `FINANCE`) | Nhân sự ngoài nhóm `AUCTION` bị từ chối hủy phiên (`AUCTION_CANCEL` → 403 trong `AuctionIntegrationTest`); nhân sự ngoài nhóm `REVIEW` bị chặn nhận task kiểm duyệt (`StaffTaskQueueIntegrationTest`); không có quyền mua/đặt giá; **không bị áp theme Washi** | `torii-demo-browser.mjs`, `torii-route-browser.mjs` (`review01`, `auction01`, `operations01`, `support01`, `finance01`), `StaffTaskQueueIntegrationTest`, `verify-phase-e.mjs` | **PASS — Real Backend** & **PASS — Mock Mode** |
| **5. ADMIN** | `/admin`, `/admin/profile`, quản trị danh mục, tài khoản, phân quyền, chính sách | Không bị áp theme Washi; không mua hàng/đặt giá | `torii-demo-browser.mjs`, `torii-route-browser.mjs` (`admin01`), `ProductCatalogIntegrationTest`, `verify-phase-e.mjs` | **PASS — Real Backend** & **PASS — Mock Mode** |

---

## 2. Xác minh chi tiết các tình huống bảo mật & phân quyền

- **Phân quyền ở Backend không chỉ dựa vào ẩn nút FE:**
  - `SellerProductController`, `SellerConsignmentController`, `SellerOrderController` đều khóa `@PreAuthorize("hasRole('SELLER')")` và kiểm tra quyền sở hữu `product.getSellerId().equals(sellerId)` / `cr.getSellerId().equals(sellerId)`.
  - `AuctionServiceImpl` kiểm tra cả vai trò `BUYER` lẫn quy tắc tách bạch `ACTOR-EXCL` (tài khoản có vai trò `SELLER` bị từ chối đặt giá, và chủ sở hữu sản phẩm bị chặn `SHILL_BIDDING_FORBIDDEN` / `SELF_PURCHASE_FORBIDDEN`).
  - `phase3-authorization-negative.test.ts` (**29/29 PASS**) xác minh các kịch bản từ chối quyền chéo vai trò.
- **Vai trò kép `BUYER + SELLER` & Cổng đăng nhập:**
  - Tài khoản demo seed `seller@nexus.lab` mang `roles: ["BUYER", "SELLER"]`; `<Guard roles={...}>` trong `Shell.tsx` đối chiếu theo `user.roles` đồng thời `WashiShell` và các trang nghiệp vụ đối chiếu đúng vai trò cổng đang hoạt động (`user.role`).
- **Ràng buộc KYC của Seller:**
  - `SellerWorkspace.tsx` và `ConsignmentModal.tsx` kiểm tra `isKycVerified = u?.identityStatus === "VERIFIED" || u?.identity === "VERIFIED"`, hiển thị cảnh báo KYC và lối tắt `/seller/onboarding` khi chưa xác thực.
  - `/seller/onboarding` giữ nguyên ngoài phạm vi Washi (`!isWashiRoute("/seller/onboarding")`) và đã sửa lỗi `BUG-F-004` trong Mock Mode.
- **Xử lý phiên, làm mới trang & HTTP `401`/`403`:**
  - Đã kiểm tra lan truyền lỗi `400/401/403/404/409/422` trong `phase-e-seller.test.ts` và luồng điều hướng trực tiếp URL có lưu `?next=...` trong `Guard` (`Shell.tsx`) cũng như lưu trạng thái `vnpayReturnSearch` cho `/checkout/vnpay-return`.
