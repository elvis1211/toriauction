# TORII — VNPAY SANDBOX PREFLIGHT REPORT

- **Audit Date:** 2026-11-20
- **Scope:** Strictly **READ-ONLY** inspection of backend/frontend VNPay implementation, configuration templates, security rules, and operational requirements for controlled **Staging Sandbox** acceptance testing.
- **Current Live Sandbox Status:** **`NOT TESTED`** (intentionally disabled in Phase F QA baseline; no real or sandbox VNPay transaction executed).
- **Source Files Inspected (READ-ONLY):**
  - `backend/src/main/java/com/nexus/modules/order/service/PaymentServiceImpl.java`
  - `backend/src/main/java/com/nexus/modules/order/service/VnpayQueryDr.java`
  - `backend/src/main/java/com/nexus/modules/order/controller/PublicOrderWebhookController.java`
  - `backend/src/main/java/com/nexus/modules/order/controller/BuyerOrderController.java`
  - `backend/src/main/java/com/nexus/modules/order/controller/StaffFinanceOrderController.java`
  - `backend/src/main/java/com/nexus/modules/system/controller/HealthController.java`
  - `backend/src/main/java/com/nexus/config/SecurityConfig.java`
  - `backend/src/main/resources/application.yml` & `.env.example`
  - `frontend/src/features/buyer/checkout/CheckoutPage.tsx`, `vnpayRedirect.ts`, `VNPayReturn.tsx`

---

## 1. Environment & Secret Presence Check (Zero Values Exposed)

Inspected workspace root (`C:\Users\ACER\Documents\ChatGPT\OJT\Torii`), `backend/`, and `frontend/`:
- **Runtime `.env` files:** None present (`Torii/.env`, `Torii/backend/.env`, `Torii/frontend/.env` do not exist).
- **Template `.env.example` key status:**

| Variable | Template Status | Runtime Required for Sandbox | Validation Rule in `PaymentServiceImpl.java` |
| --- | :---: | :---: | --- |
| `VNPAY_TMN_CODE` | `EMPTY` | **YES** | Regex `[A-Za-z0-9]{8}` (strictly 8 alphanumeric characters) |
| `VNPAY_HASH_SECRET` | `EMPTY` | **YES** | Non-blank HMAC-SHA512 secret from VNPay Merchant Portal |
| `VNPAY_PAYMENT_URL` | `SET` (Sandbox) | **YES** | Exact match `"https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"` (lines `64`, `509`) |
| `VNPAY_API_URL` | `SET` (Sandbox) | **YES (for QueryDR/Refund)** | Default `https://sandbox.vnpayment.vn/merchant_webapi/api/transaction` (`VnpayQueryDr.java:43`) |
| `VNPAY_RETURN_URL` | `EMPTY` | **YES** | Valid `https://...` URL (or `http://localhost` / `http://127.0.0.1` for local dev), no userinfo/fragment |
| `VNPAY_IPN_URL` | `EMPTY` | **YES** | Strictly `https://` publicly reachable URL ending in `/api/v1/webhooks/vnpay/ipn` (see Section 2 critical finding) |
| `VNPAY_MERCHANT_API_IP` | `EMPTY` | **Recommended** | Optional IPv4/IPv6 string used for server-to-server QueryDR & gateway refund (`StaffFinanceOrderController.java:125-141`) |

---

## 2. Critical Preflight Findings (Verified from Source)

### Finding 1 — IPN Path Routing Trap (`SecurityConfig.java:59` vs `PaymentServiceImpl.java:70`)
- `PaymentServiceImpl.ipnUrlValid()` accepts **two** URL paths: `/api/v1/payments/vnpay/ipn` OR `/api/v1/webhooks/vnpay/ipn`.
- **HOWEVER**, only **`GET /api/v1/webhooks/vnpay/ipn`** is implemented (`PublicOrderWebhookController.java:10,17`) AND whitelisted in Spring Security (`SecurityConfig.java:59` → `.requestMatchers(HttpMethod.GET, "/api/v1/webhooks/vnpay/ipn").permitAll()`).
- Configuring `VNPAY_IPN_URL` with `/api/v1/payments/vnpay/ipn` will pass `vnpayDiagnostics()`, **but every VNPay server-to-server IPN callback will fail with `HTTP 401 Unauthorized`**.
- **Required Staging Configuration:** Always configure `VNPAY_IPN_URL=https://<public-staging-domain>/api/v1/webhooks/vnpay/ipn` in both backend env and VNPay Sandbox Merchant Portal.

### Finding 2 — Hardcoded Sandbox URL Guard (Safe for Staging, **Production Blocker**)
- `PaymentServiceImpl.java:64` and `509` strictly check:
  ```java
  "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html".equals(vnpPaymentUrl)
  ```
