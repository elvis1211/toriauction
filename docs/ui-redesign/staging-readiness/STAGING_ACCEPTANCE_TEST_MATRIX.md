# TORII — STAGING ACCEPTANCE TEST MATRIX

- **Document Version:** Post-Phase F Preflight (2026-11-20)
- **Purpose:** Controlled **Staging Acceptance Test Plan** covering external VNPay Sandbox, GHN Staging, Seller Real-Mode Browser E2E, Core Commerce/Auction Regression, RBAC/Theme Isolation, and Figma Visual Sign-Off.
- **Current Baseline:** `218` Frontend Vitest PASS (`Mock Mode`), `158` Backend JUnit PASS (`Real Backend`), `378/378` Route×Viewport PASS (`Real Backend`), `0` DB mismatches (`verify-database.sql`). External VNPay & GHN are **`NOT TESTED`** until this matrix is executed with authorization.

---

## 1. Execution Summary Table

| ID | Category | Test Case Name | Environment | Explicit Authorization Required? |
| --- | --- | --- | --- | :---: |
| `STG-VNP-01` | VNPay Sandbox | Provider Diagnostics Preflight (Zero Transactions) | Staging HTTPS | **NO** (read-only) |
| `STG-VNP-02` | VNPay Sandbox | Fixed-Price VNPay Initiation, Sandbox Payment & HTTPS IPN `00/00` | Staging HTTPS + VNPay Sandbox | **YES** |
| `STG-VNP-03` | VNPay Sandbox | Return-Before-IPN Pending State & Polling Guard (`BUG-VNPAY-05`) | Staging HTTPS + VNPay Sandbox | **YES** |
| `STG-VNP-04` | VNPay Sandbox | Duplicate / Replay IPN Idempotency (`RspCode: 02`) & Invalid HMAC (`97`) | Staging HTTPS | **YES** |
| `STG-VNP-05` | VNPay Sandbox | Failed / Cancelled Sandbox Payment (`02` / `24`) | Staging HTTPS + VNPay Sandbox | **YES** |
| `STG-VNP-06` | VNPay Sandbox | Expired-Reservation Late Callback → `RECONCILIATION_REQUIRED` | Staging HTTPS | **YES** |
| `STG-VNP-07` | VNPay Sandbox | Finance Staff `QueryDR` & Two-Phase Gateway Refund Sync | Staging HTTPS + VNPay Sandbox | **YES** |
| `STG-GHN-01` | GHN Staging | Provider & Pickup-Origin Diagnostics (`verifyRemote=true`) | Staging + GHN Staging | **NO** (read-only) |
| `STG-GHN-02` | GHN Staging | GHN Master Address Picker & Verified Fee Quote (`SELLER_PICKUP`) | Staging + GHN Staging | **YES** |
| `STG-GHN-03` | GHN Staging | Stale Fee Detection (`409`) & Client `fromDistrictId` Anti-Tampering (`400`) | Staging + GHN Staging | **YES** |
| `STG-GHN-04` | GHN Staging | Seller Shipment Label Creation (`FIXED` Order) & Idempotency | Staging + GHN Staging | **YES** |
| `STG-GHN-05` | GHN Staging | Operations Staff Shipment Label Creation (`PREMIUM_AUCTION` / `WAREHOUSE_PICKUP`) & Seller RBAC Deny | Staging + GHN Staging | **YES** |
| `STG-GHN-06` | GHN Staging | Shipment Status Sync (`detail-by-client-code`) & COD Non-Auto-Paid Guard (`BR-FIN-01`) | Staging + GHN Staging | **YES** |
| `STG-GHN-07` | GHN Staging | Provider Disabled / Timeout / Error Degradation (No Fake Fee Fallback) | Isolated QA / Staging | **NO** (disposable QA) / **YES** (Staging) |
| `STG-SEL-01` | Seller Real Mode | Product Creation (`FIXED` & `CONSIGNMENT`) End-to-End | Isolated QA / Staging Real Mode | **NO** (disposable QA) / **YES** (Staging) |
| `STG-SEL-02` | Seller Real Mode | Product Rejection & Resubmission (`PUT /resubmit`) | Isolated QA / Staging Real Mode | **NO** (disposable QA) / **YES** (Staging) |
| `STG-SEL-03` | Seller Real Mode | Approved-Product Restricted Revision (`POST /revision`) | Isolated QA / Staging Real Mode | **NO** (disposable QA) / **YES** (Staging) |
| `STG-SEL-04` | Seller Real Mode | Product Pause & Unpause (`PATCH /pause`) | Isolated QA / Staging Real Mode | **NO** (disposable QA) / **YES** (Staging) |
| `STG-SEL-05` | Seller Real Mode | `ONLINE` & `PREMIUM` Consignment Creation | Isolated QA / Staging Real Mode | **NO** (disposable QA) / **YES** (Staging) |
| `STG-SEL-06` | Seller Real Mode | Consignment Proposal Rejection & Acceptance | Isolated QA / Staging Real Mode | **NO** (disposable QA) / **YES** (Staging) |
| `STG-SEL-07` | Seller Real Mode | `PREMIUM` Inbound Shipment Declaration & Vault Receipt | Isolated QA / Staging Real Mode | **NO** (disposable QA) / **YES** (Staging) |
| `STG-SEL-08` | Seller Real Mode | Seller Order Confirmation, Cancellation Decision & Return Receipt | Isolated QA / Staging Real Mode | **NO** (disposable QA) / **YES** (Staging) |
| `STG-COM-01` | Core Commerce | Cart Multi-Seller Split, Buy Now Quantity Preservation & COD Checkout | Staging Real Mode | **YES** |
| `STG-COM-02` | Core Auction | 10% Deposit Lock, 5% Bid Increment, Self-Outbid Block, Buy Now & 24h Winner VNPay Checkout | Staging Real Mode + VNPay Sandbox | **YES** |
| `STG-SEC-01` | RBAC & Isolation | 5-Actor Negative Authorization, Landing/Staff/Admin Non-Washi Isolation & HTTPS Cookie Flags | Staging HTTPS | **NO** (read-only/non-destructive) |
| `STG-UI-01` | Figma Fidelity | Side-by-Side Designer Review of 8 Rate-Limited Frames (`1280px` & `375px`) | Staging Build + Exported Figma PNGs | **NO** |

