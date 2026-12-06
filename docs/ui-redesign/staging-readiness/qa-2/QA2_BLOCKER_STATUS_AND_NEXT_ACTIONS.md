# TORII — QA-2: BLOCKER STATUS & NEXT AUTHORIZED ACTIONS

- **Assessment Date:** 2026-11-21
- **Overall Release Gate Decision (UNCHANGED):**

> ## **CONDITIONAL GO**
> - **GO** for controlled **Internal UAT / Staging Preparation** (14 Washi screens, 5 RBAC roles, `163/163` Backend JUnit, `222 passed | 2 todo` Frontend Vitest, `378/378` route×viewport checks, `8/8` Seller Real-Mode E2E, `0` DB mismatches).
> - **NO-GO for Production** until **`P0-1`, `P0-2`, `P0-3`, and `P0-5`** are formally closed with authorized evidence.

---

## 1. Consolidated Blocker Status Table

| Blocker | Status | Implemented in QA-2 | Remaining Gate to Close |
| --- | :---: | --- | --- |
| **`P0-1`** — VNPay Production URL Hardcoded Sandbox Restriction | **OPEN** | Documented safe environment-separation design & patch proposal ([VNPAY_ENVIRONMENT_SEPARATION_PROPOSAL.md](./VNPAY_ENVIRONMENT_SEPARATION_PROPOSAL.md)); confirmed Sandbox guard still blocks Production URL (`ProviderDiagnosticsConfigTest`). **Not unlocked in QA-2.** | Separate authorized Production backend PR implementing `VNPAY_ENV` + `VNPAY_ALLOW_PRODUCTION_PAY` + paired `VNPAY_API_URL` allowlist + `DemoDatabaseGuard` kill-switch + JUnit matrix. |
| **`P0-2`** — VNPay Sandbox HTTPS IPN Acceptance | **OPEN** | Audited IPN path mismatch (`VNP-IPN-01`, `VNP-IPN-02`), documented canonical `/api/v1/webhooks/vnpay/ipn` in `.env.example` (`VNP-IPN-03`), added MockMvc proof ([VNPAY_IPN_ROUTE_CONSISTENCY_AUDIT.md](./VNPAY_IPN_ROUTE_CONSISTENCY_AUDIT.md)). **Zero live VNPay calls made.** | Provision HTTPS Staging + VNPay Sandbox credentials + register `https://<staging>/api/v1/webhooks/vnpay/ipn`; execute & PASS `STG-VNP-01..07` with explicit authorization. |
| **`P0-3`** — GHN Staging Acceptance & Pickup-Origin Docs | **OPEN** | Added all 10 blank `SELLER_PICKUP` & `WAREHOUSE_PICKUP` keys to `.env.example` (`GHN-ENV-01`), preserved `GHN_ENABLED=false`/`GHN_ENV=staging`/`GHN_ALLOW_PRODUCTION_CREATE=false`, documented 5 readiness gates & `env↔baseUrl` hardening proposal (`GHN-ENV-02`) ([GHN_ENV_CONFIGURATION_MATRIX.md](./GHN_ENV_CONFIGURATION_MATRIX.md)). **Zero live GHN calls made.** | Provision Staging GHN token, Shop ID & valid Staging district/ward coordinates for both pickup origins; execute & PASS `STG-GHN-01..07` with explicit authorization. |
| **`P0-4`** — Seller Real-Mode Browser E2E Coverage | **CLOSED** | Closed in QA-1 (`8/8` `STG-SEL-01..08` PASS, `BUG-QA1-001` & `BUG-QA1-002` fixed); preserved in QA-2. | Closed. |
| **`P0-5`** — Approved Fee Policy (`BR-FP-02`) | **OPEN** | Untouched per QA-2 constraints (zero speculative fee policy added). | Business/Finance Board formal approval of commission & fixed-fee schedule; seed `ApprovedFeePolicy` and verify Staging Finance payout release & consignment fee flow. |

---

