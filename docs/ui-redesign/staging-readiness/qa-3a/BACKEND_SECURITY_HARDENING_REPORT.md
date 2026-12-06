# TORII — QA-3A: BACKEND SECURITY HARDENING REPORT

- **Execution Date:** 2026-11-21
- **Scope:** Local backend configuration & security hardening authorized before public HTTPS Staging exposure (`VNP-IPN-01/02`, `GHN-ENV-02`, `SEC-CORS-01`, `SEC-XFF-01`, `SEC-COOKIE-01`, `SEC-PROVIDERS-01`, `SEC-SWAGGER-01`).
- **Protected Boundaries Preserved:** VNPay Sandbox-only restriction (`P0-1`) **NOT unlocked**; GHN Production create block (`P0-3`) **NOT unlocked**; `ApprovedFeePolicy` (`P0-5`), Flyway migrations, DB schema, Landing Page, 14 Washi screens, Staff/Admin UI, `Nexus`, and `Nexus-Personal-Lab` **UNTOUCHED**.
- **Master Evidence Run:** `.local/continuous-qa/20261121-140038-432-18864/` (`exit code 0`, `167/167` JUnit, `222` Vitest, `378/378` route checks, `8/8` Seller Real-Mode E2E, `0` DB mismatches).

---

## 1. Per-Finding Implementation & Verification Register

### 1) `VNP-IPN-01` & `VNP-IPN-02` — Canonical VNPay IPN Route Enforcement
- **Confirmed original behavior:** `PaymentServiceImpl.ipnUrlValid()` (`lines 69–72`) accepted both `/api/v1/payments/vnpay/ipn` and `/api/v1/webhooks/vnpay/ipn`, and `ProviderIntegrationTest.java:84` used `/api/v1/payments/vnpay/ipn`, even though only `GET /api/v1/webhooks/vnpay/ipn` is mapped (`PublicOrderWebhookController.java:10,17`) and permitted (`SecurityConfig.java:59`), causing `/api/v1/payments/vnpay/ipn` to fail with `HTTP 401`.
- **Exact modified files & locations:**
  - `backend/src/main/java/com/nexus/modules/order/service/PaymentServiceImpl.java:62-75, 517`
  - `backend/src/test/java/com/nexus/modules/order/ProviderIntegrationTest.java:84`
  - `backend/src/test/java/com/nexus/modules/system/ProviderDiagnosticsConfigTest.java:141-190`
- **Implemented fix or proposed-only status:** **IMPLEMENTED** — Restricted `ipnUrlValid()` strictly to `CANONICAL_VNPAY_IPN_PATH = "/api/v1/webhooks/vnpay/ipn"`, updated diagnostics missing-field message to explicitly specify `/api/v1/webhooks/vnpay/ipn`, and fixed `ProviderIntegrationTest.TEST_IPN_URL`. Sandbox-only `VNPAY_PAYMENT_URL` check (`P0-1`) preserved untouched.
- **Test case and real result:** `ProviderDiagnosticsConfigTest.vnpayIpnCanonicalAndSandboxGuardsEnforced()` + `ProviderIntegrationTest` (`11/11`) → **`PASS — Local JUnit/MockMvc`**; live HTTPS IPN callback remains **`NOT TESTED — External Provider`** & **`NOT TESTED — HTTPS Staging`**.
- **Newly discovered regression:** None.
- **Required external/infrastructure configuration:** Register `https://<staging-host>/api/v1/webhooks/vnpay/ipn` in VNPay Sandbox Merchant Portal and set identical `VNPAY_IPN_URL` in Staging runtime env.
- **Separate deployment approval required?** **YES** (Staging/Production deployment & live VNPay Sandbox test require separate approval).

### 2) `GHN-ENV-02` — Fail-Closed `GHN_ENV` ↔ `GHN_API_BASE_URL` Pair Validation
- **Confirmed original behavior:** `GhnShippingProvider` (`lines 106–135`) silently coerced unknown `GHN_ENV` values to `"staging"` and allowed arbitrary `https://` or `http://localhost` URLs in any profile, enabling an operator typo (`GHN_ENV=staging` + `https://online-gateway.ghn.vn`) to bypass `GHN_ALLOW_PRODUCTION_CREATE=false`.
- **Exact modified files & locations:**
  - `backend/src/main/java/com/nexus/modules/order/shipping/GhnShippingProvider.java:39-195, 255-265`
  - `backend/src/test/java/com/nexus/modules/order/ProviderIntegrationTest.java:99, 590-628`
  - `backend/src/test/java/com/nexus/modules/system/ProviderDiagnosticsConfigTest.java:192-246`