---

## 2. Detailed Test Case Specifications

### Group A — VNPay Sandbox Acceptance (`STG-VNP-01` – `STG-VNP-07`)

#### `STG-VNP-01` — Provider Diagnostics Preflight (Zero Transactions)
- **Preconditions:** Staging backend running with VNPay Sandbox env vars (`VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_PAYMENT_URL`, `VNPAY_RETURN_URL`, `VNPAY_IPN_URL=https://<host>/api/v1/webhooks/vnpay/ipn`); Admin/Finance JWT issued.
- **Test environment:** Staging HTTPS (Real Spring Boot + PostgreSQL).
- **Steps:**
  1. Call `GET /api/v1/system/providers?verifyRemote=false` with valid Bearer token.
  2. Inspect `data.vnpay` fields; verify no secrets are present in JSON response.
- **Expected result:** HTTP `200`, `configured: true`, `tmnCodeConfigured: true`, `hashSecretConfigured: true`, `returnUrlConfigured: true`, `returnUrlIsHttps: true`, `ipnUrlConfigured: true`, `blockedReason: null`, `paymentUrl` equals VNPay Sandbox URL.
- **Required evidence:** Redacted JSON response capture + timestamp.
- **Rollback/cleanup considerations:** None (strictly read-only).
- **Explicit authorization required:** **NO** (read-only diagnostics).

