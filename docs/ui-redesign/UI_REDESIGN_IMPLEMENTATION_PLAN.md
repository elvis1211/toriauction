# 3. UI Redesign Implementation Plan (Phased & Non-Breaking)

**Target:** Safely apply the 14 approved Figma frames to Torii's existing React + TypeScript frontend without touching Landing Pages, Backend, DB, or verified business logic.

> **Figma Inspection & Theme Strategy Gate Before Coding:**
> 1. **Figma Quota Coverage:** High-fidelity `get_design_context` code + layout was extracted directly for **6/14 frames** (`1:7615`, `1:9201`, `1:8188`, `1:7329`, `1:6868`, `1:7056`), while structural `get_metadata` XML trees were extracted for all remaining **8/14 frames** (`1:6622`, `1:5871`, `1:6306`, `1:9733`, `1:10103`, `1:9424`, `1:10569`, `1:10936`) before the Starter plan MCP rate limit was reached (`mcp_rate_limit_paywall`). Exported PNGs or quota reset can supply fine pixel details for those 8 frames before Phase C4/D/E execution, while Phase A–C3 already have complete Figma token & component context.
> 2. **CRITICAL DESIGN PARADIGM DECISION (Light Warm Washi vs Existing Dark Theme):** The inspected Figma design uses a **Warm Washi Light Editorial Gallery palette** (canvas `#fbf9f5`, card `#ffffff`, panels `#f5f3ef`/`#efeeea`/`#eae8e4`, charcoal ink `#1b1c1a`, umber `#59413e`, crimson `#941d17`, gold `#775a19`/`#ffdea5`; fonts `Plus Jakarta Sans` + `JetBrains Mono`), whereas Torii's existing `DESIGN.md` / `tokens.css` / Landing Page / Staff / Admin use Dark Ink (`#07090e`, `#111827`, `#e11d48`).
>    - **Recommended Safe Strategy:** Scope the Warm Washi theme explicitly (e.g., `data-torii-theme="washi"` container / dedicated `styles/washi-theme.css` tokens) onto the **14 redesigned Buyer/Auction/Seller routes + shared App Header/Footer chrome when visiting those routes**, leaving `/` (`LandingEntrance` / `KageLanding`), `/landing-fallback`, and out-of-scope `/staff/*` & `/admin/*` dark surfaces completely untouched with zero contrast regressions!

---

## Mandatory Audit Classification Summary

- **Verified Existing Functionality:** All 14 screen workflows, API adapters, form validations, RBAC `<Guard>` boundaries, idempotency keys, polling timers, and responsive 7-viewport baselines are verified working in source.
- **UI-Only Changes:** Unified styling tokens/classes, component extraction out of monolithic files (e.g., `Discovery.tsx`, `SellerWorkspace.tsx`), `ui-kit.css` adoption, semantic responsive grids (replacing inline `"1fr 1fr"` and inline hex values), and Figma-matched typography/cards/spacing.
- **Required Functional Integration:** Zero backend changes; frontend components continue passing the exact request/response DTOs and keeping fallback/error/loading states intact.
- **Unsupported Design Assumptions:** Rejected Figma artifacts (bank transfers on Product Detail, 8% consignment commissions/durations, fixed auction steps or unverified Buy Now, sample GHN fees, duplicated My Orders fields, unauthorized receipt confirmation, Japan-antiques-only copy) are explicitly excluded during implementation.
- **Risks and Blockers:** CSS cascade collision between `lab/styles.css` (used by untouched Staff/Admin/Auth/Landing routes) and new redesigned styles; accidental breaking of Playwright selectors (`commerce-regression.mjs`, `torii-route-browser.mjs`).

---

## Dependency Graph & Recommended Execution Order

