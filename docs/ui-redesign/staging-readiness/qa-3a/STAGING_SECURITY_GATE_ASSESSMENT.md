# TORII — Post-Phase F / QA-3A: Staging Pre-Exposure Security Gate Assessment

- **Date:** 2026-11-21
- **Phase:** Post-Phase F / QA-3A (Backend Security Hardening & Safe Provider Configuration Corrections)
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **Local Staging Pre-Exposure Security Gate:** **PASS (Local Backend Hardening Complete)**
- **Overall Release Decision:** **CONDITIONAL GO** (**NOT** Production `GO`)

---

## 1. Executive Gate Decision

All **7 scoped local backend security and provider-configuration hardening items** for QA-3A are implemented, unit/MockMvc-tested, and verified against the full 11-gate disposable QA regression suite (`167/167` JUnit, `222/222` Vitest, `378/378` route × viewport checks, `8/8` Seller Real-Mode E2E, `0` DB invariant mismatches, `0` regressions).

- **Local Backend Readiness for Controlled HTTPS Staging Deployment:** **PASS** — the backend artifact no longer accepts unmapped VNPay IPN paths, fail-closes mismatched/unknown GHN environment configurations, locks localhost CORS out of `staging`/`prod` profiles, stops trusting spoofed raw `X-Forwarded-For` headers, enforces `Secure` refresh cookies and disables Swagger/dev-only switches in `staging`/`prod` profiles, and restricts remote provider diagnostics probes (`verifyRemote=true`) to `ROLE_ADMIN`/`ROLE_STAFF`.
- **Production Go-Live Readiness:** **NO-GO / CONDITIONAL GO** — Production blockers **`P0-1`, `P0-2`, `P0-3`, and `P0-5` remain OPEN**. Separate infrastructure provisioning and explicit deployment approval are required before exposing TORII on public HTTPS Staging, and full Staging acceptance (`P0-2`, `P0-3`) plus governance sign-offs (`P0-1`, `P0-5`) are required before Production.

---

## 2. QA-3A Hardening Gate Checklist

| Hardening Item | Target Risk | Implementation Verified | Gate Status |
| :--- | :--- | :--- | :--- |
| `VNP-IPN-01` & `VNP-IPN-02` | Silent VNPay IPN misrouting to legacy unmapped `/api/v1/payments/vnpay/ipn` | `PaymentServiceImpl.ipnUrlValid()` accepts strictly `/api/v1/webhooks/vnpay/ipn`; test fixture aligned | `PASS — Local JUnit/MockMvc` |
| `GHN-ENV-02` | Silent GHN Staging/Production URL mismatch, unknown env acceptance, or unguarded loopback override | Exact fail-closed pairing (`staging` ↔ `dev-online-gateway.ghn.vn`, `production` ↔ `online-gateway.ghn.vn`), loopback restricted strictly to `test` profile, `allowProductionCreate=false` enforced on both `env` and `baseUrl` | `PASS — Local JUnit/MockMvc` |
| `SEC-CORS-01` | Localhost origins permitted in `staging`/`prod` | `CorsConfig` restricts `localhost`/`127.0.0.1` to `dev`/`demo`/`test`; `staging`/`prod` require explicit non-loopback `https://` origins | `PASS — Local JUnit/MockMvc` |
| `SEC-XFF-01` (App Layer) | Auth audit/rate-limit IP spoofing via raw `X-Forwarded-For` | `AuthServiceImpl` uses `request.getRemoteAddr()`; spoofed `X-Forwarded-For` ignored | `PASS — Local JUnit/MockMvc` |
| `SEC-COOKIE-01` | Refresh token cookie sent without `Secure` flag in Staging/Prod | `application-staging.yml` (`${TORII_COOKIE_SECURE:true}`) & `application-prod.yml` (`true`); `Secure; HttpOnly; SameSite=Lax; Path=/api/v1/auth` verified | `PASS — Local JUnit/MockMvc` |
| `SEC-PROVIDERS-01` | Unprivileged Buyer/Seller triggering outbound remote provider probes | `verifyRemote=true` restricted to `ROLE_ADMIN`/`ROLE_STAFF` (`403` for Buyer/Seller, `401` unauthenticated); `verifyRemote=false` preserved for authenticated UI flows | `PASS — Local JUnit/MockMvc` |
| `SEC-SWAGGER-01` | OpenAPI / Swagger UI and dev/test switches exposed in Staging/Prod | Disabled `springdoc` endpoints (`404`), `allow-direct-topup=false`, and `torii.test-carrier=false` in `application-staging.yml` & `application-prod.yml` | `PASS — Local JUnit/MockMvc` |
| Regression & Scope Safety | Regressions in 14 Washi screens, Seller Real-Mode E2E, Landing Page, Staff/Admin, or DB invariants | Full 11-gate disposable QA run exited `0`; `0` regressions; `P0-1` Sandbox lock, `GHN_ALLOW_PRODUCTION_CREATE=false`, `ApprovedFeePolicy`, Flyway schema, and persistent DB `5432` untouched | `PASS — Disposable Real Backend` |