#### `STG-VNP-02` — Fixed-Price VNPay Initiation, Sandbox Payment & HTTPS IPN `00/00`
- **Preconditions:** `STG-VNP-01` PASS; VNPay Sandbox Merchant Portal IPN URL registered to `https://<staging-host>/api/v1/webhooks/vnpay/ipn`; test Buyer & approved `FIXED` test product (`stock >= 2`) seeded.
- **Test environment:** Staging HTTPS + VNPay Sandbox (`sandbox.vnpayment.vn`).
- **Steps:**
  1. Buyer adds test product to cart, navigates to `/checkout`, selects `VNPAY`, clicks `"Đặt hàng và chuyển sang VNPAY"`.
  2. Verify `POST /api/v1/buyer/orders/{id}/vnpay-init` returns signed `sandbox.vnpayment.vn` URL and redirects browser.
  3. Complete payment on VNPay Sandbox using VNPay's official test NCB card credentials.
  4. Observe redirect back to `/checkout/vnpay-return` and server-to-server `GET /api/v1/webhooks/vnpay/ipn` arrival in backend logs.
  5. Open `/orders/:id` and inspect DB state.
- **Expected result:** IPN returns `{"RspCode":"00","Message":"Confirm Success"}`; `PaymentAttempt.status = PAID` with numeric `gatewayTransactionNo`; `Order.paymentStatus = PAID`, `Order.status = AWAITING_SELLER`, `reservationStatus = COMMITTED`; product `reserved` decremented and `allocated` incremented; `/checkout/vnpay-return` renders `PAYMENT_SUCCESS`.
- **Required evidence:** Redacted `vnpay-init` response, backend IPN access/app log showing `RspCode=00`, screenshot of `/checkout/vnpay-return` & `/orders/:id`, SQL snapshot of `orders`, `payment_attempts`, `products`.
- **Rollback/cleanup considerations:** Mark test order as Staging QA record; if needed, execute `STG-VNP-07` refund or archive test order in Staging cleanup window.
- **Explicit authorization required:** **YES** (executes external VNPay Sandbox transaction).

#### `STG-VNP-03` — Return-Before-IPN Pending State & Polling Guard (`BUG-VNPAY-05`)
- **Preconditions:** `STG-VNP-01` PASS; test Buyer creates a VNPay order and obtains valid signed return params (or observes browser return arriving before IPN).
- **Test environment:** Staging HTTPS + VNPay Sandbox.
- **Steps:**
  1. Observe `POST /api/v1/buyer/orders/vnpay-return/verify` when `order.paymentStatus` is still `PENDING` (before IPN commits).
  2. Verify `/checkout/vnpay-return` renders `PAYMENT_PENDING` (not `PAYMENT_SUCCESS`) and polls `GET /api/v1/buyer/orders/{id}` every `4s` (up to 10 retries).
  3. Once IPN or Finance `QueryDR` commits `PAID`, click `"Kiểm tra lại"` (or wait for next poll tick).
- **Expected result:** Browser return alone **never** marks DB `order.paymentStatus = PAID`; UI transitions from `PAYMENT_PENDING` to `PAYMENT_SUCCESS` strictly after server-side confirmation.
- **Required evidence:** Network trace of `verifyVNPayReturn` returning `PAYMENT_PENDING`, DB query confirming `payment_status = PENDING` prior to IPN, screenshot of pending banner transitioning to success after IPN.
- **Rollback/cleanup considerations:** Archive/tag Staging test order.
- **Explicit authorization required:** **YES**.

#### `STG-VNP-04` — Duplicate / Replay IPN Idempotency (`RspCode: 02`) & Invalid HMAC (`97`)
- **Preconditions:** Completed `STG-VNP-02` order with logged IPN query parameters.
- **Test environment:** Staging HTTPS.
- **Steps:**
  1. Replay exact valid IPN `GET /api/v1/webhooks/vnpay/ipn?<captured_params>` a second time.
  2. Send a tampered IPN modifying `vnp_Amount` (without valid signature) → expect `97`.
  3. Send duplicate query key (e.g., two `vnp_Amount` params) → expect `97`.
- **Expected result:** Exact replay returns `{"RspCode":"02","Message":"Order already confirmed"}` with zero duplicate stock allocation or wallet/order mutation; tampered signature and duplicate query parameter return `{"RspCode":"97",...}` with zero DB writes.
- **Required evidence:** HTTP responses for all 3 requests + SQL row comparison confirming unchanged `allocated` count and single `PAID` `PaymentAttempt`.
- **Rollback/cleanup considerations:** None (idempotent / rejected).
- **Explicit authorization required:** **YES** (hits live Staging webhook).

