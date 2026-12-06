# TORII — Phase C2 Implementation Report
## My Orders & Order Detail — Washi UI Redesign

**Date:** 2026-11-20  
**Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`  
**Scope Executed:** **Phase C2 ONLY** — My Orders (`/orders`, Figma `1:7056`) and Order Detail (`/orders/:id`, Figma `1:6622`). Auction Detail, Seller Center, Staff, and Admin redesigns were **not** started.  
**Figma Source:** `https://www.figma.com/design/ZMAMK19tQTVTkEkBo3uNt6/Untitled?node-id=0-1`

---

## 1. Exact List of Created & Modified Files

### Created Files (3)
1. `frontend/src/features/buyer/orders/mockOrderAdapter.ts` — Pure adapter (`mapLabOrderToDto`, `mapLabOrderReturnToDtos`) mapping `lab/domain.Order` into `OrderResponseDTO` / `ReturnResponseDTO[]` strictly for `MOCK_MODE` (`VITE_USE_MOCK_API === "true"`), fixing the Phase C1 Mock-to-Order-Detail HTTP 500 gap without affecting Real Mode.
2. `frontend/src/styles/washi-phase-c2.css` — Phase C2 stylesheet (`418` lines), 100% scoped under `[data-torii-theme="washi"]`, implementing the Washi layouts for My Orders (`1:7056`, deduplicated) and Order Detail (`1:6622`).
3. `frontend/tests/phase-c2-orders.test.ts` — Unit test suite verifying Washi CSS selector isolation, mock order DTO mapping (including non-fabrication of tracking codes), preservation of `orderApi` contracts and `.order-list-shipping-badge`, and exclusion of Figma duplicates and unsupported buyer `"Confirm Received"` actions.

### Modified Files (3)
1. `frontend/src/App.tsx` — Imported `./styles/washi-phase-c2.css` after `./styles/washi-phase-c1.css`.
2. `frontend/src/features/buyer/orders/OrderListPage.tsx` — Rebuilt My Orders presentation in Warm Washi (breadcrumb, heading + count pill, status tabs with live counts, client-side order search, deduplicated white order cards with `ProductImage`, single total, single `"Chi tiết đơn"` button, and real-only tracking chip), preserving Seller redirect (`/seller?tab=orders`), `orderApi.getBuyerOrders`, `mapOrderShipping`, `.order-list-shipping-badge`, and Mock Mode `state.orders` integration.
3. `frontend/src/features/buyer/orders/OrderDetailPage.tsx` — Rebuilt Order Detail presentation in Warm Washi (breadcrumb strip with role-aware back link, reconciliation & VNPay pending ribbons, status ribbon card, 5-step progress card, `8+4` items/delivery/returns + sticky payment/actions aside, Washi Return Modal), preserving `canRequestOrderReturn()`, Buyer/Seller shared access separation, all `orderApi` endpoints, and Mock Mode order/cancel/return support.

### Explicitly Untouched Areas
- **Landing Page:** `LandingEntrance.tsx`, `KageLanding.tsx`, `FallbackLanding.tsx`, `public/landing-pages/**` — **0 edits** (verified by `landing-integrity.test.ts`).
- **Out-of-Scope Screens:** `/auctions`, `/auctions/:id`, `/seller/*`, `/staff/*`, `/admin/*`, `/login*`, `/register*`, `/wallet`, `/account/profile` — **0 edits**.
- **Backend / Database / Migrations / Sibling Repos (`Nexus`, `Nexus-Personal-Lab`):** **0 edits**.

---

## 2. My Orders Design Implementation (`/orders` — Figma `1:7056`)

- **Header:** Washi breadcrumbs (`MARKETPLACE / ĐƠN HÀNG CỦA TÔI`), `h1` (`Đơn hàng của bạn`), live count pill (`${orders.length} đơn hàng`), and policy-backed description.
- **Toolbar:** Washi filter tabs aligned to Torii's real `OrderStatus` buckets (`Tất cả đơn`, `Chờ thanh toán`, `Chờ người bán`, `Đang giao`, `Đã nhận hàng`, `Đã hủy`) with live dynamic counts and `#30312E` active Sumi pill, paired with client-side search (`Mã đơn, tên sản phẩm...`).
- **Deduplicated Order Cards (`.washi-order-card`):**
  - Fixed all three Figma `1:7056` duplications: each card displays **exactly one** total amount (`TỔNG THANH TOÁN`), **exactly one** `"Chi tiết đơn"` link, and **exactly one** shipping status badge (`.order-list-shipping-badge`) + optional tracking chip (rendered **only** when `o.trackingNumber` exists).
  - Warm `#F5F3EF` card header bar with `JetBrains Mono` order code, `vi-VN` timestamp (no `JST`), payment method, and status badges (`orderType`, `status`, `mapPaymentLifecycleState`).
  - Card body with `ProductImage` thumbnail (when `items[0].imageUrl` exists), item title + multi-item count (`+N sản phẩm khác`), recipient name, shipping status, and right-aligned total + action CTA.
