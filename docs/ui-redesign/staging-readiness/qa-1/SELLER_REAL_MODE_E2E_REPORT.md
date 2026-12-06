# TORII — QA-1: SELLER REAL-MODE BROWSER E2E REPORT

- **Execution Date:** 2026-11-20
- **Scope:** Close **P0-4** (Seller Real-Mode Browser E2E Coverage) across all 8 test groups **`STG-SEL-01` through `STG-SEL-08`** + Failure/Concurrency/RBAC/Isolation checks.
- **Automated Suite:** `scripts/qa/seller-real-mode-e2e.mjs` executed via `scripts/qa/run-regression.ps1 -Mode Browser -RouteSweep` (and Full suite verified in `20261120-182357-669-17088`).
- **Final Clean Evidence Directory:** `.local/continuous-qa/20261120-183205-038-24728/` (JSON trace: `seller-e2e/seller-e2e-report.json`, exit code `0`).
- **Pre-Fix Confirmation Runs (Confirming Defects Live):** `.local/continuous-qa/20261120-180626-098-11808/` (`BUG-QA1-002` confirmed) & `.local/continuous-qa/20261120-181749-781-9916/` (`BUG-QA1-001` & `BUG-QA1-002` confirmed).

---

## 1. Verified Disposable QA Environment (Pre-Mutation Safety Gate)

Before executing any browser or database mutation, `seller-real-mode-e2e.mjs` programmatically verified:
- **Database Identity:** `current_database() = torii_demo_db` on disposable port **`5656`** (persistent dev PostgreSQL on port `5432` was **NEVER** accessed or modified).
- **Flyway Schema:** `max(version) = 26`, `failed_migrations = 0`.
- **Spring Boot Backend:** `http://127.0.0.1:8284`, `status = UP`, `environment = demo`.
- **Frontend Runtime:** `http://127.0.0.1:5284`, Real Mode **`VITE_USE_MOCK_API=false`**, `VITE_API_BASE_URL=/api/v1`.
- **External Providers Disabled:** `GET /api/v1/system/providers?verifyRemote=false` returned `vnpay.configured = false`, `ghn.configured = false`. Zero external VNPay or GHN calls executed.
- **Cleanup:** Disposable PostgreSQL 17 cluster, Spring Boot process, Vite server, and temporary password files automatically torn down by `scripts/qa/run-regression.ps1` `finally` block.

---

## 2. Executive Results Summary (`STG-SEL-01` – `STG-SEL-08`)

