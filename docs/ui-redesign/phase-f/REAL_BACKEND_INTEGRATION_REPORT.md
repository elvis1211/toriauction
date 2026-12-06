# TORII — PHASE F: REAL BACKEND INTEGRATION REPORT

- **Ngày kiểm chứng:** 20/11/2026
- **Trạng thái Real Backend:** **`PASS — Real Backend`** (trên môi trường QA cô lập chính thức của dự án qua `scripts/qa/run-regression.ps1`)
- **Trạng thái External Sandbox (VNPay / GHN):** **`NOT TESTED`** (chủ động tắt để không phát sinh giao dịch/vận đơn ngoài hệ thống)

---

## 1. Cấu hình môi trường & Khởi chạy an toàn

- **Công cụ hệ thống đã xác minh:**
  - Java: `OpenJDK 25.0.3 LTS` (Microsoft Build)
  - Maven: `Apache Maven 3.10.0`
  - PostgreSQL local service: `postgresql-x64-17` (`Running`, port `5432` — **KHÔNG CHẠM VÀO**)
- **Cơ chế cô lập QA (`scripts/qa/run-regression.ps1`):**
  - Khởi tạo cụm PostgreSQL 17 tạm hoàn toàn độc lập trên cổng `5656` trong `.local/continuous-qa/<timestamp>/postgres` với database `torii_demo_db` và mật khẩu ngẫu nhiên mỗi phiên.
  - Biên dịch & chạy `backend/target/torii-backend-1.0.0-SNAPSHOT.jar` với `--spring.profiles.active=demo`, cổng `127.0.0.1:8284`, Flyway tự động áp dụng đủ **26 migration (`V1` → `V26`)**, sức khỏe kiểm tra tại `GET http://127.0.0.1:8284/api/v1/system/health` (`HTTP 200`).
  - Nạp dữ liệu kiểm thử cô lập `scripts/torii-demo.sql` (2 batch: `torii-demo-v1`, `torii-demo-catalog-v2`).
  - Khởi chạy Frontend Vite ở chế độ **Real Mode (`VITE_USE_MOCK_API=false`, `VITE_API_BASE_URL=/api/v1`)** trên cổng `127.0.0.1:5284` proxy thẳng sang Spring Boot `8284`.
  - Tắt sạch nhà cung cấp bên ngoài (`GHN_ENABLED=false`, `VNPAY_TMN_CODE=`, `VNPAY_HASH_SECRET=`, `VNPAY_IPN_URL=`, `ALLOW_DIRECT_TOPUP=false`).
  - Sau khi hoàn tất, dừng sạch Vite, Spring Boot, PostgreSQL QA và xóa file mật khẩu tạm; database phát triển trên cổng `5432` không hề bị tác động.

---

## 2. Kết quả kiểm thử Backend JUnit (`mvn -o -f backend/pom.xml test`)

- **Kết quả:** **`PASS — Real Backend`**
- **Tổng số test:** **`Tests run: 158, Failures: 0, Errors: 0, Skipped: 0`** (thời gian `01:28 min`, `BUILD SUCCESS`).
- **Phạm vi kiểm chứng thực tế trong JUnit:**
  - `FlywayMigrationTest` & `RefundDispatchMigrationTest`: Xác minh toàn bộ 26 migration `V1–V26` hợp lệ và nâng cấp không gãy schema.
  - `AuctionIntegrationTest`: Khóa cọc 10% (`BR-DEP-01`), idempotency khóa cọc, bước giá 5% (`BR-BID-01`), chặn tự vượt giá cao nhất (`HIGHEST_BIDDER_CANNOT_OUTBID_SELF`), anti-sniping 10 phút cuối + 3 phút (`BR-BID-02`), Buy Now yêu cầu đã khóa cọc & hoàn cọc người thua, winner default forfeiture (`70%` Seller / `30%` Platform, `-20` điểm uy tín), phân quyền hủy phiên `AUCTION_CANCEL`.
  - `ProductCatalogIntegrationTest` (26 tests): Tạo sản phẩm `FIXED`/`CONSIGNMENT`, kiểm duyệt, từ chối bắt buộc lý do, `submitRevision` cho sản phẩm `APPROVED` (bảo toàn hiển thị trong khi chờ duyệt), bật/tắt danh mục Admin.
  - `StaffTaskQueueConcurrencyTest` & `StaffTaskQueueIntegrationTest` (9 tests): Lease lock đồng thời, giới hạn task song song, hết hạn lease, phân quyền nhóm `REVIEW`.
  - `HealthControllerTest` & `NexusBackendApplicationTests`.

