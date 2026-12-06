# TORII — QA-3A: PROVIDER CONFIGURATION GUARD TEST MATRIX

- **Verification Date:** 2026-11-21
- **External Provider Calls Made:** **`0`** (100% local offline JUnit / MockMvc + isolated disposable QA cluster).

---

## 1. VNPay Configuration & IPN Guard Matrix (`VNP-IPN-01`, `VNP-IPN-02`, `P0-1`)

| Case ID | Scenario | Test Method | Expected | Actual Result | Classification |
| --- | --- | --- | --- | --- | :---: |
| `CFG-VNP-01` | Canonical HTTPS IPN URL (`https://staging.example.test/api/v1/webhooks/vnpay/ipn`) + Sandbox payment URL | `ProviderDiagnosticsConfigTest.vnpayIpnCanonicalAndSandboxGuardsEnforced` | `configured=true`, `ipnUrlConfigured=true`, `blockedReason=null` | Matched | **PASS — Local JUnit/MockMvc** |
| `CFG-VNP-02` | Legacy unmapped IPN URL (`https://staging.example.test/api/v1/payments/vnpay/ipn`) | `ProviderDiagnosticsConfigTest.vnpayIpnCanonicalAndSandboxGuardsEnforced` | `configured=false`, `ipnUrlConfigured=false`, `blockedReason` references `/api/v1/webhooks/vnpay/ipn` | Matched | **PASS — Local JUnit/MockMvc** |
| `CFG-VNP-03` | Public reachability of `GET /api/v1/webhooks/vnpay/ipn` without auth + invalid HMAC | `ProviderDiagnosticsConfigTest.vnpayIpnCanonicalAndSandboxGuardsEnforced` | HTTP `200`, `RspCode="97"`, zero DB payment mutation | Matched | **PASS — Local JUnit/MockMvc** |
| `CFG-VNP-04` | Legacy route `GET /api/v1/payments/vnpay/ipn` without auth | `ProviderDiagnosticsConfigTest.vnpayIpnCanonicalAndSandboxGuardsEnforced` | HTTP `401 Unauthorized` | Matched (`401`) | **PASS — Local JUnit/MockMvc** |
| `CFG-VNP-05` | Production VNPay URL (`https://pay.vnpay.vn/vpcpay.html`) under Sandbox-only guard (`P0-1`) | `ProviderDiagnosticsConfigTest.vnpayIpnCanonicalAndSandboxGuardsEnforced` | `configured=false`, `blockedReason` flags `VNPAY_PAYMENT_URL` | Matched | **PASS — Local JUnit/MockMvc** |
| `CFG-VNP-06` | Full VNPay return, IPN commit, replay idempotency, tamper reject, QueryDR, & two-phase refund | `ProviderIntegrationTest` (`11` tests) + `VnpayQueryDrTest` | All `11` + `4` pass with canonical `TEST_IPN_URL` | `15/15` PASS | **PASS — Local JUnit/MockMvc** |
| `CFG-VNP-07` | Live VNPay Sandbox redirect, public HTTPS IPN, QueryDR, & refund | `STG-VNP-01..07` | Pending Staging Sandbox execution | Not executed in QA-3A | **NOT TESTED — External Provider** |

---

## 2. GHN Environment / URL Pair Guard Matrix (`GHN-ENV-02`, `P0-3`)

