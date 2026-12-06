# 5. UI Regression, Responsive & Functional Test Plan

**Purpose:** Verification gates for every redesign phase (Phases A–E) and final release sign-off (Phase F). Ensures zero business, security, responsive, accessibility, or Landing Page regressions.

---

## Mandatory Audit Classification Summary

- **Verified Existing Functionality:** Automated gates already present in the repository (`tsc --noEmit`, `vitest run`, `eslint src`, `tsc -b && vite build`, `mvn test`, `commerce-regression.mjs`, `torii-route-browser.mjs`, `torii-demo-browser.mjs`, `verify-database.sql`, orchestrated via `scripts/qa/run-regression.ps1`).
- **UI-Only Changes:** CSS/JSX visual updates across the 14 approved screens must pass all automated layout, leak-detection, accessible selector, and visual comparison checks across 7 viewports.
- **Required Functional Integration:** Browser E2E tests validate live API contracts (Cart mutation, Buy Now isolation, GHN shipping fee estimate, VNPay return verify, Order return/cancel, Auction deposit/bid/Buy Now, Seller KYC/product/consignment).
- **Unsupported Design Assumptions:** Negative UI assertions explicitly fail if banned Figma artifacts appear (bank transfer copy, `8%` fee text, sample GHN fees, buyer delivery-receipt button, raw `PENDING_POLICY`, duplicated order totals/actions).
- **Risks and Blockers:**
  1. **PowerShell 5.1 Runner Gotcha:** `scripts/qa/run-regression.ps1` must be invoked via **`pwsh -NoProfile -File .\scripts\qa\run-regression.ps1 -Mode ...`** (PowerShell 7+) because Windows PowerShell 5.1 fails on `npm notice` stderr under `$ErrorActionPreference = 'Stop'`.
  2. **Visual Diff Baseline:** Exact pixel comparison against Figma frames requires connecting the Figma plugin or exporting reference PNG frames first.

---

## 1. Per-Phase Static & Unit Gates (Run After Every Phase A–E)

Execute locally from `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`:

| Gate | Command | Required Pass Criteria |
| --- | --- | --- |
| TypeScript Check | `npm --prefix frontend run typecheck` | Exit code `0`, `0` type errors |
| ESLint Check | `npm --prefix frontend run lint` | Exit code `0`, `0` errors |
| Production Bundle Build | `npm --prefix frontend run build` | Exit code `0` (`tsc -b && vite build` clean) |
| Vitest Unit & Integrity Suite | `npm --prefix frontend test` | All test files pass, explicitly including `landing-integrity.test.ts`, `landing-session.test.ts`, `torii-entrance.test.ts`, `order-return-eligibility.test.ts`, `seller-payout-summary.test.ts`, `phase3-authorization-negative.test.ts`, `akatsuki-final-verification.test.ts` (note: 2 pre-existing `it.todo` entries in `main-flows.test.ts`) |
| Landing Page Isolation Check | `git status --short -- frontend/src/features/public/home frontend/src/lab/landingSession.ts public/landing-pages` | Completely empty (zero modifications) |

---

## 2. Automated Browser, Commerce & Route-Sweep Gates (Phase B–F)

Run the full isolated regression stack (uses isolated temporary PostgreSQL 17 port `5656`, Backend `8284`, Frontend `5284` — **never** touches Development PostgreSQL):

```powershell
pwsh -NoProfile -File .\scripts\qa\run-regression.ps1 -Mode Full
```

### Key Sub-Suites Covered by `-Mode Full`

1. **`commerce-regression.mjs` (`scripts/qa/commerce-regression.mjs`):**
   - Verifies `/cart` at **all 7 widths** (`320, 360, 390, 768, 1024, 1366, 1920`) has zero horizontal overflow (`overflow <= 1`) and submit button fits inside viewport.
   - Clicks `"Tiến hành đặt hàng"` at `320px` and reaches `/checkout`.
   - Verifies Buy Now (`?productId=...&qty=2`) sets `fromCart: false`, creates 1-item order, and preserves other seller's cart item on `/cart`.
   - *Selector Preservation Warning:* Redesign must preserve `"Thêm vào giỏ hàng"`, `"Tiến hành đặt hàng"`, `"Số lượng"`, `/Thanh toán khi nhận/`, and `"Xác nhận đặt hàng ngay"`.

2. **`torii-route-browser.mjs` (`54 routes × 7 widths = 378 measurements`):**
   - Captures screenshots and computes `scrollWidth - clientWidth` across `320×800`, `360×800`, `390×844`, `768×1024`, `1024×768`, `1366×768`, `1920×1080` across Public, Buyer, Seller, Staff (5 groups), and Admin actors.
   - Asserts `0` horizontal overflow issues, `0` uncaught `pageerror`, presence of visible `h1`/`h2`/`.empty` and `.product-grid > *` on `/products` & `/auctions`, and **zero text leaks** (`TODO`, `FIXME`, `PENDING_POLICY`, `StackTrace`, `NullPointerException`, `127.0.0.1`, `localhost`).

3. **Keyboard & Focus Accessibility Check (`TORII_BROWSER_KEYBOARD=true`):**
   - Verifies `Tab` / `Shift+Tab` / `Escape` navigation, visible `:focus-visible` outlines, and untouched landing gate entrance (`Space` on `#enter`, `Tab -> Enter` on `.entrance-stage > a.skip-link` to `/products`).

