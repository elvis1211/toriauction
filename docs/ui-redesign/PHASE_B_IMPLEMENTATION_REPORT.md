# TORII — Phase B Implementation Report
## Buyer Marketplace, Product Detail & Shopping Cart

**Date:** 2026-11-20  
**Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`  
**Scope Executed:** **Phase B ONLY** — Marketplace (`/products`), Product Detail (`/products/:id`), and Shopping Cart (`/cart`). Checkout, VNPay Result, Orders, Auction Detail, and Seller Center were **not** started.  
**Figma Source:** `https://www.figma.com/design/ZMAMK19tQTVTkEkBo3uNt6/Untitled?node-id=0-1` (Frames `1:7615`, `1:9201`, `1:8188`).

---

## 1. Exact List of Created & Modified Files

### Created Files (2)
1. `frontend/src/styles/washi-phase-b.css` — Phase B stylesheet (`645` lines), 100% scoped under `[data-torii-theme="washi"]`, implementing the Figma layouts for Marketplace (`1:7615`), Product Detail (`1:9201`), and Shopping Cart (`1:8188`).
2. `frontend/tests/phase-b-buyer-ui.test.ts` — Automated contract & CSS isolation test suite verifying Washi selector scoping and preservation of Discovery/Cart API hooks, concurrency locks, and honest payment/shipping copy.

### Modified Files (4)
1. `frontend/src/App.tsx` — Imported `./styles/washi-phase-b.css` after `./styles/washi-theme.css`.
2. `frontend/src/styles/washi-theme.css` — Added `!important` on `[data-torii-theme="washi"] .washi-label` (fixing legacy global label contrast override) and refined the `1200px` / `1400px` header nav spacing so logged-in Buyer accounts with 7 nav links fit cleanly at `1280px`.
3. `frontend/src/features/buyer/discovery/Discovery.tsx` — Rebuilt the presentation of `Catalog` (Marketplace mode `!auctions`) and `ProductDetail` (`/products/:id`) in Warm Washi while preserving `Catalog` (`auctions={true}`) shared behavior, all API calls, URL query sync, price range validation, mobile filter drawer focus-trap, and RBAC/stock guards.
4. `frontend/src/features/buyer/cart/CartPage.tsx` — Rebuilt Shopping Cart (`/cart`) presentation in Warm Washi using the Figma `8+4` column layout, `ProductImage`, touch-friendly quantity stepper, and sticky Order Summary card while preserving all `cartApi` mutations, `inFlight` mutex, `controlsDisabled`, invalid-item gating, and honest shipping copy.

### Explicitly Untouched Areas
- **Landing Page:** `LandingEntrance.tsx`, `KageLanding.tsx`, `FallbackLanding.tsx`, `public/landing-pages/**` — **0 edits** (verified by `landing-integrity.test.ts`).
- **Out-of-Scope Screens:** `/auctions/:id`, `/checkout`, `/checkout/vnpay-return`, `/orders`, `/orders/:id`, `/seller/*`, `/staff/*`, `/admin/*`, `/login*`, `/register*`, `/wallet`, `/account/profile` — **0 edits**.
- **Backend / Database / Migrations / Sibling Repos (`Nexus`, `Nexus-Personal-Lab`):** **0 edits**.

---

## 2. Marketplace Implementation Details (`/products` — Figma `1:7615`)

- **Editorial Header:** Washi breadcrumb (`TORII / MARKETPLACE`), `Plus Jakarta Sans` SemiBold `h1` (`Chợ vật phẩm`), and live dynamic count pill (`${unfilteredPoolCount} sản phẩm sẵn sàng` — no fabricated counts).
- **12-Column Responsive Workspace:**
  - On desktop (`>= 1280px`): Sticky left refinement console (`272px` white Washi card `"Bộ lọc tuyển chọn"` with `"THIẾT LẬP LẠI"`, dynamic Category select, Condition select, Min/Max Price inputs, Sort select) + right main area with search bar, dynamic multi-category quick pills, result bar, `.product-grid` (3 columns desktop / 2 tablet / 1 mobile), and Washi pagination.
  - On mobile/tablet (`< 768px`): Search input + `"Bộ lọc"` trigger opening the existing keyboard-accessible `#catalog-filter-drawer` (with focus trap and `Escape` close) restyled in Washi `#FBF9F5` light surfaces.
- **Product Cards:** Preserved `.product-grid > *` and `ProductCard` (`lab/ui.tsx`) restyled under `[data-torii-theme="washi"]` with `4:3` `#EFEEEA` image trays, white category pills, hover vermilion border/arrow, and `JetBrains Mono` `tabular-nums` prices.
- **States:** Washi-styled loading (`role="status"`), error (`role="alert"` + `"Thử lại"`), invalid price range alert (`.catalog-price-error` + `"Đặt lại khoảng giá"`), and empty states (`<Empty>` + `"Xóa tất cả bộ lọc"`).

