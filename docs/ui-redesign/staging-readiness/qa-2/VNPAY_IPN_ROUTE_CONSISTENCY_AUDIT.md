# TORII — QA-2: VNPAY IPN ROUTE CONSISTENCY AUDIT

- **Audit Date:** 2026-11-21
- **Blocker Related:** **`P0-2`** (VNPay Sandbox HTTPS IPN Acceptance) & **`P0-1`**
- **Verified Canonical Route:** **`GET /api/v1/webhooks/vnpay/ipn`**

---

## 1. Cross-Layer Route Audit Matrix

| Layer | Exact File & Line | Path(s) Currently Accepted / Configured | Status |
| --- | --- | --- | :---: |
| **Spring Controller** | `backend/src/main/java/com/nexus/modules/order/controller/PublicOrderWebhookController.java:10, 17` | `GET /api/v1/webhooks/vnpay/ipn` **ONLY** | **CANONICAL** |
| **Spring Security** | `backend/src/main/java/com/nexus/config/SecurityConfig.java:59` | `HttpMethod.GET, "/api/v1/webhooks/vnpay/ipn"` → `.permitAll()` **ONLY** | **CANONICAL** |
| **Config Validation** | `backend/src/main/java/com/nexus/modules/order/service/PaymentServiceImpl.java:69-72` | Accepts **BOTH** `/api/v1/payments/vnpay/ipn` **AND** `/api/v1/webhooks/vnpay/ipn` | **MISMATCH (`VNP-IPN-01`)** |
| **Backend Integration Test** | `backend/src/test/java/com/nexus/modules/order/ProviderIntegrationTest.java:84` | Hardcodes `TEST_IPN_URL = "https://sandbox-callback.example.test/api/v1/payments/vnpay/ipn"` | **MISMATCH (`VNP-IPN-02`)** |
| **`.env.example` Template** | `.env.example` (updated in QA-2) | Explicitly documents `https://<public-https-host>/api/v1/webhooks/vnpay/ipn` and warns against `/api/v1/payments/vnpay/ipn` | **FIXED IN QA-2** |
| **VNPay Merchant Portal** | External Portal (Not yet registered in QA-2) | Must be registered strictly to `https://<public-https-host>/api/v1/webhooks/vnpay/ipn` | **PENDING AUTHORIZED STAGING (`P0-2`)** |

### Executable Local Proof (Zero External Calls)
Verified via local Spring MockMvc test `ProviderDiagnosticsConfigTest.vnpayIpnRouteConsistencyCheck()`:
- `GET /api/v1/webhooks/vnpay/ipn?vnp_TxnRef=...&vnp_SecureHash=invalid` → **HTTP `200`** with `{"RspCode":"97","Message":"Invalid signature"}` (publicly reachable, reaches `PublicOrderWebhookController`).
- `GET /api/v1/payments/vnpay/ipn?vnp_TxnRef=...` → **HTTP `401 Unauthorized`** (blocked by `.anyRequest().authenticated()` in `SecurityConfig.java:68`, and no controller maps it!).

---

## 2. Detailed Findings

### Finding `VNP-IPN-01` — `PaymentServiceImpl.ipnUrlValid()` Accepts Unimplemented `/api/v1/payments/vnpay/ipn`
- **Source file / exact code location:** `backend/src/main/java/com/nexus/modules/order/service/PaymentServiceImpl.java:69-72`
  ```java
  private boolean ipnUrlValid() {
      return httpsUrl(vnpIpnUrl, "/api/v1/payments/vnpay/ipn")
              || httpsUrl(vnpIpnUrl, "/api/v1/webhooks/vnpay/ipn");
  }
  ```
- **Root cause:** Legacy path `/api/v1/payments/vnpay/ipn` remained in `ipnUrlValid()` after the actual webhook controller was consolidated onto `/api/v1/webhooks/vnpay/ipn`.
- **Severity:** **P1 (High — Silent Misconfiguration Trap for Staging & Production Operators)**. An operator setting `VNPAY_IPN_URL=https://<host>/api/v1/payments/vnpay/ipn` sees `vnpay.configured: true` in `/api/v1/system/providers`, yet every VNPay server-to-server IPN hits `401 Unauthorized` and orders stay stuck in `PAYMENT_PENDING`.
- **Proposed safe change (DO NOT APPLY IN QA-2 — bundle with authorized `P0-1` PR):**
  ```java
  // PROPOSED ONLY — NOT APPLIED IN QA-2
  private static final String CANONICAL_VNPAY_IPN_PATH = "/api/v1/webhooks/vnpay/ipn";

  private boolean ipnUrlValid() {
      return httpsUrl(vnpIpnUrl, CANONICAL_VNPAY_IPN_PATH);
  }
  ```
  And update `vnpayDiagnostics()` missing-field message (`PaymentServiceImpl.java:516`) to explicitly name `VNPAY_IPN_URL (HTTPS kết thúc bằng /api/v1/webhooks/vnpay/ipn)`.