4. **Multi-Scenario Domain E2E (`torii-demo-browser.mjs` & `verify-database.sql`):**
   - Verifies JUnit (`145` backend tests), seeding, demo flows (bidding, self-outbid prevention, checkout, orders, seller flows), and DB invariant checks (`missing_winner_obligations=0`, `order_scope_mismatch=0`, `wallet_mismatch=0`, `locked_balance_mismatch=0`).

---

## 3. Targeted Manual / Playwright Verification Matrix for the 14 Redesigned Screens

In addition to `run-regression.ps1 -Mode Full`, verify each specific change zone cleanly after its phase:

| Phase / Screen | Specific Visual, Responsive & Business Edge Cases to Assert |
| --- | --- |
| **Phase A** (`Shell`, `tokens`, `ProductCard`) | `/` has NO app header/footer; `/products` renders proper header for Guest, Buyer (`cart` badge visible), Seller/Staff/Admin (`cart` badge hidden). Footer 3 columns wrap cleanly at `320px`. Untouched `/staff/*` & `/admin/*` screens remain visually clean without CSS collision. |
| **Phase B1** (Marketplace `1:7615`) | Category pills & search work cleanly; mobile filter drawer opens at `320px`/`390px`, traps Tab focus, closes on `Escape`; price error banner renders on `minPrice > maxPrice`; multi-category products show dynamic category names. |
| **Phase B2** (Product Detail `1:9201`) | Thumbnail gallery switches images cleanly; **no bank transfer text** anywhere; Seller viewing own item sees `"Quản lý trong Kênh Người Bán"`; `CONSIGNMENT` item shows Auction link instead of Cart/Buy Now; Buyer quantity `> available` is clamped. |
| **Phase B3** (Shopping Cart `1:8188`) | Simulated `GET /buyer/cart` or `PUT /buyer/cart/items/*` `500` error displays `role="alert"` + `"Thử lại"` button and disables mutating controls (`mockItems` never leaks in Real Mode). Shipping note reads `"Tính theo địa chỉ khi thanh toán"`. Zero overflow at `320px`. |
| **Phase C1** (Checkout `1:7329`) | Switching saved address refreshes `estimateShippingFee`; if address lacks `ghnDistrictId`/`ghnWardCode`, submit is disabled with prompt linking to `/account/profile?tab=addresses`; multi-seller cart shows Seller dropdown; VNPAY unavailable disables VNPAY submission with diagnostics; inline address fields collapse from 2 columns to 1 column cleanly below `640px`. |
| **Phase C2** (VNPay Return `1:6868`) | `PAYMENT_PENDING` triggers polling without claiming success prematurely; `PAID` shows success visual; `CANCELLED`/`FAILED` shows failure guidance; missing query params fall back to `torii.vnpay.order`. |
| **Phase C3** (My Orders `1:7056`) | **Deduplication check:** inspect each card DOM to verify total price appears once, tracking/shipping badge appears once, `"Chi tiết đơn"` CTA appears once. Verify all 6 filter tabs + Seller redirect to `/seller?tab=orders`. |
| **Phase C4** (Order Detail `1:6622`) | **No buyer receipt confirmation button** on any state (`CONFIRMED`, `SHIPPING`, `DELIVERED`, etc.). `"Hủy đơn hàng"` only visible in `PAYMENT_PENDING`/`AWAITING_SELLER`. `"Yêu cầu trả hàng / hoàn tiền (7 ngày)"` visible in `DELIVERED`/`COMPLETED` only when no non-`REJECTED` return exists. `"Mở VNPAY Sandbox"` disabled when `reservationExpiresAt` expired. |
| **Phase D1–D2** (Auctions `1:5871` & `1:6306`) | Minimum bid enforces `auction.nextMinBid` & displays real `auction.minIncrement`. Buy Now CTA hidden unless `biddingOpen && auction.buyNowPrice > 0`. Highest bidder sees leader notice and disabled Submit (`highestOwnBid`). Unaccepted `AUCTION_RULES` disables Lock Deposit. |
| **Phase E1–E5** (Seller `#10`–`#14`) | URL `?tab=inventory|consignment|orders|finance` persists across reload. KYC unverified banner links to `/seller/onboarding`. `ProductList` search bar & 5-column table fit cleanly inside `320px` container without page-level horizontal overflow. `ProductCreateForm` validates `25–250` desc + `3–10` images (`FIXED`) and locks category on `APPROVED` edit. `ConsignmentModal` shows zero invented `8%` fee / duration claims. `ConsignmentList` (`?tab=consignment`) handles `SUBMITTED` proposal Accept/Reject and `PREMIUM` inbound tracking submission without showing raw `PENDING_POLICY`. |

---

## 4. Final Phase F Sign-Off Criteria

Before marking the redesign complete:
1. `pwsh -NoProfile -File .\scripts\qa\run-regression.ps1 -Mode Full` exits `0` cleanly (all JUnit, Vitest, ESLint, Vite build, Playwright E2E, `commerce-regression`, `route-measurements`, and `verify-database.sql` checks pass).
2. Keyboard gate (`TORII_BROWSER_KEYBOARD=true node scripts/torii-route-browser.mjs`) passes on Landing + redesigned routes.
3. No secret leaks, no test-carrier mocks enabled in production UI, and `git diff` touches **only** approved frontend styling/component files (`0` changes to `backend/` or Landing Page files).