| Group ID | Workflow | Final Status | Real HTTP Evidence | DB Verified | Permissions Checked | Screenshot Evidence | Defects & Fix |
| --- | --- | :---: | --- | :---: | :---: | --- | --- |
| **`STG-SEL-01`** | Product Creation (`FIXED` & `CONSIGNMENT`) | **PASS — Real Backend (Disposable QA)** | `GET /catalog/categories` (`200`, 15 cats); `POST /seller/products` `FIXED` (`200`), `CONSIGNMENT` (`200`) | `products` + `staff_tasks` (`2` `PENDING` `REVIEW`) | `401` unauth, `403` Buyer, `403` unverified KYC (`seller18`) | `01-stg-sel-01-product-created.png` | `BUG-QA1-002` (P2) confirmed & fixed |
| **`STG-SEL-02`** | Product Rejection & Resubmission | **PASS — Real Backend (Disposable QA)** | `POST /staff/tasks/{id}/claim` (`200`); `POST /review` `REJECT` (`200`); `PUT /resubmit` (`200`) | `products.moderation = PENDING`, `rejection_note = NULL` | `REVIEW` Staff `review02` + owner `seller02` | `02-stg-sel-02-resubmitted-pending.png` | None |
| **`STG-SEL-03`** | Approved Product Revision | **PASS — Real Backend (Disposable QA)** | `POST /seller/products/{id}/revision` (`200`, `status = PENDING_REVIEW`) | `product_revisions` (`PENDING_REVIEW`); live `products.name` unchanged | `403` Cross-Seller `seller03` | `03-stg-sel-03-approved-revision-locks.png` | None (immutable locks verified) |
| **`STG-SEL-04`** | Pause / Unpause & Public Exclusion | **PASS — Real Backend (Disposable QA)** | `PATCH /pause?pause=true` (`200`); `GET /products/{id}` Buyer (`404`); `PATCH /pause?pause=false` (`200`) | `products.paused = true -> false` | `403` Cross-Seller `seller03`; `404` non-owner Buyer when paused | `04-stg-sel-04-paused-detail-blocked.png` | None |
| **`STG-SEL-05`** | `ONLINE` & `PREMIUM` Consignment Creation | **PASS — Real Backend (Disposable QA)** | `POST /consignment-request` `ONLINE` (`200`), `PREMIUM` (`200`) | `consignment_requests` (`ONLINE`, `PREMIUM`, `SUBMITTED`) | `400` FIXED, `403` cross-seller, `404` missing, `409` duplicate | `05-stg-sel-05-consignments-created.png` | None (0 `8%`/`PENDING_POLICY` leaks) |
| **`STG-SEL-06`** | Proposal Rejection & Acceptance | **PASS — Real Backend (Disposable QA)** | `POST /proposals` v1 (`200`), `POST /reject` (`200`), `POST /proposals` v2 (`200`), `POST /accept` (`200`) | `appraisal_proposals` v1 `REJECTED` + feedback, v2 `ACCEPTED` | `409` repeated accept/reject; `403` cross-seller | `06-stg-sel-06-proposal-accepted.png` | None (0 `PENDING_POLICY` / `PROPOSAL_ACCEPTED` leaks) |
| **`STG-SEL-07`** | `PREMIUM` Inbound Shipment & Operations Vault Receipt | **PASS — Real Backend (Disposable QA)** | `POST /inbound-shipment` (`200`, `QA1-SYNTH-VAULT-2026`); `POST /staff/operations/warehouse-receipts/{id}` (`200`, `COMPLETED`) | `consignment_requests.physical_custody = true`, `warehouse_movements` (1), `warehouse_receipts` (`COMPLETED`) | Guard A2 `400` pre-`FEE_PAID`; `400` on `ONLINE`; `200` idempotent replay; `409` conflicting tracking | `07-stg-sel-07-premium-inbound-and-vault.png` | **`BUG-QA1-001` (P1)** confirmed & fixed |
| **`STG-SEL-08`** | Seller Order Actions & Finance Summary | **PASS — Real Backend (Disposable QA)** | `POST /confirm` (`200`); `POST /buyer/orders/{id}/cancel` (`200`); `POST /cancellation` (`200`); `POST /returns/{id}/confirm-receipt` (`200`) | `orders` (`CONFIRMED`, `CANCELLED|APPROVED`), `return_requests` (`RECEIVED`), `products.allocated` restored (`1 -> 3 -> 2`), `payout_records` match | `buyer06`, `support01`, `seller02` role separation verified | `08-stg-sel-08-seller-orders-and-finance.png` | None |

---

## 3. Detailed Group-by-Group Evidence

### `STG-SEL-01` — Product Creation (`PASS — Real Backend (Disposable QA)`)
- **Browser Evidence:** Logged in as `seller02@torii.example.test`, opened `"Thêm sản phẩm mới"`, confirmed 15 live categories loaded from `GET /api/v1/catalog/categories` (`200`). Verified client validation blocks short `FIXED` descriptions (`< 25` chars) and `1`-image `CONSIGNMENT` submissions (`CLIENT_BLOCKED` after `BUG-QA1-002` fix) while preserving typed form fields. Verified aborted `POST /seller/products` preserves inputs and succeeds on retry. Verified rapid double-click on `"Đăng vật phẩm"` dispatches strictly **1** HTTP `POST`. Reloaded browser and verified both items render in `FIXED` and `CONSIGNMENT` sub-tabs.
- **HTTP & DB Evidence:**
  - `FIXED` created: `bea75ce7-3a83-4187-9c16-1103c481bf65` (`200`, `moderation = PENDING`, `stock = 3`).
  - `CONSIGNMENT` created: `70336fc3-2c8d-4dda-928b-09af0de59f9c` (`200`, `moderation = PENDING`, `stock = 1`, stock input disabled in UI).
  - `staff_tasks`: `2` `PENDING` `REVIEW` tasks created.
