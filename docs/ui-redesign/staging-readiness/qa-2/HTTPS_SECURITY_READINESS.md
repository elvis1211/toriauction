# TORII — QA-2: HTTPS & SECURITY READINESS PREFLIGHT

- **Audit Date:** 2026-11-21
- **Scope:** Read-only audit of cookies, TLS termination, reverse-proxy forwarded headers, CORS, Swagger/OpenAPI exposure, JWT secret, DB credentials, direct wallet top-up, test carrier safety, provider diagnostics auth, and payment/shipment logging across all 4 environments.
- **Source Files Audited (READ-ONLY):**
  - `backend/src/main/resources/application.yml`, `application-dev.yml`, `application-demo.yml`
  - `backend/src/main/java/com/nexus/config/SecurityConfig.java`, `CorsConfig.java`, `OpenApiConfig.java`, `DemoDatabaseGuard.java`, `ToriiAdminBootstrap.java`
  - `backend/src/main/java/com/nexus/modules/auth/service/AuthServiceImpl.java` (`lines 63–66, 463–500`)
  - `backend/src/main/java/com/nexus/modules/order/controller/BuyerOrderController.java` (`line 114`)
  - `backend/src/main/java/com/nexus/modules/order/controller/StaffFinanceOrderController.java` (`lines 32–33, 125–141`)
  - `backend/src/main/java/com/nexus/modules/system/controller/HealthController.java` (`lines 71–82`)
  - `backend/src/main/java/com/nexus/modules/order/service/ShippingServiceImpl.java` (`lines 49–50, 204–206`)
  - All `log.*` statements under `backend/src/main/java/com/nexus/modules/order/**`

---

## 1. Security Findings Register

### Finding `SEC-CORS-01` — Unconditional `localhost:*` / `127.0.0.1:*` Credentialed CORS Allowed in All Profiles
- **Source file / exact code location:** `backend/src/main/java/com/nexus/config/CorsConfig.java:26-30, 41`
  ```java
  configuration.setAllowedOrigins(allowedOrigins);
  configuration.setAllowedOriginPatterns(Arrays.asList(
          "http://localhost:*",
          "http://127.0.0.1:*"
  ));
  configuration.setAllowCredentials(true);
  ```
- **Root cause:** Loopback origin patterns are hardcoded unconditionally for every Spring profile with `allowCredentials(true)`. Even when `TORII_CORS_ORIGINS` is restricted to `https://torii.example.com`, any local origin on `http://localhost:*` can send credentialed cross-origin requests to Staging/Production API.
- **Severity:** **P1 (High — Cross-Origin Credential Exposure in Staging/Production)**.
- **Proposed safe change (NOT APPLIED IN QA-2):** Only append `"http://localhost:*"` and `"http://127.0.0.1:*"` when active Spring profile matches `dev`, `demo`, or `test`; in `staging`/`prod`, allow ONLY explicit HTTPS origins from `TORII_CORS_ORIGINS`.
- **Required authorization:** Tech Lead + Security Reviewer approval for Production hardening PR.
- **Verification method:** Spring MockMvc CORS preflight test with `Origin: http://localhost:3000` under `prod` profile → rejected (`403` / no `Access-Control-Allow-Origin`).
- **Whether the change was actually implemented:** **NO (Proposal Only)**.
- **Remaining blocker status:** Pre-Production Security Hardening Gate (tracked in [QA2_BLOCKER_STATUS_AND_NEXT_ACTIONS.md](./QA2_BLOCKER_STATUS_AND_NEXT_ACTIONS.md)).

### Finding `SEC-XFF-01` — Blind Trust of `X-Forwarded-For` in `AuthServiceImpl` vs Unforwarded `getRemoteAddr()` in `BuyerOrderController`
- **Source file / exact code location:**
  - `backend/src/main/java/com/nexus/modules/auth/service/AuthServiceImpl.java:495-500` (reads raw `X-Forwarded-For` unconditionally)
  - `backend/src/main/java/com/nexus/modules/order/controller/BuyerOrderController.java:114` (reads `request.getRemoteAddr()`)
  - `backend/src/main/resources/application.yml:28-31` (no `server.forward-headers-strategy` or trusted proxy CIDR configured)
