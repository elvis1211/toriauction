# TORII — QA-2: VNPAY ENVIRONMENT SEPARATION PROPOSAL (`P0-1`)

- **Audit Date:** 2026-11-21
- **Blocker Covered:** **`P0-1`** — VNPay Production URL Hardcoded Sandbox Restriction
- **Implementation Status in QA-2:** **PROPOSAL ONLY — NOT IMPLEMENTED** (Sandbox guard intentionally preserved; Production VNPay remains locked until explicit Production authorization).
- **Source Files Inspected (READ-ONLY):**
  - `backend/src/main/java/com/nexus/modules/order/service/PaymentServiceImpl.java` (`lines 49–105, 504–529`)
  - `backend/src/main/java/com/nexus/modules/order/service/VnpayQueryDr.java` (`lines 1–160`)
  - `backend/src/main/java/com/nexus/modules/order/controller/StaffFinanceOrderController.java` (`lines 32–33, 117–166`)
  - `backend/src/main/java/com/nexus/config/DemoDatabaseGuard.java` (`lines 10–44`)
  - `backend/src/test/java/com/nexus/modules/order/ProviderIntegrationTest.java` & `VnpayQueryDrTest.java`
  - `.env.example`

---

## 1. Findings Register

### Finding `VNP-ENV-01` — Hardcoded Sandbox Payment URL Rejects Production Configuration (`P0-1`)
- **Source file / exact code location:** `backend/src/main/java/com/nexus/modules/order/service/PaymentServiceImpl.java:62-67` & `509`
  ```java
  private boolean configured() {
      return vnpTmnCode.matches("[A-Za-z0-9]{8}") && !vnpHashSecret.isBlank()
              && "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html".equals(vnpPaymentUrl)
              && returnUrlValid(vnpReturnUrl)
              && ipnUrlValid();
  }
  ```
- **Root cause:** `configured()` and `vnpayDiagnostics()` hardcode exact equality to the VNPay Sandbox payment URL without an explicit environment selector (`sandbox` vs `production`).
- **Severity:** **P0 (Production Blocker)** — Safe for Staging; blocks Production checkout (`HTTP 503 SERVICE_UNAVAILABLE`).
- **Proposed safe change:** Introduce explicit `VNPAY_ENV` (`sandbox` default) + `VNPAY_ALLOW_PRODUCTION_PAY` (`false` default) + allowlist validation (detailed in Section 2).
- **Required authorization:** Written Production Release Authorization from Tech Lead + Finance Owner + Security Reviewer before modifying `PaymentServiceImpl.java`.
- **Verification method:** New JUnit unit tests covering all valid/invalid environment combinations + Staging Sandbox acceptance (`STG-VNP-01..07`) + Production dry-run diagnostics (`verifyRemote=false`).
- **Whether the change was actually implemented:** **NO (Proposal Only)** — Confirmed Sandbox guard still rejects `https://pay.vnpay.vn/vpcpay.html` via local JUnit `ProviderDiagnosticsConfigTest.vnpaySandboxGuardRejectsProductionPaymentUrl()`.
- **Remaining blocker status:** **`P0-1: OPEN`**.

### Finding `VNP-ENV-02` — `VNPAY_API_URL` Not Validated Against Environment Allowlist
- **Source file / exact code location:** `PaymentServiceImpl.java:55-56, 62-67, 505-529` & `VnpayQueryDr.java:43`
- **Root cause:** `configured()` and `vnpayDiagnostics()` never validate `vnpApiUrl` (`VNPAY_API_URL`)! A misconfigured environment could point `VNPAY_PAYMENT_URL` to Sandbox while pointing `VNPAY_API_URL` to Production (or vice versa, or even an arbitrary non-HTTPS URL outside `test` profile).
- **Severity:** **P1 (High — Cross-Environment Mismatch / SSRF Surface)**.
- **Proposed safe change:** Enforce strict paired allowlist matching between `VNPAY_ENV`, `VNPAY_PAYMENT_URL`, and `VNPAY_API_URL` (allowing loopback `http://127.0.0.1` ONLY when Spring profile `test` is active for `ProviderIntegrationTest` / `VnpayQueryDrTest`).
- **Required authorization:** Same authorized `P0-1` Production hardening PR.
- **Verification method:** JUnit tests asserting Sandbox `paymentUrl` + Production `apiUrl` fails `configured() == false`, and non-allowlisted hosts fail `configured() == false`.
- **Whether the change was actually implemented:** **NO (Proposal Only)**.
- **Remaining blocker status:** Tracked under **`P0-1: OPEN`**.