#### `STG-VNP-05` — Failed / Cancelled Sandbox Payment (`02` / `24`)
- **Preconditions:** `STG-VNP-01` PASS; test Buyer creates a new VNPay fixed-price order.
- **Test environment:** Staging HTTPS + VNPay Sandbox.
- **Steps:**
  1. Initiate VNPay Sandbox redirect.
  2. Cancel payment on VNPay Sandbox page (or use failing test card returning `vnp_ResponseCode=24` / `vnp_TransactionStatus=02`).
  3. Observe browser return on `/checkout/vnpay-return` and IPN handling.
- **Expected result:** `PaymentAttempt.status = FAILED`, `Order.paymentStatus = FAILED`, UI renders `PAYMENT_FAILED` with retry/order links; no stock moved to `allocated`.
- **Required evidence:** Screenshot of `/checkout/vnpay-return` failed state + SQL snapshot of `orders` & `payment_attempts`.
- **Rollback/cleanup considerations:** Allow reservation to expire or cancel test order so test stock returns to `available`.
- **Explicit authorization required:** **YES**.

#### `STG-VNP-06` — Expired-Reservation Late Callback → `RECONCILIATION_REQUIRED`
- **Preconditions:** Staging test VNPay fixed-price order whose `reservation_expires_at` has elapsed (`reservationStatus = EXPIRED`) while a valid `PENDING` attempt exists.
- **Test environment:** Staging HTTPS + VNPay Sandbox (or signed Staging test harness).
- **Steps:**
  1. Wait past `reservation_expires_at` so stock reservation expires.
  2. Deliver a late `00/00` return/IPN for that expired attempt.
- **Expected result:** Order is **NOT** marked `PAID` and stock is **NOT** over-allocated; `attempt.reviewRequired = true`, `order.settlementStatus = "BLOCKED"`, UI renders `RECONCILIATION_REQUIRED` notice, and Finance queue shows the flagged attempt.
- **Required evidence:** Screenshot of `RECONCILIATION_REQUIRED` on `/checkout/vnpay-return` and `/orders/:id`, SQL check of `payment_attempts.review_required = true` and `orders.settlement_status = 'BLOCKED'`.
- **Rollback/cleanup considerations:** Finance reconciles/refunds test attempt via `STG-VNP-07` or marks Staging test record closed.
- **Explicit authorization required:** **YES**.

#### `STG-VNP-07` — Finance Staff `QueryDR` & Two-Phase Gateway Refund Sync
- **Preconditions:** `VNPAY_MERCHANT_API_IP` configured; `FINANCE` staff account authenticated; paid VNPay Staging order from `STG-VNP-02` (with approved return/refund record for refund sync test).
- **Test environment:** Staging HTTPS + VNPay Sandbox Merchant WebAPI (`VNPAY_API_URL`).
- **Steps:**
  1. As `FINANCE` staff, call `GET /api/v1/staff/finance/orders/{id}/vnpay-attempts` and trigger `POST .../vnpay-attempts/{attemptId}/query` (`QueryDR`).
  2. Verify non-Finance staff (e.g., `SUPPORT` / `OPERATIONS`) receives `403` on the same endpoint.
  3. On a refund-eligible VNPay test order, execute `POST /api/v1/staff/finance/orders/{id}/refund` followed by `POST /api/v1/staff/finance/refunds/{refundId}/gateway-sync`.
- **Expected result:** `QueryDR` verifies VNPay response HMAC-SHA512 and returns consistent order state; non-Finance gets `403`; refund sync transitions `GATEWAY_UNKNOWN → REFUNDED_GATEWAY`, sets `order.settlementStatus = VOID`, and cancels any unpaid `PayoutRecord`.
- **Required evidence:** API responses (redacted), backend logs confirming verified VNPay HMAC, SQL snapshot of `refund_records` and `payout_records`.
- **Rollback/cleanup considerations:** Test transaction is refunded on VNPay Sandbox.
- **Explicit authorization required:** **YES**.

---

### Group B — GHN Staging Acceptance (`STG-GHN-01` – `STG-GHN-07`)

