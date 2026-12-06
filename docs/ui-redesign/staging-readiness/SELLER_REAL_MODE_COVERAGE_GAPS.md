# TORII — SELLER REAL-MODE COVERAGE GAPS & EXECUTABLE QA PLAN

- **Audit Date:** 2026-11-20
- **Purpose:** Honestly identify Seller workflows that have **NOT** yet been exercised end-to-end in a real browser against Real Backend (`VITE_USE_MOCK_API=false` + Spring Boot + PostgreSQL 17), distinguishing them clearly from Mock Mode Playwright and Backend JUnit coverage, and specify executable test cases for an isolated disposable QA environment.
- **Evidence Audited (READ-ONLY):**
  - `scripts/torii-demo-browser.mjs` (Real-Mode browser script)
  - `scripts/qa/commerce-regression.mjs` (Real-Mode browser script)
  - `scripts/torii-route-browser.mjs` (Real-Mode 378 route×viewport sweep)
  - `docs/ui-redesign/phase-f/FULL_SYSTEM_QA_REPORT.md` & `REAL_BACKEND_INTEGRATION_REPORT.md`
  - `backend/src/main/java/com/nexus/modules/order/controller/SellerOrderController.java`
  - `frontend/src/features/seller/SellerWorkspace.tsx`, `ProductCreateForm.tsx`, `ProductList.tsx`, `ConsignmentModal.tsx`, `ConsignmentList.tsx`

---

## 1. Honest Coverage Matrix — Seller Workflows

| # | Seller Workflow | API Endpoint(s) | Backend JUnit (`158` suite) | Frontend Vitest (`218` suite) | Mock Mode Browser (`verify-phase-e.mjs`) | **Real-Mode Browser (`VITE_USE_MOCK_API=false`)** |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| 0 | Read-only Seller views (`/seller`, `?tab=inventory|orders|finance`, `/seller/profile`, `/seller/onboarding`, `/orders/:id`) | `GET /seller/products`, `/seller/orders`, `/seller/payouts`, `/consignments/mine` | PASS | PASS | PASS | **PASS — Real Backend** (`torii-demo-browser.mjs` + `torii-route-browser.mjs`) |
| 1 | **Product Creation** (`FIXED` & `CONSIGNMENT`) | `POST /api/v1/seller/products` | PASS (`ProductCatalogIntegrationTest`) | PASS (`phase-e-seller.test.ts`) | PASS | **`NOT TESTED — Real-Mode Browser`** |
| 2 | **Product Resubmission** (rejected item edit → resubmit) | `PUT /api/v1/seller/products/{id}/resubmit` | PASS (`ProductCatalogIntegrationTest`) | PASS (contract unit) | `NOT TESTED` | **`NOT TESTED — Real-Mode Browser`** |
| 3 | **Approved-Product Revision** (locked category, preserves live listing while pending) | `POST /api/v1/seller/products/{id}/revision` | PASS (`ProductCatalogIntegrationTest`) | PASS (`phase-e-seller.test.ts`) | PASS (UI locks verified) | **`NOT TESTED — Real-Mode Browser`** |
| 4 | **Product Pause / Unpause** | `PATCH /api/v1/seller/products/{id}/pause` | PASS (`ProductCatalogIntegrationTest`) | PASS (`phase-e-seller.test.ts`) | PASS | **`NOT TESTED — Real-Mode Browser`** |
| 5 | **`ONLINE` Consignment Creation** | `POST /api/v1/seller/products/{id}/consignment-request` | PASS (Integration) | PASS (`sprint-c-consignment.test.ts`, `phase-e-seller.test.ts`) | PASS | **`NOT TESTED — Real-Mode Browser`** |
| 6 | **`PREMIUM` Consignment Creation** | `POST /api/v1/seller/products/{id}/consignment-request` | PASS (Integration) | PASS (`sprint-c-consignment.test.ts`) | `NOT TESTED` | **`NOT TESTED — Real-Mode Browser`** |
| 7 | **Proposal Acceptance** | `POST /api/v1/seller/consignments/{id}/proposals/{pid}/accept` | PASS (Integration) | PASS (`phase-e-seller.test.ts`) | PASS | **`NOT TESTED — Real-Mode Browser`** |
| 8 | **Proposal Rejection** (with `>=10`-char feedback) | `POST /api/v1/seller/consignments/{id}/proposals/{pid}/reject` | PASS (Integration) | PASS (`phase-e-seller.test.ts`) | PASS | **`NOT TESTED — Real-Mode Browser`** |
| 9 | **`PREMIUM` Inbound Shipment Declaration** | `POST /api/v1/seller/consignments/{id}/inbound-shipment` | PASS (Integration) | PASS (`phase-e-seller.test.ts`) | PASS | **`NOT TESTED — Real-Mode Browser`** |
| 10 | **Seller Order Confirmation / Rejection / Cancellation / Return Receipt** | `POST /api/v1/seller/orders/{id}/confirm`, `/cancellation`, `/returns/{rid}/confirm-receipt` | PASS (Order Integration) | PASS (unit) | `NOT TESTED` | **`NOT TESTED — Real-Mode Browser`** |