---

## 3. Product Detail Implementation Details (`/products/:id` — Figma `1:9201`)

- **Top Breadcrumb Micro-Bar:** `#F5F3EF` warm strip showing `MARKETPLACE / {category} / {name}` + dynamic item reference (`Mã SP: {p.serial || p.id.slice(0, 8).toUpperCase()}` — no hardcoded `LOT-JP-8832-EDO`).
- **Asymmetric 12-Column Showcase (`7 + 5` on `>= 1024px`, stacked below):**
  - **Left Column (`7 cols`):** `#EFEEEA` rounded visual stage with `ProductImage`, multi-image counter pill (`01 / 04`), interactive thumbnail grid with `#941D17` active ring (`aria-pressed`), and `#F5F3EF` Product Description card (`Mô tả sản phẩm`).
  - **Right Column (`5 cols`):**
    - Category/Kind mono pill + dynamic stock indicator + `h1` title + moderation/paused status badges.
    - `#FFFFFF` Monetary Valuation card (`GIÁ BÁN NIÊM YẾT` + `#720004` `JetBrains Mono` price).
    - `#FFFFFF` Core Specifications table (`THÔNG TIN CỐT LÕI` header in `#EAE8E4`, alternating `#FFFFFF` / `#F5F3EF` rows for brand, physical condition, sale kind, custody, serial, seller name + score, and role-aware stock breakdown).
    - Purchase card with accessible `<label htmlFor="product-detail-qty">Số lượng</label>`, `-` / `<input aria-label="Số lượng" type="number" />` / `+` stepper strictly clamped `[1, avail]`, Vermilion `"Thêm vào giỏ hàng"` CTA, and Sumi dark `"Mua ngay"` CTA.
    - Honest COD & VNPay policy notice (`washi-detail-policy-card`) — zero mention of bank transfer, zero fabricated certificates.
    - Role/state notice cards for `CONSIGNMENT` (linking to `/auctions/:id` or `/auctions`), `isOwnProduct`, `isOtherSeller || isOperationalRole`, and `!canBuyerPurchase`.
- **Related Products:** Preserved `"Có thể bạn cũng yêu thích"` section with `.product-grid`.

---

## 4. Shopping Cart Implementation Details (`/cart` — Figma `1:8188`)

- **Header:** Breadcrumb (`MARKETPLACE / GIỎ HÀNG`), `h1` (`Giỏ hàng mua sắm`), and dynamic mono item count (`(01 sản phẩm)`).
- **12-Column Responsive Layout (`8 + 4` on `>= 1024px`, stacked below):**
  - **Left Column (`8 cols`):**
    - Invalid-item warning banner (`washi-cart-alert`, `role="alert"`) when `hasInvalidItem` is true.
    - Desktop `#EAE8E4` column header (`SẢN PHẨM`, `ĐƠN GIÁ`, `SỐ LƯỢNG`, `TẠM TÍNH` on a `5/2/3/2` grid so the quantity stepper never clips).
    - White `#FFFFFF` item cards using `ProductImage` inside `#EFEEEA` thumbnail frames, neutral fallback category `"Sản phẩm Torii"`, unit price, `-` / `<input type="number">` / `+` quantity stepper gated by `controlsDisabled || item.invalid || item.available <= 0`, line subtotal (`money(item.price * item.q)`), and `"Xóa"` button (`disabled={controlsDisabled}`).
    - `#F5F3EF` honest order note reminding buyers that cart items are checked against live seller stock and GHN shipping is calculated at checkout.
  - **Right Column (`4 cols`):** Sticky `#FFFFFF` Order Summary card with `#EAE8E4` header `"Tóm tắt đơn hàng"`, subtotal, honest shipping line (`Tính theo địa chỉ khi thanh toán`), `#720004` `JetBrains Mono` total, full-width Vermilion `"Tiến hành đặt hàng"` button (`disabled={hasInvalidItem || controlsDisabled || items.length === 0}`), and `"Tiếp tục khám phá sản phẩm"` outline link.

---

## 5. Reused Phase A Washi Components & Tokens