```text
[Gate 0: Figma Access/Exports + Clean Baseline Run (`run-regression.ps1 -Mode Full`)]
        │
        ▼
[Phase A: Shared Design System, Shell Chrome & Shared UI Primitives]
  (Scope: tokens.css, typography.css, ui-kit.css, shared/ui, ProductCard, Shell header/footer)
  (Untouched: LandingEntrance, KageLanding, FallbackLanding, KageReference, Staff/Admin styles)
        │
        ├──────────────────────────────┬──────────────────────────────┐
        ▼                              ▼                              ▼
[Phase B: Buyer Browse & Cart]   [Phase D: Auctions]        [Phase E: Seller Workspace]
  1. Marketplace (1:7615)          8. Auction Market (1:5871) 10. Seller Center (1:9733)
  2. Product Detail (1:9201)       9. Auction Detail (1:6306) 11. My Products (1:10103)
  3. Shopping Cart (1:8188)                                   12. Create/Edit Prod (1:9424)
        │                                                     13. Create Consign (1:10569)
        ▼                                                     14. My Consignments (1:10936)
[Phase C: Transactional Checkout & Orders]
  4. Checkout (1:7329) -> 5. VNPay Return (1:6868)
  6. My Orders (1:7056) -> 7. Order Detail (1:6622)
        │                              │                              │
        └──────────────────────────────┴──────────────────────────────┘
                                       │
                                       ▼
[Phase F: Full Responsive (7 widths), Functional, Accessibility & Landing Integrity Regression]
```

**Why this order is safest:**
1. **Phase A first** establishes shared tokens and `.torii-*` / `.ak-*` layout primitives *additively* without mutating `.button` / `.panel` defaults relied on by untouched Staff & Admin workspaces.
2. **Phase B before Phase C**: Marketplace → Product Detail → Cart → Checkout forms one linear Playwright journey (`commerce-regression.mjs`), so locking card/button contracts in Phase B lets Checkout/Orders build cleanly on shared `OrderSummary` / badge patterns.
3. **Phase D in parallel/after B**: Auction Marketplace shares `Catalog` (`Discovery.tsx`) and `ProductCard` with Phase B; `AuctionDetailPage.tsx` has strict timing/polling logic that benefits from isolated testing.
4. **Phase E independent of C**: Seller workspace (`?tab=inventory|consignment|orders|finance`) shares status badges (`StatusBadge`, `Badge`) with Phase A/C and decomposes `SellerWorkspace.tsx` (745 lines) safely without affecting Buyer checkout.
5. **Phase F after every phase + final sign-off**: Prevents regression drift and verifies Landing Page SHA-256 integrity (`landing-integrity.test.ts`).

---

## Detailed Phase Breakdown

### Phase A — Shared Design System & Application Shell (Foundation)
- **Target Files:** New additive `frontend/src/styles/washi-theme.css` (or scoped `[data-torii-theme="washi"]` variable overrides over `tokens.css`), `typography.css`, `ui-kit.css`, `shared/ui/index.tsx`, `shared/presentation/statusMapper.ts`, `lab/ui.tsx` (`ProductCard`, `PageHead`, `Modal`, `Empty`), `lab/Shell.tsx` (header/trust-strip/footer).
- **Verified Figma Token Set to Encode:**
  - Surface scale: `#fbf9f5` (canvas), `#ffffff` (elevated card), `#f5f3ef` (warm panel), `#efeeea` (image stage/pill), `#eae8e4` (micro-bar/table head), `#e4e2de` (muted control).
  - Ink & Accent scale: `#1b1c1a` (primary ink), `#30312e` (`#f2f0ed` inverse pill), `#59413e` (secondary ink), `#8c716d` (muted), `#941d17` (Torii Crimson), `#775a19` / `#ffdea5` (gold badge), `#dbdad6` / `#e0bfba` (dividers).
  - Fonts: `Plus Jakarta Sans` + `JetBrains Mono` (verify Vietnamese diacritic coverage cleanly before bundling/loading).
