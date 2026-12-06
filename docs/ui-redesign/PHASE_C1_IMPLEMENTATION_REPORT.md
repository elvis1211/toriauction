# TORII — Phase C1 Implementation Report
## Checkout, GHN Shipping Quote & VNPay Payment Result

**Date:** 2026-11-20  
**Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`  
**Scope Executed:** **Phase C1 ONLY** — Checkout (`/checkout`) and VNPay Payment Result (`/checkout/vnpay-return` and alias `/buyer/payment/vnpay-return`). My Orders, Order Detail, Auction Detail, and Seller Center were **not** started.  
**Figma Source:** `https://www.figma.com/design/ZMAMK19tQTVTkEkBo3uNt6/Untitled?node-id=0-1` (Frames `1:7329` Checkout, `1:6868` VNPay Payment Result).

---

## 1. Exact List of Created & Modified Files

### Created Files (2)
1. `frontend/src/styles/washi-phase-c1.css` — Phase C1 stylesheet (`492` lines), 100% scoped under `[data-torii-theme="washi"]`, styling the Checkout stepper bar, 3 numbered checkout blocks (`01`, `02`, `03`), saved address preview, GHN shipping box, payment cards, sticky Order Summary, and the centered VNPay Payment Result receipt card.
2. `frontend/tests/phase-c1-checkout-vnpay.test.ts` — Automated contract & CSS isolation test suite verifying Washi selector scoping, preservation of GHN/idempotency/VNPay-verification hooks, and exclusion of Figma prototype-only controls/values.

### Modified Files (3)
1. `frontend/src/App.tsx` — Imported `./styles/washi-phase-c1.css` after `./styles/washi-phase-b.css`.
2. `frontend/src/features/buyer/checkout/CheckoutPage.tsx` — Rebuilt presentation in Warm Washi per Figma `1:7329` (stepper bar, numbered blocks `01` Address / `02` GHN Shipping / `03` Payment Method, sticky Order Summary) while leaving 100% of business state, hooks, GHN quote logic, and idempotency logic above `return (` untouched.
3. `frontend/src/features/buyer/checkout/VNPayReturn.tsx` — Rebuilt presentation in Warm Washi per Figma `1:6868` (centered receipt card with top semantic gradient bar, contextual status emblem, warm details box, honest server-verification security note, and action row) while leaving 100% of `verifyVNPayReturn`, `getBuyerOrderById`, `PAYMENT_PENDING` polling, and `lifecycleState` computation untouched.

### Explicitly Untouched Areas
- **Landing Page:** `LandingEntrance.tsx`, `KageLanding.tsx`, `FallbackLanding.tsx`, `public/landing-pages/**` — **0 edits** (verified by `landing-integrity.test.ts`).
- **Out-of-Scope Screens:** `/orders`, `/orders/:id`, `/auctions`, `/auctions/:id`, `/seller/*`, `/staff/*`, `/admin/*`, `/login*`, `/register*`, `/wallet`, `/account/profile` — **0 edits**.
- **Backend / Database / Migrations / VNPay & GHN Backend Services / Sibling Repos (`Nexus`, `Nexus-Personal-Lab`):** **0 edits**.

---

## 2. Checkout UI Implementation (`/checkout` — Figma `1:7329`)

