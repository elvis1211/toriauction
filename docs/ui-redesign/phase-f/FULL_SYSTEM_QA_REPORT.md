# TORII — PHASE F: FULL-SYSTEM QA REPORT

- **Ngày thực hiện:** 20/11/2026
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **Phạm vi kiểm toán:** Toàn bộ 14 màn hình Washi (Phases A–E), 5 vai trò người dùng, tích hợp Real Backend (PostgreSQL 17 + Spring Boot + Flyway V1–V26), cô lập Landing Page / Staff / Admin / Auth, và hồi quy nghiệp vụ.
- **Bảo toàn ngoài phạm vi:** Backend (`backend/**`), database phát triển (`5432`), Flyway migrations, Landing Page, Staff, Admin, `Nexus`, `Nexus-Personal-Lab`, và lịch sử Git được bảo toàn nguyên vẹn (`0` thay đổi trái phép).

---

## 1. Bảng tổng hợp kết quả kiểm thử (Phân loại chuẩn Phase F)

| Hạng mục kiểm thử | Lệnh / Kịch bản thực thi | Kết quả chi tiết | Phân loại |
| --- | --- | --- | --- |
| Frontend TypeScript | `npm --prefix frontend run typecheck` | `0` lỗi biên dịch | **PASS — Mock Mode / Static** |
| Frontend Unit & Contract Tests | `npm --prefix frontend test` | **22/22 file**, **`218 passed \| 2 todo (220)`** | **PASS — Mock Mode** |
| Frontend ESLint | `npm --prefix frontend run lint` | `0` errors, `0` warnings | **PASS — Static** |
| Frontend Production Build | `npm --prefix frontend run build` | `1690` modules, `built in 7.19s` | **PASS — Static** |
| Backend Maven JUnit Suite | `mvn -o -f backend/pom.xml test` | **`158 run, 0 failures, 0 errors, 0 skipped`** | **PASS — Real Backend** |
| Real Backend E2E Demo & 5 Actors | `scripts/torii-demo-browser.mjs` (trên Postgres 17 + Spring Boot) | Guest, Buyer, Seller, 5 Staff groups, Admin, Bid, Buy Now, COD Checkout | **PASS — Real Backend** |
| Real Backend Commerce Regression | `scripts/qa/commerce-regression.mjs` | Cart responsive 7 widths + Buy Now bảo toàn giỏ khác Seller | **PASS — Real Backend** |
| Real Backend 378 Route × Viewport | `scripts/torii-route-browser.mjs` (`FAIL_ON_FINDINGS=true`) | **378/378 phép đo**, **`0` overflow**, **`0` broken images**, **`0` leaks**, **`0` page errors** | **PASS — Real Backend** |
| PostgreSQL DB Invariant Audit | `scripts/qa/verify-database.sql` | `0` missing winner obligations, `0` order scope mismatch, `0` wallet mismatch, `0` locked balance mismatch | **PASS — Real Backend** |
| Seller & Consignment E2E + 24 Viewports | `verify-phase-e.mjs` (Mock Mode) | `0` console errors, `0` page errors, `24/24` viewports `0px` overflow | **PASS — Mock Mode** |
| External VNPay Sandbox Live Transaction | Không khởi tạo giao dịch thật theo giới hạn an toàn | Chỉ kiểm chứng hợp đồng backend & mock/return polling | **NOT TESTED** (External Sandbox) |
| External GHN Staging Live Shipment Create | `GHN_ENABLED=false` trong QA cô lập | Không tạo vận đơn GHN thật theo giới hạn an toàn | **NOT TESTED** (External Sandbox) |

---

## 2. Ma trận xác minh 14 màn hình đã thiết kế lại