- **Staging Impact:** **GOOD** — prevents accidental redirection to Production VNPay during Staging tests.
- **Production Impact:** **BLOCKER** — setting `VNPAY_PAYMENT_URL` to VNPay Production (`https://pay.vnpay.vn/vpcpay.html`) will be rejected by `configured()` and return `503 SERVICE_UNAVAILABLE` until a future authorized Production release task explicitly permits Production URLs under a Production guard.

### Finding 3 — Reverse-Proxy Client IP (`BuyerOrderController.java:114`)
- `initVNPayPayment` reads `request.getRemoteAddr()` directly for `vnp_IpAddr`, and `StaffFinanceOrderController.merchantApiAddress()` falls back to `request.getLocalAddr()` when `VNPAY_MERCHANT_API_IP` is blank.
- Behind a Staging HTTPS reverse proxy/load balancer, configure `server.forward-headers-strategy=native` (or `framework`) for client IP forwarding and set `VNPAY_MERCHANT_API_IP` to the Staging server's outbound IPv4 address for QueryDR/Refund calls.

---

## 3. Verified Implementation Contract Review

### A. Payment Initiation (`POST /api/v1/buyer/orders/{id}/vnpay-init`)
- **Access Control:** `@PreAuthorize("hasRole('BUYER') or hasRole('ADMIN')")` + strict owner check (`order.getBuyerId().equals(buyerId)`).
- **Concurrency & Idempotency:** Acquires pessimistic row lock (`orderRepository.findByIdForUpdate(orderId)`). Reuses existing `PENDING` `PaymentAttempt` (`vnp_TxnRef` = 32-char hex UUID) instead of spawning duplicate attempts.
- **Guards Verified:**
  - Rejects if `configured()` is false (`503 SERVICE_UNAVAILABLE`).
  - Rejects already `PAID` order (`409 CONFLICT`), cancelled order, pending cancellation, or any prior attempt with `reviewRequired == true`.
  - Validates active stock reservation window (`FIXED`) or 24-hour `WinnerPaymentObligation` deadline (`ONLINE_AUCTION` / `PREMIUM_AUCTION`).
- **Signing & Payload:** `vnp_Version=2.1.0`, `vnp_Command=pay`, `vnp_CurrCode=VND`, `vnp_Amount = charge * 100` (integer VND × 100), `vnp_CreateDate` & `vnp_ExpireDate` in `Asia/Ho_Chi_Minh`, `vnp_SecureHash` via `HMAC-SHA512` over ASCII URL-encoded sorted `TreeMap` parameters.

### B. Browser Return (`POST /api/v1/buyer/orders/vnpay-return/verify` from `/checkout/vnpay-return`)
- **Cryptographic Verification:** Recomputes `HMAC-SHA512` over non-empty sorted parameters (excluding `vnp_SecureHash` / `vnp_SecureHashType`), compares with `MessageDigest.isEqual` (constant-time) after validating 128-char lowercase hex format. Checks `vnp_TmnCode`, `vnp_TxnRef` (`[0-9a-f]{32}`), exact `vnp_Amount` match, and buyer ownership.
- **Security Invariant (`BUG-VNPAY-05` Verified):**
  - Browser Return **NEVER** transitions `order.paymentStatus` to `PAID` on its own!
  - If IPN/QueryDR has not yet confirmed `PAID` and return carries `00/00`, backend returns `PAYMENT_PENDING` (frontend `VNPayReturn.tsx` polls `getBuyerOrderById` every `4s` up to 10 attempts and offers manual `"Kiểm tra lại"`).
  - If return carries `00/00` **after** reservation expiry, marks `attempt.reviewRequired = true`, sets `order.settlementStatus = "BLOCKED"`, and returns `RECONCILIATION_REQUIRED`.
  - Only when `order.paymentStatus == PAID` (confirmed server-side via IPN or Finance QueryDR) does UI show `PAYMENT_SUCCESS`.

### C. Server-to-Server HTTPS IPN (`GET /api/v1/webhooks/vnpay/ipn`)
- **Public Endpoint:** `permitAll()` in `SecurityConfig.java:59`. Rejects duplicate query keys (`values.size() != 1`) with `{"RspCode":"97","Message":"Invalid parameters"}`.
- **VNPay Standard Response Codes (`PublicOrderWebhookController.java:24-30` & `PaymentServiceImpl.java`):**
  - `00` / `Confirm Success`: Verified new transition applied.
  - `02` / `Order already confirmed`: Idempotent duplicate/replay IPN when attempt is already `PAID`, `FAILED` (settled), or `reviewRequired` with `gatewayTransactionNo`.
  - `01` / `Order not found`: Unknown `vnp_TxnRef`.
  - `04` / `Invalid amount`: `vnp_Amount` mismatch against `attempt.amount * 100` or order `charge`.
  - `97` / `Invalid signature`: HMAC-SHA512 mismatch or wrong `vnp_TmnCode`.
  - `99` / `Unable to process`: Other business/system error.
