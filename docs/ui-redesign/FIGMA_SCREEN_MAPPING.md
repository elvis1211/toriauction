# 1. Figma-to-React Screen Mapping (14 Approved Frames)

**Figma Source:** `https://www.figma.com/design/ZMAMK19tQTVTkEkBo3uNt6/Untitled?node-id=0-1`  
**Audit Date:** 2026-11-20  
**Scope:** Strictly the **14 approved frames** below. The remaining 20 top-level frames in the Figma file (including Staff, Admin, and duplicate design variants) are **out of scope**.

> **Figma Inspection Coverage Notice (Actual Tool Output):**
> - **Full `get_design_context` + Visual Layout & Styling Extracted (6/14 frames):** Marketplace (`1:7615`), Product Detail (`1:9201`), Shopping Cart (`1:8188`), Checkout (`1:7329`), VNPay Payment Result (`1:6868`), My Orders (`1:7056`).
> - **Structural `get_metadata` XML Layer Tree Extracted (8/14 frames):** Order Detail (`1:6622`), Auction Marketplace (`1:5871`), Auction Detail (`1:6306`), Seller Center (`1:9733`), My Products (`1:10103`), Create/Edit Product (`1:9424`), Create Consignment (`1:10569`), My Consignments (`1:10936`). Direct `get_design_context` pixel/CSS extraction on these 8 frames hit the Figma Starter plan MCP rate limit (`mcp_rate_limit_paywall`). Final high-fidelity styling on these 8 frames should either pull `get_design_context` once Figma quota resets (or via exported PNGs/Starter upgrade), while structural layout, section copy, and component hierarchy are already verified from XML metadata.

