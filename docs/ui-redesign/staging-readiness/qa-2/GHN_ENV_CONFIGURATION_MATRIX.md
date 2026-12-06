# TORII — QA-2: GHN ENVIRONMENT CONFIGURATION MATRIX (`P0-3`)

- **Audit Date:** 2026-11-21
- **Blocker Covered:** **`P0-3`** — GHN Staging Acceptance & Pickup-Origin Environment Documentation
- **Live GHN Status:** **`NOT TESTED`** (zero external GHN calls made in QA-2; `GHN_ENABLED=false`, `GHN_ENV=staging`, `GHN_ALLOW_PRODUCTION_CREATE=false` preserved).
- **Source Files Inspected (READ-ONLY):**
  - `backend/src/main/java/com/nexus/modules/order/shipping/GhnShippingProvider.java` (`lines 1–396`)
  - `backend/src/main/java/com/nexus/modules/order/service/ShippingServiceImpl.java` (`lines 49–221, 224–425, 643–683`)
  - `backend/src/main/java/com/nexus/modules/order/service/CheckoutShipping.java` (`lines 22–116`)
  - `.env.example` (updated with non-secret placeholder keys in QA-2)

---

## 1. Five Distinct GHN Readiness States (Do Not Conflate!)

Inspection of `GhnShippingProvider.java`, `ShippingServiceImpl.java`, and `CheckoutShipping.java` proves that GHN readiness is **NOT** a single boolean — there are **5 distinct progressive gates**:

| Readiness Gate | Backend Method / Signal | Exact Requirements | Failure Behavior When Unmet |
| --- | --- | --- | --- |
| **1. Credentials Configured** | `GhnShippingProvider.isConfigured()` (`data.ghn.configured`) | `GHN_ENABLED=true`, non-blank `GHN_TOKEN`, numeric `GHN_SHOP_ID` (`[0-9]+`), valid `https://` (or loopback dev) `GHN_API_BASE_URL` | `estimateShippingFee()` returns `200` with `configured: false, totalFee: null`; `createShippingLabel()` & `syncShipmentStatus()` return `503 BLOCKED_BY_GHN_CREDENTIALS`. |
| **2. Pickup Origin Configured** | `ShippingServiceImpl.pickupOriginDiagnostics()` (`data.pickupOrigins.sellerPickup` & `warehousePickup`) | **Fee Quote (`feeCoordinatesConfigured`):** `*_DISTRICT_ID > 0` & non-blank `*_WARD_CODE`. **Label Create (`fullLabelAddressConfigured`):** adds non-blank `*_NAME`, `*_PHONE`, `*_ADDRESS`. | `requireOriginConfigured()` throws **`503 SERVICE_UNAVAILABLE` (`BLOCKED_BY_PROVIDER`)** BEFORE calling GHN — **even when Gate 1 (`configured=true`) passes!** |
| **3. Remote Shop Verified** | `GET /api/v1/system/providers?verifyRemote=true` → `GhnShippingProvider.verifyShop()` (`/shiip/public-api/v2/shop/all`) | Valid live GHN token & matching `shopId` on active `GHN_API_BASE_URL`. Warns if GHN remote shop lacks default `district_id`/`ward_code` (does not fail if Torii explicit `from_*` origin vars are set). | `shopVerification.verified: false` with HTTP/GHN rejection details. *(NOT CALLED in QA-2).* |
| **4. Shipping Fee Quote Available** | `POST /api/v1/buyer/orders/shipping-fee` (`CheckoutShipping.quote()` → `ShippingServiceImpl.estimateShippingFee()`) | Gate 1 + Gate 2 (`feeCoordinatesConfigured`) + Buyer saved `BuyerAddress` having non-null `ghnProvinceId`, `ghnDistrictId`, `ghnWardCode` + valid single-seller `FIXED`/`APPROVED` items (`1g–50,000g`). | `400` if Buyer address lacks GHN codes or tries to inject `fromDistrictId`; `503` if Gate 2 missing; `409` if GHN API unreachable or rejects. |
| **5. Shipment Creation Authorized** | `POST /api/v1/seller/orders/{id}/shipment` or `POST /api/v1/staff/operations/orders/{id}/shipment` | Gate 1 + Gate 2 (`fullLabelAddressConfigured`) + Role match (`SELLER` for `FIXED`/`ONLINE_AUCTION`; `OPERATIONS` for `PREMIUM_AUCTION`) + `order.status == CONFIRMED` (+ `PAID` if `VNPAY`) + **if `GHN_ENV=production`, `GHN_ALLOW_PRODUCTION_CREATE=true`**. | `403 FORBIDDEN` (`Chặn an toàn Production`) if `GHN_ENV=production` & `GHN_ALLOW_PRODUCTION_CREATE=false`; `403` on wrong role; `503` if Gate 1/2 missing. |

---

## 2. Complete GHN Environment Variable Matrix (`.env.example` Verified)

### A. Core Provider Variables

| Env Var | `.env.example` Default | Local Dev / Disposable QA | HTTPS Staging | Production | Required By |
| --- | :---: | --- | --- | --- | --- |
| `GHN_ENABLED` | `false` | `false` | `true` | `true` | `GhnShippingProvider`, `CheckoutShipping` |
| `GHN_ENV` | `staging` | `staging` | `staging` | `production` | `GhnShippingProvider`, `DemoDatabaseGuard` |
| `GHN_TOKEN` | *(blank)* | *(blank)* | Staging GHN Token *(Secret Manager)* | Prod GHN Token *(Secret Manager)* | `GhnShippingProvider` |
| `GHN_SHOP_ID` | *(blank)* | *(blank)* | Staging numeric Shop ID | Prod numeric Shop ID | `GhnShippingProvider` |
| `GHN_API_BASE_URL` | `https://dev-online-gateway.ghn.vn` | `https://dev-online-gateway.ghn.vn` | `https://dev-online-gateway.ghn.vn` | `https://online-gateway.ghn.vn` | `GhnShippingProvider` |
| `GHN_ALLOW_PRODUCTION_CREATE` | `false` | `false` | `false` | `false` during smoke → `true` ONLY at formal cutover | `GhnShippingProvider.createShippingOrder` |
| `TORII_GHN_UNIT_WEIGHT_GRAMS` | *(optional, code default `1000`)* | `1000` | `1000` (or tuned) | Business-approved default | `CheckoutShipping.java:31` |