- **Screenshot:** `.local/continuous-qa/20261120-183205-038-24728/seller-e2e/01-stg-sel-01-product-created.png`
- **Defects / Fixes / Remaining Gaps:** Confirmed & fixed `BUG-QA1-002` (P2). No remaining gaps.

### `STG-SEL-02` — Product Rejection & Resubmission (`PASS — Real Backend (Disposable QA)`)
- **Browser Evidence:** `review02` claimed task and rejected `bea75ce7-...` with reason `"QA1: Cần bổ sung mô tả chi tiết tình trạng mặt kính và phụ kiện hộp."`. `seller02` filtered `REJECTED` in `/seller?tab=inventory`, confirmed rejection note in both inventory table and `ProductCreateForm` modal, updated title & description, and clicked `"Lưu & Gửi duyệt lại"`. Reloaded browser and confirmed `PENDING` status and updated title persist.
- **HTTP & DB Evidence:** `POST /staff/tasks/{id}/claim` (`200`) → `POST /staff/products/tasks/{id}/review` (`200`, `REJECTED`) → `PUT /seller/products/{id}/resubmit` (`200`, `PENDING`, `rejectionNote = null`). PostgreSQL row: `PENDING|NULL|QA1 Đồng hồ Seiko Grand Heritage Đã Chỉnh Sửa`.
- **Screenshot:** `02-stg-sel-02-resubmitted-pending.png`
- **Defects / Remaining Gaps:** None.

### `STG-SEL-03` — Approved Product Revision (`PASS — Real Backend (Disposable QA)`)
- **Browser Evidence:** Opened `"Chỉnh sửa"` on `seller02`'s approved `FIXED` item (`Apple MacBook Air 13 inch M1 · Mã 104`). Confirmed all 4 immutable fields (`Danh mục`, `Thương hiệu`, `Mã định danh`, `Số lượng trong kho`) were `disabled === true`. Submitted revision `[Bản Sửa QA1]`. Opened public `/products/:id` in separate Guest session and confirmed original title (`Apple MacBook Air 13 inch M1 · Mã 104`) stayed live while revised title was NOT exposed publicly.
- **HTTP & DB Evidence:** `POST /seller/products/{id}/revision` (`200`, revision `c88f22df-b84f-4f68-bb12-53bdde335d31`, `status = PENDING_REVIEW`). PostgreSQL `products.name` unchanged; `product_revisions` contains `PENDING_REVIEW` row.
- **Screenshot:** `03-stg-sel-03-approved-revision-locks.png`
- **Defects / Remaining Gaps:** None.

### `STG-SEL-04` — Pause / Unpause (`PASS — Real Backend (Disposable QA)`)
- **Browser Evidence:** Clicked `"Tạm dừng"` on `Apple MacBook Air 13 inch M1 · Mã 104`, reloaded Seller view (`Đang tạm dừng bán` persisted). In Buyer (`buyer06`) session, confirmed `/products?q=...` excluded the paused item, `/products/:id` received HTTP `404` (`PublicProductController.java:56-58`), and `0` purchase buttons rendered. Clicked `"Mở bán lại"`, reloaded, confirmed Buyer `/products/:id` restored `"Thêm vào giỏ hàng"`.
- **HTTP & DB Evidence:** `PATCH /pause?pause=true` (`200`, DB `paused = true`), `GET /products/{id}` Buyer (`404`), `PATCH /pause?pause=false` (`200`, DB `paused = false`).
- **Screenshot:** `04-stg-sel-04-paused-detail-blocked.png`
- **Defects / Remaining Gaps:** None.