#### `STG-GHN-01` — Provider & Pickup-Origin Diagnostics (`verifyRemote=true`)
- **Preconditions:** Staging backend configured with `GHN_ENABLED=true`, `GHN_ENV=staging`, `GHN_TOKEN`, `GHN_SHOP_ID`, `GHN_API_BASE_URL=https://dev-online-gateway.ghn.vn`, `GHN_ALLOW_PRODUCTION_CREATE=false`, and all 10 pickup origin env vars (`GHN_SHOP_*` and `TORII_WAREHOUSE_*`).
- **Test environment:** Staging + GHN Staging (`dev-online-gateway.ghn.vn`).
- **Steps:**
  1. Call `GET /api/v1/system/providers?verifyRemote=true` with authenticated Admin/Operations JWT.
- **Expected result:** `data.ghn.configured = true`, `env = "staging"`, `shopVerification.verified = true`, `pickupOrigins.sellerPickup.fullLabelAddressConfigured = true` (`missingFields: []`), `pickupOrigins.warehousePickup.fullLabelAddressConfigured = true` (`missingFields: []`).
- **Required evidence:** Redacted JSON output of `/api/v1/system/providers?verifyRemote=true`.
- **Rollback/cleanup considerations:** None (strictly read-only).
- **Explicit authorization required:** **NO** (read-only diagnostics).

#### `STG-GHN-02` — GHN Master Address Picker & Verified Fee Quote (`SELLER_PICKUP`)
- **Preconditions:** `STG-GHN-01` PASS; test Buyer logged in; approved `FIXED` test product available.
- **Test environment:** Staging Real Mode + GHN Staging.
- **Steps:**
  1. Buyer opens `/account/profile?tab=addresses`, adds a new address selecting Province → District → Ward from `GhnAddressPicker` (`GET /api/v1/buyer/orders/shipping-addresses/{level}`).
  2. Buyer adds item to cart, navigates to `/checkout`, selects the saved GHN address.
  3. Observe automatic `POST /api/v1/buyer/orders/shipping-fee` call and live fee rendering (never hardcoded `35.000 đ`).
  4. Verify manual address text editing is locked (`readOnly`) while `shippingRequired === true`.
- **Expected result:** Real integer VND `totalFee`, `serviceFee`, `insuranceFee` returned from GHN Staging with `pickupSource = SELLER_PICKUP`; order summary total equals `merchandise + totalFee`.
- **Required evidence:** Network capture of `shipping-addresses` and `shipping-fee` responses, screenshot of `/checkout` displaying live GHN quote.
- **Rollback/cleanup considerations:** Delete temporary Buyer test address after Staging test if desired.
- **Explicit authorization required:** **YES** (calls live GHN Staging API).

#### `STG-GHN-03` — Stale Fee Detection (`409`) & Client `fromDistrictId` Anti-Tampering (`400`)
- **Preconditions:** `STG-GHN-02` PASS.
- **Test environment:** Staging + GHN Staging.
- **Steps:**
  1. Call `POST /api/v1/buyer/orders/shipping-fee` passing explicit `fromDistrictId` in request JSON → expect `400 BAD_REQUEST`.
  2. Call `POST /api/v1/buyer/orders/checkout` with tampered `expectedShippingFee = 1` → expect `409 CONFLICT` (`"Phí giao hàng đã thay đổi..."`).
- **Expected result:** Server strictly enforces server-side pickup origin and verified fee match before creating any order.
- **Required evidence:** HTTP `400` and `409` JSON error payloads; DB confirms no order created.
- **Rollback/cleanup considerations:** None (requests rejected).
- **Explicit authorization required:** **YES**.

#### `STG-GHN-04` — Seller Shipment Label Creation (`FIXED` Order) & Idempotency
- **Preconditions:** `STG-GHN-02` PASS; Buyer creates a `COD` fixed-price order using GHN address; Seller confirms order (`CONFIRMED`).
- **Test environment:** Staging + GHN Staging (`dev-online-gateway.ghn.vn`).
- **Steps:**
  1. Seller clicks create shipment label on `/seller?tab=orders` (`POST /api/v1/seller/orders/{id}/shipment`).
  2. Verify GHN Staging returns a real `order_code` (`trackingCode`), `carrierCode = "GHN"`, `status = LABEL_CREATED`, `slaDeadline = now + 72h`, `order.status = SHIPPING`.
  3. Replay `POST /api/v1/seller/orders/{id}/shipment` a second time.
