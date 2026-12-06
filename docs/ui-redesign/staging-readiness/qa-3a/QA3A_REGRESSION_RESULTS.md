# TORII — Post-Phase F / QA-3A: Full Regression Results

- **Date:** 2026-11-21
- **Phase:** Post-Phase F / QA-3A (Backend Security Hardening & Safe Provider Configuration Corrections)
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **Regression Runner:** `powershell -ExecutionPolicy Bypass -File scripts/qa/run-regression.ps1 -Mode Full`
- **Evidence Directory:** `.local/continuous-qa/20261121-140038-432-18864`
- **Exit Code:** `0`
- **Overall Release Decision:** **CONDITIONAL GO** (unchanged; Production blockers `P0-1`, `P0-2`, `P0-3`, and `P0-5` remain OPEN; `P0-4` remains CLOSED from QA-1)

---

## 1. Environment Isolation & Pre-Conditions Verified

| Safety Control | Verified State | Evidence |
| :--- | :--- | :--- |
| Disposable PostgreSQL instance | Isolated temporary cluster on port `5656`, DB `torii_demo_db`, torn down after run | `postgres-init.log`, `postgres-start.log`, `postgres-stop.log` |
| Persistent local dev DB (`5432`) | Untouched | Not referenced by runner |
| Disposable QA Backend | `http://127.0.0.1:8284`, Spring profile `demo`, Flyway `V1–V26` | `backend.log`, `seller-real-mode-e2e.log` |
| Disposable QA Frontend | `http://127.0.0.1:5284`, `VITE_API_MOCK=false` (Real Mode) | `frontend.log`, `seller-real-mode-e2e.log` |
| External Provider Flags | `VNPAY_TMN_CODE=` (empty, `vnpayConfigured=false`), `GHN_ENABLED=false` (`ghnConfigured=false`), `GHN_ALLOW_PRODUCTION_CREATE=false` | `seller-real-mode-e2e.log` |
| External Network Transactions | Zero real VNPay or GHN API calls executed | Offline disposable harness |
| Post-Run Process Cleanup | Zero listeners remaining on ports `5656`, `8284`, `5284` | `Get-NetTCPConnection` verified `NO_STRAY_LISTENERS` |

---

## 2. Automated Gate Results (11/11 Gates Passed)

| # | Gate | Command / Script | Result Summary | Classification | Evidence File |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | Frontend TypeScript Check | `npm run typecheck` | `0` errors | `PASS — Local JUnit/MockMvc` (Local Static Gate) | `typecheck.log` |
| 2 | Frontend Unit & Guard Suite | `npm run test` (Vitest) | **24/24 files passed; `222 passed \| 2 todo (224)`** (includes `landing-integrity` 4/4, `washi-theme-scope` 4/4, `qa1-seller-regressions` 2/2, `qa2-env-template-safety` 2/2) | `PASS — Local JUnit/MockMvc` (Local Unit Gate) | `vitest.log` |
| 3 | Frontend Lint | `npm run lint` (ESLint) | `0` errors, `0` warnings | `PASS — Local JUnit/MockMvc` (Local Static Gate) | `eslint.log` |
| 4 | Frontend Production Build | `npm run build` (Vite) | `1690` modules transformed; built in `5.37s` | `PASS — Local JUnit/MockMvc` (Local Build Gate) | `build-frontend.log` |
| 5 | Backend Unit & Integration Tests | `mvn test` (JUnit 5 + MockMvc) | **`Tests run: 167, Failures: 0, Errors: 0, Skipped: 0`**, `BUILD SUCCESS` (up from `163` QA-2 baseline; includes `ProviderDiagnosticsConfigTest` 6/6, `ProdSecurityProfileHardeningTest` 3/3, `ProviderIntegrationTest` 11/11, `VnpayQueryDrTest` 4/4, `ProductCatalogIntegrationTest` 26/26) | `PASS — Local JUnit/MockMvc` | `junit.log` |
| 6 | Backend QA Packaging | `mvn package -DskipTests` | Hardened QA JAR built cleanly | `PASS — Local JUnit/MockMvc` (Local Build Gate) | `package-backend.log` |
| 7 | Disposable DB Init, Flyway & Seed | `initdb` + `pg_ctl` + `torii_demo_db` + Flyway `V1–V26` + demo seed | All 26 migrations applied; seed completed with `0` errors | `PASS — Disposable Real Backend` | `postgres-init.log`, `postgres-create.log`, `seed.log` |
| 8 | Multi-Actor Demo Browser E2E | `scripts/torii-demo-browser.mjs` | Guest pagination/filter/retry/policy, auction self-outbid rejection, Buy Now obligation creation, COD checkout real order, Buyer/Seller/5 Staff teams/Admin all PASS | `PASS — Disposable Real Backend` | `playwright.log` |
| 9 | Commerce Responsive & Buy Now Regression | `scripts/qa/commerce-regression.mjs` | Cart responsive at all 7 widths (`320`, `360`, `390`, `768`, `1024`, `1366`, `1920`) with `overflow: 0`; Buy Now preserves other seller's cart item | `PASS — Disposable Real Backend` | `commerce-regression.log` |
| 10 | Route & Viewport Visual Sweep | `scripts/torii-route-browser.mjs` | **`378/378` route × viewport measurements, `0` issues** | `PASS — Disposable Real Backend` | `route-measurements.log` |
| 11 | Seller Real-Mode Browser E2E + DB Invariant Audit | `scripts/qa/seller-real-mode-e2e.mjs` + `scripts/qa/verify-database.sql` | **8/8 Seller E2E groups (`STG-SEL-01..08`) PASS**, 12/12 failure/RBAC/policy-leak guards PASS; DB audit: `order_scope_mismatch = 0`, `wallet_mismatch = 0`, `locked_balance_mismatch = 0`, constraints intact (`69` CHECK, `68` FK, `24` UNIQUE) | `PASS — Disposable Real Backend` | `seller-real-mode-e2e.log`, `postgres-verify.log` |