- **Implemented fix or proposed-only status:** **IMPLEMENTED** — Enforced exact allowlist pairing (`staging` ↔ `https://dev-online-gateway.ghn.vn`, `production` ↔ `https://online-gateway.ghn.vn`), fail-closed rejection of unknown `GHN_ENV` and arbitrary URLs, loopback HTTP stubs restricted strictly to active Spring `test` profile, and `targetsProduction()` checks both `env` and `baseUrl` before allowing `createShippingOrder`. `GHN_ALLOW_PRODUCTION_CREATE=false` default preserved.
- **Test case and real result:** `ProviderDiagnosticsConfigTest.ghnEnvironmentUrlPairingFailClosed()` (7 scenarios) + `ProviderIntegrationTest` (`11/11`) → **`PASS — Local JUnit/MockMvc`**; live GHN Staging API remains **`NOT TESTED — External Provider`**.
- **Newly discovered regression:** None.
- **Required external/infrastructure configuration:** Staging GHN token, Shop ID, and 10 pickup-origin env vars (`GHN_SHOP_*` and `TORII_WAREHOUSE_*`).
- **Separate deployment approval required?** **YES**.

### 3) `SEC-CORS-01` — Profile-Scoped Credentialed CORS
- **Confirmed original behavior:** `CorsConfig.java:27-30` unconditionally allowed `http://localhost:*` and `http://127.0.0.1:*` with `allowCredentials(true)` in every profile including `staging`/`prod`.
- **Exact modified files & locations:**
  - `backend/src/main/java/com/nexus/config/CorsConfig.java:1-84`
  - `backend/src/test/java/com/nexus/config/ProdSecurityProfileHardeningTest.java:53-83`
  - `backend/src/test/java/com/nexus/modules/system/ProviderDiagnosticsConfigTest.java:295-303`
- **Implemented fix or proposed-only status:** **IMPLEMENTED** — `dev`/`demo`/`test` retain loopback patterns for local UI & Playwright QA; `staging`/`prod`/`production` allow **only** explicitly configured `https://` non-loopback non-wildcard origins from `nexus.cors.allowed-origins` (`TORII_CORS_ORIGINS`).
- **Test case and real result:** `ProdSecurityProfileHardeningTest.prodProfileAllowsOnlyExplicitApprovedHttpsCorsOrigins()` + `ProviderDiagnosticsConfigTest.localProfileAllowsLoopbackCorsPreflight()` → **`PASS — Local JUnit/MockMvc`**; Playwright QA on `demo` profile → **`PASS — Disposable Real Backend`**; real HTTPS browser CORS → **`NOT TESTED — HTTPS Staging`**.
- **Newly discovered regression:** None.
- **Required external/infrastructure configuration:** Set `TORII_CORS_ORIGINS=https://<approved-frontend-host>` in Staging/Production runtime env.
- **Separate deployment approval required?** **YES**.

### 4) `SEC-XFF-01` — Remove Blind Trust of Client-Supplied `X-Forwarded-For`
- **Confirmed original behavior:** `AuthServiceImpl.extractClientIp()` (`lines 495–500`) blindly trusted raw `X-Forwarded-For` from any client without a verified proxy boundary, while `BuyerOrderController.java:114` used `request.getRemoteAddr()`.
- **Exact modified files & locations:**
  - `backend/src/main/java/com/nexus/modules/auth/service/AuthServiceImpl.java:495-503`
  - `backend/src/test/java/com/nexus/modules/system/ProviderDiagnosticsConfigTest.java:248-293`
- **Implemented fix or proposed-only status:** **IMPLEMENTED (Application Layer)** — Removed manual `X-Forwarded-For` header parsing in `AuthServiceImpl`; both Auth and VNPay now resolve client IP consistently via `HttpServletRequest#getRemoteAddr()`. Did **NOT** invent a trusted proxy CIDR or enable trust-all forwarding.
- **Test case and real result:** `ProviderDiagnosticsConfigTest.localAuthIgnoresSpoofedXffAndSetsLocalRefreshCookie()` → **`PASS — Local JUnit/MockMvc`**; real ingress proxy header forwarding → **`BLOCKED — Missing Authorization or Infrastructure`** (pending actual Staging/Prod ingress CIDR).
- **Newly discovered regression:** None.
- **Required external/infrastructure configuration:** Supply actual trusted ingress CIDR and configure `server.forward-headers-strategy=native` + `server.tomcat.remoteip.internal-proxies=<exact-verified-CIDR-regex>` + proxy header overwrite/stripping at Nginx/ALB/Cloudflare.
- **Separate deployment approval required?** **YES**.

### 5) `SEC-COOKIE-01` — Environment-Based `Secure` Refresh Cookie
- **Confirmed original behavior:** `application.yml:54` hardcoded `nexus.jwt.cookie-secure: false` with no env placeholder or `staging`/`prod` profile defaults.
- **Exact modified files & locations:**
  - `backend/src/main/resources/application.yml:54` (`cookie-secure: ${TORII_COOKIE_SECURE:false}`)
  - `backend/src/main/resources/application-staging.yml` (`cookie-secure: ${TORII_COOKIE_SECURE:true}`)
  - `backend/src/main/resources/application-prod.yml` (`cookie-secure: true`)
  - `backend/src/test/java/com/nexus/config/ProdSecurityProfileHardeningTest.java:85-120`
  - `backend/src/test/java/com/nexus/modules/system/ProviderDiagnosticsConfigTest.java:248-285`
