# TORII — GHN STAGING PREFLIGHT REPORT

- **Audit Date:** 2026-11-20
- **Scope:** Strictly **READ-ONLY** inspection of GHN provider implementation, shipping service, checkout quote verification, pickup origin configuration, and error/retry behavior for controlled **GHN Staging** acceptance testing.
- **Current Live GHN Status:** **`NOT TESTED`** (intentionally disabled via `GHN_ENABLED=false` in Phase F QA baseline; no external GHN quote or shipment label executed).
- **Source Files Inspected (READ-ONLY):**
  - `backend/src/main/java/com/nexus/modules/order/shipping/GhnShippingProvider.java`
  - `backend/src/main/java/com/nexus/modules/order/shipping/ShippingProvider.java`
  - `backend/src/main/java/com/nexus/modules/order/service/ShippingServiceImpl.java`
  - `backend/src/main/java/com/nexus/modules/order/service/CheckoutShipping.java`
  - `backend/src/main/java/com/nexus/modules/order/controller/BuyerOrderController.java`
  - `backend/src/main/java/com/nexus/modules/order/controller/SellerOrderController.java`
  - `backend/src/main/java/com/nexus/modules/order/controller/StaffOperationsShippingController.java`
  - `backend/src/main/java/com/nexus/modules/system/controller/HealthController.java`
  - `.env.example`

---

## 1. Environment & Pickup Origin Configuration Audit (Zero Values Exposed)

### A. Core GHN Provider Variables (`.env.example` vs `GhnShippingProvider.java`)

| Variable | `.env.example` Status | Staging Target | Validation Rule (`GhnShippingProvider.java`) |
| --- | :---: | --- | --- |
| `GHN_ENABLED` | `SET` (`false`) | `true` | Must be `true` for `isConfigured()` |
| `GHN_ENV` | `SET` (`staging`) | `staging` | `"staging"` or `"production"` |
| `GHN_TOKEN` | `EMPTY` | **Required (Staging Token)** | Non-blank GHN API token (`Token` header) |
| `GHN_SHOP_ID` | `EMPTY` | **Required (Numeric Shop ID)** | Regex `[0-9]+` (`ShopId` header) |
| `GHN_API_BASE_URL` | `SET` (`https://dev-online-gateway.ghn.vn`) | `https://dev-online-gateway.ghn.vn` | Valid `https://` (or local `http://localhost|127.0.0.1`); Staging=`dev-online-gateway.ghn.vn`, Prod=`online-gateway.ghn.vn` |
| `GHN_ALLOW_PRODUCTION_CREATE` | `SET` (`false`) | `false` | **Built-in Production Safety Switch:** blocks `createShippingOrder` with `403 FORBIDDEN` whenever `GHN_ENV=production` and this flag is `false` |
| `TORII_GHN_UNIT_WEIGHT_GRAMS` | **Not in `.env.example`** | Optional (default `1000`) | Default per-unit weight in `CheckoutShipping.java:31` |

### B. CRITICAL PREFLIGHT FINDING — 10 Required Pickup Origin Variables Missing from `.env.example`

`ShippingServiceImpl.java:52-72` & `208-221` enforces **two distinct pickup origin configurations**. None of these 10 environment variables appear in `.env.example`, yet **omitting them causes `503 SERVICE_UNAVAILABLE` (`BLOCKED_BY_PROVIDER`)** on both fee quotes and label creation!

| Pickup Source | Applies To | Required Env Vars for Fee Quote (`hasFeeCoordinates`) | Additional Env Vars Required for Label Creation (`hasFullLabelAddress`) |
| --- | --- | --- | --- |
| **`SELLER_PICKUP`** | `FIXED` orders & `ONLINE_AUCTION` orders | `GHN_SHOP_DISTRICT_ID` (`> 0`), `GHN_SHOP_WARD_CODE` (non-blank) | `GHN_SHOP_NAME`, `GHN_SHOP_PHONE`, `GHN_SHOP_ADDRESS` *(fallback to Seller `User` profile if blank, but `district_id` & `ward_code` exist **ONLY** in env vars!)* |
| **`WAREHOUSE_PICKUP`** | `PREMIUM_AUCTION` orders (Torii physical vault) | `TORII_WAREHOUSE_DISTRICT_ID` (`> 0`), `TORII_WAREHOUSE_WARD_CODE` (non-blank) | `TORII_WAREHOUSE_NAME`, `TORII_WAREHOUSE_PHONE`, `TORII_WAREHOUSE_ADDRESS` |