---

## 3. Baseline Delta Comparison (QA-2 → QA-3A)

| Metric | Phase F Baseline | QA-1 Baseline | QA-2 Baseline | QA-3A Verified | Delta (QA-2 → QA-3A) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Backend JUnit Tests | 158 | 158 | 163 | **167** | **+4 tests** (`+1` in `ProviderDiagnosticsConfigTest`, `+3` in `ProdSecurityProfileHardeningTest`) |
| Frontend Vitest Passed | 218 | 220 | 222 | **222** (`2 todo`) | `0` (unchanged; zero frontend source changes in QA-3A) |
| Route × Viewport Measurements | 378 (`0` issues) | 378 (`0` issues) | 378 (`0` issues) | **378 (`0` issues)** | `0` regressions |
| Seller Real-Mode E2E (`STG-SEL-01..08`) | Not automated | 8/8 PASS | 8/8 PASS | **8/8 PASS** | `0` regressions |
| PostgreSQL Financial/Scope Mismatches | 0 | 0 | 0 | **0** | `0` regressions |

---

## 4. Explicit Unverified Scope (Not Claimed by Local Regression)

The following items are explicitly **NOT** proven by the local disposable regression run and must be executed only after Staging infrastructure provisioning and separate deployment approval:

| Verification Scope | Classification | Reason |
| :--- | :--- | :--- |
| Live HTTPS TLS termination, real browser `Secure` cookie transport over `https://`, and real cross-origin preflight from Staging frontend origin | `NOT TESTED — HTTPS Staging` | Local disposable harness runs on HTTP loopback (`127.0.0.1:5284` / `8284`). Profile behavior was verified via MockMvc (`@ActiveProfiles({"test", "prod"})`). |
| Live VNPay Sandbox checkout redirect, HMAC-SHA512 return verification, and public HTTPS IPN callback to `/api/v1/webhooks/vnpay/ipn` (`P0-2`) | `NOT TESTED — External Provider` | No public HTTPS Staging host or real VNPay Sandbox credentials used in QA-3A. |
| Live GHN Staging fee quote, master data lookup, and test shipment creation with all 10 verified pickup-origin env vars (`P0-3`) | `NOT TESTED — External Provider` | External provider calls prohibited in QA-3A. |
| Trusted reverse-proxy `X-Forwarded-For` / `RemoteIpValve` client IP propagation behind Staging ingress | `BLOCKED — Missing Authorization or Infrastructure` | Exact trusted ingress proxy CIDR has not yet been supplied by infrastructure. |
| VNPay Production payment URL unlock (`P0-1` / `VNP-ENV-02`) | `BLOCKED — Missing Authorization or Infrastructure` | Explicitly excluded from QA-3A; requires formal Production sign-off after `P0-2` passes. |
| Formal `ApprovedFeePolicy` sign-off (`P0-5`) | `BLOCKED — Missing Authorization or Infrastructure` | Business/Product governance approval out of QA-3A scope. |