- **Atomic Inventory & Auction Commit (`applyVerifiedResultInternal`, lines `575-619`):**
  - **On-time `00/00` (`FIXED`):** Locks products in deterministic `productId` order, moves `reserved → allocated`, sets `attempt.status = PAID`, `order.paymentStatus = PAID`, `order.status = AWAITING_SELLER`, `reservationStatus = COMMITTED`.
  - **On-time `00/00` (`AUCTION`):** Applies locked 10% wallet deposit (`wallets.applyDeposit`), marks `deposit = APPLIED`, `obligation = PAID`, `auction.paid = true`, `order.status = CONFIRMED` (`confirmedBy = SYSTEM`), `reservationStatus = COMMITTED`.
  - **Late `00/00` (after expiry / cancelled / non-pending):** Does **NOT** over-allocate stock; flags `attempt.reviewRequired = true`, `order.settlementStatus = BLOCKED`, `order.paymentStatus = PENDING` for Finance reconciliation.
  - **Failed (`vnp_TransactionStatus = "02"`):** Marks `attempt.status = FAILED`, records `failureReason = "VNPAY: <code>/<status>"`, updates `order.paymentStatus = FAILED` (or `VOID` if clearing an expired review).

### D. Finance QueryDR & Gateway Refund (`VnpayQueryDr.java` & `StaffFinanceOrderController.java`)
- **Strict RBAC:** Both `POST /api/v1/staff/finance/orders/{id}/vnpay-attempts/{attemptId}/query` and `POST /api/v1/staff/finance/refunds/{refundId}/gateway-sync` require `StaffGroup.FINANCE` (`PAYMENT_RECONCILE` / `REFUND_EXECUTE`).
- **Timeouts & Validation:** `5s` connect / `8s` read timeout to `VNPAY_API_URL`; verifies pipe-delimited HMAC-SHA512 response signature, `vnp_Command`, `vnp_TmnCode`, `vnp_TxnRef`, `vnp_Amount`, `vnp_TransactionType = "01"`, and `vnp_TransactionStatus ∈ {"00", "02"}`.
- **Two-Phase Refund Safety (`PaymentServiceImpl.java:440-497`):** Marks refund `GATEWAY_UNKNOWN` & `order.settlementStatus = BLOCKED` **before** calling VNPay refund API; on verified success marks `REFUNDED_GATEWAY`, `order.settlementStatus = VOID`, and cancels unpaid seller `PayoutRecord`. Prevents double-refund dispatch via `alreadyDispatched` check.

---

## 4. Safe Diagnostics Command (Zero Transactions)

Once Staging environment variables are injected (never committed to Git), verify readiness with an authenticated request **before** attempting any test payment:

```http
GET /api/v1/system/providers?verifyRemote=false
Authorization: Bearer <staging_admin_or_finance_jwt>
```

**Required PASS Output for `data.vnpay`:**
- `configured: true`
- `tmnCodeConfigured: true`
- `hashSecretConfigured: true`
- `paymentUrl: "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"`
- `returnUrlConfigured: true` (`returnUrlIsHttps: true` on Staging)
- `ipnUrlConfigured: true`
- `blockedReason: null`

---

## 5. Missing Configuration & Prerequisites Before Controlled Sandbox Execution

1. Provision Staging VNPay Sandbox credentials (`VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`) in Staging secret manager / runtime env.
2. Expose Staging backend behind valid TLS (`https://<staging-host>`) with `GET /api/v1/webhooks/vnpay/ipn` reachable from VNPay Sandbox servers (no firewall/basic-auth block on that path).
3. Register `https://<staging-host>/api/v1/webhooks/vnpay/ipn` as the IPN URL in VNPay Sandbox Merchant Portal and set identical `VNPAY_IPN_URL` in backend env.
4. Set `VNPAY_RETURN_URL=https://<staging-host>/checkout/vnpay-return` and `TORII_CORS_ORIGINS=https://<staging-host>`.
5. Set `VNPAY_MERCHANT_API_IP` to Staging server's outbound IPv4 (required for QueryDR/Refund verification).
6. Obtain **explicit written authorization** from Staging Owner before executing test cases `STG-VNP-01` through `STG-VNP-07` in [STAGING_ACCEPTANCE_TEST_MATRIX.md](./STAGING_ACCEPTANCE_TEST_MATRIX.md).