- **Root cause:** `AuthServiceImpl.extractClientIp()` trusts client-supplied `X-Forwarded-For` even when there is no reverse proxy or the request did not arrive from a trusted proxy IP (allowing IP spoofing). Meanwhile `BuyerOrderController.initVNPayPayment()` reads `getRemoteAddr()`, which behind a reverse proxy sends the proxy's internal IP (`127.0.0.1` / VPC IP) as `vnp_IpAddr`.
- **Severity:** **P1 (High — Client IP Spoofing in Auth Audit & Incorrect `vnp_IpAddr` Behind Proxy)**.
- **Proposed safe change (NOT APPLIED IN QA-2):**
  1. Remove manual `request.getHeader("X-Forwarded-For")` parsing from `AuthServiceImpl.extractClientIp()` and rely solely on `request.getRemoteAddr()`.
  2. Configure Tomcat `RemoteIpValve` **strictly** in HTTPS Staging/Production profiles with an explicit trusted proxy regex (`server.forward-headers-strategy=native` + `server.tomcat.remoteip.internal-proxies=<exact-ingress-CIDR>` + `server.tomcat.remoteip.remote-ip-header=X-Forwarded-For` + `server.tomcat.remoteip.protocol-header=X-Forwarded-Proto`).
  3. At the reverse proxy (Nginx/ALB/Cloudflare), strip/overwrite incoming `X-Forwarded-For` and `X-Forwarded-Proto` from untrusted clients so only the trusted ingress proxy sets them.
- **Required authorization:** Tech Lead + Infra/DevOps approval.
- **Verification method:** MockMvc / ingress test verifying spoofed `X-Forwarded-For` from untrusted source IP is ignored while header from trusted proxy CIDR populates `getRemoteAddr()` & `request.isSecure() == true`.
- **Whether the change was actually implemented:** **NO (Proposal Only)**.
- **Remaining blocker status:** Pre-Staging/Production Ingress Hardening Gate.

### Finding `SEC-COOKIE-01` — Refresh Cookie `Secure` Flag Hardcoded `false` in `application.yml`
- **Source file / exact code location:** `backend/src/main/resources/application.yml:54` (`cookie-secure: false`) & `AuthServiceImpl.java:63, 466, 477`
- **Root cause:** `nexus.jwt.cookie-secure` is hardcoded `false` instead of env-bound `${TORII_COOKIE_SECURE:false}`. Over HTTPS Staging/Production, forgetting `--nexus.jwt.cookie-secure=true` / `NEXUS_JWT_COOKIE_SECURE=true` leaves `torii_refresh_token` transmittable over plaintext HTTP. (`HttpOnly=true`, `SameSite=Lax`, `Path=/api/v1/auth` are already correctly set in `AuthServiceImpl.java:464-470`.)
- **Severity:** **P1 (High — Session Refresh Cookie Protection Over HTTPS)**.
- **Proposed safe change (NOT APPLIED IN QA-2):** Bind `cookie-secure: ${TORII_COOKIE_SECURE:false}` in `application.yml` and default `cookie-secure: true` in dedicated `application-staging.yml` / `application-prod.yml`.
- **Required authorization:** Tech Lead approval (for immediate Staging test, pass `NEXUS_JWT_COOKIE_SECURE=true` via runtime env without code edit).
- **Verification method:** Inspect `Set-Cookie: torii_refresh_token=...` on Staging HTTPS login (`STG-SEC-01`) — must include `HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth`.
- **Whether the change was actually implemented:** **NO (Proposal Only; runtime override documented for Staging)**.
- **Remaining blocker status:** Staging/Production Cutover Checklist Gate.