- **Loading / Error / Empty States:** Clean Washi state panels with `"Thử lại"` retry button on error and `<Empty>` CTA to `/products`.

---

## 3. Order Detail Design Implementation (`/orders/:id` — Figma `1:6622`)

- **Breadcrumb Strip:** Role-aware back link (`seller ? "/seller?tab=orders" : "/orders"`) + order code, plus `"Chế độ xem Người bán"` indicator badge when viewed by Seller.
- **Conditional Payment Ribbons:**
  - Reconciliation banner (`order.reservationStatus === "EXPIRED" && order.paymentStatus === "PENDING"`): `"Đang đối soát thanh toán"` + `"Cập nhật trạng thái"` button.
  - VNPay Pending banner (`!seller && order.paymentMethod === "VNPAY" && order.status === "PAYMENT_PENDING"`): `"Mở VNPAY Sandbox"` (disabled when expired/working) + `"Cập nhật trạng thái"`.
- **Status Ribbon & 5-Step Progress Card:** White Washi cards displaying real order status, payment status, shipping status, real timestamps (`createdAt`, `sellerConfirmedAt`, `handedOverAt`, `deliveredAt` only when present), or cancellation banner when `CANCELLED`.
- **12-Column Detail Layout (`8 + 4` on `>= 1024px`):**
  - Left (`8 cols`): Items card (`ProductImage`, quantity, unit price, line total), Delivery & Tracking card (recipient, phone, address, real tracking number or `"Chưa có mã vận đơn"`), Returns load-error alert with retry, and Existing Returns list.
  - Right (`4 cols`, sticky): Payment & Actions card showing real status badges, payment method, subtotal, shipping fee (`"Chưa ghi nhận"` when unrecorded), deposit credit (when `> 0`), total (`amountDue ?? totalAmount`), and **only eligible customer actions** (`canRequestReturn` -> Washi Return Modal; `canCancel` -> inline cancel reason box). **Zero** Buyer `"Confirm Received"` button rendered.

---

## 4. Reused Washi Components & Tokens

- Reused Phase A–C1 tokens (`--washi-bg`, `--washi-card`, `--washi-warm`, `--washi-tray`, `--washi-bar`, `--washi-border`, `--washi-ink`, `--washi-ink-secondary`, `--washi-vermilion`, `--washi-vermilion-hover`, `--washi-emerald`, `--washi-gold`, `--font-washi-sans`, `--font-washi-mono`).
- Reused shared UI classes & components (`.washi-page`, `.washi-breadcrumb-strip`, `.washi-breadcrumbs`, `.washi-state-panel`, `.washi-cart-alert`, `.washi-checkout-error`, `.washi-vnpay-detail-row`, `.washi-btn*`, `.washi-badge*`, `StatusBadge`, `Badge`, `Empty`, `Modal`, `ProductImage`).

---

## 5. Figma Visual Comparison & Business-Safe Corrections

| Screen | Matched from Figma | Corrected for Torii Business Rules |
|---|---|---|
| My Orders (`1:7056`) | Warm Washi `#FBF9F5`, `#30312E` active filter pill, search bar, white order cards with `#F5F3EF` header bar, tabular mono totals | Removed all 3 Figma duplications (triple GHN tracking, duplicated total/button per item); replaced `"Chờ mở hộp kiểm định"`, `JST`, `収蔵録`, and hardcoded `GHN-88421` with dynamic Torii order statuses & `vi-VN` timestamps |
| Order Detail (`1:6622`) | Breadcrumb strip, status ribbon card, horizontal progress tracker, `8+4` items/delivery/summary layout, Washi typography & badges | Omitted unsupported Buyer `"Xác nhận đã nhận hàng"` / `"Confirm Received"` button; rendered tracking & timeline timestamps strictly from real backend data; preserved Seller shared view without Buyer cancel/return buttons |

---