### B. Pickup Origin 1 — `SELLER_PICKUP` (`FIXED` & `ONLINE_AUCTION`)

| Env Var | `.env.example` Value | Required for Fee Quote? | Required for Label Create? | Fallback Behavior (`ShippingServiceImpl.java:146-161`) |
| --- | :---: | :---: | :---: | --- |
| `GHN_SHOP_NAME` | *(blank)* | No | **YES** | Falls back to Seller `User.shopName / fullName / name` |
| `GHN_SHOP_PHONE` | *(blank)* | No | **YES** | Falls back to Seller `User.phone` |
| `GHN_SHOP_ADDRESS` | *(blank)* | No | **YES** | Falls back to Seller `User.contactAddress` |
| `GHN_SHOP_DISTRICT_ID` | *(blank)* | **YES (`> 0`)** | **YES (`> 0`)** | **NO DB FALLBACK** — env var only! |
| `GHN_SHOP_WARD_CODE` | *(blank)* | **YES** | **YES** | **NO DB FALLBACK** — env var only! |

### C. Pickup Origin 2 — `WAREHOUSE_PICKUP` (`PREMIUM_AUCTION` — Torii Vault)

| Env Var | `.env.example` Value | Required for Fee Quote? | Required for Label Create? | Fallback Behavior (`ShippingServiceImpl.java:135-144`) |
| --- | :---: | :---: | :---: | --- |
| `TORII_WAREHOUSE_NAME` | *(blank)* | No | **YES** | None |
| `TORII_WAREHOUSE_PHONE` | *(blank)* | No | **YES** | None |
| `TORII_WAREHOUSE_ADDRESS` | *(blank)* | No | **YES** | None |
| `TORII_WAREHOUSE_DISTRICT_ID` | *(blank)* | **YES (`> 0`)** | **YES (`> 0`)** | None |
| `TORII_WAREHOUSE_WARD_CODE` | *(blank)* | **YES** | **YES** | None |

---

## 3. Findings Register

### Finding `GHN-ENV-01` — 10 Required Pickup-Origin Env Vars Omitted From `.env.example`
- **Source file / exact code location:** `.env.example` (previously lines 17–22) vs `ShippingServiceImpl.java:52-72, 208-221`
- **Root cause:** `ShippingServiceImpl` introduced `GHN_SHOP_*` and `TORII_WAREHOUSE_*` origin requirements without adding placeholder keys to `.env.example`.
- **Severity:** **P1 (High — Guaranteed `503 BLOCKED_BY_PROVIDER` on Staging Quote & Label Creation)**.
- **Proposed safe change:** Add all 10 blank non-secret placeholder keys with comments to `.env.example` while preserving `GHN_ENABLED=false`, `GHN_ENV=staging`, `GHN_ALLOW_PRODUCTION_CREATE=false`.
- **Required authorization:** Authorized in QA-2 (Section 4 & Section 7).
- **Verification method:** `ProviderDiagnosticsConfigTest.envExampleTemplateHasSafeDefaultsAndRequiredKeys()` + `qa2-env-template-safety.test.ts`.
- **Whether the change was actually implemented:** **YES (Implemented in `.env.example` in QA-2)**.
- **Remaining blocker status:** Template gap resolved; **`P0-3: OPEN`** until live Staging GHN execution (`STG-GHN-01..07`) passes with real Staging credentials and pickup coordinates.

### Finding `GHN-ENV-02` — `GhnShippingProvider` Allows Mismatched `GHN_ENV` vs `GHN_API_BASE_URL`
- **Source file / exact code location:** `backend/src/main/java/com/nexus/modules/order/shipping/GhnShippingProvider.java:100-145`
- **Root cause:** `isConfigured()` checks that `GHN_API_BASE_URL` is a valid `https://` URL, but does not enforce that `GHN_ENV=staging` only pairs with `https://dev-online-gateway.ghn.vn` and `GHN_ENV=production` only pairs with `https://online-gateway.ghn.vn`. Setting `GHN_ENV=staging` with `GHN_API_BASE_URL=https://online-gateway.ghn.vn` would bypass `GHN_ALLOW_PRODUCTION_CREATE=false`!
- **Severity:** **P1 (High — Potential Bypass of Production Create Safety Guard on Operator Typo)**.
- **Proposed safe change (DO NOT APPLY IN QA-2 — bundle with authorized Production hardening PR):** Enforce strict `env` ↔ `baseUrl` pairing in `GhnShippingProvider.isConfigured()` (allowing `http://127.0.0.1` loopback ONLY when Spring profile `test` is active) and also treat `PRODUCTION_BASE_URL.equalsIgnoreCase(resolvedBaseUrl)` as production regardless of `GHN_ENV` string!
- **Required authorization:** Tech Lead approval for future backend hardening PR.
- **Verification method:** JUnit asserting `GHN_ENV=staging` + `https://online-gateway.ghn.vn` → `isConfigured() == false` and `createShippingOrder` rejected.
- **Whether the change was actually implemented:** **NO (Proposal Only)**.
- **Remaining blocker status:** Tracked under **`P0-3: OPEN`**.
