# TORII — PRODUCTION GO-LIVE CHECKLIST

- **Audit Date:** 2026-11-20
- **Current Release Status:** **`CONDITIONAL GO` (Staging / Internal UAT Ready; `NO-GO` for Production)**
- **Purpose:** Enumerate every verified code, configuration, integration, security, and operational gate required to promote TORII safely from **`CONDITIONAL GO`** to **Production `GO`**.

---

## 1. Hard Production Blockers (Must Resolve Before Production `GO`)

| # | Blocker | Source Verification | Impact if Unresolved | Resolution Gate |
| --- | --- | --- | --- | --- |
| **P0-1** | **VNPay Production URL Rejected by Backend Code** | `PaymentServiceImpl.java:64, 509` hardcodes `"https://sandbox.vnpayment.vn/paymentv2/vpcpay.html".equals(vnpPaymentUrl)` | Setting Production `VNPAY_PAYMENT_URL=https://pay.vnpay.vn/vpcpay.html` returns **`503 SERVICE_UNAVAILABLE`** on every checkout! | Authorized Production backend task to allow Production VNPay URL & Production `VNPAY_API_URL` behind an explicit Production mode guard, verified by JUnit + Staging/Prod dry-run. |
| **P0-2** | **VNPay Sandbox End-to-End & HTTPS IPN Untested** | Phase F baseline (`NOT TESTED`); `SecurityConfig.java:59` whitelists `/api/v1/webhooks/vnpay/ipn` (NOT `/api/v1/payments/vnpay/ipn`) | Unverified live signature, IPN delivery, late-callback reconciliation, QueryDR, and gateway refund. | Execute & PASS `STG-VNP-01` through `STG-VNP-07` on Staging HTTPS with `VNPAY_IPN_URL=https://<host>/api/v1/webhooks/vnpay/ipn`. |
| **P0-3** | **GHN Staging End-to-End & 10 Pickup Origin Env Vars Untested** | Phase F baseline (`NOT TESTED`); `ShippingServiceImpl.java:52-72` requires `GHN_SHOP_*` (5 vars) & `TORII_WAREHOUSE_*` (5 vars), currently omitted from `.env.example` | Missing pickup coordinates return **`503 BLOCKED_BY_PROVIDER`** on every shipping quote and label creation. | Configure all 10 pickup vars + Staging GHN credentials, PASS `STG-GHN-01` through `STG-GHN-07`, then verify Production GHN Shop + `GHN_ALLOW_PRODUCTION_CREATE=true` only at go-live cutover. |
| **P0-4** | **Seller Write Workflows Untested in Real-Mode Browser** | `SELLER_REAL_MODE_COVERAGE_GAPS.md` (8 Seller write flows tested in Mock Mode/JUnit only, not Real-Mode Browser) | Potential DTO/validation edge-case regression between Phase E React modals and live Spring Boot API. | Execute & PASS `STG-SEL-01` through `STG-SEL-08` (`GAP-SEL-01`–`08`) against Real Backend (`VITE_USE_MOCK_API=false`) with `verify-database.sql` `0` mismatches. |
| **P0-5** | **Approved Fee Policy (`BR-FP-02`) Required for Seller Payouts** | `ShippingServiceImpl.java:600-602` creates every post-delivery `PayoutRecord` with `feePolicyStatus = "BLOCKED_BY_POLICY"` and `settlementBlocked = true` | Sellers can never receive released payouts after the 7-day hold unless an `ApprovedFeePolicy` exists in Production DB. | Business/Finance Board formally approves commission rates & fixed fees; seed active `ApprovedFeePolicy` records and verify `POST /api/v1/staff/finance/payouts/{id}/fee-policy` → `/release` on Staging. |

---

## 2. Production Security, Infrastructure & Configuration Checklist

Every item below was verified directly from `application.yml`, `SecurityConfig.java`, `AuthServiceImpl.java`, `BuyerOrderController.java`, and `.env.example`:

### A. Secrets, Auth & Transport Security
- [ ] **TLS / HTTPS Everywhere:** Staging & Production served exclusively via valid HTTPS certificates; HTTP redirects `301` to HTTPS.
- [ ] **Secure Refresh Cookie (`AuthServiceImpl.java:63`, `application.yml:54`):** Override `nexus.jwt.cookie-secure=true` (`NEXUS_JWT_COOKIE_SECURE=true`) — currently defaults to `false` in `application.yml`!
- [ ] **Strong JWT Signing Secret (`application.yml:51`):** Inject `TORII_JWT_SECRET` (cryptographically random `>= 256-bit` / `>= 32` bytes) from Secret Manager; never commit to Git or `.env`.
- [ ] **Strong Database Password (`application.yml:9`):** Inject `TORII_DB_PASSWORD` via Secret Manager; dedicated least-privilege PostgreSQL user (`torii_app`).
- [ ] **Strict CORS Origins (`application.yml:16`):** Set `TORII_CORS_ORIGINS` strictly to Production HTTPS domain(s) (remove `localhost:5173` / `127.0.0.1:5173` / `localhost:3000`).
- [ ] **Reverse Proxy Forwarded Headers (`BuyerOrderController.java:114`):** Set `server.forward-headers-strategy=native` (or `framework`) behind Nginx/ALB/Cloudflare so `request.getRemoteAddr()` supplies real client IP to `vnp_IpAddr` and TLS scheme is preserved.
- [ ] **Disable Public Swagger/OpenAPI in Production (`SecurityConfig.java:50-52`):** Set `springdoc.api-docs.enabled=false` and `springdoc.swagger-ui.enabled=false` (currently `permitAll()`).
- [ ] **Direct Wallet Top-Up Disabled (`application-demo.yml:15`):** Verify `nexus.wallet.allow-direct-topup=false` (`ALLOW_DIRECT_TOPUP=false`) in Production so buyers cannot self-credit wallets.
- [ ] **Test Carrier Disabled (`ShippingServiceImpl.java:49`):** Verify `torii.test-carrier=false` and active Spring profile is **NOT** `test` or `demo`.
- [ ] **Initial Admin Credentials:** Rotate `TORII_INITIAL_ADMIN_EMAIL` / `TORII_INITIAL_ADMIN_PASSWORD` immediately after first Production bootstrap and remove bootstrap password from runtime env.

### B. External Provider Cutover Configuration
- [ ] **VNPay Production:**
  - `VNPAY_TMN_CODE` (Production 8-char code) & `VNPAY_HASH_SECRET` injected via Secret Manager.
  - `VNPAY_PAYMENT_URL=https://pay.vnpay.vn/vpcpay.html` (after `P0-1` backend unlock).
  - `VNPAY_API_URL` set to VNPay Production Merchant WebAPI transaction URL.
  - `VNPAY_RETURN_URL=https://<prod-domain>/checkout/vnpay-return`.
  - `VNPAY_IPN_URL=https://<prod-domain>/api/v1/webhooks/vnpay/ipn` registered in VNPay Production Portal and whitelisted in WAF/CDN for VNPay IP ranges.
  - `VNPAY_MERCHANT_API_IP` set to Production server's static egress IPv4 whitelisted with VNPay for QueryDR & gateway refund.
- [ ] **GHN Production:**
  - `GHN_ENABLED=true`, `GHN_ENV=production`, `GHN_API_BASE_URL=https://online-gateway.ghn.vn`.
  - `GHN_TOKEN` (Production) & `GHN_SHOP_ID` (Production numeric ID) injected via Secret Manager.
  - All 10 pickup origin env vars set with verified Production GHN district IDs & ward codes (`GHN_SHOP_NAME`, `GHN_SHOP_PHONE`, `GHN_SHOP_ADDRESS`, `GHN_SHOP_DISTRICT_ID`, `GHN_SHOP_WARD_CODE`, `TORII_WAREHOUSE_NAME`, `TORII_WAREHOUSE_PHONE`, `TORII_WAREHOUSE_ADDRESS`, `TORII_WAREHOUSE_DISTRICT_ID`, `TORII_WAREHOUSE_WARD_CODE`).
  - `GHN_ALLOW_PRODUCTION_CREATE=false` during smoke diagnostics (`GET /api/v1/system/providers?verifyRemote=true`), flipped to `true` **only** at formal Production cutover.
