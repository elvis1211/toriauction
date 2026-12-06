# TORII — PHASE F: DEFECT & BUG REGISTER

- **Ngày cập nhật:** 20/11/2026
- **Tổng số lỗi phát hiện trong Phase F:** **6 lỗi thực tế** (`0` P0, `3` P1, `3` P2, `0` P3)
- **Trạng thái xử lý:** **6/6 đã sửa & xác minh hồi quy** (`0` P0 mở, `0` P1 mở, `0` P2 mở trong phạm vi frontend Phase A–E)

---

## 1. Bảng đăng ký lỗi phát hiện & đã khắc phục trong Phase F

| Mã lỗi | Mức độ | Tệp ảnh hưởng | Mô tả & Nguyên nhân gốc | Cách sửa tối thiểu | Xác minh | Trạng thái |
| --- | :---: | --- | --- | --- | --- | :---: |
| **BUG-F-001** | **P1** | `frontend/src/features/buyer/auction/AuctionDetailPage.tsx` | Nút `Mua ngay với giá cố định` hiển thị cho Buyer ngay cả khi chưa khóa cọc (`!auction.hasUserDeposited`), trái với `AuctionServiceImpl.java:404-407` (trả lỗi `INSUFFICIENT_DEPOSIT_BALANCE`). Đồng thời `quickBids` chưa lọc các gợi ý giá `>= buyNowPrice` (trái `AuctionServiceImpl.java:309`). | Ràng buộc hiển thị nút Mua ngay thêm `auction.hasUserDeposited`; lọc `quickBids` giữ `amount < auction.buyNowPrice`. | `phase-f-regression.test.ts` #1, `torii-demo-browser.mjs` (Real Backend) | **FIXED** |
| **BUG-F-003** | **P2** | `frontend/src/features/seller/SellerWorkspace.tsx` | KPI uy tín dùng `u?.sellerScore || 100`, làm hiển thị sai `100 / 100` khi backend chưa trả điểm (`undefined`/`null`) hoặc khi điểm bằng `0`. | Đổi sang `typeof u?.sellerScore === "number" ? \`${u.sellerScore} / 100\` : "Chưa có dữ liệu"`. | `phase-f-regression.test.ts` #3, `verify-phase-e.mjs` | **FIXED** |
| **BUG-F-004** | **P2** | `frontend/src/features/seller/onboarding/SellerOnboardingPage.tsx` | Import `MOCK_MODE` nhưng bỏ sót nhánh `if (MOCK_MODE)` trong `fetchKycProfile()`, gây 2 lỗi proxy Vite `500` trên `/seller/onboarding` khi chạy Mock Mode với backend tắt, đồng thời thiếu fallback `user?.identity`. | Bổ sung nhánh `if (MOCK_MODE)` thoát sớm trong `fetchKycProfile()` và đọc `user?.identity` làm fallback; không thay đổi nhánh Real Mode hay giao diện tối. | `phase-f-regression.test.ts` #4, `verify-phase-e.mjs` (`consoleErrors: []`) | **FIXED** |
| **BUG-F-005** | **P1** | `frontend/src/features/buyer/discovery/Discovery.tsx` | Thanh nút lọc nhanh trên `/auctions` đặt `aria-label="Lọc nhanh theo trạng thái phiên"` chứa chuỗi `"Trạng thái phiên"`, gây xung đột strict-mode với `<select>` `Trạng thái phiên` và làm thất bại `scripts/torii-demo-browser.mjs:27`. | Đổi `aria-label` nhóm nút sang `"Bộ lọc nhanh tiến độ đấu giá"`. | `phase-f-regression.test.ts` #6, `torii-demo-browser.mjs` (**PASS — Real Backend**) | **FIXED** |
| **BUG-F-006** | **P1** | `frontend/src/features/buyer/discovery/Discovery.tsx` | Hai nút `−`/`+` số lượng trên `/products/:id` đặt `aria-label="Giảm số lượng"` / `"Tăng số lượng"` trùng chuỗi `"Số lượng"` với `<input id="product-detail-qty">`, làm thất bại `scripts/qa/commerce-regression.mjs:61`. | Đổi `aria-label` hai nút sang `"Bớt 1 sản phẩm"` / `"Thêm 1 sản phẩm"`. | `phase-f-regression.test.ts` #6, `commerce-regression.mjs` (**PASS — Real Backend**) | **FIXED** |
| **BUG-F-007** | **P2** | `frontend/src/features/buyer/cart/CartPage.tsx` | Liên kết ảnh thumbnail `.washi-cart-thumb` và liên kết tiêu đề sản phẩm cùng trỏ tới `/products/:id` với cùng accessible name, tạo dư điểm dừng bàn phím và làm thất bại `scripts/qa/commerce-regression.mjs:79`. | Thêm `aria-hidden="true" tabIndex={-1}` và `alt=""` trên ảnh thumbnail trong `CartPage.tsx`, giữ tiêu đề là liên kết ngữ nghĩa duy nhất. | `phase-f-regression.test.ts` #7, `commerce-regression.mjs` (**PASS — Real Backend**) | **FIXED** |

*(Ghi chú: Mục kiểm tra `BUG-F-002` về `Math.max(1000, auction.minIncrement)` đã được kiểm toán trực tiếp trong `AuctionDetailPage.tsx` và xác nhận **không phải lỗi trong mã nguồn** — mã thực tế đã tính động thuần theo `auction.minIncrement > 0`, chỉ từng xuất hiện như mô tả trong văn bản báo cáo Phase D.)*

---

## 2. Hạng mục tồn đọng / Blockers ngoài phạm vi sửa đổi Phase F

| Mã | Mức độ | Phân loại | Mô tả | Lý do không sửa trong Phase F |
| --- | :---: | :---: | --- | --- |
| **BLK-EXT-01** | **P1 (Go-Live Gate)** | **NOT TESTED** | Luồng thanh toán **VNPay Sandbox thật** (redirect + HTTPS IPN công khai + QueryDR) chưa được kiểm thử trực tiếp trong Phase F. | Ràng buộc an toàn Phase F cấm tự ý phát sinh giao dịch thật ngoài môi trường kiểm thử nội bộ. |
| **BLK-EXT-02** | **P1 (Go-Live Gate)** | **NOT TESTED** | Luồng **GHN Staging/Production thật** (báo giá API thực tế + tạo vận đơn GHN) chưa được kiểm thử trực tiếp trong Phase F (`GHN_ENABLED=false` trong QA cô lập). | Ràng buộc an toàn Phase F cấm tạo vận đơn thật trên hệ thống đối tác. |
| **NOTE-FIG-01** | **P3** | **BLOCKED (External Quota)** | 8/14 frame Figma bị giới hạn `get_design_context` do gói Starter (`mcp_rate_limit_paywall`); đã dựng từ XML `get_metadata` + hệ token Warm Washi đã xác minh. | Phụ thuộc hạn mức tài khoản Figma MCP. |
| **NOTE-TEST-01** | **P3** | **Deferred** | 2 test `todo` có sẵn từ trước trong `frontend/tests/main-flows.test.ts` (`218 passed \| 2 todo`). | Tồn tại từ baseline trước UI Redesign. |
| **NOTE-QA-01** | **P3** | **Flakiness Observation** | `scripts/torii-route-browser.mjs` mở 9 browser context đăng nhập song song qua BCrypt; khi chạy ngay sau tải CPU nặng có thể chạm timeout 10s (xảy ra 1 lần ở lượt chạy `155514`, sau đó đạt **378/378 PASS** ở lượt `160618`). | Script QA hiện hữu ngoài phạm vi sửa đổi chức năng sản phẩm. |