- **Rules & Constraints:**
  - **DO NOT break `lab/Shell.tsx:83-89`:** When `location.pathname === "/"`, Shell must render *only* `{demoBanner}<Outlet />` with no header/footer and keep dark `#07090e` root backdrop.
  - **Scoped Washi Theme Policy:** Wrap the 14 redesigned Buyer/Auction/Seller routes in a `washi` theme class/attribute rather than overwriting global `:root` dark colors used by `/staff/*`, `/admin/*`, `/landing-fallback`, and `lab/styles.css`.
  - **Shell Redesign Guard:** Preserve all 5 role nav structures (Guest, Buyer, Seller, Staff, Admin), cart counter pill (`canShop`), unread notification badge, `MOCK_MODE` Lab drawer trigger, keyboard `Escape` closing for mobile menu, and `aria-label` attributes.
  - **Figma Prototype Noise Exclusion:** Do NOT copy `"TOKYO: 15:42 JST"` / `"USD/VND: 25,410"` tickers (`1:7615`), Japanese-only blurbs (`1:9366`), or `"CHẾ ĐỘ XEM MẪU"` preview bars (`1:6871`) into Shell/Page headers.
  - **Shared Components to Build/Upgrade:**
    - Upgrade `ProductCard` to match Figma's warm white card frame, `#efeeea` media container, subtle hairline/shadow, dynamic category & countdown micro-labels, and `JetBrains Mono` / tabular figures without losing `.product-card` / `.product-art` / `.product-grid > *` structure expected by QA scripts.
    - Add a `ConfirmModal` / reusable `SectionCard` / `EmptyState` wrapper consistent with `ui-kit.css`.

### Phase B — Buyer Marketplace (`1:7615`), Product Detail (`1:9201`), Shopping Cart (`1:8188`)
- **Step B1 — Marketplace (`Discovery.tsx` split):**
  - Recommended clean refactor (non-breaking): extract `Catalog` into `features/buyer/discovery/CatalogPage.tsx` (re-exported cleanly from `Discovery.tsx` so `AppRouter.tsx` never breaks).
  - Redesign search bar, quick category pills (populated dynamically from active categories & `productPool`), responsive filter sidebar/drawer, sort bar, pagination, and empty/error states per Figma `1:7615`.
  - Verify multi-category framing in headers/placeholders (never Japanese-antiques-only).
- **Step B2 — Product Detail (`Discovery.tsx` split):**
  - Extract `ProductDetail` into `features/buyer/discovery/ProductDetailPage.tsx` (re-exported from `Discovery.tsx`).
  - Redesign thumbnail gallery, specification `<dl>`, seller verification trust block, consignment notice, and action buttons per Figma `1:9201`.
  - Keep **exact** text labels `"Thêm vào giỏ hàng"`, `"Mua ngay"`, `"Số lượng"` (`aria-label`), stock bounds `[1, avail]`, role restrictions (`isOwnProduct`, `isOtherSeller`, `isOperationalRole`), and COD/VNPay-only payment note (**no bank transfer text**).
- **Step B3 — Shopping Cart (`CartPage.tsx`):**
  - Replace all inline `style={{ ... }}` in `CartPage.tsx` with responsive layout CSS matching Figma `1:8188`.
  - Keep `inFlight` lock, `controlsDisabled`, error alert + `"Thử lại"`, no mock-item fallback in Real Mode, `"Tính theo địa chỉ khi thanh toán"`, and `"Tiến hành đặt hàng"` button state.

### Phase C — Checkout (`1:7329`), VNPay Result (`1:6868`), My Orders (`1:7056`), Order Detail (`1:6622`)
- **Step C1 — Checkout (`CheckoutPage.tsx`):**
  - Refactor inline panels/inputs into structured responsive cards (replacing `"1fr 1fr"` inline grids that tighten at 320px) matching Figma `1:7329`.
  - Keep **every** functional guard: saved address selection, `deliveryCodesReady` check, `estimateShippingFee` live quote + retry, seller split selector, `readOnly={shippingRequired}` on address text fields, `vnpayUnavailable` diagnostics, `pendingCheckoutKey` sessionStorage idempotency, `"Xác nhận đặt hàng ngay"` / `"Đặt hàng và chuyển sang VNPAY"`.
  - Display live `verifiedFee` — **zero sample GHN fees**.
- **Step C2 — VNPay Return (`VNPayReturn.tsx`):**
  - Restyle result card, status pill (`StatusBadge`), metadata rows, and CTA group per Figma `1:6868`.
  - Preserve `verifyVNPayReturn` server verification, `PAYMENT_PENDING` 4s polling (`10` retries), and `RECONCILIATION_REQUIRED` messaging.
