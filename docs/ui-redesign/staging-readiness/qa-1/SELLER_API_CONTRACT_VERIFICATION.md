# TORII — QA-1: SELLER API CONTRACT VERIFICATION

- **Audit & Execution Date:** 2026-11-20
- **Environment:** Spring Boot (`demo` profile, `http://127.0.0.1:8284/api/v1`) + PostgreSQL 17 (`torii_demo_db:5656`, Flyway V1–V26) + React Real Mode (`VITE_USE_MOCK_API=false`).
- **Evidence Source:** `.local/continuous-qa/20261120-183205-038-24728/seller-e2e/seller-e2e-report.json` (zero mocked API responses).

---

## 1. Verified Seller & Cross-Actor Real HTTP Endpoints

| Method & Endpoint | Caller Role | Real HTTP Status Observed | Request / Response Contract Verified | Status |
| --- | --- | :---: | --- | :---: |
| `GET /api/v1/catalog/categories` | `SELLER` (public) | `200` | Returned 15 active categories (`ApiResponse<CategoryDTO[]>`) dynamically bound into `ProductCreateForm` | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/seller/products` (`FIXED`) | `SELLER` (`seller02`) | `200` | Persisted `kind = FIXED`, `moderation = PENDING`, `stock = 3`, generated `PRODUCT_FIXED_REVIEW` task | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/seller/products` (`CONSIGNMENT`) | `SELLER` (`seller02`) | `200` | Persisted `kind = CONSIGNMENT`, `moderation = PENDING`, `stock = 1`, generated `PRODUCT_CONSIGNMENT_REVIEW` task | **PASS — Real Backend (Disposable QA)** |
| `GET /api/v1/seller/products/inventory` | `SELLER` (`seller02`) | `200` | Returns `ProductInventoryDTO[]` with `categoryName`, `available`, `reserved`, `allocated`, `sold`, `paused`, `rejectionNote` | **PASS — Real Backend (Disposable QA)** |
| `PUT /api/v1/seller/products/{id}/resubmit` | `SELLER` (`seller02`) | `200` | Transitions `REJECTED → PENDING`, clears `rejectionNote = null`, creates new `REVIEW` task | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/seller/products/{id}/revision` | `SELLER` (`seller02`) | `200` | Returns `ProductRevisionDTO` with `status = PENDING_REVIEW`; original `products` row untouched | **PASS — Real Backend (Disposable QA)** |
| `PATCH /api/v1/seller/products/{id}/pause?pause=true\|false` | `SELLER` (`seller02`) | `200` | Toggles `products.paused`; hides/restores from public `/api/v1/products` and toggles `404` on `/api/v1/products/{id}` for non-owners | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/seller/products/{id}/consignment-request` | `SELLER` (`seller02`) | `200` | Persisted both `serviceType = ONLINE` and `serviceType = PREMIUM` (`status = SUBMITTED`, `feePolicyStatus = PENDING_POLICY`) | **PASS — Real Backend (Disposable QA)** |
| `GET /api/v1/seller/consignment-requests` | `SELLER` (`seller02`) | `200` | Returns `ConsignmentResponseDTO[]` including nested `latestProposal`, `inboundCarrier`, `inboundTrackingNumber`, `physicalCustody` | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/seller/consignment-requests/{id}/proposals/{pid}/reject` | `SELLER` (`seller02`) | `200` | Requires `feedback.length >= 10`; sets `proposal.status = REJECTED`, `consignment.status = SUBMITTED`, dispatches revision `AUCTION` task | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/seller/consignment-requests/{id}/proposals/{pid}/accept` | `SELLER` (`seller02`) | `200` | Sets `proposal.status = ACCEPTED`, `consignment.status = PROPOSAL_ACCEPTED`, `feePolicyStatus = PENDING_POLICY` | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/seller/consignment-requests/{id}/inbound-shipment` | `SELLER` (`seller02`) | `200` | Succeeds strictly for `PREMIUM` + `FEE_PAID` + `PAID`; persists carrier/tracking, logs `warehouse_movements`, creates `WAREHOUSE_RECEIVING` task | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/seller/orders/{id}/confirm` | `SELLER` (`seller02`) | `200` | `{ action: "CONFIRM", reason }` transitions `AWAITING_SELLER → CONFIRMED` | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/seller/orders/{id}/cancellation` | `SELLER` (`seller02`) | `200` | `{ approve: true, reason }` transitions `cancellationStatus = APPROVED`, `status = CANCELLED`, releases `allocated` stock | **PASS — Real Backend (Disposable QA)** |
| `GET /api/v1/seller/orders/returns` & `POST .../returns/{rid}/confirm-receipt` | `SELLER` (`seller02`) | `200` | Transitions `APPROVED → RECEIVED` (`demo-return-155`) and sets `receivedAt` | **PASS — Real Backend (Disposable QA)** |
| `GET /api/v1/seller/orders/payouts` | `SELLER` (`seller02`) | `200` | Returns `PayoutResponseDTO[]` matching PostgreSQL `payout_records` (`1` `PAID` = `1,786,000` VND) | **PASS — Real Backend (Disposable QA)** |
| `POST /api/v1/staff/operations/warehouse-receipts/{id}` | `OPERATIONS` (`operations01`) | `200` | Sets `receiptStatus = COMPLETED` and `consignment_requests.physical_custody = true` | **PASS — Real Backend (Disposable QA)** |

---

## 2. Negative, Authorization, Conflict & Resilience Contract Verification

| HTTP / Failure Class | Test Case Executed Against Live Spring Boot | Expected | Actual Observed | Status |
| --- | --- | :---: | :---: | :---: |
| **`401 Unauthorized`** | `GET /api/v1/seller/products/inventory` without Bearer token | `401` | `401` | **PASS** |
| **`401 Unauthorized`** | `GET /api/v1/seller/consignment-requests` without Bearer token | `401` | `401` | **PASS** |
| **`403 Forbidden`** | `buyer06` calling `POST /api/v1/seller/products` with schema-valid body | `403` | `403` | **PASS** |
| **`403 Forbidden`** | `seller18` (unverified KYC, `identity_status = NONE`) calling `POST /api/v1/seller/products` | `403` | `403` | **PASS** |
| **`403 Forbidden`** | Cross-Seller `seller03` calling `PATCH /pause`, `POST /revision`, `POST /consignment-request`, `GET /consignment-requests/{id}`, `POST /proposals/{pid}/accept` on `seller02` resources | `403` | `403` (5/5) | **PASS** |
| **`404 Not Found`** | `PATCH /api/v1/seller/products/nonexistent-qa1-id/pause?pause=true` | `404` | `404` | **PASS** |
| **`404 Not Found`** | `GET /api/v1/seller/consignment-requests/nonexistent-qa1-id` & `POST .../nonexistent-qa1-prod/consignment-request` | `404` | `404` (2/2) | **PASS** |
| **`404 Not Found` (Paused Guard)** | `buyer06` calling `GET /api/v1/products/{pausedProductId}` | `404` | `404` | **PASS** |
| **`400 Bad Request`** | `POST /api/v1/seller/products` with 1 image (`< 3`) | `400` | `400` | **PASS** |
| **`400 Bad Request`** | `POST /api/v1/seller/products` with `serial` present and `stock = 2` (`> 1`) | `400` | `400` | **PASS** |
| **`400 Bad Request`** | `POST /consignment-request` on `FIXED` product | `400` | `400` | **PASS** |
| **`400 Bad Request`** | `POST /inbound-shipment` on `PREMIUM` consignment before `FEE_PAID` (Guard A2) | `400` | `400` | **PASS** |
| **`400 Bad Request`** | `POST /inbound-shipment` on `ONLINE` consignment | `400` | `400` | **PASS** |
| **`409 Conflict`** | Duplicate `POST /consignment-request` on already-consigned product | `409` | `409` | **PASS** |
| **`409 Conflict`** | Replay `POST /proposals/{pid}/accept` & `POST /proposals/{pid}/reject` on already-accepted Proposal v2 | `409` | `409` (2/2) | **PASS** |
| **`409 Conflict`** | Conflicting `POST /inbound-shipment` with a different tracking number after already declared | `409` | `409` | **PASS** |
| **`200 Idempotent Replay`** | Re-submitting identical `trackingNumber` to `POST /inbound-shipment` | `200` | `200` | **PASS** |
| **Network Abort + Retry** | Aborted `POST /seller/products` preserves `ProductCreateForm` inputs; retry succeeds `200` | Alert + Retry `200` | Verified | **PASS** |
| **`503` Recovery (No Mock Fallback)** | `503` on `GET /seller/products/inventory` renders alert + `"Thử lại"` button; retry loads real inventory | Alert + Retry `200` | Verified | **PASS** |
| **Double-Click Guard** | Rapid double-click on `"Đăng vật phẩm"` dispatches strictly `1` `POST /seller/products` | `1` request | `1` request | **PASS** |

> **Contract Note on `422` vs `400`:** Spring Boot's `GlobalExceptionHandler` maps domain validation (`INVALID_REQUEST_PAYLOAD`, e.g., `< 3` images, `FIXED` product consignment, `serial` with `stock > 1`, Guard A2 pre-`FEE_PAID`) to HTTP **`400`** rather than `422`. Frontend `ApiError` propagation for `422` remains covered in `frontend/tests/phase-e-seller.test.ts` (test #6).