---

## 3. Kết quả kiểm thử trình duyệt đối với Real Backend (`VITE_USE_MOCK_API=false`)

### A. `scripts/torii-demo-browser.mjs` — **PASS — Real Backend**
- `Khách: phân trang, bộ lọc, lỗi/thử lại và đọc điều khoản PASS.`
- `Từ chối tự vượt giá cao nhất và chấp nhận đặt giá từ người mua khác.`
- `Mua ngay chốt phiên và tạo nghĩa vụ thanh toán trong cơ sở dữ liệu demo kiểm toán.`
- `Checkout COD bằng giỏ demo tạo được đơn thật trong cơ sở dữ liệu demo.`
- `Người mua, Người bán, năm nhóm Nhân viên và Quản trị PASS.`

### B. `scripts/qa/commerce-regression.mjs` — **PASS — Real Backend**
- `PASS cart responsive at seven widths and checkout action at 320px` (kiểm tra 7 độ rộng: `320`, `360`, `390`, `768`, `1024`, `1366`, `1920`, mọi độ rộng `overflow: 0`).
- `PASS Buy Now purchases the selected quantity and preserves another seller's cart item` (mua ngay từ trang chi tiết sản phẩm không làm mất vật phẩm của người bán khác trong giỏ hàng thật).

### C. `scripts/torii-route-browser.mjs` — **PASS — Real Backend**
- **378/378 phép đo route × viewport** qua 9 ngữ cảnh người dùng (`public`, `buyer`, `seller`, `review`, `auction`, `operations`, `support`, `finance`, `admin`) × 7 độ rộng (`320`, `360`, `390`, `768`, `1024`, `1366`, `1920`).
- **`Số phép đo có vấn đề: 0`** (`0` overflow, `0` ảnh vỡ, `0` rò rỉ mã kỹ thuật như `PENDING_POLICY`/`BR-*`, `0` page error).

### D. `scripts/qa/verify-database.sql` — **PASS — Real Backend**
Kiểm tra trực tiếp cơ sở dữ liệu PostgreSQL 17 sau toàn bộ kịch bản trình duyệt:
- `missing_winner_obligations = 0`
- `order_scope_mismatch = 0`
- `wallet_mismatch = 0`
- `locked_balance_mismatch = 0`
- Bảo toàn đủ `69` CHECK constraints, `68` FOREIGN KEY constraints, `24` UNIQUE constraints.

---

## 4. Kiểm toán ranh giới Mock vs Real Mode

Kiểm tra trực tiếp toàn bộ 3 adapter mới tạo trong Phases C2–E (`mockOrderAdapter.ts`, `mockAuctionAdapter.ts`, `mockConsignmentStore.ts`) cùng `CartPage.tsx`, `CheckoutPage.tsx`, `OrderListPage.tsx`, `OrderDetailPage.tsx`, `AuctionDetailPage.tsx`, `SellerWorkspace.tsx`, `ConsignmentModal.tsx`, và `SellerOnboardingPage.tsx`:
- Mọi nhánh gọi mock đều bị khóa cứng bởi `if (MOCK_MODE)` hoặc `if (USE_MOCK)`.
- Khi `VITE_USE_MOCK_API=false`, lỗi API thực tế hiển thị thông báo lỗi `role="alert"` và nút thử lại, **tuyệt đối không fallback âm thầm sang dữ liệu mock** (được bảo vệ bởi `phase-f-regression.test.ts` test #5).

---

## 5. Phạm vi chưa kiểm thử với nhà cung cấp bên ngoài

- **VNPay Sandbox thực tế (redirect + HTTPS IPN + QueryDR):** `NOT TESTED` trong Phase F do tắt cấu hình `VNPAY_TMN_CODE=` theo yêu cầu an toàn không phát sinh giao dịch thật.
- **GHN Staging/Production thực tế (shipping quote API + create shipment label):** `NOT TESTED` trong Phase F do tắt `GHN_ENABLED=false` theo yêu cầu an toàn không tạo vận đơn ngoài.