> **Risk Summary:** While backend business rules are strongly verified by JUnit and Warm Washi UI interactions are verified in Mock Mode, the **live HTTP serialization/deserialization boundary** between the newly redesigned Phase E React forms (`ProductCreateForm.tsx`, `ConsignmentModal.tsx`, `ConsignmentList.tsx`, `SellerWorkspace.tsx`) and live Spring Boot DTOs/PostgreSQL constraints has **not yet been exercised end-to-end in a browser**. Running the test suite below in a disposable QA environment closes this gap completely before Staging sign-off.

---

## 2. Executable Real-Mode Browser Test Cases (Disposable Isolated QA Environment)

> **Execution Environment Standard:** Run exclusively against an isolated disposable PostgreSQL 17 + Spring Boot (`--spring.profiles.active=demo`, `127.0.0.1:8284`) + Vite Real Mode (`VITE_USE_MOCK_API=false`, `127.0.0.1:5284`) launched by `scripts/qa/run-regression.ps1` (or equivalent isolated Staging DB). **Never** execute write tests against local dev port `5432` or Production DB.

### `GAP-SEL-01` — Product Creation (`FIXED` & `CONSIGNMENT`)
- **Preconditions:** Authenticated KYC-approved `SELLER` account (`seller@torii.local` in isolated demo seed); active categories present in PostgreSQL `categories` table.
- **Test environment:** Isolated QA Real Mode (`VITE_USE_MOCK_API=false`, Spring Boot + PostgreSQL 17, external providers disabled).
- **Steps:**
  1. Navigate to `/seller`, click `"Thêm sản phẩm mới"`.
  2. Verify dynamic categories load from `GET /api/v1/catalog/categories` (not hardcoded).
  3. Create a `FIXED` item with description `30–200` chars, `3` valid images, price `> 0`, stock `3`; submit.
  4. Verify `POST /api/v1/seller/products` returns HTTP `200/201` and new item appears in `?tab=inventory` with `PENDING` moderation badge.
  5. Repeat with listing type `CONSIGNMENT` (description `>= 15` chars, `1` image, stock auto-locked to `1`).
- **Expected result:** Both items persist in PostgreSQL `products` table with exact `kind`, `moderation = PENDING`, `stock`, and `images`; no console/page errors; zero mock fallback.
- **Required evidence:** Playwright trace/HAR showing `POST /api/v1/seller/products` status `200`, screenshot of newly created items in `My Products`, SQL row check (`SELECT id, kind, moderation, stock FROM products WHERE ...`).
- **Rollback/cleanup considerations:** Disposable QA Postgres instance is torn down automatically after script exit (or delete test product rows in Staging via cleanup runbook).
- **Explicit authorization required:** **NO** for isolated disposable QA (`run-regression.ps1`); **YES** if executed on shared Staging.

### `GAP-SEL-02` — Product Rejection & Resubmission (`PUT /resubmit`)
- **Preconditions:** `PENDING` product created in `GAP-SEL-01`; `REVIEW` staff account available (`review@torii.local`).
- **Test environment:** Isolated QA Real Mode (`VITE_USE_MOCK_API=false`).
- **Steps:**
  1. Log in as `REVIEW` staff, claim review task, reject the product with a mandatory rejection reason (`>= 10` chars).
  2. Log back in as `SELLER`, open `/seller?tab=inventory`, filter `REJECTED`.
  3. Confirm previous `rejectionNote` renders inside `ProductList` and `ProductCreateForm` modal when clicking `"Chỉnh sửa"`.
  4. Update title/description and submit (`PUT /api/v1/seller/products/{id}/resubmit`).
