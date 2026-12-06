# TORII — Post-Phase F / QA-3A: Bug & Hardening Register

- **Date:** 2026-11-21
- **Phase:** Post-Phase F / QA-3A (Backend Security Hardening & Safe Provider Configuration Corrections)
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **New Regressions Discovered in QA-3A:** **`0`** (across 167 JUnit, 222 Vitest, 378 route × viewport checks, 8/8 Seller Real-Mode E2E, multi-actor demo E2E, commerce regression, and PostgreSQL invariant verification)

---

## 1. QA-3A Security & Configuration Defects Resolved (Local Backend)

| ID | Severity | Component / File | Defect Summary | QA-3A Resolution | Verification Status |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **VNP-IPN-01** | High | `PaymentServiceImpl.java` (`lines 62–75, 517`) | Legacy unmapped path `/api/v1/payments/vnpay/ipn` was accepted by `ipnUrlValid()`, risking silent IPN misrouting to `404` on Staging. | Restricted `ipnUrlValid()` strictly to canonical mapped path `/api/v1/webhooks/vnpay/ipn` (`CANONICAL_VNPAY_IPN_PATH`); updated diagnostic guidance text. Preserved `P0-1` Sandbox-only payment URL guard untouched. | `PASS — Local JUnit/MockMvc` (`ProviderDiagnosticsConfigTest`, `ProviderIntegrationTest`) |
| **VNP-IPN-02** | Medium | `ProviderIntegrationTest.java` (`line 84`) | Integration test fixture `TEST_IPN_URL` still pointed to legacy `/api/v1/payments/vnpay/ipn`, masking `VNP-IPN-01`. | Updated `TEST_IPN_URL` to `https://sandbox-callback.example.test/api/v1/webhooks/vnpay/ipn`. | `PASS — Local JUnit/MockMvc` (`ProviderIntegrationTest` 11/11) |
| **GHN-ENV-02** | High | `GhnShippingProvider.java` (`lines 39–195, 255–265`) | `GHN_ENV` and `GHN_API_BASE_URL` were not fail-closed paired; unknown `GHN_ENV` values or mismatched/arbitrary base URLs were not systematically rejected, and loopback stubs were not profile-restricted. | Implemented strict fail-closed exact pairing (`staging` ↔ `https://dev-online-gateway.ghn.vn`, `production` ↔ `https://online-gateway.ghn.vn`), rejected unknown `GHN_ENV` and arbitrary URLs, restricted loopback `127.0.0.1`/`localhost` stubs strictly to active Spring `test` profile via injected `Environment`, and ensured `targetsProduction()` checks both `env` and `baseUrl` so `allowProductionCreate=false` blocks with `403 FORBIDDEN`. | `PASS — Local JUnit/MockMvc` (`ProviderDiagnosticsConfigTest` 7 scenarios + `ProviderIntegrationTest`) |
| **SEC-CORS-01** | High | `CorsConfig.java` (`lines 1–84`) | Localhost/loopback CORS origin patterns were registered unconditionally regardless of active Spring profile. | Scoped `http://localhost:*` and `http://127.0.0.1:*` exclusively to `dev`/`demo`/`test` profiles; `staging`/`prod`/`production` profiles accept **only** explicit `https://` non-loopback, non-wildcard origins from `nexus.cors.allowed-origins`. | `PASS — Local JUnit/MockMvc` (`ProdSecurityProfileHardeningTest`, `ProviderDiagnosticsConfigTest`) |
| **SEC-XFF-01 (App Layer)** | High | `AuthServiceImpl.java` (`lines 495–503`) | Auth audit/rate-limit IP extraction blindly trusted raw client-supplied `X-Forwarded-For` header, allowing trivial spoofing. | Removed blind `X-Forwarded-For` trust; standardized IP resolution on `request.getRemoteAddr()` matching `BuyerOrderController.java:114`. Did **not** enable trust-all proxy forwarding or invent a CIDR. | `PASS — Local JUnit/MockMvc` (`ProviderDiagnosticsConfigTest` verified spoofed header ignored) |
| **SEC-COOKIE-01** | High | `application.yml`, `application-staging.yml`, `application-prod.yml` | Refresh-token cookie defaulted to `cookie-secure: false` with no Staging/Production profile overrides. | Parameterized base `application.yml` (`cookie-secure: ${TORII_COOKIE_SECURE:false}`), added `application-staging.yml` (`cookie-secure: ${TORII_COOKIE_SECURE:true}`), and added `application-prod.yml` (`cookie-secure: true`). | `PASS — Local JUnit/MockMvc` (`ProdSecurityProfileHardeningTest` verified `Secure; HttpOnly; SameSite=Lax; Path=/api/v1/auth`) |
| **SEC-PROVIDERS-01** | Medium | `HealthController.java` (`lines 3–18, 71–98`) | `GET /api/v1/health/providers?verifyRemote=true` could be invoked by any authenticated Buyer or Seller, exposing outbound provider connectivity probes to non-privileged accounts. | Preserved `verifyRemote=false` for any authenticated user (required by Checkout/Seller flows), and restricted `verifyRemote=true` strictly to `ROLE_ADMIN` or `ROLE_STAFF` (`403 ACCESS_DENIED` for Buyer/Seller; `401` for unauthenticated). | `PASS — Local JUnit/MockMvc` (`ProviderDiagnosticsConfigTest`) |
| **SEC-SWAGGER-01** | Medium | `application-staging.yml`, `application-prod.yml` | Swagger UI / OpenAPI docs (`springdoc`) remained enabled in Staging/Prod profiles, alongside unguarded dev/test flags. | Explicitly disabled `springdoc.api-docs.enabled=false`, `springdoc.swagger-ui.enabled=false`, `nexus.wallet.allow-direct-topup=false`, and `torii.test-carrier=false` in both `application-staging.yml` and `application-prod.yml` (plus `management.endpoint.health.show-details=never` in `prod`). | `PASS — Local JUnit/MockMvc` (`ProdSecurityProfileHardeningTest` verified `404` on `/v3/api-docs` & `/swagger-ui/index.html`) |