> **Important Architectural Note:** Even if GHN's remote Shop record (`verifyShop()` → `/shiip/public-api/v2/shop/all`) lacks a default pickup address (`district_id <= 0` or blank `ward_code` — previously observed on test Shop accounts), Torii passes explicit `from_name`, `from_phone`, `from_address`, `from_ward_code`, and `from_district_id` from these environment variables. However, if `GHN_SHOP_DISTRICT_ID` / `GHN_SHOP_WARD_CODE` (or `TORII_WAREHOUSE_*` for Premium) are unset, `requireOriginConfigured()` **hard-blocks** the call before contacting GHN.

---

## 2. Verified Endpoint & Business-Rule Contracts

### A. Master Address Lookup (`GET /api/v1/buyer/orders/shipping-addresses/{level}`)
- Proxies GHN Staging master-data endpoints (`province`, `district?parentId=`, `ward?parentId=`) via `GhnShippingProvider.addressOptions()` (`10s` request timeout).
- Used by `GhnAddressPicker.tsx` on `/account/profile?tab=addresses` so Buyer saved addresses store verified `ghnProvinceId`, `ghnDistrictId`, and `ghnWardCode`.
- **Checkout Guard (`CheckoutShipping.java:58-60`):** When `GHN_ENABLED=true`, Buyer **cannot** check out unless the selected saved address has non-null `ghnProvinceId`, `ghnDistrictId`, and `ghnWardCode` (and frontend locks manual text editing when `shippingRequired === true`).

### B. Shipping Fee Quote (`POST /api/v1/buyer/orders/shipping-fee`)
- **Anti-Tampering Rule (`ShippingServiceImpl.java:388-394`):** Rejects (`400 BAD_REQUEST`) any request where Buyer supplies `fromDistrictId` or `fromWardCode` — pickup origin is determined exclusively server-side (`WAREHOUSE_PICKUP` for `PREMIUM`, `SELLER_PICKUP` otherwise).
- **Verified Checkout Quote (`CheckoutShipping.java:52-97`):**
  - Validates single-seller cart items (`FIXED`, `APPROVED`, `!paused`, not own product, within available stock, total weight `1g – 50,000g`).
  - Caps `insuranceValue` at `5,000,000 VND`.
  - Calls GHN `/shiip/public-api/v2/shipping-order/fee` (`service_type_id = 2`), validates non-negative integer VND `total`, `service_fee`, `insurance_fee`.
  - On checkout submission, `verifyExpectedFee()` rejects stale quotes (`409 CONFLICT`) if live fee changed since Buyer viewed checkout.
- **Disabled Provider Behavior:** When `GHN_ENABLED=false`, `estimateShippingFee()` returns HTTP `200` with `configured: false, totalFee: null` and explanatory Vietnamese notice; `CheckoutShipping.required()` returns `false`, allowing COD/local QA checkout without GHN codes.

### C. Shipment Label Creation
- **Strict Actor Separation (`ShippingServiceImpl.java:235-250`):**
  - `FIXED` & `ONLINE_AUCTION`: Only the order's **Seller** (`POST /api/v1/seller/orders/{id}/shipment`).
  - `PREMIUM_AUCTION`: Only **Staff `OPERATIONS`** with `SHIPMENT_CREATE` (`POST /api/v1/staff/operations/orders/{id}/shipment`). Seller receives `403 ACCESS_DENIED`.
- **Preconditions:**
  - Idempotent: if `Shipment` already exists for `orderId`, returns existing `ShipmentResponseDTO` without creating a second GHN order!
  - Requires `order.status == CONFIRMED` AND (if `VNPAY`) `order.paymentStatus == PAID`.
  - Rejects auction orders still carrying placeholder phone `"0900000000"` or address `"Địa chỉ mặc định"`.
- **GHN Payload (`GhnShippingProvider.java:217-244`):**
  - Sends `client_order_code = order.getId()`, `required_note = "KHONGCHOXEMHANG"`, `cod_amount` (integer VND `order.amountDue` for unpaid COD, else `0`), `payment_type_id` (`1` when shipping fee already included in total, `2` for legacy COD without pre-quoted fee).
  - Persists `carrierCode = "GHN"`, `trackingCode = created.orderCode()`, `status = LABEL_CREATED`, `slaDeadline = now + 72h`, `order.status = SHIPPING`.

### D. Tracking Status Sync & Carrier State Machine
- **Endpoints:**
  - Seller: `POST /api/v1/seller/orders/{id}/shipment/sync`
  - Operations Staff: `POST /api/v1/staff/operations/orders/{id}/shipment/sync`
  - Accessible to order Seller, `OPERATIONS`, or `FINANCE` staff (`ShippingServiceImpl.java:348-352`).