- **Expected result:** API returns `200`, product returns to `PENDING` moderation, updated fields persist after full browser `page.reload()`.
- **Required evidence:** Network capture of `PUT /resubmit` (`200`), screenshot showing rejection note before edit and `PENDING` status after reload.
- **Rollback/cleanup considerations:** Disposable QA teardown (or archive/delete test product on Staging).
- **Explicit authorization required:** **NO** for disposable QA; **YES** for shared Staging.

### `GAP-SEL-03` — Approved-Product Restricted Revision (`POST /revision`)
- **Preconditions:** Seller owns an `APPROVED` `FIXED` product (e.g., seeded approved item or approved from `GAP-SEL-01`).
- **Test environment:** Isolated QA Real Mode (`VITE_USE_MOCK_API=false`).
- **Steps:**
  1. Open `/seller?tab=inventory`, click `"Chỉnh sửa"` on an `APPROVED` product.
  2. Verify category `<select>` and listing kind controls are disabled (`isApprovedEdit === true`).
  3. Edit description/price and submit (`POST /api/v1/seller/products/{id}/revision`).
  4. Open public `/products/:id` as Guest/Buyer in a separate browser context.
- **Expected result:** `POST /revision` succeeds (`200`), pending revision is recorded in DB, **public Marketplace listing remains live with the original approved content** until `REVIEW` staff approves the revision.
- **Required evidence:** Network capture (`POST /revision` `200`), screenshot of locked category field in `ProductCreateForm`, screenshot of public `/products/:id` showing uninterrupted approved listing.
- **Rollback/cleanup considerations:** Disposable QA teardown.
- **Explicit authorization required:** **NO** for disposable QA; **YES** for shared Staging.

### `GAP-SEL-04` — Product Pause / Unpause (`PATCH /pause`)
- **Preconditions:** Seller owns an `APPROVED` `FIXED` product currently visible on `/products`.
- **Test environment:** Isolated QA Real Mode (`VITE_USE_MOCK_API=false`).
- **Steps:**
  1. On `/seller?tab=inventory`, click Pause toggle on the `APPROVED` product (`PATCH /api/v1/seller/products/{id}/pause` with `{ paused: true }`).
  2. Verify `/products` (Guest/Buyer) hides the paused item and `/products/:id` blocks purchase CTAs.
  3. Return to `/seller?tab=inventory`, click Unpause (`{ paused: false }`), reload `/products` and verify item reappears.
- **Expected result:** Real DB `paused` boolean toggles cleanly both ways; public catalog & detail guards reflect live DB state immediately.
- **Required evidence:** Network capture of both `PATCH /pause` calls, before/after screenshots of `/seller` and `/products`.
- **Rollback/cleanup considerations:** Unpause restored in Step 3; disposable QA teardown.
- **Explicit authorization required:** **NO** for disposable QA; **YES** for shared Staging.

### `GAP-SEL-05` — `ONLINE` & `PREMIUM` Consignment Creation (`POST /consignment-request`)
- **Preconditions:** Seller has two `APPROVED` `CONSIGNMENT` products not yet consigned (`consignedProductIds` excludes them).
- **Test environment:** Isolated QA Real Mode (`VITE_USE_MOCK_API=false`).
- **Steps:**
  1. Click `"Mở ký gửi đấu giá"` on Product A, select `ONLINE`, enter `expectedPrice = 2500000`, note `"Ký gửi kiểm thử ONLINE"`, submit.
  2. Verify redirect/switch to `/seller?tab=consignment` and new `ONLINE` record rendered with Vietnamese status badge (zero raw `PENDING_POLICY` leak).
  3. Repeat on Product B selecting `PREMIUM`, enter `expectedPrice = 5000000`, submit.
  4. Reload browser (`page.reload()`) and verify both records persist from `GET /api/v1/seller/consignments`.
- **Expected result:** Both requests created in `consignment_requests` with exact `service_type` (`ONLINE` / `PREMIUM`), no invented `8%` fee or `200.000 đ` increment text rendered.
- **Required evidence:** Network captures of both `POST /consignment-request` (`200`), screenshot of `/seller?tab=consignment` after reload, DOM leak check (`!text.includes("PENDING_POLICY")`).
- **Rollback/cleanup considerations:** Disposable QA teardown.
- **Explicit authorization required:** **NO** for disposable QA; **YES** for shared Staging.