## 2. Consolidated QA-2 Findings Summary (All Required Fields)

| Finding ID | Exact Location | Root Cause | Severity | Proposed Safe Change | Required Authorization | Verification Method | Implemented in QA-2? | Blocker Status |
| --- | --- | --- | :---: | --- | --- | --- | :---: | :---: |
| **`VNP-ENV-01`** | `PaymentServiceImpl.java:62-67, 509` | Hardcoded Sandbox payment URL rejects Production | **P0** | Add `VNPAY_ENV` + `VNPAY_ALLOW_PRODUCTION_PAY` + default-deny allowlist | Production Release Auth (Tech Lead + Finance + Security) | JUnit env matrix + Staging/Prod dry-run | **NO** (Proposal Only) | `P0-1: OPEN` |
| **`VNP-ENV-02`** | `PaymentServiceImpl.java:55-56, 62-67` | `VNPAY_API_URL` not allowlist-validated against `VNPAY_ENV` | **P1** | Pair-validate `VNPAY_PAYMENT_URL` & `VNPAY_API_URL` per `VNPAY_ENV` | Bundled with `P0-1` PR | JUnit cross-env mismatch test | **NO** (Proposal Only) | `P0-1: OPEN` |
| **`VNP-ENV-03`** | `DemoDatabaseGuard.java:28-35` | Guards `GHN_ENV=production` on QA DB but not `VNPAY_ENV=production` | **P1** | Block `VNPAY_ENV=production` on `dev`/`demo`/`test` profiles & `torii_demo_db` | Bundled with `P0-1` PR | Spring context startup failure JUnit | **NO** (Proposal Only) | `P0-1: OPEN` |
| **`VNP-IPN-01`** | `PaymentServiceImpl.java:69-72` | Accepts unimplemented `/api/v1/payments/vnpay/ipn` (returns `401`) | **P1** | Restrict `ipnUrlValid()` strictly to `/api/v1/webhooks/vnpay/ipn` | Tech Lead backend PR | JUnit + MockMvc `ProviderDiagnosticsConfigTest` | **NO** (Proposal Only) | `P0-2: OPEN` |
| **`VNP-IPN-02`** | `ProviderIntegrationTest.java:84` | Test constant uses `/api/v1/payments/vnpay/ipn` | **P2** | Update `TEST_IPN_URL` to `/api/v1/webhooks/vnpay/ipn` | Bundled with `VNP-IPN-01` | `mvn -o test` | **NO** (Proposal Only) | `P0-2: OPEN` |
| **`VNP-IPN-03`** | `.env.example` (`VNPAY_IPN_URL`) | No guidance specifying `/api/v1/webhooks/vnpay/ipn` | **P2** | Document canonical IPN path and warn against `/payments/vnpay/ipn` | Authorized in QA-2 | `ProviderDiagnosticsConfigTest` + `qa2-env-template-safety.test.ts` | **YES** | `P0-2: OPEN` (doc done) |
| **`GHN-ENV-01`** | `.env.example` vs `ShippingServiceImpl.java:52-72` | 10 required pickup-origin env vars missing from template | **P1** | Add 10 blank non-secret `GHN_SHOP_*` & `TORII_WAREHOUSE_*` keys | Authorized in QA-2 | `ProviderDiagnosticsConfigTest` + `qa2-env-template-safety.test.ts` | **YES** | `P0-3: OPEN` (doc done) |
| **`GHN-ENV-02`** | `GhnShippingProvider.java:100-145` | `GHN_ENV` not paired-validated against `GHN_API_BASE_URL` | **P1** | Enforce strict `staging↔dev-online-gateway` and `production↔online-gateway` pairing | Tech Lead backend PR | JUnit mismatched env/URL test | **NO** (Proposal Only) | `P0-3: OPEN` |
| **`SEC-CORS-01`** | `CorsConfig.java:27-30, 41` | Unconditional `http://localhost:*` & `127.0.0.1:*` credentialed CORS in all profiles | **P1** | Gate loopback CORS patterns strictly to `dev`/`demo`/`test` profiles | Tech Lead + Security PR | MockMvc preflight test under `prod` profile | **NO** (Proposal Only) | Security Pre-Prod Gate |
| **`SEC-XFF-01`** | `AuthServiceImpl.java:495-500` & `BuyerOrderController.java:114` | Raw `X-Forwarded-For` blindly trusted in Auth; unforwarded `getRemoteAddr()` in VNPay | **P1** | Remove manual `X-Forwarded-For` read; use Tomcat `RemoteIpValve` with explicit trusted `internal-proxies` CIDR | Tech Lead + DevOps PR | Ingress & MockMvc untrusted-proxy spoof test | **NO** (Proposal Only) | Security Pre-Prod Gate |
| **`SEC-COOKIE-01`** | `application.yml:54` | `cookie-secure: false` hardcoded (not env-bound) | **P1** | Bind `${TORII_COOKIE_SECURE:false}` (default `true` in `staging`/`prod`); override `NEXUS_JWT_COOKIE_SECURE=true` on Staging | Tech Lead PR / DevOps runtime env | Staging HTTPS `Set-Cookie` header check (`STG-SEC-01`) | **NO** (Proposal Only) | Security Pre-Prod Gate |
| **`SEC-SWAGGER-01`** | `SecurityConfig.java:50-52` | Swagger/OpenAPI publicly permitted in all profiles | **P2** | Set `springdoc.api-docs.enabled=false` & `springdoc.swagger-ui.enabled=false` in Staging/Prod | DevOps runtime config | `GET /swagger-ui.html` → `404` | **NO** (Runtime Config Doc) | Security Pre-Prod Gate |
| **`SEC-PROVIDERS-01`** | `HealthController.java:71-82` | Any authenticated Buyer can call `?verifyRemote=true` | **P2** | Restrict `verifyRemote=true` to `ADMIN`/`STAFF` roles | Tech Lead PR | MockMvc Buyer `verifyRemote=true` → `403` | **NO** (Proposal Only) | Recommended Hardening |

