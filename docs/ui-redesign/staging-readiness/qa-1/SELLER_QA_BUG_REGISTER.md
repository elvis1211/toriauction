# TORII — QA-1: SELLER QA BUG REGISTER

- **Audit Date:** 2026-11-20
- **Total Real Frontend Defects Confirmed by Executable Real-Mode Tests:** **2 defects** (`0` P0, `1` P1, `1` P2)
- **Status:** **2/2 FIXED & VERIFIED** against Real Spring Boot + Disposable PostgreSQL 17 + Vitest (`0` open QA-1 defects).
- **Backend / Business-Rule Defects:** `0` (no backend or database schema modifications required or performed).

---

## 1. Confirmed Defects & Resolutions

| Bug ID | Severity | Affected Files | Executable Reproduction Evidence | Root Cause | Minimal Focused Fix Applied | Verification Evidence | Status |
| --- | :---: | --- | --- | --- | --- | --- | :---: |
| **`BUG-QA1-001`** | **P1** | `frontend/src/features/seller/consignment/ConsignmentList.tsx`, `frontend/src/features/seller/SellerWorkspace.tsx` | Pre-fix run `.local/continuous-qa/20261120-181749-781-9916/seller-e2e/seller-e2e-report.json` (`STG-SEL-07`): `PREMIUM` consignment in `status = FEE_PAID`, `feePolicyStatus = PAID` rendered `0` `.washi-inbound-box` elements! | `ConsignmentList.tsx:186-191` & `SellerWorkspace.tsx:194-202` gated the inbound shipment form on `PROPOSAL_ACCEPTED \| AWAITING_INBOUND_SHIPMENT \| FEE_PENDING`, completely omitting `FEE_PAID` (the **only** status allowed by backend `ConsignmentServiceImpl.java:373` Guard A2), did not hide the editable form once `inboundTrackingNumber` was set, and exposed a doomed form in `PROPOSAL_ACCEPTED / PENDING_POLICY` (triggering `400` with raw `PENDING_POLICY` in error text). | Added exported `canDeclarePremiumInbound(c, allowPreFeeMock)` helper: renders `.washi-inbound-box` when `PREMIUM && !physicalCustody && !inboundTrackingNumber && (status === "FEE_PAID" && feePolicyStatus === "PAID" \|\| status === "AWAITING_INBOUND_SHIPMENT" \|\| (allowPreFeeMock && ...))`; hides editable form once tracking is saved; shows honest waiting-for-fee-confirmation disclosure when `PROPOSAL_ACCEPTED / FEE_PENDING` in Real Mode. Reused in `SellerWorkspace.tsx` priority counter. | `qa1-seller-regressions.test.ts` (test #1 PASS); `STG-SEL-07` **PASS — Real Backend (Disposable QA)** in `20261120-183205-038-24728` (including Operations Staff vault receipt). | **FIXED** |
| **`BUG-QA1-002`** | **P2** | `frontend/src/features/seller/products/ProductCreateForm.tsx` | Pre-fix runs `20261120-180626-098-11808` & `20261120-181749-781-9916` (`STG-SEL-01`): submitting a `CONSIGNMENT` product with 1 image bypassed client validation and failed on Spring Boot `ProductImageValidator` with HTTP `400` (`Số lượng ảnh sản phẩm phải từ 3 đến 10 ảnh (Hiện có: 1)`). | `ProductCreateForm.tsx:197` checked `images.length < 1 \|\| images.length > 10` for `CONSIGNMENT` and displayed `(n ảnh, tối đa 10)` while backend `ProductImageValidator.java:14` enforces `MIN_IMAGES = 3` for both `FIXED` and `CONSIGNMENT`. | Aligned `ProductCreateForm.tsx` client validation to `images.length < 3 \|\| images.length > 10` and section label to `({images.length}/3–10 ảnh bắt buộc)` for both listing types. | `qa1-seller-regressions.test.ts` (test #2 PASS); `STG-SEL-01` **PASS — Real Backend (Disposable QA)** (`CONSIGNMENT 1-image submission handled (CLIENT_BLOCKED)`). | **FIXED** |

---

## 2. Non-Defect QA Observations (Environmental / Existing Baseline)

| Observation | Classification | Explanation |
| --- | :---: | --- |
| `review01` hit `CONCURRENT_TASK_LIMIT_EXCEEDED` (`1/1`) when claiming a second task | Expected Backend Rule (`PASS`) | Seeded `torii-demo.sql` assigns `demo-review-266` (`IN_PROGRESS`) to `review01`; QA-1 script uses `review02` who has `0` active tasks. Confirms real concurrency lease enforcement. |
| `recordServiceFeePayment` HTTP endpoint returns `409` outside Spring `test` profile | Open Blocker `P0-5` (Intentional Backend Guard) | `ConsignmentServiceImpl.java:654` intentionally blocks consignment fee settlement until `ApprovedFeePolicy` (`P0-5`) is approved; `STG-SEL-07` applies the same `DEMO_HISTORICAL` `FEE_PAID` fixture pattern used in `scripts/torii-demo.sql:146-153` strictly inside disposable `torii_demo_db:5656`. |
| `torii-demo-browser.mjs` timed out once on run `181749` during pre-fix checkout step, then passed on runs `180343`, `180626`, `181025`, `181345`, `182357`, and `183205` | Intermittent Local CPU Timing | Pre-existing script (`torii-demo-browser.mjs`) passed cleanly in the final Full (`182357`) and Browser+RouteSweep (`183205`) verification runs. |