### `GAP-SEL-06` — Proposal Rejection & Acceptance (`POST /proposals/{pid}/reject|accept`)
- **Preconditions:** `AUCTION` staff (`auction@torii.local`) submits Proposal v1 on an active consignment from `GAP-SEL-05`.
- **Test environment:** Isolated QA Real Mode (`VITE_USE_MOCK_API=false`).
- **Steps:**
  1. Log in as `SELLER`, open `/seller?tab=consignment`, expand proposal details.
  2. Test validation: click `"Yêu cầu thẩm định lại"` with `< 10` chars → verify blocked client-side; enter `>= 10` chars feedback and submit (`POST .../reject`).
  3. Log in as `AUCTION` staff, submit Proposal v2 with revised `startingPrice` / `reservePrice` / `buyNowPrice`.
  4. Log back in as `SELLER`, click `"Chấp nhận đề xuất"` (`POST .../accept`), reload page.
- **Expected result:** Proposal v1 transitions to `REJECTED` with stored feedback; Proposal v2 transitions to `ACCEPTED` and renders mapped Vietnamese badge (never raw `PROPOSAL_ACCEPTED`).
- **Required evidence:** Network captures of `/reject` and `/accept`, screenshots of Proposal v1 rejection and Proposal v2 acceptance after reload.
- **Rollback/cleanup considerations:** Disposable QA teardown.
- **Explicit authorization required:** **NO** for disposable QA; **YES** for shared Staging.

### `GAP-SEL-07` — `PREMIUM` Inbound Shipment Declaration (`POST /inbound-shipment`)
- **Preconditions:** `PREMIUM` consignment from `GAP-SEL-05`/`GAP-SEL-06` in state awaiting physical vault inbound shipment (`!physicalCustody && needsInbound`).
- **Test environment:** Isolated QA Real Mode (`VITE_USE_MOCK_API=false`).
- **Steps:**
  1. On `/seller?tab=consignment`, locate the `PREMIUM` consignment card and verify inline inbound shipment form is visible (and NOT shown for `ONLINE` consignments).
  2. Submit carrier `"GHN"` and tracking code `"TEST-INBOUND-001"` (`POST .../inbound-shipment`).
  3. Reload page and verify `inboundTrackingNumber` renders on card; optionally log in as `OPERATIONS` staff and confirm vault receipt (`VERIFIED_IN_VAULT` badge appears on Seller side).
- **Expected result:** Tracking number persists in PostgreSQL, inbound form collapses/completes cleanly, `VERIFIED_IN_VAULT` reflects backend custody flag.
- **Required evidence:** Network capture of `/inbound-shipment` (`200`), screenshots before/after reload and after Operations confirmation.
- **Rollback/cleanup considerations:** Disposable QA teardown.
- **Explicit authorization required:** **NO** for disposable QA; **YES** for shared Staging.

### `GAP-SEL-08` — Seller Order Confirmation, Cancellation Decision & Return Receipt
- **Preconditions:** Buyer places a real `COD` fixed-price order in isolated QA (`order.status = AWAITING_SELLER`) and submits a second order with pre-handover cancellation request.
- **Test environment:** Isolated QA Real Mode (`VITE_USE_MOCK_API=false`, external GHN disabled).
- **Steps:**
  1. Open `/seller?tab=orders`, confirm Order 1 (`POST /api/v1/seller/orders/{id}/confirm`), verify transition `AWAITING_SELLER → CONFIRMED` and KPI counter `"Đơn chờ xác nhận"` decrements.
  2. On Order 2 (with Buyer cancellation request), test approving cancellation (`POST /api/v1/seller/orders/{id}/cancellation` with `{ approve: true }`), verify `CANCELLED` and stock restored.
  3. On a delivered/approved-return test order (seeded or transitioned in QA), verify Seller return receipt button (`POST /api/v1/seller/orders/returns/{returnId}/confirm-receipt`).
- **Expected result:** All Seller order state transitions commit atomically in PostgreSQL and pass `scripts/qa/verify-database.sql` (`0` mismatches).
- **Required evidence:** Network captures for `/confirm`, `/cancellation`, `/confirm-receipt`; screenshots of updated `/seller?tab=orders` and `/orders/:id`; `verify-database.sql` zero-mismatch output.
- **Rollback/cleanup considerations:** Disposable QA teardown.
- **Explicit authorization required:** **NO** for disposable QA; **YES** for shared Staging.
