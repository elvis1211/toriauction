# BÁO CÁO LOẠI BỎ MÃ NGHIỆP VỤ KỸ THUẬT KHỎI GIAO DIỆN NGƯỜI DÙNG — v0.7

**Mục tiêu:** Loại bỏ hoàn toàn các mã kỹ thuật nội bộ (`BR-AUC-*`, `BR-BID-*`, `BR-DEP-*`, `BR-RET-*`, `BR-REP-*`, `ACTOR-EXCL-*`, `KYC-REQ-*`, `Sprint *`, raw enum chưa dịch) khỏi toàn bộ giao diện Public, Auth, Buyer, Seller và tiêu đề chính; đồng thời vẫn giữ nguyên toàn bộ mã `BR-*` trong Backend logic, Flyway specs, test tự động và tài liệu đặc tả.

---

## 1. Kiến trúc Presentation Mapping Layer

Đã tạo mới lớp chuyển đổi tập trung tại [statusMapper.ts](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/frontend/src/shared/presentation/statusMapper.ts), phân biệt ngữ cảnh rõ ràng theo từng nghiệp vụ:

- **`mapKycStatus(status)`**: Phân biệt `PENDING` là *"Đang chờ thẩm định hồ sơ"* (tone `warning`), `VERIFIED` là *"Đã xác minh danh tính"*, `REJECTED` là *"Hồ sơ cần bổ sung"*.
- **`mapOrderStatus(status)`**: `PAYMENT_PENDING`/`AWAITING_PAYMENT` → *"Đang chờ thanh toán"*; `AWAITING_SELLER` → *"Chờ người bán xác nhận"*; `DELIVERED` → *"Đã giao hàng"*; `CANCELLED` → *"Đã hủy đơn hàng"*.
- **`mapAuctionStatus(status)`**: `UNSOLD` → *"Đấu giá không thành công"*; `DEFAULTED` → *"Quá hạn thanh toán"*; `LIVE` → *"Đang diễn ra"*.
- **`mapDepositStatus(status)`**: `LOCKED`/`DEPOSIT_LOCKED` → *"Tiền cọc đang được tạm giữ"*; `RETURNED` → *"Đã hoàn trả tiền cọc"*; `APPLIED` → *"Đã khấu trừ vào đơn thanh toán"*; `FORFEITED` → *"Đã thu hồi cọc"*.
- **`mapWalletTxType(kind)`**: Chuẩn hóa toàn bộ giao dịch ví (loại bỏ chữ `"mô phỏng"`).
- **`mapRoleLabel(role)`**, **`mapStaffGroupLabel(group)`**, **`mapSecurityEventType(eventType)`**, **`mapTaskStatus(status)`**.
- **`stripTechnicalCodes(text)`**: Hàm làm sạch dự phòng cho các chuỗi mô tả động trả về từ Backend (như lý do từ chối hoặc log biến động điểm uy tín cũ) để đảm bảo giao diện không bao giờ in mã `[BR-...]` ra màn hình khách hàng.

---

## 2. Danh sách Các Màn hình Đã Dọn Sạch Mã Kỹ Thuật

| Khu vực | File đã chỉnh sửa | Thay đổi thực hiện |
|---|---|---|
| Public | `features/public/auction-rules/AuctionRules.tsx`, `about/AboutAkatsuki.tsx`, `help/HelpCenter.tsx`, `policies/PlatformPolicies.tsx` | Viết lại thành giải thích quy chế bằng ngôn ngữ phổ thông (cọc 10%, gia hạn +3 phút khi có giá mới trong 10 phút cuối, hạn thanh toán 24 giờ, giữ tiền 7 ngày hậu mãi); không còn một mã `BR-*` nào. |
| Auth | `features/auth/pages/BuyerRegister.tsx`, `SellerRegister.tsx`, `LoginLanding.tsx`, `RegisterLanding.tsx` | Thay toàn bộ thông báo tách biệt cổng bằng giải thích minh bạch quyền lợi Buyer và Seller, gỡ bỏ `ACTOR-EXCL-*` và `KYC-REQ-*`. |
| Buyer | `features/buyer/auction/AuctionDetailPage.tsx`, `wallet/WalletPage.tsx` | Dùng `<StatusBadge />` + `mapDepositStatus` / `mapWalletTxType`; bỏ toàn bộ nhãn `mô phỏng` và mã `BR-*`. |
| Seller | `features/seller/consignment/ConsignmentModal.tsx`, `finance/SellerFinanceOverview.tsx`, `onboarding/SellerOnboardingPage.tsx`, `products/ProductCreateForm.tsx` | Bỏ mã `BR-*` và `KYC-REQ-*`; ràng buộc nút dữ liệu mẫu sau `MOCK_MODE`. |
| Staff & Admin | `features/staff/auction/AuctionStaffCenter.tsx`, `finance/FinanceStaffCenter.tsx`, `features/admin/AdminWorkspace.tsx` | Thay thế câu giải thích có mã `BR-*` bằng diễn giải nghiệp vụ trực tiếp; tách riêng dữ liệu kỹ thuật của Admin. |
| Lab Legacy | `lab/ui.tsx`, `lab/context.tsx`, `lab/pages/Operations.tsx`, `lab/pages/AboutAkatsuki.tsx`, `AuctionRules.tsx`, `BuyerRegister.tsx`, `HelpCenter.tsx`, `PlatformPolicies.tsx`, `RegisterLanding.tsx`, `SellerRegister.tsx`, `Auth.tsx` | Đồng bộ dọn nhãn `mô phỏng`, `mock`, `PERSONAL LAB` và mã `custody = "NEXUS"`. |

---

## 3. Kiểm chứng Bắt buộc

1. **Static Scan (`Select-String`):** Không còn bất kỳ mã `BR-*`, `ACTOR-EXCL-*`, `KYC-REQ-*`, `Sprint A/B/C` nào trong code render UI của `frontend/src` (chỉ còn lại biểu thức regex làm sạch bên trong `statusMapper.ts` và chú thích code).
2. **Playwright DOM Scan:** Duyệt 13 trang Public & Auth + tất cả màn hình Profile cho 4 vai trò đều cho **0** phát hiện mã nghiệp vụ kỹ thuật trong `document.body.innerText`.
3. **Backend giữ nguyên spec:** Toàn bộ logic và comment `BR-*` ở Backend Java & test tích hợp (117/117 unit/integration tests) được bảo toàn nguyên vẹn.
