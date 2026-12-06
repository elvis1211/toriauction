# TORII — QA-1: SELLER BUSINESS STATE MATRIX

- **Verification Date:** 2026-11-20
- **Source of Truth:** Verified end-to-end against live Spring Boot (`demo` profile) + PostgreSQL 17 (`torii_demo_db:5656`) + Warm Washi Seller UI (`VITE_USE_MOCK_API=false`).

---

## 1. Product Lifecycle State Transitions

| Entity / Initial State | Actor & Action | Allowed? | Resulting State (API + DB) | UI Behavior Verified | Verification Group |
| --- | --- | :---: | --- | --- | :---: |
| New (`FIXED`, 3–10 imgs, desc 25–250) | KYC-verified `SELLER` creates product | **YES** | `moderation = PENDING`, `stock = 3`, `REVIEW` task `PENDING` | Appears in `Kho bán trực tiếp` after reload | `STG-SEL-01` |
| New (`CONSIGNMENT`, 3–10 imgs, desc >=15) | KYC-verified `SELLER` creates product | **YES** | `moderation = PENDING`, `stock = 1`, `REVIEW` task `PENDING` | Stock input locked to `1`; appears in `Kho ký gửi đấu giá` | `STG-SEL-01` |
| New (`CONSIGNMENT`, 1 img) | `SELLER` attempts create | **NO** | Blocked client-side (`BUG-QA1-002` fixed); API returns `400` | Inline error alert; typed inputs preserved | `STG-SEL-01` |
| New (any) | Unverified KYC `SELLER` (`seller18`) | **NO** | `403` (`ACCOUNT_INACTIVE`); zero DB row | KYC alert banner shown in `/seller` | Section 5 |
| `PENDING` | `REVIEW` Staff claims & rejects with reason | **YES** | `moderation = REJECTED`, `rejection_note` saved | Rejection note shown in table row & Edit modal | `STG-SEL-02` |
| `REJECTED` | Owner `SELLER` edits & resubmits (`PUT /resubmit`) | **YES** | `moderation = PENDING`, `rejection_note = NULL`, new `REVIEW` task | Persists `PENDING` across browser reload | `STG-SEL-02` |
| `APPROVED` (`FIXED`) | Owner `SELLER` submits revision (`POST /revision`) | **YES** | `product_revisions.status = PENDING_REVIEW`; live `products` row unchanged | Category/Brand/Serial/Stock inputs disabled (`isApprovedEdit`); Guest still sees original live product | `STG-SEL-03` |
| `APPROVED` (`FIXED`, `paused=false`) | Owner `SELLER` pauses (`PATCH /pause?pause=true`) | **YES** | `products.paused = true` | Excluded from public `/products`; Buyer `/products/:id` returns `404` & `0` buy CTAs | `STG-SEL-04` |
| `APPROVED` (`FIXED`, `paused=true`) | Owner `SELLER` unpauses (`PATCH /pause?pause=false`) | **YES** | `products.paused = false` | Restored in public `/products` & Buyer `"Thêm vào giỏ hàng"` | `STG-SEL-04` |

---

## 2. Consignment & Appraisal Proposal State Transitions