### Finding `SEC-SWAGGER-01` — Public Swagger UI / OpenAPI Exposed in All Profiles
- **Source file / exact code location:** `backend/src/main/java/com/nexus/config/SecurityConfig.java:50-52` & `OpenApiConfig.java:23`
- **Root cause:** `/v3/api-docs/**`, `/swagger-ui/**`, and `/swagger-ui.html` are `.permitAll()` globally; `OpenApiConfig` also defaults server URL to `http://127.0.0.1:8184`.
- **Severity:** **P2 (Medium — Unnecessary Production Attack-Surface Enumeration)**.
- **Proposed safe change (NOT APPLIED IN QA-2):** Set `springdoc.api-docs.enabled=false` and `springdoc.swagger-ui.enabled=false` in Staging/Production runtime env or `application-prod.yml`.
- **Required authorization:** DevOps / Release Manager runtime config (no code edit required for springdoc toggle).
- **Verification method:** `GET https://<prod>/swagger-ui.html` & `GET https://<prod>/v3/api-docs` return `404`.
- **Whether the change was actually implemented:** **NO (Runtime Env Requirement Documented)**.
- **Remaining blocker status:** Production Cutover Checklist Gate.

### Finding `SEC-PROVIDERS-01` — Any Authenticated User Can Invoke `?verifyRemote=true` on `/api/v1/system/providers`
- **Source file / exact code location:** `backend/src/main/java/com/nexus/modules/system/controller/HealthController.java:71-82`
- **Root cause:** `getProviderDiagnostics(@RequestParam(defaultValue = "false") boolean verifyRemote)` is protected only by `.anyRequest().authenticated()`. Any Buyer account can call `?verifyRemote=true`, triggering outbound HTTP calls to GHN `/shop/all`. (`CheckoutPage.tsx` only ever calls `verifyRemote=false`.)
- **Severity:** **P2 (Medium — Outbound Rate-Limit Amplification Risk)**.
- **Proposed safe change (NOT APPLIED IN QA-2):** Only honor `verifyRemote=true` when the caller has `ROLE_ADMIN` or `ROLE_STAFF` (ignore or return `403` for `BUYER`/`SELLER`), while keeping `verifyRemote=false` available to authenticated users for Checkout availability checks.
- **Required authorization:** Tech Lead approval for future hardening PR.
- **Verification method:** MockMvc test: `BUYER` calling `/api/v1/system/providers?verifyRemote=true` receives `403` (or `shopVerification` omitted), while `verifyRemote=false` returns `200`.
- **Whether the change was actually implemented:** **NO (Proposal Only)**.
- **Remaining blocker status:** Recommended Pre-Production Hardening.

### Finding `SEC-LOG-01` — Payment & Shipment Logging Hygiene Audit (GOOD — No Secret Leakage)
- **Source file / exact code location:** All `log.*` calls in `backend/src/main/java/com/nexus/modules/order/**` (including `PaymentServiceImpl.java`, `VnpayQueryDr.java`, `GhnShippingProvider.java`, `ShippingServiceImpl.java`).
- **Root cause / Observation:** Verified every log statement: `VnpayQueryDr.java` and `GhnShippingProvider.java` contain **0** `log.*` or `System.out` statements; `PaymentServiceImpl.java` logs only opaque IDs (`orderId`, `attemptId`, `refundId`, `gatewayRequestId`); `ShippingServiceImpl.java` logs only `orderId`, `trackingCode`, `carrier`, `actor`, `origin.sourceType`, `slaDeadline`. Zero `VNPAY_HASH_SECRET`, `GHN_TOKEN`, `vnp_SecureHash`, or customer phone/address PII appear in logs.
- **Severity:** **INFO (PASS — Preserve Invariant)**.
- **Verification method:** Static grep + `ProviderDiagnosticsConfigTest.providersEndpointReturnsSafeLocalDiagnostics()` asserting zero secret fields in diagnostic output.
- **Whether any change needed:** **NO** (ensure reverse proxy access logs mask/redact `vnp_SecureHash` query params on `/api/v1/webhooks/vnpay/ipn` in Staging/Production!).

---

## 2. Environment-Specific Security & Infrastructure Matrix