### Verified Figma Design Tokens (Extracted from `1:7615`, `1:9201`, `1:8188`, `1:7329`, `1:6868`, `1:7056`)
- **Theme Mode:** Warm Washi Light Editorial Gallery (`1280px` desktop container with `56px` horizontal padding; sharp contrast with Torii's existing `#07090e` Dark Theme and Kage Dark Landing Page).
- **Palette:** Canvas `#fbf9f5`, Card `#ffffff`, Elevated warm `#f5f3ef`, Subdued tray `#efeeea`, Micro-bar `#eae8e4`, Muted `#e4e2de`, Borders `#dbdad6` / `#e0bfba`, Text primary `#1b1c1a`, Dark surface/pill `#30312e` (`#f2f0ed` text), Secondary text `#59413e`, Muted `#8c716d`, Torii Crimson accent `#941d17`, Gold accent `#775a19` / `#ffdea5`.
- **Typography:** `Plus Jakarta Sans` (`SemiBold` 36–48px titles with `-0.9px` to `-1.2px` tracking; `13–16px` body) paired with `JetBrains Mono` (`11–13px` uppercase tracking `0.55px–1.1px` for telemetry, codes, price/lot micro-labels).
- **Spacing & Radius:** Compact architectural corners (`2px`–`4px` pills/cards/controls, `8px` main showcase cards), soft shadows (`0 1px 1px rgba(0,0,0,0.05)`, `0 4px 6px -1px rgba(0,0,0,0.1)`), `80px` top offset below fixed Header.

---

## Mandatory Audit Classification Summary

- **Verified Existing Functionality:** All 14 approved screens already map cleanly to live React routes, components, API modules, and RBAC guards (`AppRouter.tsx`, `Shell.tsx`, `Discovery.tsx`, `CartPage.tsx`, `CheckoutPage.tsx`, `VNPayReturn.tsx`, `OrderListPage.tsx`, `OrderDetailPage.tsx`, `AuctionDetailPage.tsx`, `SellerWorkspace.tsx`, `ProductList.tsx`, `ProductCreateForm.tsx`, `ConsignmentModal.tsx`).
- **UI-Only Changes:** Replacing mixed inline `style={{ ... }}` objects and duplicate styling helpers with cohesive layout, card hierarchy, spacing, typography, badge alignment, and responsive improvements matching the 14 Figma frames while keeping existing DOM hooks and accessible labels.
- **Required Functional Integration:** Preserving real GHN fee estimation (`estimateShippingFee`), VNPay redirect & return verification (`redirectToVnpay`, `verifyVNPayReturn`), polling, deposit/policy gating, seller KYC guard, dynamic `sprintBApi.getCategories()`, and tab-synced URL parameters (`/seller?tab=...`).
- **Unsupported Design Assumptions:** Static bank transfer instructions on Product Detail, fixed 8% commission / invented consignment durations, invented bidding increments or forced Buy Now on Auction Detail, sample GHN fees on Checkout, duplicated order card metrics/tracking/actions on My Orders, unauthorized receipt confirmation on Order Detail, and Japanese-antiques-only positioning.
- **Risks and Blockers:**
  1. **Direct Figma Access Blocker:** Visual CSS specs require either enabling the Figma plugin or exporting high-res PNG/CSS specs for each of the 14 node IDs.
  2. **Router/Test Anchor Coupling:** `scripts/torii-route-browser.mjs` and `scripts/qa/commerce-regression.mjs` rely on specific CSS classes (`.product-grid > *`, `.order-list-shipping-badge`), accessible labels (`"Thêm vào giỏ hàng"`, `"Tiến hành đặt hàng"`, `"Xác nhận đặt hàng ngay"`, `"Số lượng"`), and `/seller?tab=...` query routing.
  3. **Duplicate Legacy Files:** `frontend/src/lab/pages/` still holds parallel legacy files (e.g., `Commerce.tsx`, `Auctions.tsx`, `SellerLogin.tsx`) alongside `frontend/src/features/` — only active `features/` components wired in `AppRouter.tsx` should be redesigned.

---

## Screen-by-Screen Mapping Matrix (All 14 Approved Frames)

### Group A — Buyer Marketplace & Shopping Flow

#### 1. Marketplace — Figma Node `1:7615`
- **Existing Route:** `/products` (alias `/buyer/products` redirects to `/products`)
- **Existing Page / Component:** `Catalog` (`auctions={false}`) in [`Discovery.tsx`](../../frontend/src/features/buyer/discovery/Discovery.tsx), rendering `ProductCard` (`lab/ui.tsx`), `ProductImage`, `PageHead`, `Empty`, styled with `catalog.css` + `lab/styles.css`.
- **Related API & Hooks:**
  - `sprintBApi.getPublicProducts(undefined, page, 100)` (`sprintBApi.ts`)
  - Hooks: `useLab()`, `useSearchParams()`, `useMemo()`, `useRef()` (`filterTrigger`, `filterDrawer`), `useEffect()` (`matchMedia("(min-width: 768px)")`, focus-trap for mobile drawer).
- **Existing Business Actions:** Live text search (`q`), quick category pill filter (`category` from `state.categories` + `productPool`), condition filter (`NEW`, `LIKE_NEW`, `VERY_GOOD`, `GOOD`, `ACCEPTABLE`), min/max price range validation (`invalidPriceRange`), sort (`default`, `low`, `high`), URL-synced pagination (`pageSize = 12`). Only shows `FIXED` + `APPROVED` + `!paused` products.
- **What Can Be Reused:** All URL search-param filtering logic, pagination math, mobile filter drawer keyboard focus-trap, dynamic category aggregation (multi-category, never hardcoded Japanese antiques), `ProductImage`, `catalog.css` drawer foundation.
- **Requires UI Changes:** Restyle filter toolbar, quick category pills, mobile filter drawer, grid card layout (`ProductCard`), pagination bar, loading/empty/error states per Figma `1:7615` (preserving `.product-grid > *`).
- **Integration Risks:** Removing `.product-grid > *` or changing `h1:visible` / filter `aria-pressed` semantics breaks `torii-route-browser.mjs` and accessibility contracts.
- **Missing / Unsupported Design Features:** Must keep multi-category filters from DB (`GET /categories` / `productPool`). **Observed in Figma `1:7615` (`TORII — Thị Trường Cổ Ngoạn`):** Top ticker reads `"TOKYO: 15:42 JST"` / `"USD/VND: 25,410"`, heading uses `"Thị trường Cổ Ngoạn"`, and filter pills/cards hardcode Kamakura/Japanese antiques. **Action:** Apply the Warm Washi light layout/grid/card structure (`#fbf9f5`, `#ffffff`, `#941d17`), strip Tokyo clock/FX ticker & `"Cổ Ngoạn"` exclusivity, and populate dynamic multi-category copy.

#### 2. Product Detail — Figma Node `1:9201`
- **Existing Route:** `/products/:id` (`DemoDetailPath` wrapper in `AppRouter.tsx` normalizes `demo-product-X` in demo mode)
- **Existing Page / Component:** `ProductDetail` in [`Discovery.tsx`](../../frontend/src/features/buyer/discovery/Discovery.tsx), using `ProductImage`, `Badge`, `ProductCard`, `mapConditionLabel`, `mapModerationStatus`.
- **Related API & Hooks:**
  - `sprintBApi.getProductDetails(id)`
  - `cartApi.addToCart(id, qty)` (Real mode) & `run({ type: "cart" })`
  - `auctionApi.getAuctions()` (when `dto.kind === "CONSIGNMENT"` to resolve `linkedAuctionId`)
  - Hooks: `useParams()`, `useLab()`, `useUser()`, `useNavigate()`, `useCallback()`, `useState()`.
- **Existing Business Actions:** Image thumbnail gallery switcher, role-aware CTAs (redirects to Auction room for `CONSIGNMENT`; blocks own-product purchase for `isOwnProduct`; blocks `SELLER`/`STAFF`/`ADMIN` purchases with role notice; blocks `!APPROVED`/paused/out-of-stock), quantity selector bounded `[1, avail]`, `Thêm vào giỏ hàng` (`cartApi.addToCart`), `Mua ngay` (`/checkout?productId=...&qty=...`), 3 recommended `FIXED` cards.
- **What Can Be Reused:** Complete `loadProduct`, role/actor-exclusivity guards (`ACTOR-EXCL`), consignment-to-auction redirect card, quantity clamping, honest shipping/7-day dispute policy notice.
- **Requires UI Changes:** 2-column hero gallery + specification block, price/badge/seller trust display, CTA hierarchy, mobile stacking (`.detail-grid`), and replacing `.eyebrow` if needed per `DESIGN.md` craft floor rules without breaking tests.
- **Integration Risks:** Exposing `"Thêm vào giỏ hàng"` / `"Mua ngay"` to Seller/Staff/Admin or removing `min/max` stock guard causes functional/RBAC regression. Exact button labels `"Thêm vào giỏ hàng"`, `"Mua ngay"`, label `"Số lượng"` are asserted by Playwright (`commerce-regression.mjs`).
- **Missing / Unsupported Design Features:** **CRITICAL KNOWN ISSUE VERIFIED IN FIGMA `1:9201`:** Node `1:9347` literally renders `"Thanh toán trực tuyến qua cổng VNPAY hoặc chuyển khoản ngân hàng."`, `1:9219` hardcodes `"Độc Bản Lưu Giữ: LOT-JP-8832-EDO"`, `1:9228` reads `"CHI TIẾT 100% MACRO WABI-SABI"`, and footer `1:9366` states `"Sàn giao dịch nghệ thuật, cổ vật và đấu giá di sản Nhật Bản cao cấp."` **Action:** Adopt Figma's `1280px` 12-col (`7+5` col) asymmetric showcase (`#efeeea` visual canvas + `4` square thumbnails + right spec & trust strip `#f5f3ef`), replace `"chuyển khoản ngân hàng"` strictly with COD & VNPay, replace static EDO lot / Wabi-Sabi / Japan-only copy with dynamic `ProductResponseDTO` data.

#### 3. Shopping Cart — Figma Node `1:8188`
- **Existing Route:** `/cart` (alias `/buyer/cart` redirects to `/cart`; protected by `<Guard roles={["BUYER"]} />`)
- **Existing Page / Component:** [`CartPage.tsx`](../../frontend/src/features/buyer/cart/CartPage.tsx), using `PageHead`, `Empty`, `money`, `.buyer-cart-layout`, `.buyer-cart-item`.
- **Related API & Hooks:**
  - `cartApi.getCart()`, `cartApi.updateQuantity(productId, qty)`, `cartApi.removeFromCart(productId)`
  - Hooks: `useLab()`, `useUser()`, `useNavigate()`, `useRef()` (`inFlight` mutex), `useCallback()`.
- **Existing Business Actions:** Load real buyer cart (no silent fallback to mock items when `!USE_MOCK`), display item validation warnings (`valMsg`: own item, paused, insufficient stock), disable controls during `updating` or `error` (`controlsDisabled`), retry button on load/mutation errors, quantity change & delete with `inFlight` lock, proceed to `/checkout` (disabled if `hasInvalidItem || items.length === 0`).
- **What Can Be Reused:** `mutateCart` error-safe wrapper, `inFlight` lock, invalid-item warning banner, `"Tính theo địa chỉ khi thanh toán"` shipping note, `"Tiến hành đặt hàng"` button state machine.
- **Requires UI Changes:** Replace inline `style={{ ... }}` in item cards and summary panel with clean CSS classes aligned to Figma `1:8188`, improve mobile item row layout (320px–768px) while preserving `overflow = 0`.
- **Integration Risks:** Reintroducing silent `catch` blocks, showing `mockItems` on API failure in Real Mode, or enabling checkout when `hasInvalidItem` is true would regress `QA-012`.
- **Missing / Unsupported Design Features:** **Observed in Figma `1:8188`:** Breadcrumb reads `"SÀN ĐẤU GIÁ / TÚI ĐỒ DI SẢN"`, `1:8206` uses `#eae8e4` 12-col table header (`6+2+2+2`) with item `Kuro-Raku Chawan` on `#ffffff` card + `#efeeea` `112px` square image box, and `8+4` col main layout. **Action:** Adopt the `8+4` col Warm Washi cart architecture, keep Torii dynamic items (`02 hiện vật` -> actual `items.length`), replace `"TÚI ĐỒ DI SẢN"` / `"HIỆN VẬT DI SẢN"` with neutral multi-category `"Giỏ Hàng"` / `"Sản phẩm"`, and retain `"Tính theo địa chỉ khi thanh toán"` (no fake flat GHN fee or coupons).

---

### Group B — Checkout, Payment Result & Orders

#### 4. Checkout — Figma Node `1:7329`
- **Existing Route:** `/checkout` (protected by `<Guard roles={["BUYER"]} />`)
- **Existing Page / Component:** [`CheckoutPage.tsx`](../../frontend/src/features/buyer/checkout/CheckoutPage.tsx) + [`vnpayRedirect.ts`](../../frontend/src/features/buyer/checkout/vnpayRedirect.ts), linking to `/account/profile?tab=addresses` (`GhnAddressPicker.tsx`).
- **Related API & Hooks:**
  - `orderApi.getProviderStatus()`, `orderApi.estimateShippingFee({ buyerAddressId, items })`, `orderApi.buyerCheckout(...)`, `orderApi.findCheckout(key)`, `orderApi.initVNPayPayment(orderId)` (via `redirectToVnpay`)
  - `profileApi.getAddresses()`, `cartApi.getCart()`, `sprintBApi.getProductDetails(directProductId)`
  - Hooks: `useLab()`, `useUser()`, `useSearchParams()`, `useNavigate()`, `useRef()` (`submitLock`, `idempotencyKey`), `sessionStorage` (`torii.checkout.<userId>`).
- **Existing Business Actions:** Support both cart checkout (`fromCart=true`) and Buy Now (`?productId=...&qty=...`, `fromCart=false`); seller selector dropdown when cart spans multiple sellers; saved address selection enforcing `ghnDistrictId` + `ghnWardCode` when `shippingRequired`; automatic GHN quote via `estimateShippingFee` with retry; VNPAY vs COD payment selection respecting `providerStatus.vnpay.configured`; idempotent submission protecting against double-submit & network drop; VNPay redirect + error recovery.
- **What Can Be Reused:** Entire checkout state machine (`pendingCheckoutKey`, `submitLock`, `quoteKey`, `deliveryCodesReady`, `verifiedFee`, seller split logic, `vnpayUnavailable` diagnostics banner).
- **Requires UI Changes:** Visual redesign of Section 1 (Address card), Section 2 (Payment method cards), Order Summary aside panel, and error/status banners using unified CSS classes (replacing inline styles).
- **Integration Risks:** Allowing manual address text edits when `shippingRequired` is true (`readOnly={shippingRequired}` prevents stale district/ward mismatch), bypassing `verifiedFee === undefined` guard on submit button, or changing `"Xác nhận đặt hàng ngay"` / `"Đặt hàng và chuyển sang VNPAY"` break `commerce-regression.mjs`.
- **Missing / Unsupported Design Features:** **CRITICAL KNOWN ISSUE VERIFIED IN FIGMA `1:7329`:** Figma hardcodes `"35,000 ₫"` (`Tạm tính qua GHN`, `Phí vận chuyển (GHN): 35,000 ₫`, total `80,535,000 ₫`), `"VNPAY-QR"` subtext, and a static top 3-step stepper bar (`1. Giỏ Hàng` / `2. Giao Nhận & Thanh Toán` / `3. Xác Nhận` in `#f5f3ef` with `#941d17` step pill). **Action:** Adopt the stepper header and clean card layout, replace `35,000 ₫` strictly with live `orderApi.estimateShippingFee` (`verifiedFee`), keep VNPAY & COD payment options driven by `providerStatus`, and never render fake QR promises beyond actual VNPay Sandbox redirect.

#### 5. VNPay Payment Result — Figma Node `1:6868`
- **Existing Route:** `/checkout/vnpay-return` (alias `/buyer/payment/vnpay-return`; protected by `<Guard roles={["BUYER"]} />`, with guest-return state preservation in `Guard` -> `BuyerLogin.tsx:39-40`).
- **Existing Page / Component:** [`VNPayReturn.tsx`](../../frontend/src/features/buyer/checkout/VNPayReturn.tsx), using `StatusBadge` and `mapPaymentLifecycleState`.
- **Related API & Hooks:**
  - `orderApi.verifyVNPayReturn(queryParams)` (HMAC verification & lifecycle projection)
  - `orderApi.getBuyerOrderById(orderId)` (fallback & 4-second polling up to 10 retries when `PAYMENT_PENDING`)
  - Hooks: `useSearchParams()`, `useState()`, `useEffect()` polling timer.
- **Existing Business Actions:** Verifies VNPay query parameters on backend; never declares success from query params alone (`PAYMENT_PENDING` waits for backend/IPN/QueryDR confirmation); handles `RECONCILIATION_REQUIRED` / `PAYMENT_SUCCESS` / `PAYMENT_FAILED` / `PAYMENT_UNKNOWN` / `PAYMENT_CREATED` states; provides `"Kiểm tra lại"` retry trigger and links to `/orders/:id` or `/products`.
- **What Can Be Reused:** All verification + polling effects, `lifecycleState` computation, `StatusBadge` mapping, `torii.vnpay.order` sessionStorage fallback.
- **Requires UI Changes:** Card layout, status icon/illustration header, metadata summary rows (`orderCode`, `attemptId`, `StatusBadge`, `Badge`), button row alignment per Figma `1:6868`.
- **Integration Risks:** Prematurely displaying `"Thanh toán thành công"` before backend `paymentStatus === "PAID"` violates `BUG-VNPAY-05` / `BR-PAY` rules.
- **Missing / Unsupported Design Features:** **Observed in Figma `1:6868`:** Top bar `1:6871` contains a Figma-only **"CHẾ ĐỘ XEM MẪU (STATE PREVIEWS): Chờ xác nhận / Thanh toán thành công / Thanh toán thất bại / Cần đối soát"** switcher pill bar inside `#efeeea`, plus centered `max-w-[768px]` white receipt card with a top `4px` gradient bar (`#ffdea5 -> #941d17 -> #ffdea5`), `"GIAO DỊCH VNPAY HỢP LỆ"`, hardcoded `"72,000,000 ₫"`, and `"VNPay-QR"`. **Action:** MUST **exclude** the `"CHẾ ĐỘ XEM MẪU (STATE PREVIEWS)"` bar from production React code and avoid hardcoding `"VNPay-QR"` or static amounts; render state solely from backend `verifyVNPayReturn` + polling.

#### 6. My Orders — Figma Node `1:7056`
- **Existing Route:** `/orders` (note: Seller visiting `/orders` redirects to `/seller?tab=orders`)
- **Existing Page / Component:** [`OrderListPage.tsx`](../../frontend/src/features/buyer/orders/OrderListPage.tsx), using `PageHead`, `Empty`, `Badge`, `StatusBadge`, `mapOrderShipping`.
- **Related API & Hooks:**
  - `orderApi.getBuyerOrders()`
  - Hooks: `useUser()`, `useState()`, `useEffect()`, `useCallback()`.
- **Existing Business Actions:** Role redirect for Seller; client-side filter tabs (`ALL`, `PENDING`, `AWAITING_SELLER`, `CONFIRMED`, `DELIVERED`, `CANCELLED`); renders order code, timestamp, payment method, recipient, `orderType`, `status`, `.order-list-shipping-badge` (`mapOrderShipping`), `totalAmount`, link to `/orders/:id`.
- **What Can Be Reused:** Status filter mapping, `mapOrderShipping` & `StatusBadge`, empty/loading/error handling.
- **Requires UI Changes:** Replace inline flex-row cards with Figma `1:7056` order card structure; **explicitly deduplicate** repeated elements.
- **Integration Risks:** `.order-list-shipping-badge` and `"Vận chuyển mô phỏng trong môi trường kiểm thử"` text are checked in QA scripts (`torii-route-browser.mjs:66`). Also preserve `font-variant-numeric: tabular-nums` and `overflowPx = 0` at 320px (`QA-019`).
- **Missing / Unsupported Design Features:** **CRITICAL KNOWN ISSUE VERIFIED IN FIGMA `1:7056`:** Figma card `1:7058`–`1:7162` exhibits **3 exact duplications**: (1) Top tracking line (`1:7064`) + card pill badge (`1:7118` `"GHN-88421"`) + bottom footer telemetry (`1:7155` `"GHN-88421"`) repeat GHN tracking **3 times**; (2) Inside `Order Items Multi-grid` (`1:7124`), `Item 1.1` (`1:7125`) and `Item 1.2` (`1:7137`) **BOTH** duplicate `"TỔNG THANH TOÁN 45,200,000 ₫"` AND `"Xem Chi Tiết Đơn Hàng"`; (3) Tab label `"Chờ mở hộp kiểm định (4)"` does not match Torii `OrderStatus` tabs, and `"14:32 JST"` / Kanji seal `"収蔵録"` are Japanese-only artifacts. **Action:** Strip duplicates (render `totalAmount` once, shipping badge/tracking once, `"Chi tiết đơn"` once), align filter tabs to Torii's real statuses, and replace JST timezone with `vi-VN`.

#### 7. Order Detail — Figma Node `1:6622`
- **Existing Route:** `/orders/:id` (protected by `<Guard roles={["BUYER", "SELLER"]} />`, normalized by `DemoDetailPath`)
- **Existing Page / Component:** [`OrderDetailPage.tsx`](../../frontend/src/features/buyer/orders/OrderDetailPage.tsx), exporting `canRequestOrderReturn()`, using `PageHead`, `Badge`, `StatusBadge`, `Modal`, `mapOrderShipping`, `mapPaymentLifecycleState`.
- **Related API & Hooks:**
  - `orderApi.getBuyerOrderById(id)` or `orderApi.getSellerOrderById(id)`
  - `orderApi.getBuyerReturns(id)`
  - `orderApi.createReturnRequest(order.id, payload)`
  - `orderApi.cancelBuyerOrder(order.id, reason)`
  - `redirectToVnpay(order.id)` (`orderApi.initVNPayPayment`)
  - Hooks: `useParams()`, `useLocation()`, `useLab()`, `useUser()`, `useCallback()`.
- **Existing Business Actions:** Role-aware order fetch; renders 5-step progress tracker (or `CANCELLED` banner); reconciliation warning if `EXPIRED` + `PENDING`; `"Mở VNPAY Sandbox"` button gated by `!seller && VNPAY && PAYMENT_PENDING && reservationExpiresAt > now`; `"Cập nhật trạng thái"` refresh; `"Hủy đơn hàng"` gated by `!seller && (PAYMENT_PENDING || AWAITING_SELLER)`; `"Yêu cầu trả hàng / hoàn tiền (7 ngày)"` modal gated by `canRequestOrderReturn(order, returns, seller, returnsFailed)`.
- **What Can Be Reused:** `canRequestOrderReturn` helper (covered by Vitest `order-return-eligibility.test.ts`), cancel/return forms and validation (`>=5` chars cancel, `>=10` chars return), VNPay reopen gating, expiry reconciliation banner, shipping fee row (`order.toDistrictId != null || order.shippingFee > 0`).
- **Requires UI Changes:** Reorganize 2-column `.order-detail-layout`, stepper visualization, line-item table, shipping & tracking card, return history panel, aside status card, and return modal styling per Figma `1:6622`.
- **Integration Risks:** Showing return request button when `returns` contains non-`REJECTED` items or when `returnsFailed === true` breaks `QA-002` and `order-return-eligibility.test.ts`.
- **Missing / Unsupported Design Features:** **CRITICAL KNOWN ISSUE (XML-verified `1:6622`):** Figma layout includes `Section 1: Lộ trình vận chuyển GHN Armor` (`1:6657`) + 2-col details (`1:6716`) with static Kyoto Chawan copy (`1:6735/1:6738`) and stacked action buttons (`1:6793`, `1:6797`). Prompt warns *"Order Detail must not enable receipt confirmation in unsupported order states."* Verified in `OrderDetailPage.tsx` and `BuyerOrderController.java`: **Buyers have NO "Confirm Delivery / Receipt" button** in Torii (delivery completion is driven exclusively by GHN carrier sync `ShippingServiceImpl`). Do **NOT** implement any buyer-side `"Đã nhận được hàng"` confirmation button from Figma `1:6622`; map action buttons strictly to `canCancel`, `canRequestOrderReturn`, `"Mở VNPAY Sandbox"`, and `"Cập nhật trạng thái"`. *(Detailed CSS extraction for `1:6622` pending Figma MCP rate-limit reset / PNG export).*

---

### Group C — Auctions

#### 8. Auction Marketplace — Figma Node `1:5871`
- **Existing Route:** `/auctions` (alias `/buyer/auctions` redirects to `/auctions`)
- **Existing Page / Component:** `Catalog` (`auctions={true}`) in [`Discovery.tsx`](../../frontend/src/features/buyer/discovery/Discovery.tsx), rendering `ProductCard` (`a={auction}`), `Countdown`, live dot, `catalog.css`.
- **Related API & Hooks:**
  - `auctionApi.getAuctions()`
  - `sprintBApi.getProductDetails(pid)` for any product missing from `state.products`
  - Hooks: `useSearchParams()`, `useLab()`, `useMemo()`, `useRef()`.
- **Existing Business Actions:** Auction-specific `status` filter (`ALL`, `SCHEDULED`, `LIVE`, `ENDED`, `SOLD`, `UNSOLD`, `RELISTED`), category pills, condition filter, price range (`auctionPrice`), sort, live countdown in card, navigation to `/auctions/:id`.
- **What Can Be Reused:** Full filtering/pagination logic, `RELISTED` detection logic, `Countdown`, `.product-grid > *`.
- **Requires UI Changes:** Distinct Auction Marketplace hero/header strip, auction status pills, `ProductCard` auction variant (`LIVE`/`SCHEDULED` timer overlay, current bid, bid count) matched to Figma `1:5871`.
- **Integration Risks:** Dropping `RELISTED` / `ENDED` filter logic or removing `.product-grid > *`.
- **Missing / Unsupported Design Features:** **XML-verified in `1:5871`:** Uses 3-column auction lot grid (`1:5947`), live filter ribbon (`1:5908`), institutional assurance ribbon (`1:6210`), and contains Japanese-only sample copy (`1:6024` `"Kèm văn bằng bảo tồn đặc biệt của Hiệp hội NBTHK Tokyo..."`). Ignore Japanese-antique-only copy and invented live-viewer counters. *(Detailed CSS extraction for `1:5871` pending Figma MCP rate-limit reset / PNG export).*

#### 9. Auction Detail — Figma Node `1:6306`
- **Existing Route:** `/auctions/:id` (publicly viewable; bidding/deposit actions gated to authenticated `BUYER`)
- **Existing Page / Component:** [`AuctionDetailPage.tsx`](../../frontend/src/features/buyer/auction/AuctionDetailPage.tsx), with `auction-detail.css`, `ProductImage`, `Badge`, `Countdown`, `Modal`, `mapConditionLabel`, `mapRoleLabel`.
- **Related API & Hooks:**
  - `auctionApi.getAuctionDetail(id)`, `auctionApi.getAuctionBids(id)`, `sprintBApi.getProductDetails(productId)`
  - For `BUYER`: `auctionApi.buyerGetWallet()`, `policyApi.getMyAcceptances()`, `policyApi.getPolicyByCode("AUCTION_RULES")`, `profileApi.getAddresses()`, `auctionApi.buyerLockDeposit(id)`, `auctionApi.buyerPlaceBid(id, { amount, idempotencyKey })`, `auctionApi.buyerBuyNow(id)`, `orderApi.buyerAuctionCheckout(id, ...)`
  - Hooks: `useParams()`, `useLab()`, `useUser()`, `useNavigate()`, `requestVersion` race guard, 5s polling + `visibilitychange` refresh, server `clockOffset`.
- **Existing Business Actions:** Server-synced countdown + anti-sniping note (`+3 phút` in final 10 mins), reserve price met indicator, wallet available balance readout, `AUCTION_RULES` policy acceptance check before 10% deposit lock, bid placement validating `val >= auction.nextMinBid` & blocking `highestOwnBid`, Buy Now modal ONLY when `biddingOpen && auction.buyNowPrice > 0`, 24h Winner VNPAY checkout form when `SOLD && isUserWinner && !paid`, live anonymized bid history (`maskedBidderName`, `isOwnBid`).
- **What Can Be Reused:** `requestVersion` guard, `clockOffset` sync, 5s polling effect, `highestOwnBid` self-outbid prevention (`QA-004`), `policyApi` rule check, winner checkout form, Buy Now confirmation modal.
- **Requires UI Changes:** Layout overhaul of `.auction-detail-layout`, image showcase + multi-image support if needed, bid feed card, bidding console panel, reserve/countdown visual hierarchy per Figma `1:6306`.
- **Integration Risks:** Overriding polling/focus state during typing (`bidAmount`), breaking `highestOwnBid` guard (`torii-demo-browser.mjs` / `QA-004`), or breaking seller/non-buyer observation view.
- **Missing / Unsupported Design Features:** **CRITICAL KNOWN ISSUE (XML-verified in `1:6306`):** Figma includes `Quick Increment Pill Buttons` (`1:6493`: 3 fixed pills `1:6497/1:6499/1:6501` + decrement/increment buttons `1:6510/1:6517`), `Live Bidding History Micro-Table` (`1:6414`), and `Buy It Now Option` (`1:6533`). Prompt states *"Auction Detail must not impose invented bidding steps or buy-now availability."* **Action:** Quick-bid helpers (if rendered) **must compute dynamically strictly as `minBid + k * auction.minIncrement`** from backend data (zero hardcoded constants), `highestOwnBid` stays blocked, and Buy Now renders **strictly** when `biddingOpen && auction.buyNowPrice && auction.buyNowPrice > 0`. *(Detailed CSS extraction for `1:6306` pending Figma MCP rate-limit reset / PNG export).*

---

### Group D — Seller Workspace & Consignments

*(Architecture Note: Currently, Seller screens #10–#14 all live inside `/seller/*` rendered by `SellerWorkspace.tsx` via `?tab=inventory|consignment|orders|finance` and native `<Modal>` dialogs. Mapping #10–#14 cleanly avoids inventing unnecessary separate routes unless desired as aliases to tabs/drawers.)*

#### 10. Seller Center — Figma Node `1:9733`
- **Existing Route:** `/seller` (and `/seller/*`, protected by `<Guard roles={["SELLER"]} />`)
- **Existing Page / Component:** [`SellerWorkspace.tsx`](../../frontend/src/features/seller/SellerWorkspace.tsx) + subcomponents [`SellerOrderList.tsx`](../../frontend/src/features/seller/orders/SellerOrderList.tsx) & [`SellerFinanceOverview.tsx`](../../frontend/src/features/seller/finance/SellerFinanceOverview.tsx).
- **Related API & Hooks:**
  - Parallel `Promise.allSettled`: `sprintBApi.getInventory()`, `sprintCApi.getMyConsignmentRequests()`, `orderApi.getSellerOrders()`, `orderApi.getSellerPayouts()`, `auctionApi.buyerGetWallet()`.
  - Hooks: `useLab()`, `useUser()`, `useSearchParams()` (`?tab=`), `useCallback()`.
- **Existing Business Actions:** KYC verification alert banner + shortcut to `/seller/onboarding`, 4 interactive drill-down KPI metric cards (`Vật phẩm trong kho`, `Đơn chờ xác nhận`, `Doanh thu giải ngân` via `sumPaidPayouts`, `Hồ sơ ký gửi & Uy tín`), 4 workspace tabs (`inventory`, `consignment`, `orders`, `finance`), manual Refresh trigger, `"Thêm sản phẩm mới"` CTA.
- **What Can Be Reused:** `Promise.allSettled` loader (graceful partial error without zeroing payouts — uses `settledRevenueDisplay === undefined ? "Chưa có dữ liệu" : money(...)`), `?tab=` URL sync, KYC alert banner, `SellerOrderList`, `SellerFinanceOverview`, `sumPaidPayouts`.
- **Requires UI Changes:** Redesign workspace header, KPI cards, tab bar, inline order/finance cards into a unified design-system layout per Figma `1:9733`.
- **Integration Risks:** Breaking `/seller?tab=orders` or `/seller?tab=finance` URL query contract (tested by `torii-route-browser.mjs:32`, `Shell.tsx:158`, `OrderListPage.tsx:12`).
- **Missing / Unsupported Design Features:** **XML-verified in `1:9733`:** `1280px` Warm Washi Seller layout (`Top Curatorial Banner & Quick Actions` `1:9736`, `Compact 4-Card Performance Matrix` `1:9761`, `'Việc Cần Xử Lý Ngay'` action callouts `1:9827`, and `Dual Split View: Recent Products & Consignments` `1:9886`). Exclude any unimplemented analytics charts; drive the 4 KPI tiles strictly from real `products.length`, `awaitingOrderCount`, `sumPaidPayouts`, and `consignments.length` / `sellerScore`. *(Detailed CSS extraction for `1:9733` pending Figma MCP rate-limit reset / PNG export).*

#### 11. My Products — Figma Node `1:10103`
- **Existing Route:** `/seller` (`?tab=inventory`, sub-tabs `FIXED` / `CONSIGNMENT`)
- **Existing Page / Component:** [`ProductList.tsx`](../../frontend/src/features/seller/products/ProductList.tsx) mounted inside `SellerWorkspace.tsx`.
- **Related API & Hooks:**
  - `sprintBApi.getInventory()`, `sprintBApi.pauseProduct(id, nextPaused)` (`handlePauseToggle` in `SellerWorkspace.tsx`).
- **Existing Business Actions:** Sub-filter `FIXED` vs `CONSIGNMENT`, search by name/category/serial, moderation status filter (`ALL`, `APPROVED`, `PENDING`, `REJECTED`), inventory breakdown (`available`, `stock`, `reserved + allocated`, `sold`), custody readiness label (`isVerifiedNexusCustody`), pause/unpause toggle, `"Chỉnh sửa"` (`setEdit(p)`), `"Mở ký gửi đấu giá"` (`setAuctionReqProduct(p)` gated on non-consigned `CONSIGNMENT` products).
- **What Can Be Reused:** Filtering, search, stock math (`available(p)`), `consignedProductIds` check, rejection reason display.
- **Requires UI Changes:** Table/card visual restyling matching Figma `1:10103` with responsive table/mobile card collapse (`overflow = 0` at `320px`).
- **Integration Risks:** Collapsing table actions on mobile without preserving accessible buttons or removing rejection notes/custody badges.
- **Missing / Unsupported Design Features:** **XML-verified in `1:10103`:** Features `Status Tabs Strip` (`1:10130`), `Product Structured Table Matrix` (`1:10176`), `Editorial Pagination Footer Bar` (`1:10471`), and `Japanese Heritage Seal Footnote` (`1:10498` — omit/replace Japan-only copy). Optional deep-link `/seller/products` can alias `<SellerWorkspace />` locked to `inventory` tab while preserving `?tab=inventory`. *(Detailed CSS extraction for `1:10103` pending Figma MCP rate-limit reset / PNG export).*

#### 12. Create / Edit Product — Figma Node `1:9424`
- **Existing Route:** Triggered from `/seller` (`edit !== undefined` renders `<Modal>` containing `ProductCreateForm`)
- **Existing Page / Component:** [`ProductCreateForm.tsx`](../../frontend/src/features/seller/products/ProductCreateForm.tsx).
- **Related API & Hooks:**
  - `sprintBApi.getCategories()` (with retry on failure), `sprintBApi.createProduct(payload)`, `sprintBApi.resubmitProduct(id, payload)`, `sprintBApi.submitRevision(id, payload)` (when `product.moderation === "APPROVED"`).
  - Helpers: `readImage` (`lab/ui`), `DEMO_PRODUCT_IMAGES`.
- **Existing Business Actions:** Listing type switch (`FIXED` vs `CONSIGNMENT` — create only), dynamic active categories from DB, strict validation (`FIXED`: desc `25–250` chars, `3–10` images; `CONSIGNMENT`: desc `>=15` chars, `>=1` image, `stock=1`), approved-product restricted revision mode (`isApprovedEdit` locks category change and calls `submitRevision`), image URL + local file upload + sample fill helper, previous `rejectionNote` display.
- **What Can Be Reused:** All 3 API save paths (`createProduct`, `submitRevision`, `resubmitProduct`), category fetch/retry, validation limits, `isApprovedEdit` field locks.
- **Requires UI Changes:** Replace `inputStyle` inline objects with `ui-kit.css` (`FormField`, `Input`, `Textarea`, `Select`, `Button`), clean image uploader grid per Figma `1:9424`.
- **Integration Risks:** Relaxing description length (`25–250`) or image count (`3–10`) client validation or allowing category mutation on `APPROVED` edits causes backend `400`/`409` failures.
- **Missing / Unsupported Design Features:** **XML-verified in `1:9424`:** 2-column form (`Section 1: Thông tin cơ bản` `1:9448`, `Section 2: Hình ảnh` `1:9496`, `Section 3: Tình trạng` `1:9542` on left `768px`; `Section 4: Giá bán & Tồn kho` `1:9586`, `Section 5: Tùy chọn niêm yết & Ký gửi` `1:9632` on right `368px`). Must keep `FIXED` vs `CONSIGNMENT` validation rules & `submitRevision` category lock intact, and drop any Figma wording implying automatic consignment enrollment without separate consignment submission (`ConsignmentModal`). *(Detailed CSS extraction for `1:9424` pending Figma MCP rate-limit reset / PNG export).*

#### 13. Create Consignment — Figma Node `1:10569`
- **Existing Route:** Triggered from `/seller` (`auctionReqProduct !== null` renders `<Modal>` containing `ConsignmentModal`)
- **Existing Page / Component:** [`ConsignmentModal.tsx`](../../frontend/src/features/seller/consignment/ConsignmentModal.tsx).
- **Related API & Hooks:**
  - `sprintCApi.createConsignmentRequest(product.id, { serviceType, expectedPrice, note })`
  - Hook: `useId()`, `useLab()`.
- **Existing Business Actions:** Select model `ONLINE` ("Ký gửi Trực tuyến") vs `PREMIUM` ("Ký gửi Lưu kho Cao cấp (Torii)"), input Seller `expectedPrice` (`min=100000`, `step=100000`, noted only as reference while Auction Staff sets official valuation/reserve), optional `note`, submit and switch Seller workspace to `?tab=consignment`.
- **What Can Be Reused:** Complete form submission, radio fieldset accessibility, honest policy copy explaining Auction Staff determines valuation/reserve/buyNow.
- **Requires UI Changes:** Visual restyle of radio cards, inputs, helper callout box, and CTA footer to match Figma `1:10569`.
- **Integration Risks:** Changing payload keys (`serviceType`, `expectedPrice`, `note`) breaks `sprintCApi.createConsignmentRequest`.
- **Missing / Unsupported Design Features:** **CRITICAL KNOWN ISSUE VERIFIED IN FIGMA `1:10569`:** XML confirms Step 3 (`1:10697`) hardcodes **`"200.000 đ / bước bid (Tiêu chuẩn)"`** (`1:10729`) + toggleable Reserve Price (`1:10735`), and Step 4 (`1:10771`) explicitly reads **`"(Dựa trên giá khởi điểm sau khi trừ 8% phí sàn nếu chốt)"`** (`1:10852`)! Prompt explicitly warns *"Seller Consignment contains unverified 8% commissions, durations and suggested pricing rules."* **Action:** **Strip all `8%` commission claims, hardcoded `200.000 đ` increments, reserve toggles, and fixed duration guarantees**; keep only `serviceType` (`ONLINE` / `PREMIUM`), Seller's reference `expectedPrice`, `note`, and clear disclosure that official `ApprovedFeePolicy`, reserve, starting price, and increment are set by Auction Staff. *(Detailed CSS extraction for `1:10569` pending Figma MCP rate-limit reset / PNG export).*

#### 14. My Consignments — Figma Node `1:10936`
- **Existing Route:** `/seller?tab=consignment`
- **Existing Page / Component:** Consignment tab section inside [`SellerWorkspace.tsx`](../../frontend/src/features/seller/SellerWorkspace.tsx) (lines `496-686`), also mounting `ProductList kind="CONSIGNMENT"`.
- **Related API & Hooks:**
  - `sprintCApi.getMyConsignmentRequests()`, `sprintCApi.acceptProposal(reqId, proposalId)`, `sprintCApi.rejectProposal(reqId, proposalId, feedback)`, `sprintCApi.submitInboundShipment(reqId, tracking, carrier, notes)`.
- **Existing Business Actions:** Lists consignment requests with `serviceType`, `targetPrice`, `inboundTrackingNumber`, `status` & `VERIFIED_IN_VAULT` badges; renders `latestProposal` (`versionNumber`, `marketValuation`, `startingPrice`, `reservePrice`, `buyNowPrice`, `serviceFee` gated by `feePolicyStatus`, `appraiserNotes`); inline `"Chấp nhận đề xuất"` & `"Yêu cầu thẩm định lại"` (`>=10` chars reason) when `proposal.status === "SUBMITTED"`; inline inbound warehouse shipping form (`carrier`, `tracking`) when `PREMIUM && !physicalCustody && needsInbound`; `"Vật phẩm ký gửi đã đăng"` list below to start new consignment requests.
- **What Can Be Reused:** All proposal negotiation actions, inbound shipment form validation, `PENDING_POLICY` fee display masking (`torii-route-browser.mjs` forbids leaking raw `PENDING_POLICY` text!).
- **Requires UI Changes:** Extract Consignment tab JSX (`SellerWorkspace.tsx:496-686`) into a dedicated clean component (e.g. `features/seller/consignment/ConsignmentList.tsx`) matching Figma `1:10936` visual cards, stepper/badges, and spacing.
- **Integration Risks:** Exposing raw `"PENDING_POLICY"` enum text directly in DOM fails `torii-route-browser.mjs:113`; removing `needsInbound` form blocks `PREMIUM` warehouse custody E2E tests.
- **Missing / Unsupported Design Features:** **XML-verified in `1:10936`:** Structured collapsible row ledger (`Main Ledger View` `1:11026`, toggleable detail rows `1:11043`), plus static mock quote `1:11174` claiming `"Nếu giá gõ búa chạm mốc bảo lưu 3.500.000 đ, hệ thống tự động xác nhận ủy quyền giao dịch tức thì."` **Action:** Adopt clean expandable row/card UI without copying unverified auto-settlement threshold guarantees; keep real `latestProposal`, `PENDING_POLICY` masking, and `PREMIUM` inbound shipping controls. *(Detailed CSS extraction for `1:10936` pending Figma MCP rate-limit reset / PNG export).*