- **Implemented fix or proposed-only status:** **IMPLEMENTED** — Env-driven default (`false` locally, `true` in `staging` & `prod`) preserving `HttpOnly`, `SameSite=Lax`, and `Path=/api/v1/auth` without altering JWT lifecycle.
- **Test case and real result:** Verified actual `Set-Cookie` headers in both `test` and `prod` profiles → **`PASS — Local JUnit/MockMvc`**; browser HTTPS cookie round-trip → **`NOT TESTED — HTTPS Staging`**.
- **Newly discovered regression:** None.
- **Required external/infrastructure configuration:** Run Staging with `SPRING_PROFILES_ACTIVE=staging` (and TLS termination).
- **Separate deployment approval required?** **YES**.

### 6) `SEC-PROVIDERS-01` — Restrict `verifyRemote=true` on `/api/v1/system/providers`
- **Confirmed original behavior:** `HealthController.java:71-82` allowed any authenticated user (including Buyer/Seller) to call `GET /api/v1/system/providers?verifyRemote=true`, triggering outbound GHN `/shop/all` calls.
- **Exact modified files & locations:**
  - `backend/src/main/java/com/nexus/modules/system/controller/HealthController.java:3-18, 71-98`
  - `backend/src/test/java/com/nexus/modules/system/ProviderDiagnosticsConfigTest.java:79-139`
  - `backend/src/test/java/com/nexus/modules/order/ProviderIntegrationTest.java:815`
- **Implemented fix or proposed-only status:** **IMPLEMENTED** — `verifyRemote=false` remains accessible to authenticated users (preserving Checkout & Seller UI); `verifyRemote=true` now enforces `ROLE_ADMIN` or `ROLE_STAFF` and throws `ACCESS_DENIED` (`HTTP 403`) for Buyer/Seller.
- **Test case and real result:** `ProviderDiagnosticsConfigTest.providersEndpointEnforcesVerifyRemoteRoleAccessAndSecretHygiene()` (Unauth `401`, Buyer `false` `200`, Buyer `true` `403`, Seller `true` `403`, Staff `true` `200`, Admin `true` `200`) → **`PASS — Local JUnit/MockMvc`**; Checkout `verifyRemote=false` in disposable QA → **`PASS — Disposable Real Backend`**.
- **Newly discovered regression:** None.
- **Required external/infrastructure configuration:** None.
- **Separate deployment approval required?** **YES**.

### 7) `SEC-SWAGGER-01` — Disable Public Swagger / OpenAPI in Staging & Production Profiles
- **Confirmed original behavior:** `/v3/api-docs/**` and `/swagger-ui/**` were enabled in all profiles (`SecurityConfig.java:50-52`).
- **Exact modified files & locations:**
  - `backend/src/main/resources/application-staging.yml` (`springdoc.api-docs.enabled: false`, `springdoc.swagger-ui.enabled: false`)
  - `backend/src/main/resources/application-prod.yml` (`springdoc.api-docs.enabled: false`, `springdoc.swagger-ui.enabled: false`, `nexus.wallet.allow-direct-topup: false`, `torii.test-carrier: false`)
  - `backend/src/test/java/com/nexus/config/ProdSecurityProfileHardeningTest.java:122-135`
- **Implemented fix or proposed-only status:** **IMPLEMENTED** — Local `dev`/`demo`/`test` developer docs preserved; `staging` & `prod` profiles disable Swagger UI and OpenAPI endpoints (`404 Not Found`).
- **Test case and real result:** `ProdSecurityProfileHardeningTest.prodProfileDisablesSwaggerDirectTopupAndTestCarrier()` → **`PASS — Local JUnit/MockMvc`**; live Staging HTTPS check → **`NOT TESTED — HTTPS Staging`**.
- **Newly discovered regression:** None.
- **Required external/infrastructure configuration:** Activate `staging` or `prod` Spring profile on deployment.
- **Separate deployment approval required?** **YES**.

### 8) `P0-1` & `VNP-ENV-02` (VNPay Production URL & `VNPAY_API_URL` Allowlist) — **PROPOSED ONLY (NOT IMPLEMENTED)**
- **Confirmed original behavior:** `PaymentServiceImpl.java:64, 509` restricts `VNPAY_PAYMENT_URL` strictly to VNPay Sandbox (`https://sandbox.vnpayment.vn/paymentv2/vpcpay.html`); `VNPAY_API_URL` is not allowlist-paired yet.
- **Implemented fix or proposed-only status:** **PROPOSED ONLY — NOT IMPLEMENTED** per QA-3A Section 10 mandate (*do not unlock Production VNPay*). Proposal documented in [VNPAY_ENVIRONMENT_SEPARATION_PROPOSAL.md](../qa-2/VNPAY_ENVIRONMENT_SEPARATION_PROPOSAL.md).
- **Test case and real result:** `ProviderDiagnosticsConfigTest.vnpayIpnCanonicalAndSandboxGuardsEnforced()` confirms Production VNPay URL remains **rejected (`configured=false`)** → **`PASS — Local JUnit/MockMvc`**.
- **Separate deployment approval required?** **YES** (requires dedicated Production Release Authorization).