### `STG-SEL-05` — `ONLINE` & `PREMIUM` Consignment Creation (`PASS — Real Backend (Disposable QA)`)
- **Browser Evidence:** `review02` approved the new `CONSIGNMENT` item so `seller02` had two unconsigned `APPROVED` `CONSIGNMENT` products. Opened `ConsignmentModal` and verified zero `8%` commission / `200.000 đ` fixed bid step copy. Created `ONLINE` (`401b496a-...`) and `PREMIUM` (`d97b2f4f-...`) requests, reloaded `/seller?tab=consignment`, confirmed both cards persisted with zero `PENDING_POLICY` leak.
- **HTTP, Negative & DB Evidence:** Both `POST /consignment-request` returned `200`. Negative checks: duplicate (`409`), `FIXED` product (`400`), cross-seller `seller03` (`403`), nonexistent product (`404`). PostgreSQL `consignment_requests` persisted exact `service_type` and `SUBMITTED` status.
- **Screenshot:** `05-stg-sel-05-consignments-created.png`
- **Defects / Remaining Gaps:** None.

### `STG-SEL-06` — Proposal Rejection & Acceptance (`PASS — Real Backend (Disposable QA)`)
- **Browser Evidence:** `auction01` claimed appraisal tasks and issued Proposal v1 (`44bc8bdf-...` PREMIUM, `56a8e474-...` ONLINE). `seller02` tested `< 10` char feedback (`"quá ngắn"` → client alert blocked), then submitted valid `>= 10` char rejection (`POST .../reject` → `200`). `auction01` claimed the revision task and issued Proposal v2 (`bb3d9413-...`). `seller02` reloaded, saw `Đề xuất thẩm định giá v2`, accepted via UI (`POST .../accept` → `200`), reloaded, and confirmed mapped Vietnamese badge `"Đã chấp thuận đề xuất"` with zero raw `PENDING_POLICY` or `PROPOSAL_ACCEPTED` text.
- **HTTP, Conflict & DB Evidence:** Replay accept (`409`), replay reject (`409`), cross-seller accept (`403`). PostgreSQL `appraisal_proposals`: v1 `REJECTED` (feedback stored), v2 `ACCEPTED`.
- **Screenshot:** `06-stg-sel-06-proposal-accepted.png`
- **Defects / Remaining Gaps:** None.

### `STG-SEL-07` — `PREMIUM` Inbound Shipment & Operations Vault Receipt (`PASS — Real Backend (Disposable QA)`)
- **Browser Evidence:** Verified Guard A2 (`400` pre-`FEE_PAID`). Applied disposable QA `FEE_PAID` fixture strictly in `torii_demo_db:5656` (mirroring `scripts/torii-demo.sql:146-153` because `recordServiceFeePayment` HTTP endpoint is intentionally blocked outside `test` profile until `P0-5` Approved Fee Policy is configured). Reloaded `/seller?tab=consignment`: verified `ONLINE` card rendered **no** `.washi-inbound-box` (`POST /inbound-shipment` on `ONLINE` returned `400`), while `PREMIUM` card rendered `.washi-inbound-box` (following `BUG-QA1-001` fix). Validated empty input client alert, submitted synthetic disposable QA tracking `"QA1-SYNTH-VAULT-2026"` / `"Viettel Post"` (zero external carrier call), reloaded, confirmed persistence and form hidden. Logged in as `operations01` on `/staff/operations`, clicked `"Lập biên bản nhập kho"`, submitted `COMPLETED` receipt (`200`), reloaded `seller02` view, and confirmed `"Đã lưu kho bảo an"` badge rendered.
- **HTTP, Idempotency & DB Evidence:** `POST /inbound-shipment` (`200`), idempotent replay (`200`), conflicting tracking (`409`), `POST /staff/operations/warehouse-receipts/{id}` (`200`, `COMPLETED`). PostgreSQL: `Viettel Post|QA1-SYNTH-VAULT-2026|physical_custody=t|receipt=COMPLETED|movements=1`.
- **Screenshot:** `07-stg-sel-07-premium-inbound-and-vault.png`
- **Defects / Fixes / Remaining Gaps:** Confirmed & fixed **`BUG-QA1-001` (P1)**. Note: fee payment transition used a disposable QA SQL fixture because `P0-5` (Approved Fee Policy) remains intentionally open.

