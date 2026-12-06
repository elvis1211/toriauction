# TORII — PHASE F: FINAL RELEASE READINESS REPORT

- **Ngày đánh giá:** 20/11/2026
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **Khuyến nghị Cổng Phát hành (Release Gate Decision):**

> ## **CONDITIONAL GO**
> - **GO** cho **Staging / Internal UAT / Demo triển khai nội bộ** (toàn bộ 14 màn hình Warm Washi, 5 vai trò RBAC, Real Spring Boot + PostgreSQL 17, 158 JUnit, 218 Vitest, 378 route×viewport checks và tính toàn vẹn DB đều **PASS** với `0` lỗi P0 và `0` lỗi P1 mở).
> - **NO-GO (Chưa phát hành Production thanh toán/vận chuyển thật)** cho đến khi hoàn tất ký duyệt có cấp phép cho **VNPay Sandbox/Production HTTPS IPN** và **GHN Staging/Production** (hiện đang ở trạng thái **`NOT TESTED`** theo ranh giới an toàn Phase F).

---

## 1. Bảng tiêu chí Cổng Phát hành (Section 15 Gate Checklist)

| Tiêu chí Release Gate | Trạng thái | Bằng chứng xác minh |
| --- | :---: | --- |
| Tất cả lỗi **P0** đã được giải quyết | **PASS** | `0` lỗi P0 trong toàn hệ thống ([BUG_REGISTER.md](./BUG_REGISTER.md)) |
| Tất cả lỗi **P1** nội bộ đã được giải quyết | **PASS** | 3/3 lỗi P1 phát hiện (`BUG-F-001`, `BUG-F-005`, `BUG-F-006`) đã sửa và xác minh xanh trên Real Backend |
| Tích hợp **Real Backend** (Spring Boot + PostgreSQL 17 + Flyway V1–V26) được xác minh | **PASS — Real Backend** | `158/158` JUnit PASS + `torii-demo-browser.mjs` PASS + `commerce-regression.mjs` PASS + `torii-route-browser.mjs` `378/378` PASS + `verify-database.sql` `0` sai lệch ví/đơn/cọc |
| **RBAC đúng** cho toàn bộ 5 vai trò (Guest, Buyer, Seller, 5 Staff groups, Admin) | **PASS — Real Backend** | Xác minh cả lớp giao diện lẫn Spring Security `@PreAuthorize` + `phase3-authorization-negative.test.ts` (29/29) |
| Luồng **Thương mại cốt lõi** (Marketplace → Detail → Cart → Checkout COD → Orders) | **PASS — Real Backend** | `commerce-regression.mjs` + `torii-demo-browser.mjs` |
| Luồng **Đấu giá cốt lõi** (Deposit 10%, Bid minIncrement 5%, chặn tự vượt giá, Buy Now sau khóa cọc, Winner Obligation) | **PASS — Real Backend** | `AuctionIntegrationTest` + `torii-demo-browser.mjs` + `phase-f-regression.test.ts` |
| Không đưa nghiệp vụ bịa đặt từ Figma vào ứng dụng | **PASS** | Loại bỏ 100% chuyển khoản ngân hàng, phí cố định `8%`, bước giá cứng `200.000 đ`, nút Buyer xác nhận nhận hàng, Auto Bid, và thanh State Previews |
| Giao diện **Responsive** đạt chuẩn trên cả 14 màn hình (`320px–1920px`) | **PASS — Real Backend & Mock Mode** | `378/378` Real Backend route×viewport checks (`0` overflow, `0` ảnh vỡ, `0` leak) + `24/24` Seller Matrix + `12/12` Auction Matrix |
| **Landing Page, Staff và Admin** được bảo vệ nguyên vẹn | **PASS — Real Backend & Mock Mode** | `landing-integrity.test.ts` 4/4 PASS; `[data-torii-theme="washi"]` = `false` trên `/`, `/seller/onboarding`, `/staff/*`, `/admin/*` |
| Xác minh nhà cung cấp bên ngoài (**VNPay HTTPS IPN** & **GHN Staging/Prod**) | **NOT TESTED (Condition)** | Bắt buộc chạy & nghiệm thu riêng trong môi trường Staging được cấp phép trước khi mở thanh toán/giao hàng thật |

---

## 2. Số liệu kiểm thử tổng kết (Phiên bản chốt sau toàn bộ bản sửa Phase F)

- **Frontend Typecheck:** `0` lỗi (**PASS**)
- **Frontend Vitest:** **22/22 test files**, **`218 passed | 2 todo (220)`** (**PASS — Mock Mode**)
- **Frontend ESLint:** `0` errors, `0` warnings (**PASS**)
- **Frontend Production Build:** `1690` modules, `built in 7.19s` (**PASS**)
- **Backend Maven JUnit (`mvn -o -f backend/pom.xml test`):** **`158 run, 0 failures, 0 errors, 0 skipped`** (**PASS — Real Backend**)
- **Real Backend Browser E2E (`scripts/qa/run-regression.ps1 -Mode Browser -RouteSweep`):**
  - `playwright` (`scripts/torii-demo-browser.mjs`): **PASS — Real Backend**
  - `commerce-regression` (`scripts/qa/commerce-regression.mjs`): **PASS — Real Backend**
  - `route-measurements` (`scripts/torii-route-browser.mjs`): **PASS — Real Backend (`378/378`, `0` findings)**
  - `postgres-verify` (`scripts/qa/verify-database.sql`): **PASS — Real Backend (`0` inconsistencies)**
- **Mock Mode Seller E2E (`verify-phase-e.mjs`):** **PASS — Mock Mode (`0` console errors, `0` page errors, `24/24` viewports `0px` overflow)**

---

## 3. Điều kiện bắt buộc để nâng từ `CONDITIONAL GO` lên Production `GO`

1. Chạy kiểm thử nghiệm thu **VNPay Sandbox** có cấu hình `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, và `VNPAY_IPN_URL` HTTPS công khai để xác nhận toàn trình khởi tạo thanh toán → IPN HMAC → cập nhật `PAID` → đối soát.
2. Chạy kiểm thử nghiệm thu **GHN Staging** với `GHN_ENABLED=true`, token hợp lệ và địa chỉ lấy hàng của Shop để xác nhận `estimateShippingFee` → tạo đơn → `createSellerShipmentLabel` → `syncSellerShipment`.
3. (Khuyến nghị UI) Designer đối chiếu trực quan 8 frame Figma (`1:6622`, `1:5871`, `1:6306`, `1:9733`, `1:10103`, `1:9424`, `1:10569`, `1:10936`) trên bản chạy Staging sau khi hạn mức Figma MCP được mở lại.

---

## 4. Xác nhận an toàn kho mã nguồn & Dừng sau Phase F

- Không có chỉnh sửa nào trong `backend/**`, Flyway migrations, Landing Page, `Nexus`, hay `Nexus-Personal-Lab`.
- Không thực hiện `git push`, `merge`, `rebase`, `reset` hay xóa dữ liệu phát triển.
- Hoàn tất toàn bộ 6 giai đoạn **Phases A → B → C1 → C2 → D → E → F** và dừng tại cuối Phase F theo đúng yêu cầu.