---

## 2. QA-3A Test-Implementation Pitfalls Caught & Fixed During Execution

| Issue | Root Cause | Resolution | Verification |
| :--- | :--- | :--- | :--- |
| `ProdSecurityProfileHardeningTest` & `ProviderDiagnosticsConfigTest` initial failure (`NoSuchElementException` on cookie name & `403` on Staging HTTPS CORS) | `backend/src/test/resources/application.yml` shadows main `application.yml` in test classpath: it sets `nexus.jwt.cookie-name: nexus_refresh_token` (vs `torii_refresh_token`) and hardcodes `nexus.cors.allowed-origins: [http://localhost:5173]` instead of `${TORII_CORS_ORIGINS}`. | Updated `ProdSecurityProfileHardeningTest` to inject `nexus.cors.allowed-origins` directly via `@TestPropertySource` and resolve the refresh cookie name dynamically from `Environment` (`nexus.jwt.cookie-name`). | `PASS — Local JUnit/MockMvc` (`167/167` JUnit tests green) |

---

## 3. Open Blockers, Deferred & Infrastructure-Blocked Items

| ID | Category | Current State | Owner / Required Action |
| :--- | :--- | :--- | :--- |
| **P0-1 / VNP-ENV-02** | Production Blocker | **OPEN** (`BLOCKED — Missing Authorization or Infrastructure`) | VNPay Sandbox-only payment URL lock remains intentionally active. Do **not** unlock Production URL until `P0-2` Staging Sandbox acceptance passes and formal Production sign-off is granted. |
| **P0-2** | Production Blocker | **OPEN** (`NOT TESTED — External Provider`) | Execute real VNPay Sandbox HTTPS Checkout + Return + Public HTTPS IPN callback (`/api/v1/webhooks/vnpay/ipn`) on controlled HTTPS Staging. |
| **P0-3** | Production Blocker | **OPEN** (`NOT TESTED — External Provider`) | Provision GHN Staging token/shop + all 10 verified pickup-origin env vars on controlled Staging and execute fee/master-data/test-shipment acceptance (keep `GHN_ALLOW_PRODUCTION_CREATE=false`). |
| **P0-4** | Production Blocker | **CLOSED** (QA-1; re-verified in QA-3A) | `8/8` Seller Real-Mode E2E groups (`STG-SEL-01..08`) re-passed in full QA-3A disposable run. |
| **P0-5** | Production Blocker | **OPEN** (`BLOCKED — Missing Authorization or Infrastructure`) | Formal business approval of `ApprovedFeePolicy` (still untouched by QA-3A). |
| **SEC-XFF-01 (Infra Layer)** | Staging Infrastructure Prerequisite | **OPEN** (`BLOCKED — Missing Authorization or Infrastructure`) | Infrastructure team must supply exact trusted ingress reverse-proxy CIDR before configuring Tomcat `RemoteIpValve` / `server.forward-headers-strategy=NATIVE` with `server.tomcat.remoteip.internal-proxies`. |
| **Test Resource Hardcoded CORS Override (Low / Info)** | Test Config Note | **OPEN — Informational** | `backend/src/test/resources/application.yml` hardcodes `nexus.cors.allowed-origins: [http://localhost:5173]` rather than `${TORII_CORS_ORIGINS:http://localhost:5173}`. Does not affect runtime JAR (`src/main/resources/application.yml`), only Spring Boot tests that rely on `TORII_CORS_ORIGINS` env var instead of `nexus.cors.allowed-origins`. |