### Finding `VNP-ENV-03` — `DemoDatabaseGuard` Guards `GHN_ENV=production` But Does Not Yet Guard `VNPAY_ENV=production`
- **Source file / exact code location:** `backend/src/main/java/com/nexus/config/DemoDatabaseGuard.java:28-35`
- **Root cause:** `DemoDatabaseGuard` blocks startup if `qa_catalog` runs with `GHN_ENV=production`, but has no equivalent startup kill-switch for `VNPAY_ENV=production` or `VNPAY_ALLOW_PRODUCTION_PAY=true` on `dev`/`demo`/`test` profiles or `torii_demo_db`.
- **Severity:** **P1 (High — Defense-in-Depth Against Accidental Production Payment from QA)**.
- **Proposed safe change:** Add startup assertion in `DemoDatabaseGuard` (and inside `PaymentServiceImpl`) rejecting `VNPAY_ENV=production` or `VNPAY_ALLOW_PRODUCTION_PAY=true` whenever Spring profile matches `dev`, `demo`, or `test`, or database is `torii_demo_db`.
- **Required authorization:** Same authorized `P0-1` Production hardening PR.
- **Verification method:** Spring Boot JUnit context test verifying `IllegalStateException` / `configured() == false` when `VNPAY_ENV=production` is set under `demo`/`dev`/`test` profiles.
- **Whether the change was actually implemented:** **NO (Proposal Only)**.
- **Remaining blocker status:** Tracked under **`P0-1: OPEN`**.

---

## 2. Proposed Safe Environment Separation Architecture (NOT APPLIED)

### A. Explicit Environment & Safety Switch Variables

| Variable | Default | Local Dev / Disposable QA | HTTPS Staging | Production (Cutover Only) |
| --- | :---: | --- | --- | --- |
| `VNPAY_ENV` | `sandbox` | `sandbox` | `sandbox` | `production` |
| `VNPAY_ALLOW_PRODUCTION_PAY` | `false` | `false` (hard-locked) | `false` (hard-locked) | `true` *(explicit cutover switch, mirroring `GHN_ALLOW_PRODUCTION_CREATE`)* |
| `VNPAY_PAYMENT_URL` | `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html` | Sandbox URL | Sandbox URL | `https://pay.vnpay.vn/vpcpay.html` |
| `VNPAY_API_URL` | `https://sandbox.vnpayment.vn/merchant_webapi/api/transaction` | Sandbox WebAPI URL | Sandbox WebAPI URL | `https://merchant.vnpay.vn/merchant_webapi/api/transaction` |
| `VNPAY_TMN_CODE` | `""` (empty) | Empty (`configured=false`) | Sandbox 8-char TMN | Production 8-char TMN *(separate Secret Manager vault)* |
| `VNPAY_HASH_SECRET` | `""` (empty) | Empty (`configured=false`) | Sandbox secret | Production secret *(separate Secret Manager vault)* |
| `VNPAY_RETURN_URL` | `""` (empty) | Empty (or loopback dev only) | `https://<staging>/checkout/vnpay-return` | `https://<prod>/checkout/vnpay-return` *(HTTPS-only!)* |
| `VNPAY_IPN_URL` | `""` (empty) | Empty | `https://<staging>/api/v1/webhooks/vnpay/ipn` | `https://<prod>/api/v1/webhooks/vnpay/ipn` *(HTTPS-only!)* |
| `VNPAY_MERCHANT_API_IP` | `""` (empty) | Empty | Staging static egress IPv4 | Production static egress IPv4 whitelisted with VNPay |

### B. Strict Default-Deny Allowlist Design (Proposed Code Patch — DO NOT APPLY IN QA-2)