- **Expected result:** First call creates exactly one GHN Staging order with `client_order_code = order.id` and `cod_amount = order.amountDue`; second call returns the **exact same `ShipmentResponseDTO`** without creating a duplicate GHN order.
- **Required evidence:** Both HTTP responses confirming identical `trackingCode`, screenshot of `/seller?tab=orders` and `/orders/:id` showing tracking badge, GHN Staging portal verification.
- **Rollback/cleanup considerations:** Cancel the test waybill in GHN Staging merchant portal after `STG-GHN-06` completes.
- **Explicit authorization required:** **YES** (creates external GHN Staging waybill).

#### `STG-GHN-05` — Operations Staff Shipment Label Creation (`PREMIUM_AUCTION`) & Seller RBAC Deny
- **Preconditions:** `STG-GHN-01` PASS (`warehousePickup` configured); paid `PREMIUM_AUCTION` winner order in `CONFIRMED` status with non-placeholder Buyer GHN address.
- **Test environment:** Staging + GHN Staging.
- **Steps:**
  1. Attempt `POST /api/v1/seller/orders/{id}/shipment` as the item's `SELLER` → expect `403 ACCESS_DENIED`.
  2. Execute `POST /api/v1/staff/operations/orders/{id}/shipment` as `OPERATIONS` staff (`SHIPMENT_CREATE`).
- **Expected result:** Seller is blocked (`403`); Operations staff creates GHN Staging waybill using `WAREHOUSE_PICKUP` (`TORII_WAREHOUSE_*`), `fulfillmentActor = "OPERATIONS"`, `cod_amount = 0`.
- **Required evidence:** `403` capture for Seller, `200` capture for Operations, SQL row check on `shipments` (`fulfillment_actor = 'OPERATIONS'`, notes containing `pickup_source=WAREHOUSE_PICKUP`).
- **Rollback/cleanup considerations:** Cancel test waybill in GHN Staging portal after sync verification.
- **Explicit authorization required:** **YES**.

#### `STG-GHN-06` — Shipment Status Sync & COD Non-Auto-Paid Guard (`BR-FIN-01`)
- **Preconditions:** Active GHN Staging waybill from `STG-GHN-04` (COD order).
- **Test environment:** Staging + GHN Staging.
- **Steps:**
  1. Trigger `POST /api/v1/seller/orders/{id}/shipment/sync` (and test unauthorized Buyer call → `403`).
  2. Advance waybill status in GHN Staging (or cancel waybill in GHN Staging to test cancel reconciliation) and re-run `/shipment/sync`.
  3. If GHN Staging allows advancing to `delivered`, verify DB `order.shippingStatus = DELIVERED`, `order.paymentStatus` remains `UNPAID/PENDING` (**NOT** auto-`PAID`), and 7-day `PayoutRecord` is created with `HOLDING_7_DAYS` & `BLOCKED_BY_POLICY`.
  4. Verify `/orders/:id` as Buyer displays **NO** `"Confirm Delivery"` button.
- **Expected result:** Status sync strictly matches `client_order_code` & `shop_id`; COD payment status never auto-flips to `PAID`; Buyer cannot self-confirm delivery.
- **Required evidence:** Sync API responses, screenshots of `/orders/:id` & Finance COD queue, SQL check on `orders`, `shipments`, and `payout_records`.
- **Rollback/cleanup considerations:** Cancel remaining test waybills in GHN Staging portal.
- **Explicit authorization required:** **YES**.

