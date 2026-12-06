# 2. Existing Frontend Repository Audit

**Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`  
**Audit Date:** 2026-11-20  
**Scope:** Read-only inspection of `frontend/src`, `DESIGN.md`, `PRODUCT.md`, `package.json`, `frontend/tests`, and `scripts/`.

---

## Mandatory Audit Classification Summary

- **Verified Existing Functionality:** React 19 + TypeScript + Vite (`react-router-dom` v7, `lucide-react`) application with a mature RBAC `<Guard roles group />`, dual Real-API + Lab-Mock architecture (`USE_MOCK` / `MOCK_MODE`), strict landing page isolation (`/`, `/landing-fallback`, `kage-nexus.html`), and recent Round-2/3 functional hardenings (GHN address/quote integration on Checkout, Cart error handling, Login `next` param + double-submit guard, Order return eligibility, Seller payout bucket aggregation).
- **UI-Only Changes:** Consolidating fragmented CSS & inline styles into a single cohesive token/component system (`tokens.css` + `ui-kit.css` + `components.css` + scoped feature CSS), removing inline hex literals (`#111827`, `#162032`, `#e11d48`) in feature TSX files, fixing `.eyebrow` violations vs `DESIGN.md` craft floor, and aligning layout spacing/hierarchy to Figma once visual specs are inspected.
- **Required Functional Integration:** Every redesigned screen must stay wired to `httpClient.ts`, `orderApi.ts`, `auctionApi.ts`, `cartApi.ts`, `sprintBApi.ts`, `sprintCApi.ts`, `profileApi.ts`, `policyApi.ts`, and `useLab()`/`useUser()`.
- **Unsupported Design Assumptions:** The repo has **no Tailwind CSS build pipeline** (only bespoke `.ak-*` and `.bg-slate-*` utility shims in CSS) and **zero Staff/Admin Figma approval** (all 20 Staff/Admin/duplicate Figma frames are excluded).
- **Risks and Blockers:** Heavy reliance on legacy `lab/styles.css` (3,251 lines) with hardcoded test selectors (`torii-route-browser.mjs`, `commerce-regression.mjs`) means CSS refactoring must migrate incrementally without breaking global layout selectors used by Staff, Admin, Public pages, or Landing pages.

---

## 1. Project Stack & Build / Test Tooling

From [`package.json`](../../package.json) and [`frontend/package.json`](../../frontend/package.json):
- **Runtime Dependencies:** `react` `^19.2.0`, `react-dom` `^19.2.0`, `react-router-dom` `^7.9.0`, `lucide-react` `^0.468.0`. (Notice: **no Tailwind, no UI library** such as MUI/AntD/Radix).
- **Dev Tooling:** Vite `^7.2.0`, TypeScript `~5.9.3`, ESLint `^9.39.0`, Vitest `^3.2.0`, Playwright `^1.56.0`, Prettier `^3.9.10`.
- **Scripts (`frontend/package.json`):**
  - `dev` / `preview`: `127.0.0.1:5184`
  - `build`: `tsc -b && vite build`
  - `typecheck`: `tsc --noEmit`
  - `test`: `vitest run`
  - `lint`: `eslint src`
  - `test:e2e`: `node tests/e2e/e2e-actor-flows.mjs`
- **Full Regression Orchestrator:** `scripts/qa/run-regression.ps1` (Note: works under `pwsh` 7+; Windows PowerShell 5.1 stops on `npm notice` stderr unless guarded).

---

## 2. Routing, Landing Page Isolation & RBAC Architecture

Verified in [`AppRouter.tsx`](../../frontend/src/app/router/AppRouter.tsx) and [`Shell.tsx`](../../frontend/src/lab/Shell.tsx):

### 2.1 Untouchable Landing Page Layer (CRITICAL RULE #1)
- `/` renders `<LandingEntrance />` (`features/public/home/LandingEntrance.tsx`) using an isolated sandboxed iframe (`/landing-pages/torii-entrance.html`) + `<KageLanding />` (`public/landing-pages/kage-nexus.html`).
- `/landing-fallback` renders `FallbackLanding.tsx`; `/kage-reference` renders `KageReference.tsx`.
- Protected by [`landing-integrity.test.ts`](../../frontend/tests/landing-integrity.test.ts) (SHA-256 asset & font checks + WebGL script verification) and `torii-route-browser.mjs` keyboard Space/Enter entrance gates.
- **`Shell.tsx:83-89` bypasses the header/footer completely when `location.pathname === "/"`** — therefore redesigning `Shell` header/footer or the 14 feature screens must **never modify** `LandingEntrance.tsx`, `KageLanding.tsx`, `FallbackLanding.tsx`, `KageReference.tsx`, `landingSession.ts`, or `public/landing-pages/**`.