- Reused all Phase A CSS custom properties (`--washi-bg`, `--washi-card`, `--washi-warm`, `--washi-tray`, `--washi-bar`, `--washi-border`, `--washi-ink`, `--washi-ink-secondary`, `--washi-vermilion`, `--washi-vermilion-hover`, `--washi-gold`, `--font-washi-sans`, `--font-washi-mono`).
- Reused Phase A utility & primitive classes (`.washi-h1`, `.washi-body`, `.washi-body-sm`, `.washi-micro-label`, `.washi-mono`, `.washi-tabular`, `.washi-label`, `.washi-btn`, `.washi-btn-primary`, `.washi-btn-secondary`, `.washi-btn-outline`, `.washi-badge`).
- Reused `WashiShell` (unchanged route boundary in `washiScope.ts`).
- Reused existing domain & presentation components (`ProductCard`, `ProductImage`, `Empty`, `Badge`, `money`, `mapConditionLabel`, `mapModerationStatus`).

---

## 6. Figma Visual Comparisons & Intentional Business-Safe Deviations

| Frame | Matched from Figma | Intentionally Excluded / Adapted for Torii Reality |
|---|---|---|
| Marketplace (`1:7615`) | Warm Washi `#FBF9F5` canvas, left sticky refinement console, `#FFFFFF` cards on `#EFEEEA` trays, `Plus Jakarta Sans` + `JetBrains Mono`, `#941D17` accents | Excluded hardcoded Japanese-antiques-only categories, `1,248` / `+34 LOTS` fabricated counters, Tokyo clock, and USD/VND ticker; retained dynamic DB categories and Torii search/filter/sort semantics |
| Product Detail (`1:9201`) | Top `#F5F3EF` breadcrumb micro-bar, `7+5` gallery/spec split, `#FFFFFF` valuation card with `#720004` mono price, striped `#FFFFFF`/`#F5F3EF` spec table, `#F5F3EF` description & policy cards | Excluded unsupported `"chuyển khoản ngân hàng"` copy (kept COD & VNPay only), excluded static `LOT-JP-8832-EDO` / `CHI TIẾT 100% MACRO WABI-SABI` / Kintsugi claims; added dynamic stock stepper and full role/consignment guards |
| Shopping Cart (`1:8188`) | `8+4` column layout, `#EAE8E4` table header, `#FFFFFF` item cards with `#EFEEEA` square thumbnails, `#F5F3EF` note card, sticky `#FFFFFF` summary card with `#EAE8E4` header | Replaced `"TÚI ĐỒ DI SẢN"` / `"HIỆN VẬT DI SẢN"` with neutral `"GIỎ HÀNG"` / `"SẢN PHẨM"`; kept interactive quantity stepper (instead of locked `1`) and honest `"Tính theo địa chỉ khi thanh toán"` (no fake GHN fee) |

---

## 7. API & Business Behavior Preserved

- **Marketplace:** `sprintBApi.getPublicProducts(undefined, page, 100)` pagination loop, URL query-param synchronization (`q`, `category`, `condition`, `minPrice`, `maxPrice`, `sort`, `page`), `invalidPriceRange` / `invalidPriceValue` validation, `APPROVED` + `!paused` + `FIXED` filtering, mobile filter drawer focus-trap.
- **Product Detail:** `sprintBApi.getProductDetails(id)`, `cartApi.addToCart(id, safeQty)`, `auctionApi.getAuctions()` lookup for `CONSIGNMENT`, `isOwnProduct`, `isOperationalRole`, `isOtherSeller`, `canBuyerPurchase`, `[1, avail]` quantity clamping, guest redirect to `/login?next=/products/:id`, `"Mua ngay"` redirect to `/checkout?productId=...&qty=...`.
- **Shopping Cart:** `cartApi.getCart()`, `cartApi.updateQuantity()`, `cartApi.removeFromCart()`, `inFlight` ref mutex preventing concurrent duplicate mutations, `controlsDisabled`, `hasInvalidItem` checkout block, zero silent fallback to mock items in Real Mode, `"Thử lại"` error recovery.

---

## 8. Real Test Commands & Observed Results

Executed from `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`:

| Command | Result | Observed Output |
|---|---|---|
| `npm --prefix frontend run typecheck` | **PASS** | `tsc --noEmit` exited with code `0` (0 errors) |
| `npm --prefix frontend test` | **PASS** | `17/17` test files passed (`193 passed \| 2 todo (195)`), including `tests/landing-integrity.test.ts` (4/4), `tests/washi-theme-scope.test.ts` (4/4), and `tests/phase-b-buyer-ui.test.ts` (3/3) |
| `npm --prefix frontend run lint` | **PASS** | `eslint src` exited with code `0` (0 errors, 0 warnings) |
| `npm --prefix frontend run build` | **PASS** | `tsc -b && vite build` succeeded in `4.11s` (`dist/assets/index-*.css` `110.35 kB`, `Discovery-*.js` `29.82 kB`, `CartPage-*.js` `8.59 kB`) |

---

## 9. Browser Screenshots & Responsive Findings