| Security Control | Local Development (`dev`) | Disposable QA (`demo` / `run-regression.ps1`) | HTTPS Staging (`staging`) | Production (`prod`) |
| --- | --- | --- | --- | --- |
| **TLS Termination** | Plaintext loopback `127.0.0.1` only | Plaintext loopback `127.0.0.1` only | **Mandatory TLS 1.2/1.3** at trusted ingress proxy + HTTP→HTTPS `301` | **Mandatory TLS 1.2/1.3** + HSTS (`max-age>=31536000`) + HTTP→HTTPS `301` |
| **Refresh Cookie (`torii_refresh_token`)** | `HttpOnly=true`, `SameSite=Lax`, `Secure=false` | `HttpOnly=true`, `SameSite=Lax`, `Secure=false` | `HttpOnly=true`, `SameSite=Lax`, **`Secure=true`** (`NEXUS_JWT_COOKIE_SECURE=true`) | `HttpOnly=true`, `SameSite=Lax`, **`Secure=true`** (mandatory) |
| **Reverse Proxy & Forwarded Headers** | No proxy; `server.address=127.0.0.1` | No proxy; `server.address=127.0.0.1` | Trusted ingress CIDR ONLY (`server.forward-headers-strategy=native` + `internal-proxies`); proxy strips untrusted `X-Forwarded-*`; fix `SEC-XFF-01` | Same strict trusted-proxy boundary; `VNPAY_MERCHANT_API_IP` set to static whitelisted egress IP |
| **CORS Allowed Origins** | `http://127.0.0.1:5184` + loopback dev | `http://127.0.0.1:5284` | Exact `https://<staging-host>` ONLY *(requires `SEC-CORS-01` fix to drop `localhost:*`)* | Exact `https://<prod-host>` ONLY *(requires `SEC-CORS-01` fix)* |
| **Swagger / OpenAPI & Actuator** | Enabled locally | Enabled locally (`127.0.0.1`) | Disable Swagger (`springdoc.*.enabled=false`) or restrict behind VPN; `show-details: never` | **Disabled** (`springdoc.*.enabled=false`); `/actuator/metrics` & `info` blocked externally at proxy |
| **JWT Signing Secret (`TORII_JWT_SECRET`)** | Local random `>=32` bytes (not committed) | Ephemeral random 64-hex per QA run | Secret Manager `>=256-bit` unique to Staging | Secret Manager `>=256-bit` unique to Production + rotation runbook |
| **DB Credentials (`TORII_DB_PASSWORD`)** | Local `torii_db` (`5432`/`5544`) | Ephemeral random password (`5656`, wiped on exit) | Dedicated Staging PostgreSQL 17 + Secret Manager + TLS DB connection | Dedicated Production PostgreSQL 17 + Secret Manager + TLS + PITR backups |
| **Direct Wallet Top-Up (`ALLOW_DIRECT_TOPUP`)** | `false` (default) | **`false`** (enforced in `application-demo.yml:15` & `run-regression.ps1:107`) | **`false`** (mandatory) | **`false`** (mandatory) |
| **Test Carrier (`torii.test-carrier`)** | `false` (`ShippingServiceImpl.java:49`, also guarded by `matchesProfiles("test")`) | **`false`** (`run-regression.ps1:107`) | **`false`** (mandatory) | **`false`** (mandatory) |
| **VNPay & GHN Safety** | Disabled (`configured=false`) | Disabled (`GHN_ENABLED=false`, empty VNPay keys) | VNPay **Sandbox** + GHN **Staging** (`GHN_ALLOW_PRODUCTION_CREATE=false`) | VNPay **Production** (after `P0-1`+`P0-2`) + GHN **Production** (after `P0-3`, `GHN_ALLOW_PRODUCTION_CREATE=true` at cutover only) |
| **Initial Admin Bootstrap** | Optional local | Disabled (`run-regression.ps1:106`) | Rotate immediately if used; remove env password | Rotate immediately; remove `TORII_INITIAL_ADMIN_PASSWORD` from runtime env |
| **Payment/Shipment Logging** | IDs only; zero secrets | IDs only; zero secrets | IDs only; configure proxy to redact `vnp_SecureHash` query param in access logs | IDs only; proxy redacts `vnp_SecureHash`; SIEM alert on `RspCode!=00/02` & `review_required=true` |