---

## 3. Recommended Ordered Next Actions (Requires Explicit Authorization Per Step)

1. **Step 1 — Authorized Backend Configuration Hardening PR (Before Staging/Prod Cutover):**
   - Implement `VNP-IPN-01/02`, `GHN-ENV-02`, `SEC-CORS-01`, `SEC-XFF-01`, `SEC-COOKIE-01`, and `SEC-PROVIDERS-01` (keeping `P0-1` Production VNPay either gated behind `VNPAY_ALLOW_PRODUCTION_PAY=false` or in a separate Production PR).
2. **Step 2 — Controlled HTTPS Staging Acceptance (`P0-2` & `P0-3`):**
   - Provision HTTPS Staging behind trusted reverse proxy with Staging VNPay Sandbox + GHN Staging secrets + 10 pickup-origin env vars + `NEXUS_JWT_COOKIE_SECURE=true` + disabled Swagger.
   - Verify `GET /api/v1/system/providers?verifyRemote=true` → `0` missing fields.
   - Execute `STG-VNP-01..07`, `STG-GHN-01..07`, and `STG-SEC-01` from [STAGING_ACCEPTANCE_TEST_MATRIX.md](../STAGING_ACCEPTANCE_TEST_MATRIX.md) with explicit authorization.
3. **Step 3 — Business Policy & Designer Sign-Off (`P0-5` & `STG-UI-01`):**
   - Obtain formal `ApprovedFeePolicy` rates (`P0-5`) and Designer side-by-side sign-off on the 8 rate-limited Figma frames (`STG-UI-01`).
4. **Step 4 — Formal Production Cutover Review:**
   - Complete [PRODUCTION_GO_LIVE_CHECKLIST.md](../PRODUCTION_GO_LIVE_CHECKLIST.md) before upgrading from **`CONDITIONAL GO`** to Production **`GO`**.