| Case ID | `GHN_ENV` | `GHN_API_BASE_URL` | `allowProductionCreate` | Active Profile | Expected | Actual Result | Classification |
| --- | --- | --- | :---: | --- | --- | --- | :---: |
| `CFG-GHN-01` | `staging` | `https://dev-online-gateway.ghn.vn` | `false` | `staging` | `isConfigured() == true` | `true` | **PASS — Local JUnit/MockMvc** |
| `CFG-GHN-02` | `staging` | `https://online-gateway.ghn.vn` (mismatch!) | `false` | `staging` | `isConfigured() == false`, `baseUrlAllowed=false`, `productionCreateBlocked=true`, create → `503` | Matched (`503`) | **PASS — Local JUnit/MockMvc** |
| `CFG-GHN-03` | `production` | `https://dev-online-gateway.ghn.vn` (mismatch!) | `true` | `prod` | `isConfigured() == false`, `baseUrlAllowed=false`, create → `503` | Matched (`503`) | **PASS — Local JUnit/MockMvc** |
| `CFG-GHN-04` | `production` | `https://online-gateway.ghn.vn` | `false` | `prod` | `isConfigured() == true`, `productionCreateBlocked=true`, create → `403 FORBIDDEN` | Matched (`403`) | **PASS — Local JUnit/MockMvc** |
| `CFG-GHN-05` | `uat` (unknown) | `https://dev-online-gateway.ghn.vn` | `false` | `staging` | `envValid=false`, `isConfigured() == false`, create → `503` | Matched (`503`) | **PASS — Local JUnit/MockMvc** |
| `CFG-GHN-06` | `staging` | `https://evil.example.test` | `false` | `staging` | `baseUrlAllowed=false`, `isConfigured() == false` | Matched (`false`) | **PASS — Local JUnit/MockMvc** |
| `CFG-GHN-07` | `staging` | `http://127.0.0.1:9999` (loopback) | `false` | `staging` | `isConfigured() == false` (blocked outside `test`!) | Matched (`false`) | **PASS — Local JUnit/MockMvc** |
| `CFG-GHN-08` | `staging` | `http://127.0.0.1:9999` (loopback) | `false` | `test` | `isConfigured() == true` (allowed strictly in `test`) | Matched (`true`) | **PASS — Local JUnit/MockMvc** |
| `CFG-GHN-09` | Fee quote, pickup origin `503`, label creation & idempotency regressions | Local HTTP stub (`ProviderIntegrationTest`) | `false` / `true` | `test` | All pass | `PASS` | **PASS — Local JUnit/MockMvc** |
| `CFG-GHN-10` | Live GHN Staging quote, label creation & sync | `STG-GHN-01..07` | `false` | `staging` | Pending Staging GHN execution | Not executed in QA-3A | **NOT TESTED — External Provider** |

---

## 3. Provider Diagnostics Role Access Matrix (`SEC-PROVIDERS-01`)

| Case ID | Caller | Request | Expected | Actual Result | Classification |
| --- | --- | --- | :---: | :---: | :---: |
| `CFG-DIAG-01` | Unauthenticated | `GET /api/v1/system/providers?verifyRemote=false` | `401` | `401` | **PASS — Local JUnit/MockMvc** |
| `CFG-DIAG-02` | `BUYER` | `GET /api/v1/system/providers?verifyRemote=false` | `200` (zero secret leak) | `200` | **PASS — Local JUnit/MockMvc** |
| `CFG-DIAG-03` | `BUYER` | `GET /api/v1/system/providers?verifyRemote=true` | `403 FORBIDDEN` | `403` | **PASS — Local JUnit/MockMvc** |
| `CFG-DIAG-04` | `SELLER` | `GET /api/v1/system/providers?verifyRemote=true` | `403 FORBIDDEN` | `403` | **PASS — Local JUnit/MockMvc** |
| `CFG-DIAG-05` | `STAFF` | `GET /api/v1/system/providers?verifyRemote=true` | `200` (GHN disabled → 0 external calls) | `200` | **PASS — Local JUnit/MockMvc** |
| `CFG-DIAG-06` | `ADMIN` | `GET /api/v1/system/providers?verifyRemote=true` | `200` (GHN disabled → 0 external calls) | `200` | **PASS — Local JUnit/MockMvc** |
| `CFG-DIAG-07` | Disposable QA `seller02` | `GET /api/v1/system/providers?verifyRemote=false` | `200`, `vnpay=false`, `ghn=false` | `200` | **PASS — Disposable Real Backend** |