### 2.2 Public, Shared, Buyer, Seller & Internal Routes
- **Public Commerce Routes:** `/products`, `/products/:id` (`DemoDetailPath`), `/auctions`, `/auctions/:id`. (Legacy redirects: `/buyer/products`, `/buyer/auctions`).
- **Buyer-Only Commercial Routes (`<Guard roles={["BUYER"]} />`):** `/cart`, `/checkout`, `/checkout/vnpay-return`, `/buyer/payment/vnpay-return`. (Includes special pre-auth VNPay return state retention in `Shell.tsx:30-32` + `BuyerLogin.tsx:39-40`).
- **Buyer & Seller Shared History (`<Guard roles={["BUYER", "SELLER"]} />`):** `/orders` (Seller auto-redirects to `/seller?tab=orders`), `/orders/:id` (`DemoDetailPath`), `/wallet`.
- **Seller-Only Workspace (`<Guard roles={["SELLER"]} />`):** `/seller/onboarding`, `/seller/profile`, `/seller/*` (`SellerWorkspace` managing `?tab=inventory|consignment|orders|finance` + modals).
- **Out-of-Scope Workspaces (MUST REMAIN FUNCTIONALLY & VISUALLY INTACT):** `/staff/*` (5 specialized centers + `StaffHub`), `/admin/*` (`AdminWorkspace`, `PolicyWorkspace`), `/login*`, `/register*`, `/verify-otp`, `/account*`, `/notifications`, `/about`, `/help`, `/policies`, `/auction-rules`.

### 2.3 Navigation & Shell (`Shell.tsx`)
- Dynamic role-based navigation links: Guest, `BUYER`, `SELLER`, `STAFF`, `ADMIN`.
- Cart count badge shown only when `!user || user.role === "BUYER"` (`canShop`).
- Demo banner rendered when `VITE_TORII_DEMO === "true"`.
- Global Trust Strip (`4` pillars) and Footer (`3` link columns + Lab trigger if `MOCK_MODE`).
- Mobile hamburger menu drawer with `Escape` key closing & focus management.

---

## 3. Design System, CSS Layers & Fragmentation Audit

**Core Finding:** `frontend/src/App.tsx` imports 4 global CSS files (`styles/global.css`, `lab/styles.css`, `styles/components.css`, `styles/ui-kit.css`) while `features/` add per-page CSS (`catalog.css`, `auction-detail.css`) plus heavy inline styles.

| Layer | File(s) | Current Role & Tokens | Conflicts / Debt |
| --- | --- | --- | --- |
| Token & Base Layer | `styles/tokens.css`, `typography.css`, `global.css` | `--color-surface-root: #07090e`, `--color-surface-panel: #111827`, `--color-surface-elevated: #162032`, `--color-accent-vermilion: #e11d48`, `--space-1..16`, `.tabular-nums`, `.h1-title..body-small` | Cleanly aligned with `DESIGN.md`, **but underused** — most Buyer/Seller pages repeat hex colors inline (`#111827`, `#94a3b8`) instead of variables/classes. |
| Legacy Lab CSS | `lab/styles.css` (3,251 lines) | Defines `:root` with DIFFERENT palette (`--surface: #0c1116`, `--accent: #e0231c`), `.button`, `.panel`, `.product-card`, `.product-grid`, `.buyer-cart-layout`, `.checkout-layout`, `.order-detail-layout`, `.detail-grid`, `.site-header`, `.site-footer`, `.trust-strip`, `dialog` | Massive global styles; button padding (`16px 22px`) & colors (`#e0231c`) differ from `tokens.css` (`#e11d48`) and `ui-kit.css` (`.ak-btn`). |
| Utility Shim CSS | `styles/components.css` (360 lines) | Hand-written Tailwind-like classes (`.bg-slate-900/90`, `.p-6`, `.grid-cols-2`) | Used in Auth/Staff/Admin screens; incomplete subset of utility classes. |
| Standard UI Kit | `shared/ui/index.tsx` + `styles/ui-kit.css` (363 lines) | Accessible primitives: `Button`, `FormField`, `Input`, `Textarea`, `Select`, `PasswordInput`, `StatusBadge`, `ak-section-card` | Clean dark-mode accessible kit (`:focus-visible`, `role="alert"`), currently **unused** in `CartPage`, `CheckoutPage`, `OrderListPage`, `OrderDetailPage`, `AuctionDetailPage`, and `SellerWorkspace`! |
| Presentation Mapping | `shared/presentation/statusMapper.ts` | Converts raw backend enums (`OrderStatus`, `ShippingStatus`, `PaymentLifecycleState`, `Moderation`, `Condition`, `Role`) to user-safe Vietnamese text (`stripTechnicalCodes`) | Well-tested and safe — should be reused across ALL 14 redesigned screens (eliminating remaining `lab/ui.tsx` raw `labels` gaps where applicable). |
| Craft Floor Gaps (`DESIGN.md`) | `Discovery.tsx`, `CartPage.tsx`, `CheckoutPage.tsx`, `VNPayReturn.tsx`, `OrderListPage.tsx`, `OrderDetailPage.tsx`, `SellerWorkspace.tsx`, `AuctionDetailPage.tsx` | Several pages still render `<p className="eyebrow">` / small uppercase kickers (`CheckoutPage:284`, `CartPage:149`, `VNPayReturn:133`, `OrderListPage:52`, `ProductDetail:743`, `SellerWorkspace:198`, `AuctionDetailPage:276`), which `DESIGN.md:57` explicitly deprecates ("Tuyệt đối không dùng Kicker / Eyebrow"). Card layouts also occasionally nest `.panel` boxes inside `.panel` boxes (`DESIGN.md:59`). | Easy UI-only cleanup once verified against Playwright scripts and Figma frames. |