- **Top Stepper Bar (`.washi-stepper-bar`):** Warm `#F5F3EF` bar with 3-step progress indicator (`1. Giỏ hàng` linking back to `/cart`, `2. Giao nhận & Thanh toán` active `#941D17` badge with `aria-current="step"`, `3. Xác nhận` upcoming) and honest `"Bảo vệ đơn hàng 7 ngày"` indicator.
- **12-Column Responsive Grid (`8 + 4` on `>= 1024px`, stacked below):**
  - **Block `01` — Thông tin người nhận & Địa chỉ giao hàng:** Saved address dropdown (`savedAddresses`), selected address preview card with phone/default/GHN-code-readiness badges, accessible form fields (`#recipient`, `#recipient-phone`, `#recipient-address`) respecting `readOnly={shippingRequired}`, and `"Quản lý sổ địa chỉ"` link to `/account/profile?tab=addresses`.
  - **Block `02` — Phương thức vận chuyển (GHN):** Warm `#F5F3EF` GHN card displaying live `aria-live="polite"` shipping status (`verifiedFee` formatted via `money`, `"Chưa có báo giá GHN"`, `"Chọn địa chỉ có mã GHN"`, `"Chưa có báo giá"`, or `"Đang tính phí…"`), address-book update link when `!deliveryCodesReady`, and `"Thử tính lại"` button (`setQuoteRetry`) on quote error. Zero hardcoded `35,000 ₫` or fabricated delivery guarantees.
  - **Block `03` — Phương thức thanh toán:** 2-column (1-column on mobile) interactive radio-style buttons (`aria-pressed`) for `VNPAY Sandbox` and `Thanh toán khi nhận (COD)`, plus `vnpayUnavailable` diagnostics notice with `"Kiểm tra lại kết nối"` retry (`setProviderCheck`).
  - **Seller Split Selector:** Preserved `!USE_MOCK && sellers.length > 1` seller dropdown (resetting `idempotencyKey` on seller change).
  - **Sticky Order Summary Aside:** `#FFFFFF` card with `#EAE8E4` header `"Đơn hàng (${cartItems.length} món)"`, scrollable item list, subtotal, GHN shipping line, total (`"Chờ phí giao hàng"` when `shippingRequired && verifiedFee === undefined`), `role="alert"` error box, and full-width Vermilion submit button preserving exact labels (`"Đặt hàng và chuyển sang VNPAY"` / `"Xác nhận đặt hàng ngay"` / `"Đang xử lý đơn…"`).

---

## 3. VNPay Payment Result UI Implementation (`/checkout/vnpay-return` & `/buyer/payment/vnpay-return` — Figma `1:6868`)

- **Centered Washi Receipt Card (`.washi-vnpay-card`, `max-width: 760px`):**
  - Top `4px` semantic gradient bar and `72px` status emblem dynamically mapped to backend-verified state (`success` emerald, `warning` gold for pending/reconciliation/unknown/created, `danger` vermilion for failed/error, `neutral` spinner for loading).
  - Uppercase mono eyebrow (`CỔNG THANH TOÁN VNPAY · ĐỐI CHIẾU MÁY CHỦ`), `h1` (`heading`), and server-verified `summary` (`role="status"` when loading, `role="alert"` on error).
  - Warm `#F5F3EF` transaction details card displaying only real backend-supplied values (`orderCode`/`orderId`, `attemptId`, `fallbackOrder.totalAmount` when available, `<StatusBadge visual={lifecycleVisual} />`, `<Badge value={orderStatus} />`).
  - Honest verification note (`#EFEEEA` tray) explaining that final payment status is strictly confirmed by Torii's backend via signature/IPN/QueryDR and never decided from browser URL parameters alone.
  - Preserved `pollFailed` notice and contextual `"Kiểm tra lại"` retry button alongside `"Xem chi tiết đơn hàng"` / `"Danh sách đơn hàng"` and `"Tiếp tục mua sắm"`.
- **Excluded Figma Prototype Artifacts:** Completely omitted `"CHẾ ĐỘ XEM MẪU (STATE PREVIEWS)"`, hardcoded order `#TORII-88421`, hardcoded `VNP20241025_98412`, hardcoded `79,240,000 ₫`, and hardcoded `Vietcombank` / `VNPay-QR` text.

---

## 4. GHN Shipping Behavior Preserved