#### `STG-GHN-07` — Provider Disabled / Timeout / Error Degradation
- **Preconditions:** Test instance with `GHN_ENABLED=false` (Case A) and invalid/unreachable `GHN_TOKEN` or `GHN_SHOP_DISTRICT_ID=0` (Case B).
- **Test environment:** Isolated Disposable QA or Staging failure-injection slot.
- **Steps:**
  1. Case A (`GHN_ENABLED=false`): Call `estimateShippingFee` → verify `configured: false, totalFee: null` and `createShippingLabel` → `503 BLOCKED_BY_GHN_CREDENTIALS`.
  2. Case B (`GHN_ENABLED=true`, missing `GHN_SHOP_DISTRICT_ID`): Call `estimateShippingFee` → verify `503 BLOCKED_BY_PROVIDER` and Checkout UI displays alert + retry button with **zero fake fallback fee**.
- **Expected result:** Honest Vietnamese error state displayed; no silent fallback to mock/sample fee.
- **Required evidence:** HTTP `503`/`409` responses + screenshot of `/checkout` alert banner.
- **Rollback/cleanup considerations:** Restore valid Staging env vars (or tear down disposable QA).
- **Explicit authorization required:** **NO** (disposable QA) / **YES** (Staging).

---

### Group C — Seller Real-Mode Browser E2E (`STG-SEL-01` – `STG-SEL-08`)

> Full step-by-step specifications for all 8 Seller Real-Mode Browser cases (`STG-SEL-01` through `STG-SEL-08`) correspond 1-to-1 with **`GAP-SEL-01` through `GAP-SEL-08`** in [SELLER_REAL_MODE_COVERAGE_GAPS.md](./SELLER_REAL_MODE_COVERAGE_GAPS.md):
> - `STG-SEL-01` = `GAP-SEL-01` (Product Creation `FIXED` & `CONSIGNMENT`)
> - `STG-SEL-02` = `GAP-SEL-02` (Rejection & Resubmission `PUT /resubmit`)
> - `STG-SEL-03` = `GAP-SEL-03` (Approved-Product Revision `POST /revision`)
> - `STG-SEL-04` = `GAP-SEL-04` (Pause / Unpause `PATCH /pause`)
> - `STG-SEL-05` = `GAP-SEL-05` (`ONLINE` & `PREMIUM` Consignment Creation)
> - `STG-SEL-06` = `GAP-SEL-06` (Proposal Reject & Accept)
> - `STG-SEL-07` = `GAP-SEL-07` (`PREMIUM` Inbound Shipment & Vault Receipt)
> - `STG-SEL-08` = `GAP-SEL-08` (Seller Order Confirm, Cancel Decision & Return Receipt)
>
> All 8 cases carry complete Preconditions, Test environment, Steps, Expected result, Required evidence, Rollback/cleanup considerations, and Authorization flags (`NO` in isolated disposable QA via `scripts/qa/run-regression.ps1`, `YES` on shared Staging).

---

### Group D — Core Commerce, Auction, RBAC & Visual Sign-Off (`STG-COM-01` – `STG-UI-01`)

#### `STG-COM-01` — Cart Multi-Seller Split, Buy Now Quantity Preservation & COD Checkout
- **Preconditions:** Staging seeded with at least two approved `FIXED` products from two different sellers; Buyer logged in with GHN address.
- **Test environment:** Staging Real Mode (`VITE_USE_MOCK_API=false`, GHN Staging enabled).
- **Steps:**
  1. Add Seller A's item to Cart (`/cart`).
  2. Visit Seller B's product `/products/:id`, select `qty = 2`, click `"Mua ngay"`, complete `COD` checkout with live GHN quote.
  3. Return to `/cart` and verify Seller A's item is preserved intact.
- **Expected result:** Buy Now order commits for `qty = 2` with verified GHN fee; Seller A's cart line remains untouched; `verify-database.sql` reports `0` mismatches.
- **Required evidence:** Playwright log (`commerce-regression.mjs` adapted for Staging GHN address) + `/cart` & `/orders/:id` screenshots.
- **Rollback/cleanup considerations:** Cancel Staging test order & waybill.
- **Explicit authorization required:** **YES** (creates Staging order).