- **Verification (`GhnShippingProvider.query()`):** Queries `/shiip/public-api/v2/shipping-order/detail-by-client-code`, strictly verifies returned `client_order_code == order.id` and `shop_id == configuredShopId` before trusting status.
- **Business Rules Enforced on Sync:**
  - **BR-SHIP-01:** Handover (`HANDED_OVER`) is recognized strictly from GHN scan (`picked`, `storing`, `transporting`, `delivering`, etc.), triggering 72h SLA breach check (`slaBreached`).
  - **BR-FIN-01:** On `DELIVERED`, creates a 7-day (`168h`) `PayoutRecord` in `HOLDING_7_DAYS` with `feePolicyStatus = "BLOCKED_BY_POLICY"` and `settlementBlocked = true`. **NEVER** marks a COD order `paymentStatus = PAID` automatically — Finance must reconcile COD separately via `POST /api/v1/staff/finance/orders/{id}/cod-reconcile`.
  - **No Buyer "Confirm Delivery" Endpoint:** Delivery state transitions come strictly from GHN sync (verified in `BuyerOrderController.java` and `OrderDetailPage.tsx`).
  - **Cancel Reconciliation:** GHN `"cancel"` status before handover marks shipment `DELIVERY_FAILED` (`GHN_CANCEL_CONFIRMED`); `"cancel"` after handover/delivery raises `409 CONFLICT` for manual reconciliation.

### E. Timeouts, Errors & Retry Behavior
- **HTTP Timeouts (`GhnShippingProvider.java:81, 353`):** Connect timeout `5s`, per-request timeout `10s`.
- **Automatic Retry:** **None** inside `GhnShippingProvider` (prevents duplicate label creation on ambiguous network timeout). Callers/UI retry manually; `createShippingLabel` is idempotent once DB commits, though a timeout *after* GHN creates the order and *before* Torii receives the response can be reconciled via `detail-by-client-code` using `client_order_code = order.id`.
- **Error Mapping:**
  - Disabled/unconfigured provider → `503 SERVICE_UNAVAILABLE` (`BLOCKED_BY_GHN_CREDENTIALS`).
  - Missing pickup origin env vars → `503 SERVICE_UNAVAILABLE` (`BLOCKED_BY_PROVIDER`).
  - GHN HTTP `401`/`403`/`>=500` or network IO timeout → `409 CONFLICT` (user-facing Vietnamese unavailability message; never silently falls back to fake fee).
  - GHN `code != 200` business rejection → `409 CONFLICT` surfacing GHN `code_message_value` / `message`.

---

## 3. Safe Diagnostics Command (Zero Shipment Creation)

Verify GHN Staging credentials, remote Shop status, and both pickup origins **without creating any shipment**:

```http
GET /api/v1/system/providers?verifyRemote=true
Authorization: Bearer <staging_admin_or_operations_jwt>
```

**Required PASS Output:**
- `data.ghn.configured: true`
- `data.ghn.env: "staging"`
- `data.ghn.baseUrl: "https://dev-online-gateway.ghn.vn"`
- `data.ghn.productionCreateBlocked: false` *(or `true` if `env == production`)*
- `data.ghn.shopVerification.verified: true` *(inspect `warning` field if Shop lacks default pickup address)*
- `data.pickupOrigins.sellerPickup.fullLabelAddressConfigured: true` (`missingFields: []`)
- `data.pickupOrigins.warehousePickup.fullLabelAddressConfigured: true` (`missingFields: []`)

---

## 4. Missing Configuration & Prerequisites Before Controlled Staging Execution

1. Set Staging runtime env vars: `GHN_ENABLED=true`, `GHN_ENV=staging`, `GHN_TOKEN=<staging_token>`, `GHN_SHOP_ID=<numeric_staging_shop_id>`, `GHN_API_BASE_URL=https://dev-online-gateway.ghn.vn`, `GHN_ALLOW_PRODUCTION_CREATE=false`.
2. Configure **all 10 pickup origin env vars** (`GHN_SHOP_NAME`, `GHN_SHOP_PHONE`, `GHN_SHOP_ADDRESS`, `GHN_SHOP_DISTRICT_ID`, `GHN_SHOP_WARD_CODE`, and `TORII_WAREHOUSE_*`) using valid GHN Staging district IDs and ward codes.
3. Ensure test Buyer account has at least one saved address created via `GhnAddressPicker` with valid Staging `ghnProvinceId`, `ghnDistrictId`, and `ghnWardCode`.
4. Confirm `GET /api/v1/system/providers?verifyRemote=true` reports `0` missing fields before running test cases `STG-GHN-01` through `STG-GHN-07` in [STAGING_ACCEPTANCE_TEST_MATRIX.md](./STAGING_ACCEPTANCE_TEST_MATRIX.md).
5. Obtain **explicit written authorization** from Staging Owner before triggering `createShippingLabel` against GHN Staging (creates real sandbox tracking records on GHN Staging portal that should be cancelled/annotated after verification).