---

## 4. API Adapters, State Hooks & Domain Coupling

1. **`useLab()` & `useUser()` (`lab/store.ts`, `lab/context.tsx`)**: Global session, demo/mock engine (`USE_MOCK` / `MOCK_MODE`), `notify(msg)`, `now` clock, `signIn()`, `run()`. Every redesigned screen must keep `USE_MOCK` compatibility if mock/unit tests depend on it (`akatsuki-final-verification.test.ts`), while keeping Real Mode primary (`!USE_MOCK`).
2. **`services/api/*` Contracts**:
   - `sprintBApi.ts`: public catalog (`getPublicProducts`, `getProductDetails`), categories (`getCategories`), seller inventory/moderation (`getInventory`, `createProduct`, `resubmitProduct`, `submitRevision`, `pauseProduct`).
   - `cartApi.ts`: `getCart`, `addToCart`, `updateQuantity`, `removeFromCart`.
   - `orderApi.ts`: `getProviderStatus`, `estimateShippingFee`, `buyerCheckout`, `findCheckout`, `buyerAuctionCheckout`, `getBuyerOrders`, `getBuyerOrderById`, `initVNPayPayment`, `verifyVNPayReturn`, `cancelBuyerOrder`, `createReturnRequest`, `getBuyerReturns`, `getSellerOrders`, `getSellerOrderById`, `confirmSellerOrder`, `rejectSellerOrder`, `processSellerCancellation`, `createSellerShipmentLabel`, `syncSellerShipment`, `getSellerPayouts`, `getSellerReturns`, `confirmSellerReturnReceipt`.
   - `auctionApi.ts`: `getAuctions`, `getAuctionDetail`, `getAuctionBids`, `buyerGetWallet`, `buyerLockDeposit`, `buyerPlaceBid`, `buyerBuyNow`.
   - `sprintCApi.ts`: `createConsignmentRequest`, `getMyConsignmentRequests`, `acceptProposal`, `rejectProposal`, `submitInboundShipment`.
   - `profileApi.ts` & `policyApi.ts`: `getAddresses`, `isDefaultAddress`, `getGhnAddressOptions`, `getMyAcceptances`, `getPolicyByCode("AUCTION_RULES")`.

---

## 5. Responsive & Accessibility Baseline Audit

- **Latest Baseline Verification:** Current codebase includes responsive fixes for `.buyer-cart-layout`, `.checkout-layout`, `.auction-detail-layout`, `.order-detail-layout`, `.order-list-shipping-badge`, and Seller/Profile grids (passing `320`, `360`, `390`, `768`, `1024`, `1366`, `1920` widths in `run-regression.ps1` route sweep).
- **Remaining Structural UI Risks During Redesign:**
  - `ProductList.tsx:57` uses hardcoded `width: "300px"` on the search `<input>`, and `ProductList.tsx:86` renders a 5-column HTML `<table>` wrapped in `.table-wrap` (`overflowX: "auto"`).
  - `ProductCreateForm.tsx:239, 280` and `CheckoutPage.tsx:338, 410` use hardcoded inline `gridTemplateColumns: "1fr 1fr"` — on `320px`–`360px` mobile screens this squeezes inputs/buttons unless converted to responsive CSS classes (`minmax(min(100%, 240px), 1fr)` or media queries).
  - `SellerFinanceOverview.tsx:74` uses a 6-column HTML `<table>` inside `.table-wrap`.
  - Any redesign must keep `:focus-visible` outlines (`2px solid #e11d48`), `role="alert"` / `role="status"` live regions, modal keyboard Escape & focus return, and `tabular-nums` on every price/countdown/ID.