Executed Playwright headless Chrome against Vite (`VITE_USE_MOCK_API=true` on `http://127.0.0.1:4181`):

- **Console & Page Errors:** `0` console errors, `0` page errors.
- **Responsive Matrix (20/20 PASS):**
  - `/products` across `320`, `375`, `768`, `1024`, `1280`, `1920`: `overflowPx: 0` on all 6 viewports.
  - `/products/:id` across `320`, `375`, `768`, `1024`, `1280`, `1920`: `overflowPx: 0` on all 6 viewports.
  - `/cart` across `320`, `375`, `768`, `1024`, `1280`, `1920`: `overflowPx: 0` on all 6 viewports.
  - `/auctions` shared-component smoke check at `1280` & `375`: `overflowPx: 0`, `3` auction cards rendered cleanly.
- **Functional Flows Verified (3/3 PASS):**
  - **Marketplace:** `4` initial cards rendered, invalid price range (`minPrice > maxPrice`) showed `.catalog-price-error`, unmatched search showed `<Empty>`, search clear restored results, mobile filter drawer opened at `375px` and closed on `Escape`.
  - **Product Detail & Cart:** `/products/non-existent-id-999` displayed `"Không tìm thấy sản phẩm"`, guest `"Thêm vào giỏ hàng"` redirected to `/login?next=/products/p1`, logged-in Buyer (`buyer@nexus.lab`) added product to cart (cart badge updated to `1`), `/cart` displayed item + `"Tính theo địa chỉ khi thanh toán"` + `"Tiến hành đặt hàng"`, and removing item transitioned cleanly to `"Giỏ hàng trống"`.
  - **Landing Page & Auctions Smoke:** `/` had `hasWashiRoot: false`; `/auctions` rendered `3` auction cards cleanly.
- **Visual Defects Caught & Fixed During Inspection:**
  1. Legacy global `label` rule washed out sidebar filter labels and `"Số lượng"` label -> fixed with `!important` Washi ink tokens.
  2. Cart quantity stepper `+` button clipped in `6/2/2/2` grid at `1280px` -> adjusted desktop cart grid to `5/2/3/2` with compact `32px/44px/32px` stepper.
  3. Logged-in Buyer header (7 nav links) crowded the search box at `1280px` -> adjusted `1200px`/`1400px` header padding and nav link sizing.

---

## 10. Mock-Mode vs. Real-Backend Verification

- **Verified in Mock Mode (`VITE_USE_MOCK_API=true`):**
  - All Phase B UI rendering, responsive layouts (`320px–1920px`), Marketplace search/filter/price-error/mobile-drawer flows, Product Detail guest redirect / 404 / add-to-cart flows, Cart display / remove / empty-state flows, and Auctions/Landing smoke checks.
- **Not Executed Against Live Spring Boot Backend / PostgreSQL in This Turn:**
  - Live `sprintBApi.getPublicProducts`, `sprintBApi.getProductDetails`, and `cartApi.getCart` / `updateQuantity` / `removeFromCart` HTTP round-trips against Spring Boot + PostgreSQL (`scripts/qa/run-regression.ps1 -Mode Full`) were **not** run in this turn because backend/DB services were not started and no backend code or API contracts were modified.
  - **Unverified Live-Backend Risk:** Real-API latency states, live server-side cart `validationMessage` payloads, and `CONSIGNMENT` live auction lookup should be exercised when the full backend stack is brought up for end-to-end QA (e.g., after Phase C Checkout/VNPay or during full regression).

---

## 11. Remaining UI / Functional Issues

- **Phase C–E Pages Still Transitional:** `/checkout`, `/checkout/vnpay-return`, `/orders`, `/orders/:id`, `/auctions/:id`, and `/seller/*` still use their existing dark inline cards on top of the `#FBF9F5` Washi canvas (intentional and scheduled for Phases C, D, and E).
- **Auction List (`/auctions`) Layout:** Shared `Catalog` styling now renders `/auctions` cleanly in Washi light surfaces, while the dedicated Auction Marketplace redesign (`1:5871`) remains deferred to Phase D.

---

## 12. Readiness Assessment for Phase C

**Status: READY FOR PHASE C (PENDING USER APPROVAL)**

- All 3 Phase B Buyer screens (`/products`, `/products/:id`, `/cart`) match the approved Figma Washi designs (`1:7615`, `1:9201`, `1:8188`), pass `typecheck`, `193` Vitest unit tests, `eslint`, `vite build`, and headless Chrome verification across all 6 viewports (`320px–1920px`) with zero console/page errors and zero regressions to Landing Page or Auctions.
- Phase C (Checkout & VNPay Payment Result) has **not** started and awaits authorization.