- [ ] **SMTP / Transactional Mail:** Configure `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` if password-reset / notification emails are active in Production.

### C. Frontend Production Build Verification
- [ ] Build frontend strictly with **`VITE_USE_MOCK_API=false`** and Production `VITE_API_BASE_URL=/api/v1` (or Production HTTPS API origin).
- [ ] Confirm zero mock adapters are triggered on API errors (`phase-f-regression.test.ts` PASS).
- [ ] Confirm `typecheck`, `vitest`, `eslint`, and `vite build` all pass on the exact release commit.

### D. Database, Flyway & Operations Readiness
- [ ] Automated PostgreSQL 17 backup & point-in-time recovery (PITR) verified before cutover.
- [ ] Flyway migrations `V1–V26` (plus any `P0-1`/`P0-5` migration if added) dry-run on Staging clone of Production schema with zero checksum drift.
- [ ] `scripts/qa/verify-database.sql` scheduled as post-deploy integrity check (`wallet_mismatch = 0`, `locked_balance_mismatch = 0`, `missing_winner_obligations = 0`, `order_scope_mismatch = 0`).
- [ ] Monitoring & alerting active on: `/api/v1/system/health`, `HTTP 5xx` rate, VNPay IPN `RspCode != 00/02`, `payment_attempts.review_required = true`, GHN `409/503` spikes, and `shipments.sla_breached = true`.
- [ ] Incident rollback runbook documented (disable checkout/VNPay via feature/config flag, preserve DB state — never destructive reset).

---

## 3. UI & Design Sign-Off (Recommended Before Production `GO`)

- [ ] Designer completes `STG-UI-01` side-by-side review of the 8 rate-limited Figma frames (`1:6622`, `1:5871`, `1:6306`, `1:9733`, `1:10103`, `1:9424`, `1:10569`, `1:10936`) on Staging (`1280px` & `375px`) per [FIGMA_FIDELITY_FINAL_REVIEW.md](./FIGMA_FIDELITY_FINAL_REVIEW.md).
- [ ] Confirm Landing Page (`/`), Staff (`/staff/*`), and Admin (`/admin/*`) remain visually and functionally unchanged (`[data-torii-theme="washi"] = false`).

---

## 4. Formal Criteria to Move from `CONDITIONAL GO` → Production `GO`

Release Manager, Tech Lead, QA Lead, Finance Owner, and Design Lead may jointly upgrade the status to **Production `GO`** **ONLY** when **ALL** of the following are evidenced:

1. **All 5 Hard Blockers (`P0-1` through `P0-5`) are CLOSED** with recorded evidence.
2. **100% of `STG-VNP-01`..`07`, `STG-GHN-01`..`07`, `STG-SEL-01`..`08`, `STG-COM-01`..`02`, and `STG-SEC-01`** pass on Staging HTTPS with `verify-database.sql` showing **`0` inconsistencies**.
3. **Zero open P0 or P1 bugs** across frontend, backend, RBAC, payments, shipping, and auctions.
4. **All Section 2 Security & Infrastructure checkboxes** are verified on the target Production environment (including `nexus.jwt.cookie-secure=true`, strict `TORII_CORS_ORIGINS`, `ALLOW_DIRECT_TOPUP=false`, disabled Swagger, and `VITE_USE_MOCK_API=false`).
5. **Designer sign-off (`STG-UI-01`)** completed on the 8 remaining Figma frames (or formally waived for post-launch P2 polish by Product Owner).