- Preserved `orderApi.getProviderStatus()` and `orderApi.estimateShippingFee({ buyerAddressId, items })` verbatim.
- Preserved `shippingRequired`, `deliveryCodesReady`, `quoteKey` (automatically invalidating stale quotes when address, items, or retry counter change), `verifiedFee`, and `readOnly={shippingRequired}`.
- Confirm button remains strictly disabled when `shippingRequired && verifiedFee === undefined`.
- Zero calls to GHN Create Order / Create Shipment APIs; zero fabricated shipping fees, free-shipping thresholds, or tracking numbers.

---

## 5. Payment & Order Idempotency Preserved

- Preserved `submitLock` ref, `idempotencyKey` ref (`crypto.randomUUID()`), `pendingCheckoutKey` (`torii.checkout.<userId>` in `sessionStorage`), `orderApi.findCheckout(pendingKey)` recovery on mount and pre-submit, `orderApi.buyerCheckout(...)`, `409` automatic quote retry, and `4xx` key regeneration vs network-drop key preservation.
- Preserved `redirectToVnpay` (`vnpayRedirect.ts`) untouched.
- Preserved both Cart Checkout (`fromCart: true`) and Direct Buy Now (`?productId=...&qty=...`, `fromCart: false`).

---

## 6. Verification Scope Matrix (Mock Mode vs. Real Backend vs. External Sandbox)

| Category | Status | Details |
|---|---|---|
| **Verified in Mock Mode** (`VITE_USE_MOCK_API=true` + Playwright route mocks) | **PASS** | Checkout Buy Now flow, stepper, COD toggle, Mock COD order creation -> `/orders/:id`, all 6 responsive viewports (`320–1920px`) on `/checkout` & `/checkout/vnpay-return`, alias `/buyer/payment/vnpay-return`, no-params VNPay Return state, all 4 intercepted backend-verified VNPay states (`PAYMENT_PENDING`, `PAYMENT_SUCCESS`, `PAYMENT_FAILED`, `RECONCILIATION_REQUIRED`), plus Phase A/B & Landing Page regression smoke. |
| **Verified against Real Local Backend** (`127.0.0.1:8080` Spring Boot + PostgreSQL) | **NOT TESTED** | Pre-implementation check (`Invoke-WebRequest http://127.0.0.1:8080/actuator/health` & `/api/v1/public/products`) returned `BACKEND_DOWN: Unable to connect to the remote server`. Backend/DB services were not running during this turn. |
| **Verified through External Sandbox** (VNPay Sandbox / GHN Staging) | **NOT TESTED** | Intentionally not triggered (no external payment transactions or GHN shipments initiated without explicit authorization and live backend). |
| **Not Tested** | **PENDING FULL-STACK QA** | Live GHN `estimateShippingFee` round-trip, live `providerStatus` toggles, multi-seller cart split against live DB, live `findCheckout` idempotency recovery after network drop, live 4-second `PAYMENT_PENDING` polling against real Spring Boot order updates. |

---

## 7. Test Commands & Actual Outputs

Executed from `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`:

| Command | Result | Observed Output |
|---|---|---|
| `npm --prefix frontend run typecheck` | **PASS** | `tsc --noEmit` exited with code `0` (0 errors) |
| `npm --prefix frontend test` | **PASS** | `18/18` test files passed (`196 passed \| 2 todo (198)`), including `landing-integrity.test.ts` (4/4), `washi-theme-scope.test.ts` (4/4), `phase-b-buyer-ui.test.ts` (3/3), and `phase-c1-checkout-vnpay.test.ts` (3/3) |
| `npm --prefix frontend run lint` | **PASS** | `eslint src` exited with code `0` (0 errors, 0 warnings) |
| `npm --prefix frontend run build` | **PASS** | `tsc -b && vite build` succeeded in `4.00s` (`dist/assets/index-*.css` `123.18 kB`, `CheckoutPage-*.js` `17.38 kB`) |

---

## 8. Browser Screenshots & Responsive Results

Executed Playwright headless Chrome (`VITE_USE_MOCK_API=true` on `http://127.0.0.1:4183`):