#### `STG-COM-02` — Live Auction End-to-End with 24h Winner VNPay Checkout
- **Preconditions:** Live Staging auction with `buyNowPrice > 0`, Buyer A & Buyer B with sufficient wallet balance (`>= 10%` deposit), VNPay Sandbox configured (`STG-VNP-01` PASS).
- **Test environment:** Staging HTTPS + VNPay Sandbox.
- **Steps:**
  1. Buyer A accepts `AUCTION_RULES`, locks 10% deposit, places opening bid; verify self-outbid is blocked (`highestOwnBid`).
  2. Buyer B locks 10% deposit, outbids at `>= nextMinBid` (`5%` step), then triggers Buy Now (or wins on close).
  3. Verify Buyer A's 10% deposit unlocks/refunds cleanly; Buyer B sees 24h Winner Checkout form on `/auctions/:id`.
  4. Buyer B submits Winner Checkout and completes VNPay Sandbox payment for remaining `90% + shipping`.
- **Expected result:** On IPN `00/00`, `Deposit.status = APPLIED`, `WinnerPaymentObligation.status = PAID`, `Auction.paid = true`, `Order.status = CONFIRMED` (`confirmedBy = SYSTEM`), `verify-database.sql` reports `wallet_mismatch = 0` & `locked_balance_mismatch = 0`.
- **Required evidence:** Screenshots of `/auctions/:id` bidding/winner checkout + `/checkout/vnpay-return` + SQL wallet/deposit/obligation integrity query.
- **Rollback/cleanup considerations:** Archive Staging test auction; refund Sandbox test payment if required.
- **Explicit authorization required:** **YES** (locks wallet deposit, bids, and runs VNPay Sandbox).

#### `STG-SEC-01` — 5-Actor Negative Authorization, Theme Isolation & HTTPS Cookie Flags
- **Preconditions:** Staging HTTPS live with all 5 actor roles (`Guest`, `Buyer`, `Seller`, `5 Staff Groups`, `Admin`) and `nexus.jwt.cookie-secure=true`.
- **Test environment:** Staging HTTPS.
- **Steps:**
  1. Log in as Buyer and inspect `Set-Cookie` header for refresh cookie → confirm `HttpOnly`, `Secure`, `SameSite`.
  2. Verify cross-role negative checks: Buyer calling `/api/v1/seller/**`, `/api/v1/staff/**`, `/api/v1/admin/**` → `403`; Seller calling `/api/v1/buyer/cart` or `/api/v1/staff/operations/orders/{premiumId}/shipment` → `403`; non-Finance Staff calling `QueryDR` / `cod-reconcile` → `403`.
  3. Verify `[data-torii-theme="washi"]` is `false` on `/`, `/seller/onboarding`, `/seller/profile`, `/staff/*`, `/admin/*` and `true` on all 14 redesigned screens.
- **Expected result:** 100% RBAC enforcement; `Secure` + `HttpOnly` refresh cookie set over HTTPS; Landing Page Kage, Staff, and Admin completely untouched.
- **Required evidence:** Response headers capture (cookie value redacted), `403` status log, DOM theme-scope verification output.
- **Rollback/cleanup considerations:** None (non-destructive).
- **Explicit authorization required:** **NO** (non-destructive verification).

#### `STG-UI-01` — Side-by-Side Designer Review of 8 Rate-Limited Figma Frames
- **Preconditions:** Staging build live; Designer has exported static PNGs of nodes `1:6622`, `1:5871`, `1:6306`, `1:9733`, `1:10103`, `1:9424`, `1:10569`, `1:10936` (or Figma MCP quota restored).
- **Test environment:** Staging Build (`1280×800` desktop & `375×812` mobile).
- **Steps:**
  1. Compare each of the 8 rendered screens against Figma PNGs using [FIGMA_FIDELITY_FINAL_REVIEW.md](./FIGMA_FIDELITY_FINAL_REVIEW.md) as the business-rule checklist.
  2. Confirm intentional business-rule divergences remain preserved (no Buyer confirm-delivery, no Auto Bid, no `8%` fee / `200.000 đ` step, no Japanese-only copy).
  3. Log any cosmetic-only spacing/typography polish items (P2/P3) or sign off.
- **Expected result:** Designer signs off on all 8 frames (0 P0/P1 visual defects).
- **Required evidence:** Signed-off checklist with desktop/mobile screenshots attached.
- **Rollback/cleanup considerations:** None (visual inspection only).
- **Explicit authorization required:** **NO**.