- **Step C3 — My Orders (`OrderListPage.tsx`):**
  - Redesign filter tabs and order summary cards per Figma `1:7056`.
  - **Deduplicate per Known Issue #1:** One total amount (`totalAmount`), one shipping/tracking status block (`.order-list-shipping-badge` + tracking string cleanly once), one `"Chi tiết đơn"` CTA button. Preserve Seller redirect to `/seller?tab=orders`.
- **Step C4 — Order Detail (`OrderDetailPage.tsx`):**
  - Redesign 5-step progress visualization, item list, shipping card, return history list, and sticky summary aside per Figma `1:6622`.
  - **Enforce Known Issue #4:** Do **NOT** add any buyer receipt/delivery confirmation button unless supported by an authorized workflow — retain strictly `canCancel`, `canRequestOrderReturn`, `"Mở VNPAY Sandbox"`, and `"Cập nhật trạng thái"`.

### Phase D — Auction Marketplace (`1:5871`), Auction Detail (`1:6306`)
- **Step D1 — Auction Marketplace (`Catalog` `auctions={true}`):**
  - Style auction header, status pills (`ALL`, `SCHEDULED`, `LIVE`, `ENDED`, `SOLD`, `UNSOLD`, `RELISTED`), live countdown cards per Figma `1:5871`.
- **Step D2 — Auction Detail (`AuctionDetailPage.tsx`):**
  - Replace inline styles in artwork showcase, provenance `<dl>`, bid feed, countdown banner, deposit warning card, bid form, Buy Now modal, and winner checkout form per Figma `1:6306`.
  - **Enforce Known Issue #5:** Bid input uses strictly `auction.minIncrement` & `auction.nextMinBid` (`highestOwnBid` blocks self-outbidding; rule acceptance check stays enforced; Buy Now renders ONLY when `biddingOpen && auction.buyNowPrice > 0`). Preserve `requestVersion` race protection, 5s polling, and `clockOffset`.

### Phase E — Seller Center (`1:9733`), My Products (`1:10103`), Create/Edit Product (`1:9424`), Create Consignment (`1:10569`), My Consignments (`1:10936`)
- **Step E1 — Seller Workspace Decomposition (`SellerWorkspace.tsx`):**
  - Keep `/seller` + `?tab=inventory|consignment|orders|finance` URL contract (`AppRouter.tsx` & `torii-route-browser.mjs`). Extract Consignment section (`lines 496-686`) into `features/seller/consignment/ConsignmentList.tsx` while keeping `SellerWorkspace` as orchestrator.
  - Redesign Seller header, KYC status banner, 4 KPI metric cards (`sumPaidPayouts` preserved), and tab bar per Figma `1:9733`.
- **Step E2 — My Products (`ProductList.tsx`):**
  - Redesign search bar (replacing fixed `width: "300px"`), moderation filter, sub-tab `FIXED`/`CONSIGNMENT`, and responsive product rows/cards (no horizontal overflow at `320px`) per Figma `1:10103`.
- **Step E3 — Create/Edit Product (`ProductCreateForm.tsx`):**
  - Migrate `inputStyle` inline styles to `FormField` / `Input` / `Textarea` / `Select` / `Button` matching Figma `1:9424`. Keep exact `FIXED` vs `CONSIGNMENT` field rules, `getCategories()`, and `isApprovedEdit` locks (`submitRevision`).
- **Step E4 — Create Consignment (`ConsignmentModal.tsx`):**
  - Redesign `ONLINE` vs `PREMIUM` selection cards and expected price form per Figma `1:10569`.
  - **Enforce Known Issue #3:** Strip any unverified `8%` commission numbers, auction duration claims, or invented pricing formulas from Figma.
- **Step E5 — My Consignments (`ConsignmentList.tsx`):**
  - Redesign consignment cards, appraisal proposal breakdown (`marketValuation`, `startingPrice`, `reservePrice`, `buyNowPrice`, `serviceFee`), inline accept/re-appraise controls, and `PREMIUM` inbound warehouse shipping panel per Figma `1:10936`. Keep `feePolicyStatus === "PENDING_POLICY"` text masked in UI.

### Phase F — Verification & Regression Gate
- Executed after each phase and in full at completion (detailed in [`UI_REGRESSION_TEST_PLAN.md`](UI_REGRESSION_TEST_PLAN.md)).