- **Page Errors:** `0` (`pageErrors: []`). *(4 expected Vite proxy `500` console messages occurred only when `OrderDetailPage` attempted a real API call against offline `localhost:8080` after Mock COD order creation.)*
- **Responsive Matrix (12/12 PASS):**
  - `/checkout` at `320`, `375`, `768`, `1024`, `1280`, `1920`: `overflowPx: 0` on all 6 viewports.
  - `/checkout/vnpay-return` at `320`, `375`, `768`, `1024`, `1280`, `1920`: `overflowPx: 0` on all 6 viewports.
- **Visual Inspection Confirmed:** Desktop (`1280px`) and mobile (`375px`) screenshots of Checkout and all 4 VNPay Return states rendered with crisp Washi surfaces, zero overlapping controls, readable Sumi/Vermilion typography, and clean mobile stacking.

---

## 9. VNPay Pending, Success, Failure & Reconciliation Test Coverage

Verified deterministically via Playwright API response interception on `/checkout/vnpay-return?vnp_TxnRef=...&vnp_SecureHash=sig123`:

1. **`PAYMENT_PENDING`:** Rendered `"Giao dịch đang chờ xác nhận từ VNPAY"`, gold clock emblem, `"Đang chờ VNPAY xác nhận"` status badge, zero prototype switcher text.
2. **`PAYMENT_SUCCESS` (`paymentStatus: "PAID"`):** Rendered `"Thanh toán VNPAY thành công"`, emerald checkmark emblem, `"Thanh toán thành công"` status badge.
3. **`PAYMENT_FAILED` (`paymentStatus: "FAILED"`):** Rendered `"Giao dịch VNPAY không thành công"`, vermilion error emblem, `"Thanh toán thất bại"` status badge.
4. **`RECONCILIATION_REQUIRED` (`reviewRequired: true`):** Rendered `"Giao dịch đang chờ Tài chính đối soát"`, gold shield-alert emblem, `"Cần Tài chính đối soát"` status badge.
5. **No-params `/checkout/vnpay-return`:** Rendered `"Kiểm tra trạng thái thanh toán đơn hàng"` (never falsely declares success).
6. **Alias `/buyer/payment/vnpay-return`:** Verified `data-torii-theme="washi"` active.

---

## 10. New or Remaining Functional Risks

- **Live Backend & Provider QA Pending:** Because `127.0.0.1:8080` was offline during Phase C1, live Spring Boot + PostgreSQL + GHN fee quote + VNPay IPN/return integration was not exercised in this turn. Running `pwsh -NoProfile -File .\scripts\qa\run-regression.ps1 -Mode Full` when the backend stack is up remains required before final release sign-off.
- **Transitional Phase C2–E Pages:** `/orders`, `/orders/:id`, `/auctions/:id`, and `/seller/*` remain on their existing dark inline cards inside the Washi canvas until Phases C2, D, and E.

---

## 11. Landing Page & Phase A/B Regression Evidence

- `tests/landing-integrity.test.ts` (4/4 SHA-256 checks): **PASS**.
- Browser smoke check on `/` Landing Page: `landingHasWashi: false` (100% untouched).
- Browser smoke check on `/products` (`4` cards rendered) and `/auctions` (`3` cards rendered): **PASS**.
- Buy Now (`/products/p1` -> `"Mua ngay"` -> `/checkout?productId=p1&qty=1`) and COD submission (`/orders/NX-...`): **PASS**.

---

## 12. Readiness Assessment for Phase C2

**Status: READY FOR PHASE C2 (PENDING USER APPROVAL)**

- Both Phase C1 screens (`/checkout` and `/checkout/vnpay-return` + `/buyer/payment/vnpay-return`) are complete, Washi-scoped, responsive across `320px–1920px`, and verified with `196` passing Vitest tests, clean lint/typecheck/build, and visual Playwright checks across all 4 VNPay server-verified states.
- Phase C2 (My Orders & Order Detail) has **not** started and awaits authorization.