- **Required authorization:** Tech Lead approval for backend `PaymentServiceImpl.java` hardening PR (can be combined with `P0-1` PR).
- **Verification method:** JUnit asserting `https://host/api/v1/webhooks/vnpay/ipn` → `ipnUrlConfigured=true` and `https://host/api/v1/payments/vnpay/ipn` → `ipnUrlConfigured=false`; MockMvc confirming `GET /api/v1/webhooks/vnpay/ipn` is public.
- **Whether the change was actually implemented:** **NO (Proposal Only)** — `.env.example` documentation & warning **WERE implemented** in QA-2, and local test `ProviderDiagnosticsConfigTest.vnpayIpnRouteConsistencyCheck()` was added to prove the exact mismatch.
- **Remaining blocker status:** **`P0-2: OPEN`**.

### Finding `VNP-IPN-02` — `ProviderIntegrationTest.java:84` Uses Unmapped Legacy IPN Path Constant
- **Source file / exact code location:** `backend/src/test/java/com/nexus/modules/order/ProviderIntegrationTest.java:84`
- **Root cause:** Test constant `TEST_IPN_URL` still references `/api/v1/payments/vnpay/ipn` because `ProviderIntegrationTest` calls `paymentService.processVNPayIpn(...)` directly in Java instead of through MockMvc on that path.
- **Severity:** **P2 (Medium — Misleading Test Fixture)**.
- **Proposed safe change:** Update `TEST_IPN_URL` to `"https://sandbox-callback.example.test/api/v1/webhooks/vnpay/ipn"` in the same authorized PR that removes `/api/v1/payments/vnpay/ipn` from `PaymentServiceImpl.ipnUrlValid()`.
- **Required authorization:** Bundled with `VNP-IPN-01` backend PR.
- **Verification method:** `mvn -o -f backend/pom.xml test` (`ProviderIntegrationTest` green).
- **Whether the change was actually implemented:** **NO (Proposal Only)**.
- **Remaining blocker status:** Tracked under **`P0-2: OPEN`**.

### Finding `VNP-IPN-03` — `.env.example` Lacked Canonical IPN Path Guidance
- **Source file / exact code location:** `.env.example` (previously line 10: bare `VNPAY_IPN_URL=`).
- **Root cause:** No inline comment specified `/api/v1/webhooks/vnpay/ipn` or warned against `/api/v1/payments/vnpay/ipn`.
- **Severity:** **P2 (Medium — Operator Misconfiguration Risk)**.
- **Proposed safe change:** Add explicit non-secret comments in `.env.example` documenting `https://<public-https-host>/api/v1/webhooks/vnpay/ipn`.
- **Required authorization:** Authorized in QA-2 (Section 7: non-secret `.env.example` corrections).
- **Verification method:** Local unit tests `ProviderDiagnosticsConfigTest.envExampleTemplateHasSafeDefaultsAndRequiredKeys()` and `qa2-env-template-safety.test.ts`.
- **Whether the change was actually implemented:** **YES (Implemented in `.env.example` in QA-2)**.
- **Remaining blocker status:** Documentation sub-item resolved; **`P0-2: OPEN`** until live Staging HTTPS IPN acceptance (`STG-VNP-01..07`) passes.

---

## 3. Return URL Route Cross-Check (Bonus Consistency Verification)

- **Frontend Routes (`frontend/src/routes/AppRouter.tsx`):** Both `/checkout/vnpay-return` (canonical) and `/buyer/payment/vnpay-return` (alias) mount `VNPayReturn.tsx` behind `<Guard roles={["BUYER"]} />` with guest-return state preservation.
- **Recommended Staging/Production `VNPAY_RETURN_URL`:** `https://<public-https-host>/checkout/vnpay-return`.
- **Backend Verification Endpoint:** `POST /api/v1/buyer/orders/vnpay-return/verify` (authenticated `BUYER` / `ADMIN`, never commits `PAID` without server-side IPN or Finance `QueryDR`).