| Initial State | Actor & Action | Allowed? | Resulting State (API + DB) | UI Behavior Verified | Verification Group |
| --- | --- | :---: | --- | --- | :---: |
| `APPROVED` `CONSIGNMENT` (unconsigned) | Owner `SELLER` submits `ONLINE` or `PREMIUM` | **YES** | `consignment_requests.status = SUBMITTED`, `fee_policy_status = PENDING_POLICY`, `AUCTION` task created | Card renders in `/seller?tab=consignment`; zero `PENDING_POLICY` or `8%` fee text | `STG-SEL-05` |
| Already consigned product | Owner `SELLER` submits duplicate request | **NO** | `409 CONFLICT` | Button disabled (`Đã mở hồ sơ ký gửi`) | `STG-SEL-05` |
| `FIXED` product | `SELLER` attempts consignment API | **NO** | `400 BAD_REQUEST` | Consignment CTA not rendered for `FIXED` | `STG-SEL-05` |
| `SUBMITTED` | `AUCTION` Staff claims task & submits Proposal v1 | **YES** | `consignment.status = PROPOSAL_PENDING`, `proposal v1 = SUBMITTED` | Card shows `Đề xuất thẩm định giá v1` + Accept/Reject controls | `STG-SEL-06` |
| `PROPOSAL_PENDING` (v1 `SUBMITTED`) | `SELLER` rejects with `< 10` chars | **NO** | Blocked client-side (no HTTP call) | Alert `"tối thiểu 10 ký tự"` shown; input preserved | `STG-SEL-06` |
| `PROPOSAL_PENDING` (v1 `SUBMITTED`) | `SELLER` rejects with `>= 10` chars | **YES** | `v1 = REJECTED` (feedback stored), `consignment = SUBMITTED`, revision `AUCTION` task dispatched | Feedback rendered on card | `STG-SEL-06` |
| `PROPOSAL_PENDING` (v2 `SUBMITTED`) | `SELLER` accepts Proposal v2 | **YES** | `v2 = ACCEPTED`, `consignment = PROPOSAL_ACCEPTED`, `fee_policy_status = PENDING_POLICY` | Vietnamese badge `"Đã chấp thuận đề xuất"`, fee shown as `"Chờ xác nhận chính sách"` | `STG-SEL-06` |
| `PROPOSAL_ACCEPTED` (v2 `ACCEPTED`) | `SELLER` replays accept or reject | **NO** | `409 CONFLICT` | Action buttons hidden after acceptance | `STG-SEL-06` |
| `PREMIUM` + `PROPOSAL_ACCEPTED` (`PENDING_POLICY`) | `SELLER` attempts inbound shipment before `FEE_PAID` | **NO** | `400 BAD_REQUEST` (Guard A2) | Form hidden; honest disclosure shown (`BUG-QA1-001` fix) | `STG-SEL-07` |
| `ONLINE` + `FEE_PAID` (`PAID`) | `SELLER` attempts inbound shipment | **NO** | `400 BAD_REQUEST` | `.washi-inbound-box` NOT rendered for `ONLINE` | `STG-SEL-07` |
| `PREMIUM` + `FEE_PAID` (`PAID`, no tracking) | `SELLER` submits synthetic carrier & tracking | **YES** | `inbound_tracking_number` & `inbound_carrier` saved, `warehouse_movements` logged, `WAREHOUSE_RECEIVING` task created | Tracking persists on reload; editable form hides (`BUG-QA1-001` fix) | `STG-SEL-07` |
| `PREMIUM` + `FEE_PAID` (tracking already set) | `SELLER` submits same tracking vs different tracking | Same: **YES** (`200`) / Diff: **NO** (`409`) | Idempotent return on same tracking; `409` on different tracking | Editable form hidden once tracking declared | `STG-SEL-07` |
| `PREMIUM` + `FEE_PAID` + inbound tracking | `OPERATIONS` Staff creates `COMPLETED` warehouse receipt | **YES** | `physical_custody = true`, `warehouse_receipts.receipt_status = COMPLETED` | Seller card displays `"Đã lưu kho bảo an"` badge after reload | `STG-SEL-07` |

---

## 3. Seller Order, Cancellation, Return & Finance State Transitions

| Initial State | Actor & Action | Allowed? | Resulting State (API + DB) | UI Behavior Verified | Verification Group |
| --- | --- | :---: | --- | --- | :---: |
| `COD` order `AWAITING_SELLER` | Owner `SELLER` confirms order | **YES** | `status = CONFIRMED`, `confirmed_by = seller02`; stock remains `allocated` | Moves to `Đã xác nhận / Chờ vận đơn`; KPI decrements | `STG-SEL-08` |
| `COD` order `AWAITING_SELLER` + Buyer `cancellationStatus = PENDING` | Owner `SELLER` approves cancellation | **YES** | `status = CANCELLED`, `cancellation_status = APPROVED`; `products.allocated` decremented (`3 → 2`) | Moves to `Đã hủy`; stock invariant verified | `STG-SEL-08` |
| `DELIVERED` order + `SUPPORT` approved `SELLER` return (`APPROVED`) | Owner `SELLER` confirms return receipt | **YES** | `return_requests.status = RECEIVED`, `received_at` populated | Return panel badge updates to `RECEIVED`; button hidden | `STG-SEL-08` |
| `payout_records` (`PAID` = 1, `1,786,000`) | Owner `SELLER` views `/seller?tab=finance` | **YES** | Read-only consistency with DB | `"Đã giải ngân (1)"` matches exact DB `PAID` records | `STG-SEL-08` |