```java
// PROPOSED ONLY — NOT APPLIED IN QA-2
private static final String VNPAY_SANDBOX_PAYMENT_URL = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
private static final String VNPAY_SANDBOX_API_URL     = "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction";
private static final String VNPAY_PROD_PAYMENT_URL    = "https://pay.vnpay.vn/vpcpay.html";
private static final String VNPAY_PROD_API_URL        = "https://merchant.vnpay.vn/merchant_webapi/api/transaction";

@Value("${VNPAY_ENV:sandbox}")
private String vnpEnv;

@Value("${VNPAY_ALLOW_PRODUCTION_PAY:false}")
private boolean allowProductionPay;

private boolean isProductionMode() {
    return "production".equalsIgnoreCase(vnpEnv != null ? vnpEnv.strip() : "");
}

private boolean isSandboxMode() {
    return "sandbox".equalsIgnoreCase(vnpEnv != null ? vnpEnv.strip() : "");
}

private boolean productionProfileSafe() {
    // Defense-in-depth: NEVER allow Production VNPay on dev, demo, or test profiles
    return runtime != null
            && !runtime.matchesProfiles("dev", "demo", "test")
            && runtime.matchesProfiles("prod", "production")
            && allowProductionPay;
}

private boolean paymentUrlAllowed() {
    if (isSandboxMode()) {
        return VNPAY_SANDBOX_PAYMENT_URL.equals(vnpPaymentUrl);
    }
    if (isProductionMode()) {
        return productionProfileSafe() && VNPAY_PROD_PAYMENT_URL.equals(vnpPaymentUrl);
    }
    return false; // Default-deny unknown VNPAY_ENV values
}

private boolean apiUrlAllowed() {
    if (runtime != null && runtime.matchesProfiles("test") && isLocalLoopbackApiUrl(vnpApiUrl)) {
        return true; // Preserves local HttpServer tests in ProviderIntegrationTest
    }
    if (isSandboxMode()) {
        return VNPAY_SANDBOX_API_URL.equals(vnpApiUrl);
    }
    if (isProductionMode()) {
        return productionProfileSafe() && VNPAY_PROD_API_URL.equals(vnpApiUrl);
    }
    return false;
}

private boolean returnUrlAllowed() {
    // In Production mode, NEVER allow http://localhost or http://127.0.0.1!
    if (isProductionMode()) {
        return httpsUrl(vnpReturnUrl, null);
    }
    return returnUrlValid(vnpReturnUrl);
}
```

### C. Diagnostics Exposure (`vnpayDiagnostics()`) Enhancement Proposal
Expose non-secret booleans in `GET /api/v1/system/providers`:
- `env`: `"sandbox"` | `"production"` | `"invalid"`
- `allowProductionPay`: boolean
- `productionPayBlocked`: boolean (`isProductionMode() && !productionProfileSafe()`)
- `paymentUrlAllowed`: boolean
- `apiUrlAllowed`: boolean
- `returnUrlIsHttps`: boolean
- `ipnUrlConfigured`: boolean
- **NEVER** return `vnpTmnCode` (or mask to length/configured boolean), `vnpHashSecret`, or signed URLs.

---

## 3. Required Unit & Integration Tests (For Future Authorized `P0-1` PR)

1. **Default-deny:** Unknown `VNPAY_ENV=staging-typo` → `configured() == false`, `initiateVNPayPayment` → `503`.
2. **Sandbox valid:** `VNPAY_ENV=sandbox` + Sandbox payment URL + Sandbox API URL + HTTPS IPN (`/api/v1/webhooks/vnpay/ipn`) → `configured() == true`.
3. **Sandbox rejecting Production URL:** `VNPAY_ENV=sandbox` + `https://pay.vnpay.vn/vpcpay.html` → `configured() == false`.
4. **Cross-environment pair mismatch:** `VNPAY_ENV=production` + Production payment URL + Sandbox API URL (or vice versa) → `configured() == false`.
5. **Kill-switch protection:** `VNPAY_ENV=production` + `VNPAY_ALLOW_PRODUCTION_PAY=false` → `configured() == false` & `productionPayBlocked == true`.
6. **QA/Demo profile protection:** `VNPAY_ENV=production` + `VNPAY_ALLOW_PRODUCTION_PAY=true` while `activeProfile ∈ {dev, demo, test}` → `configured() == false` (and `DemoDatabaseGuard` throws on startup).
7. **Production HTTPS-only return URL:** `VNPAY_ENV=production` + `http://localhost:5284/...` → `configured() == false` (HTTPS required).
8. **Production valid (mocked `prod` profile):** `VNPAY_ENV=production` + `VNPAY_ALLOW_PRODUCTION_PAY=true` + `prod` profile + Production URLs + HTTPS Return + HTTPS IPN → `configured() == true`.