### `STG-SEL-08` — Seller Order Actions & Finance Summary (`PASS — Real Backend (Disposable QA)`)
- **Browser Evidence:** `buyer06` created two fresh COD orders for `seller02`'s product (`allocated` rose `1 → 3`) and submitted a pre-handover cancellation on Order 2. `support01` claimed & approved seeded `SELLER` return `demo-return-155`. On `/seller?tab=orders`, `seller02` clicked `"Xác nhận nhận đơn"` on Order 1 (`200`, `CONFIRMED`), `"Chấp thuận hủy"` on Order 2 (`200`, `CANCELLED`), and `"Xác nhận đã nhận hàng trả"` on `demo-return-155` (`200`, `RECEIVED`). Navigated to `/seller?tab=finance` and confirmed `"Đã giải ngân (1)"` matched PostgreSQL `payout_records` (`count = 1`, `sum = 1,786,000`). Verified tab URL sync across navigation & reload.
- **DB Evidence:** `orders`: Order 1 `CONFIRMED`, Order 2 `CANCELLED|APPROVED`; `return_requests`: `demo-return-155` = `RECEIVED`; `products.allocated` restored cleanly from `3 → 2` (`+1` net for confirmed Order 1).
- **Screenshot:** `08-stg-sel-08-seller-orders-and-finance.png`
- **Defects / Remaining Gaps:** None.

---

## 4. Full Regression Gate Results (Actual Counts)

| Gate | Command / Script | Result | Classification |
| --- | --- | --- | :---: |
| Frontend Typecheck | `npm --prefix frontend run typecheck` | `0` errors | **PASS — Static** |
| Frontend Vitest | `npm --prefix frontend test` | **23/23 files**, **`220 passed \| 2 todo (222)`** *(includes `landing-integrity.test.ts` 4/4, `washi-theme-scope.test.ts` 4/4, `qa1-seller-regressions.test.ts` 2/2)* | **PASS — Mock Mode / Unit** |
| Frontend ESLint | `npm --prefix frontend run lint` | `0` errors, `0` warnings | **PASS — Static** |
| Frontend Build | `npm --prefix frontend run build` | `1690` modules, `built in 8.48s` | **PASS — Static** |
| Backend JUnit | `mvn -o -f backend/pom.xml test` | **`158 run, 0 failures, 0 errors, 0 skipped`** | **PASS — Real Backend** |
| Existing Demo/5-Actor E2E | `scripts/torii-demo-browser.mjs` | Guest, Buyer, Seller, 5 Staff groups, Admin, Bid, Buy Now, COD Checkout | **PASS — Real Backend (Disposable QA)** |
| Existing Commerce Regression | `scripts/qa/commerce-regression.mjs` | Cart 7 widths + Buy Now cart isolation | **PASS — Real Backend (Disposable QA)** |
| Existing Route×Viewport Sweep | `scripts/torii-route-browser.mjs` | **378/378 measurements, `0` findings** | **PASS — Real Backend (Disposable QA)** |
| **New Seller Real-Mode E2E** | `scripts/qa/seller-real-mode-e2e.mjs` | **8/8 `STG-SEL-01..08` + 12/12 failure/security checks, `0` pageErrors** | **PASS — Real Backend (Disposable QA)** |
| PostgreSQL Invariants | `scripts/qa/verify-database.sql` | `0` mismatches, `69` CHECK / `68` FK / `24` UNIQUE intact | **PASS — Real Backend (Disposable QA)** |
