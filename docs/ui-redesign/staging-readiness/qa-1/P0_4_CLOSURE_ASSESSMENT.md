# TORII — QA-1: P0-4 CLOSURE ASSESSMENT

- **Assessment Date:** 2026-11-20
- **Blocker Evaluated:** **P0-4 — Seller Real-Mode Browser E2E Coverage**
- **P0-4 Closure Decision:**

> ## **P0-4: CLOSED**
> All 8 Seller Real-Mode browser test groups (**`STG-SEL-01` through `STG-SEL-08`**), 12 negative/auth/concurrency/resilience/isolation checks, and all full-system regression gates passed cleanly against the real Spring Boot API (`demo` profile) and disposable PostgreSQL 17 QA database (`torii_demo_db:5656`, Flyway V1–V26) with `0` database invariant mismatches and `0` open P0/P1 defects.

- **Overall Project Release Decision (UNCHANGED):**

> ## **CONDITIONAL GO** *(Staging / Internal UAT Ready; **NOT** Production `GO`)*
> Closing `P0-4` does **NOT** authorize Production release. Four Production blockers (**`P0-1`, `P0-2`, `P0-3`, `P0-5`**) remain **OPEN**.

---

## 1. P0-4 Closure Criteria Verification

| Criterion | Required | Verified Evidence | Status |
| --- | --- | --- | :---: |
| All 8 `STG-SEL-01..08` executed in real Playwright browser (`VITE_USE_MOCK_API=false`) | 8/8 PASS | `scripts/qa/seller-real-mode-e2e.mjs` — **8/8 `PASS — Real Backend (Disposable QA)`** (`.local/continuous-qa/20261120-183205-038-24728/seller-e2e/seller-e2e-report.json`) | **PASS** |
| Real HTTP requests, reload persistence & PostgreSQL verification | Required for all 8 groups | Verified in [SELLER_REAL_MODE_E2E_REPORT.md](./SELLER_REAL_MODE_E2E_REPORT.md) & [SELLER_API_CONTRACT_VERIFICATION.md](./SELLER_API_CONTRACT_VERIFICATION.md) | **PASS** |
| Failure, Auth (`401`/`403`/`404`/`409`/`400`), double-click, network abort & retry | Verified | 12/12 checks PASS, `0` uncaught `pageErrors` | **PASS** |
| Confirmed defects fixed cleanly without altering backend/schema/business rules | All P0/P1 fixed | `BUG-QA1-001` (P1) & `BUG-QA1-002` (P2) fixed in frontend only + unit tests in `qa1-seller-regressions.test.ts` | **PASS** |
| Full regression gates green | Zero regressions | `typecheck` PASS, Vitest **23/23 (`220 passed \| 2 todo`)**, ESLint `0/0`, Build PASS, JUnit **`158/158`**, `torii-demo-browser` PASS, `commerce-regression` PASS, `route-measurements` **378/378 (`0` findings)**, `verify-database.sql` **`0` mismatches** | **PASS** |
| Strict isolation & safety preserved | Zero external calls / zero dev DB writes / zero Landing/Staff/Admin regressions | Disposable `torii_demo_db:5656`, VNPay & GHN disabled, `landing-integrity.test.ts` 4/4 PASS, `washi-theme-scope.test.ts` 4/4 PASS, `Nexus` & `Nexus-Personal-Lab` untouched | **PASS** |

---

## 2. Updated Production Blocker Tracker

| Blocker | Status | Summary & Remaining Gate |
| --- | :---: | --- |
| **`P0-1`** | **OPEN** | `PaymentServiceImpl.java:64, 509` hardcodes VNPay Sandbox URL; Production VNPay URL requires authorized Production backend change. |
| **`P0-2`** | **OPEN** | Live VNPay Sandbox HTTPS redirect, public HTTPS IPN (`/api/v1/webhooks/vnpay/ipn`), QueryDR & gateway refund (`STG-VNP-01..07`) remain **`NOT TESTED`**. |
| **`P0-3`** | **OPEN** | Live GHN Staging quote, label creation, sync & 10 pickup origin env vars (`STG-GHN-01..07`) remain **`NOT TESTED`**. |
| **`P0-4`** | **CLOSED** | Closed in QA-1: `STG-SEL-01..08` automated and verified **PASS — Real Backend (Disposable QA)**; `BUG-QA1-001` (P1) & `BUG-QA1-002` (P2) fixed and regression-tested. |
| **`P0-5`** | **OPEN** | Approved Fee Policy (`BR-FP-02` / `ApprovedFeePolicy`) required before seller payout release and real consignment fee settlement (note: `STG-SEL-07` verified inbound shipment using a disposable QA `FEE_PAID` fixture). |

---

## 3. Files Modified in QA-1 (Scope Audit)

- **QA Automation Scripts:**
  - `scripts/qa/seller-real-mode-e2e.mjs` (new executable Real-Mode Seller E2E suite)
  - `scripts/qa/run-regression.ps1` (wired `seller-real-mode-e2e` into isolated QA runner)
- **Focused Frontend Bug Fixes (Confirmed by Executable Tests):**
  - `frontend/src/features/seller/consignment/ConsignmentList.tsx` (`BUG-QA1-001`)
  - `frontend/src/features/seller/SellerWorkspace.tsx` (`BUG-QA1-001`)
  - `frontend/src/features/seller/products/ProductCreateForm.tsx` (`BUG-QA1-002`)
  - `frontend/tests/qa1-seller-regressions.test.ts` (new Vitest regression tests)
- **QA-1 Documentation Deliverables (`docs/ui-redesign/staging-readiness/qa-1/`):**
  - `SELLER_REAL_MODE_E2E_REPORT.md`
  - `SELLER_API_CONTRACT_VERIFICATION.md`
  - `SELLER_BUSINESS_STATE_MATRIX.md`
  - `SELLER_QA_BUG_REGISTER.md`
  - `QA_DATABASE_INVARIANTS.md`
  - `P0_4_CLOSURE_ASSESSMENT.md`
- **Strictly Untouched:** `backend/**`, Flyway migrations, VNPay/GHN logic, Landing Page, Staff/Admin design, persistent dev PostgreSQL (`5432`), `Nexus`, and `Nexus-Personal-Lab`.