---

## 3. Production Blocker Status Tracker (Post QA-3A)

| Blocker ID | Description | Status | Notes |
| :---: | :--- | :---: | :--- |
| **P0-1** | VNPay Production URL hardcoded Sandbox restriction (`VNP-ENV-02`) | **OPEN** | Intentionally preserved in QA-3A; `VNP-ENV-02` remains **PROPOSED ONLY** pending `P0-2` pass and Production authorization. |
| **P0-2** | VNPay Sandbox HTTPS return + public HTTPS IPN acceptance | **OPEN** | Local IPN path guard fixed (`VNP-IPN-01`); live Sandbox HTTPS execution remains `NOT TESTED — External Provider`. |
| **P0-3** | GHN Staging acceptance + pickup-origin environment provisioning | **OPEN** | Local GHN env/URL fail-closed guard fixed (`GHN-ENV-02`), `GHN_ALLOW_PRODUCTION_CREATE=false` intact; live GHN Staging test remains `NOT TESTED — External Provider`. |
| **P0-4** | Seller Real-Mode browser E2E coverage (`STG-SEL-01..08`) | **CLOSED** | Closed in QA-1; re-verified `8/8 PASS` in QA-3A (`PASS — Disposable Real Backend`). |
| **P0-5** | Formal business approval of `ApprovedFeePolicy` | **OPEN** | Untouched by QA-3A; awaiting business/product sign-off. |

---

## 4. Mandatory External & Infrastructure Inputs Required Before Public HTTPS Staging Exposure

Deployment to public HTTPS Staging **remains gated** on separate authorization and the following infrastructure/secret inputs (none of which may be guessed or hardcoded):

1. **Public HTTPS Ingress & TLS Certificate:** Valid HTTPS domain for frontend and backend (e.g., `https://staging.<domain>` and `https://api-staging.<domain>`) with TLS termination.
2. **Explicit Staging CORS Origin (`TORII_CORS_ORIGINS`):** Exact `https://` frontend origin(s) supplied via environment variable with `SPRING_PROFILES_ACTIVE=staging` (no wildcards, no `localhost`).
3. **Verified Trusted Reverse-Proxy CIDR (`SEC-XFF-01` Infrastructure Half):** Exact ingress load-balancer / reverse-proxy IP CIDR from infrastructure before enabling Tomcat `RemoteIpValve` (`server.forward-headers-strategy=NATIVE` + `server.tomcat.remoteip.internal-proxies`). Currently `BLOCKED — Missing Authorization or Infrastructure`.
4. **VNPay Sandbox Staging Secrets (`P0-2`):** Real Staging-only `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_RETURN_URL` (`https://.../checkout/vnpay-return`), and `VNPAY_IPN_URL` (`https://.../api/v1/webhooks/vnpay/ipn`), keeping `VNPAY_PAYMENT_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html`.
5. **GHN Staging Secrets & 10 Pickup-Origin Variables (`P0-3`):** Real Staging-only `GHN_TOKEN`, `GHN_SHOP_ID`, `GHN_ENV=staging`, `GHN_API_BASE_URL=https://dev-online-gateway.ghn.vn`, `GHN_ALLOW_PRODUCTION_CREATE=false`, plus all 10 verified pickup-origin environment variables (`GHN_FROM_*` / shop warehouse coordinates).
6. **Fresh Staging Database & JWT Secrets:** Dedicated Staging PostgreSQL credentials and fresh high-entropy `JWT_SECRET` (never reused from local dev/demo).

---

## 5. Recommended Next Authorized Phase (QA-3B — Controlled HTTPS Staging Acceptance)

Once the infrastructure inputs above are provisioned and deployment approval is granted:
1. Configure exact trusted proxy CIDR (`SEC-XFF-01` infra half) and verify real client IP + `Secure` cookie + HTTPS CORS preflight against live `SPRING_PROFILES_ACTIVE=staging`.
2. Execute **P0-2** (VNPay Sandbox HTTPS checkout, return, and public HTTPS IPN idempotency/reconciliation).
3. Execute **P0-3** (GHN Staging master data, fee quote, and controlled test shipment creation with `GHN_ALLOW_PRODUCTION_CREATE=false`).
4. Do **not** proceed to Production (`P0-1` unlock / `GHN_ALLOW_PRODUCTION_CREATE=true`) until `P0-2`, `P0-3`, and `P0-5` are formally signed off and closed.