## 6. Preserved Order, Payment, Return & Cancellation Logic

- `OrderListPage.tsx`: Preserved Seller redirect to `/seller?tab=orders`, `orderApi.getBuyerOrders()`, `mapOrderShipping`, `.order-list-shipping-badge`, and client-side status bucket filters.
- `OrderDetailPage.tsx`: Preserved `canRequestOrderReturn()` export (7/7 tests passing in `order-return-eligibility.test.ts`), `orderApi.getBuyerOrderById`, `orderApi.getSellerOrderById`, `orderApi.getBuyerReturns`, `orderApi.createReturnRequest`, `orderApi.cancelBuyerOrder`, `redirectToVnpay`, `canCancel` (`!seller && (PAYMENT_PENDING || AWAITING_SELLER)`), VNPay expiry gate (`reservationExpiresAt`), reconciliation banner (`EXPIRED` + `PENDING`), and error display without losing page state.

---

## 7. Shipping & Tracking Presentation Rules

- Orders without `trackingNumber` display `"Chưa có mã vận đơn"` on Order Detail and only the honest `mapOrderShipping(o)` badge (e.g., `"Chưa tạo vận đơn"`) on My Orders.
- Tracking numbers (`o.trackingNumber`) and carrier labels (`shippingCarrierLabel(o.carrierCode)`) render **only** when present in real data; zero GHN shipments or tracking numbers are fabricated.

---

## 8. Phase C1 Mock COD Navigation Defect — Root Cause & Fix

- **Root Cause (Verified in Source):**
  1. `OrderDetailPage.tsx` previously did **not** check `MOCK_MODE` (`VITE_USE_MOCK_API === "true"`). After Mock COD Checkout created an order (`NX-...`) in `lab/store` (`state.orders`) and navigated to `/orders/NX-...`, `OrderDetailPage` fired real HTTP requests (`orderApi.getBuyerOrderById` & `orderApi.getBuyerReturns`) to Vite's `/api` proxy against the offline `localhost:8080` backend, producing 4 `500 Internal Server Error` console errors and failing to display the created mock order.
  2. `OrderListPage.tsx` had `if (MOCK_MODE) return;` without reading `state.orders`, leaving `/orders` empty after Mock checkout.
- **Fix Applied:**
  - Created `mockOrderAdapter.ts` (`mapLabOrderToDto`, `mapLabOrderReturnToDtos`).
  - Wired `OrderListPage.tsx` and `OrderDetailPage.tsx` to read `state.orders` (with strict Buyer/Seller ownership filtering) and dispatch `cancelRequest` / `returnRequest` commands **only when `MOCK_MODE === true`**.
  - **Real Mode (`MOCK_MODE === false`) remains 100% real-API-only** with zero fallback to mock data.
- **Result:** Deterministic E2E test (`Marketplace -> Product Detail -> Buy Now -> Mock COD Checkout -> Order Detail -> My Orders`) passed with **`0` console errors** and **`0` page errors**.

---

## 9. Verification of the 7-Day Protection Text

- **Verified directly in Torii backend source (READ-ONLY):**
  - `backend/src/main/java/com/nexus/modules/order/service/ReturnRefundServiceImpl.java`:
    - Lines `74–78`: `// BR-RET-01: Cửa sổ 7 ngày (168 giờ) đổi trả tính từ Delivered timestamp`, enforcing `order.getDeliveredAt().plus(Duration.ofHours(168))`.
    - Line `182`: `payout.setStatus(PayoutStatus.HOLDING_7_DAYS)` (7-day payout holding window after delivery).
  - Consistent with existing UI in `Shell.tsx` (`"Hậu mãi trong 7 ngày"`), `OrderListPage.tsx` (`"chế độ bảo vệ đổi trả 7 ngày"`), and `OrderDetailPage.tsx` (`"Yêu cầu trả hàng / hoàn tiền (7 ngày)"`).
- Therefore, the 7-day return/holding window copy is backed by implemented backend rules (`BR-RET-01` & `HOLDING_7_DAYS`), and no fabricated insurance or delivery guarantees were added.

---

## 10. Unit, Lint, Build & Browser Test Results

Executed from `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`:

| Command | Result | Observed Output |
|---|---|---|
| `npm --prefix frontend run typecheck` | **PASS** | `tsc --noEmit` exited with code `0` (0 errors) |
| `npm --prefix frontend test` | **PASS** | `19/19` test files passed (`200 passed \| 2 todo (202)`), including `landing-integrity.test.ts` (4/4), `order-return-eligibility.test.ts` (7/7), `washi-theme-scope.test.ts` (4/4), `phase-b-buyer-ui.test.ts` (3/3), `phase-c1-checkout-vnpay.test.ts` (3/3), and `phase-c2-orders.test.ts` (4/4) |
| `npm --prefix frontend run lint` | **PASS** | `eslint src` exited with code `0` (0 errors, 0 warnings) |
| `npm --prefix frontend run build` | **PASS** | `tsc -b && vite build` succeeded in `4.38s` (`dist/assets/index-*.css` `133.40 kB`, `OrderListPage-*.js` `6.36 kB`, `OrderDetailPage-*.js` `17.70 kB`) |

---

## 11. Responsive Screenshots & Results

Executed Playwright headless Chrome (`VITE_USE_MOCK_API=true` on `http://127.0.0.1:4185`):

- **Console & Page Errors:** `0` console errors (`[]`), `0` page errors (`[]`).
- **Responsive Matrix (12/12 PASS):**
  - `/orders` at `320`, `375`, `768`, `1024`, `1280`, `1920`: `overflowPx: 0` on all 6 viewports.
  - `/orders/:id` at `320`, `375`, `768`, `1024`, `1280`, `1920`: `overflowPx: 0` on all 6 viewports.
- **Visual Inspection & Polish:** Verified desktop (`1280px`) and mobile (`375px`) screenshots of My Orders, Buyer Order Detail, and Seller shared Order Detail. Caught and fixed a vertical alignment offset on the `.washi-orders-search` magnifying glass icon caused by legacy `label { display: block }`.

---

## 12. Mock Mode vs. Real Backend Evidence

| Verification Scope | Status | Evidence |
|---|---|---|
| **PASS in Mock Mode** (`VITE_USE_MOCK_API=true`) | **PASS** | Empty order history -> Marketplace -> Product Detail -> Buy Now -> COD Checkout -> Order Detail (`NX-86840782`, `"Chưa có mã vận đơn"`, cancel eligible, no premature return button, no `"Confirm Received"`) -> My Orders (`1` card, single total, single `"Chi tiết đơn"`, `.order-list-shipping-badge`) -> Not-found `/orders/non-existent-999` -> Cancel action -> Buyer 2 cross-buyer access blocked -> Seller `/orders` redirect to `/seller?tab=orders` -> Seller shared Order Detail (`"Chế độ xem Người bán"`, no Buyer cancel button) -> `/` Landing Page isolated (`hasWashiRoot: false`) -> `/auctions` (`3` cards) — all with `0` console/page errors. |
| **PASS against Real Backend** (`127.0.0.1:8080`) | **NOT TESTED** | Local Spring Boot backend & PostgreSQL were offline; Real Mode HTTP round-trips (`getBuyerOrders`, `getBuyerOrderById`, `getSellerOrderById`, `getBuyerReturns`, `cancelBuyerOrder`, `createReturnRequest`) were not executed in this turn. |
| **PASS against external Sandbox** (VNPay / GHN) | **NOT TESTED** | No external VNPay payment or GHN shipment creation was triggered. |

---

## 13. Remaining Risks

- **Full-Stack Real-Backend Verification Pending:** Live API integration for Phases B, C1, and C2 (`sprintBApi`, `cartApi`, `orderApi`, GHN quote, VNPay IPN/return, real order cancellation & return creation against Spring Boot + PostgreSQL) remains pending until local PostgreSQL + Spring Boot services are started and `pwsh -NoProfile -File .\scripts\qa\run-regression.ps1 -Mode Full` is executed.
- **Transitional Phase D & E Pages:** `/auctions/:id` and `/seller/*` remain on their existing dark inline panels inside the Washi canvas until Phases D and E.

---

## 14. Readiness Assessment for Phase D

**Status: READY FOR PHASE D (PENDING USER APPROVAL)**

- All Buyer Commerce screens across Phases A, B, C1, and C2 (`/products`, `/products/:id`, `/cart`, `/checkout`, `/checkout/vnpay-return`, `/buyer/payment/vnpay-return`, `/orders`, `/orders/:id`) are complete in Washi, responsive across `320px–1920px`, verified with `200` passing Vitest tests, clean lint/typecheck/build, and `0`-error end-to-end Mock Mode browser flows.
- Phase D (Auction Marketplace & Auction Detail) has **not** started and awaits authorization.