| # | Màn hình (Figma Node) | Route | Mock Mode | Real Backend | Trạng thái tổng hợp |
| --- | --- | --- | --- | --- | --- |
| 1 | Marketplace (`1:7615`) | `/products` | PASS — Mock Mode | PASS — Real Backend | **PASS** |
| 2 | Product Detail (`1:9201`) | `/products/:id` | PASS — Mock Mode | PASS — Real Backend *(sau sửa `BUG-F-006`)* | **PASS** |
| 3 | Shopping Cart (`1:8188`) | `/cart` | PASS — Mock Mode | PASS — Real Backend *(sau sửa `BUG-F-007`)* | **PASS** |
| 4 | Checkout (`1:7329`) | `/checkout` | PASS — Mock Mode | PASS — Real Backend (COD + provider guard) | **PASS** *(VNPay/GHN External: NOT TESTED)* |
| 5 | VNPay Payment Result (`1:6868`) | `/checkout/vnpay-return` | PASS — Mock Mode | PASS — Real Backend (route + guard + verify contract) | **PASS** *(External IPN: NOT TESTED)* |
| 6 | My Orders (`1:7056`) | `/orders` | PASS — Mock Mode | PASS — Real Backend | **PASS** |
| 7 | Order Detail (`1:6622`) | `/orders/:id` | PASS — Mock Mode | PASS — Real Backend | **PASS** |
| 8 | Auction Marketplace (`1:5871`) | `/auctions` | PASS — Mock Mode | PASS — Real Backend *(sau sửa `BUG-F-005`)* | **PASS** |
| 9 | Auction Detail (`1:6306`) | `/auctions/:id` | PASS — Mock Mode | PASS — Real Backend *(sau sửa `BUG-F-001`)* | **PASS** |
| 10 | Seller Center (`1:9733`) | `/seller` | PASS — Mock Mode | PASS — Real Backend *(sau sửa `BUG-F-003`)* | **PASS** |
| 11 | My Products (`1:10103`) | `/seller?tab=inventory` | PASS — Mock Mode | PASS — Real Backend | **PASS** |
| 12 | Create/Edit Product (`1:9424`) | `/seller` (Modal) | PASS — Mock Mode | PASS — Real Backend *(API contracts + JUnit)* | **PASS** |
| 13 | Create Consignment (`1:10569`) | `/seller` (Modal) | PASS — Mock Mode | PASS — Real Backend *(API contracts + JUnit)* | **PASS** |
| 14 | My Consignments (`1:10936`) | `/seller?tab=consignment` | PASS — Mock Mode | PASS — Real Backend | **PASS** |

---

## 3. Tóm tắt lỗi phát hiện & đã sửa trong Phase F

Xem chi tiết đầy đủ tại [BUG_REGISTER.md](./BUG_REGISTER.md):
- **Đã phát hiện & sửa triệt để 6 lỗi thực tế (3 P1, 3 P2):**
  - `BUG-F-001` (**P1**, Fixed): Nút Mua ngay trong `AuctionDetailPage.tsx` hiển thị trước khi khóa cọc (`!hasUserDeposited`) và `quickBids` chưa lọc giá `>= buyNowPrice`.
  - `BUG-F-003` (**P2**, Fixed): `SellerWorkspace.tsx` dùng `u?.sellerScore || 100` làm giả `100 / 100` khi thiếu điểm uy tín hoặc bằng `0`.
  - `BUG-F-004` (**P2**, Fixed): `SellerOnboardingPage.tsx` thiếu guard `if (MOCK_MODE)` gây 2 lỗi Vite proxy `500` trên `/seller/onboarding` trong Mock Mode.
  - `BUG-F-005` (**P1**, Fixed): `Discovery.tsx` (`/auctions`) đặt `aria-label="Lọc nhanh theo trạng thái phiên"` trùng chuỗi nhãn với `<select>` `Trạng thái phiên`, làm vỡ `scripts/torii-demo-browser.mjs`.
  - `BUG-F-006` (**P1**, Fixed): `Discovery.tsx` (`/products/:id`) đặt `aria-label="Giảm số lượng"` / `"Tăng số lượng"` trùng chuỗi nhãn với ô nhập `Số lượng`, làm vỡ `scripts/qa/commerce-regression.mjs`.
  - `BUG-F-007` (**P2**, Fixed): `CartPage.tsx` tạo 2 liên kết kề nhau cùng tên sản phẩm (thumbnail + tiêu đề), gây dư điểm Tab và làm vỡ `scripts/qa/commerce-regression.mjs`.
- **0 lỗi P0** phát hiện trong toàn bộ hệ thống.
- **0 lỗi P1** còn tồn đọng.

---

## 4. Bằng chứng thư mục QA cô lập

- Lần chạy Full (bao gồm 158 JUnit): `C:\Users\ACER\Documents\ChatGPT\OJT\Torii\.local\continuous-qa\20261120-155514-168-2440`
- Lần chạy Real Backend Browser + 378 Route Sweep PASS toàn phần: `C:\Users\ACER\Documents\ChatGPT\OJT\Torii\.local\continuous-qa\20261120-160618-349-9120`
- Thư mục kiểm tra ảnh chụp màn hình: `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-d-shots\` & `phase-e-shots\`
