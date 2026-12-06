# TORII — QA-2: SAFE PROVIDER DIAGNOSTICS REPORT

- **Execution Date:** 2026-11-21
- **External Network Calls Executed in QA-2:** **`0`** (strictly local read-only checks & offline JUnit / Vitest tests; zero calls to VNPay, GHN, or any external host).
- **Live Staging / External Integration Status:**
  - **VNPay Sandbox (Live):** **`NOT CONFIGURED / NOT TESTED`**
  - **GHN Staging (Live):** **`NOT CONFIGURED / NOT TESTED`**
  - **HTTPS Staging Environment:** **`NOT CONFIGURED / NOT TESTED`**

---

## 1. Local Configuration Presence Check (Zero Secret Values Exposed)

| Location / File | Presence | Key Readiness Observation |
| --- | :---: | --- |
| `Torii/.env` | Absent | No runtime secrets stored in workspace |
| `Torii/backend/.env` | Absent | No runtime secrets stored in workspace |
| `Torii/frontend/.env` | Absent | No runtime secrets stored in workspace |
| `Torii/.env.example` | Present (**Updated in QA-2**) | Contains **0** secret values; preserves safe defaults (`GHN_ENABLED=false`, `GHN_ENV=staging`, `GHN_ALLOW_PRODUCTION_CREATE=false`, `ALLOW_DIRECT_TOPUP=false`, Sandbox VNPay URLs); now documents canonical `/api/v1/webhooks/vnpay/ipn` path and all 10 GHN pickup-origin placeholder keys (`GHN_SHOP_*` and `TORII_WAREHOUSE_*`, all empty). |
| Local running backend ports (`8184`, `8284`, `5184`, `5284`) | None listening | Verified via `Get-NetTCPConnection`; diagnostics verified via offline Spring Boot MockMvc (`ProviderDiagnosticsConfigTest`) and prior QA-1 disposable `demo` cluster evidence. |

---

## 2. Local `GET /api/v1/system/providers?verifyRemote=false` Verification

Verified locally via Spring Boot MockMvc (`backend/src/test/java/com/nexus/modules/system/ProviderDiagnosticsConfigTest.java`, offline `mvn -o -f backend/pom.xml test`, zero outbound calls):

| Check | Endpoint / Method | Verified Local Behavior | Status |
| --- | --- | --- | :---: |
| Diagnostics schema & secret hygiene | `GET /api/v1/system/providers?verifyRemote=false` (Admin JWT) | HTTP `200`, `success = true`, returns `vnpay`, `ghn`, and `pickupOrigins` (`sellerPickup`, `warehousePickup` listing all 5 missing fields each); response contains zero `vnpHashSecret` or `ghnToken` strings. | **PASS — Local Unit/MockMvc** |
| Disposable `demo` profile baseline (QA-1 run `20261120-183205-038-24728`) | `GET http://127.0.0.1:8284/api/v1/system/providers?verifyRemote=false` | `vnpay.configured = false`, `ghn.configured = false`, `profile = "demo"`. | **PASS — Disposable QA** |
| VNPay Sandbox URL guard intact | `PaymentService.vnpayDiagnostics()` with `https://pay.vnpay.vn/vpcpay.html` | `configured = false`, `blockedReason` flags `VNPAY_PAYMENT_URL` — confirms Production VNPay remains locked in QA-2. | **PASS — Local Unit** |
| VNPay IPN public route vs ghost route | MockMvc `GET /api/v1/webhooks/vnpay/ipn` vs `GET /api/v1/payments/vnpay/ipn` | `/api/v1/webhooks/vnpay/ipn` → `200` (`RspCode: 97` on unsigned params); `/api/v1/payments/vnpay/ipn` → `401 Unauthorized`. | **PASS — Local Unit/MockMvc** |
| GHN Production create safety switch intact | `GhnShippingProvider.createShippingOrder()` with `env=production`, `allowProductionCreate=false` | `diagnostics(false).productionCreateBlocked = true`; `createShippingOrder()` throws `403 FORBIDDEN`. | **PASS — Local Unit** |
| `.env.example` template safety | `ProviderDiagnosticsConfigTest` + `qa2-env-template-safety.test.ts` | Confirms safe defaults, all 10 GHN pickup-origin keys blank, all secret keys blank, canonical IPN route documented. | **PASS — Local Unit** |

---

## 3. QA-2 Validation Test Counts

| Suite | Command | Result | Delta vs QA-1 Baseline |
| --- | --- | --- | --- |
| Backend Maven JUnit (offline) | `mvn -o -f backend/pom.xml test` | **`163 run, 0 failures, 0 errors, 0 skipped`** (`BUILD SUCCESS`) | `+5` QA-2 local config/diagnostics tests (was `158`) |
| Frontend Typecheck | `npm --prefix frontend run typecheck` | `0` errors (**PASS**) | Unchanged |
| Frontend Vitest | `npm --prefix frontend test` | **24/24 files**, **`222 passed \| 2 todo (224)`** (**PASS**) | `+2` QA-2 `.env.example` safety tests (was `220`) |
| Frontend ESLint | `npm --prefix frontend run lint` | `0` errors, `0` warnings (**PASS**) | Unchanged |
| Frontend Production Build | `npm --prefix frontend run build` | `1690` modules, `built in 7.71s` (**PASS**) | Unchanged |
| Preserved QA-1 Browser/DB Baseline | No frontend runtime UI or backend production code modified in QA-2 | Preserves `378/378` route×viewport PASS, `8/8` `STG-SEL-01..08` PASS, `verify-database.sql` `0` mismatches | Preserved |

---

## 4. Findings Summary (Required Fields)

- **Finding `DIAG-01` — Live Staging Providers Not Yet Provisioned:**
  - **Source file / exact code location:** Workspace environment (no `.env`; no HTTPS Staging host configured).
  - **Root cause:** External VNPay Sandbox and GHN Staging credentials/infrastructure are outside local QA workspace and require Staging Owner provisioning & explicit authorization.
  - **Severity:** **P0 (Staging/Production Acceptance Prerequisite)**.
  - **Proposed safe change:** Provision isolated HTTPS Staging with Staging secrets in Secret Manager and execute `GET /api/v1/system/providers?verifyRemote=false` (then `verifyRemote=true` for GHN Shop read-only verification) before running `STG-VNP-01..07` and `STG-GHN-01..07`.
  - **Required authorization:** Staging Owner + Finance/Operations Owner.
  - **Verification method:** Live Staging diagnostics JSON + acceptance evidence per [STAGING_ACCEPTANCE_TEST_MATRIX.md](../STAGING_ACCEPTANCE_TEST_MATRIX.md).
  - **Whether the change was actually implemented:** **NO (External Staging Provisioning Out of QA-2 Scope)**.
  - **Remaining blocker status:** **`P0-2: OPEN`**, **`P0-3: OPEN`**.
