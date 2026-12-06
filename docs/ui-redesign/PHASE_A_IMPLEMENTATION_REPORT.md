# TORII — Phase A Implementation Report
## Scoped Washi Design System & Shared App Shell

**Date:** 2026-11-20  
**Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`  
**Scope Executed:** **Phase A ONLY** (Scoped Washi theme, typography, reusable Washi UI primitives, and conditional Washi Shared App Shell). Phases B–F page redesigns were NOT started.  
**Figma Source:** `https://www.figma.com/design/ZMAMK19tQTVTkEkBo3uNt6/Untitled?node-id=0-1` (14 approved Buyer/Auction/Seller frames).

---

## 1. Exact List of Created & Modified Files

### Created Files (5)
1. `frontend/src/shared/theme/washiScope.ts` — Route-scope predicate (`isWashiRoute`, `normalizePathname`, `getWashiThemeAttribute`) strictly gating the 14 approved Buyer/Auction/Seller routes.
2. `frontend/src/styles/washi-theme.css` — Complete Washi design system stylesheet (`1,138` lines), 100% scoped under `[data-torii-theme="washi"]`.
3. `frontend/src/shared/ui/WashiPrimitives.tsx` — Typed reusable Washi UI primitives (`WashiCard`, `WashiButton`, `WashiBadge`, `WashiMicroLabel`, `WashiField`).
4. `frontend/src/shared/ui/WashiShell.tsx` — Figma-inspired Washi Shared App Shell (skip link, role-aware micro-bar, sticky glass header with functional search, role-aware navigation, cart badge, user profile/avatar/logout or guest login/register CTA, responsive mobile drawer with Escape/route auto-close, trust strip, and 3-column footer).
5. `frontend/tests/washi-theme-scope.test.ts` — Unit test suite verifying positive/negative route scoping, pathname normalization, and CSS selector isolation (no un-scoped `:root`, `html`, or `body` rules).

### Modified Files (4)
1. `frontend/index.html` — Added Google Fonts stylesheet `<link>` for `Plus Jakarta Sans` (400, 500, 600, 700) and `JetBrains Mono` (400, 500, 600, 700), while preserving local `/fonts/be-vietnam-pro/fonts.css` untouched.
2. `frontend/src/App.tsx` — Imported `./styles/washi-theme.css` after `./styles/ui-kit.css`.
3. `frontend/src/shared/ui/index.tsx` — Re-exported `./WashiPrimitives`.
4. `frontend/src/lab/Shell.tsx` — Added conditional rendering of `<WashiShell />` when `isWashiRoute(location.pathname)` is `true`, keeping `/` Landing Page bypass and all non-Washi dark routes 100% unchanged, and sharing the existing `labModal` cleanly across both shells.

### Explicitly Untouched Areas
- **Landing Page:** `LandingEntrance.tsx`, `KageLanding.tsx`, `FallbackLanding.tsx`, `public/landing-pages/**`, `public/fonts/be-vietnam-pro/**` — **0 edits** (verified by `landing-integrity.test.ts` SHA-256 checks).
- **Backend & Database:** `backend/**` — **0 edits**.
- **Sibling Repositories:** `Nexus` and `Nexus-Personal-Lab` — **0 edits**.
- **Phase B–F Pages:** No business logic, API services, RBAC guards, or page internals were modified.

---

## 2. Components Created or Modified

| Component / Module | File | Role |
|---|---|---|
| `isWashiRoute` / `normalizePathname` / `getWashiThemeAttribute` | `frontend/src/shared/theme/washiScope.ts` | Deterministic route-to-theme boundary for the 14 approved screens |
| `WashiCard` | `frontend/src/shared/ui/WashiPrimitives.tsx` | White (`#FFFFFF`), Warm (`#F5F3EF`), and Tray (`#EFEEEA`) surface card primitive |
| `WashiButton` | `frontend/src/shared/ui/WashiPrimitives.tsx` | Primary (Vermilion `#941D17`), Secondary (`#30312E`), Outline, Ghost, Danger button primitive with loading spinner |
| `WashiBadge` | `frontend/src/shared/ui/WashiPrimitives.tsx` | Monospace status badge (`neutral`, `info`, `success`, `warning`, `gold`, `danger`, `vermilion`) |
| `WashiMicroLabel` | `frontend/src/shared/ui/WashiPrimitives.tsx` | Uppercase tracked `JetBrains Mono` technical micro-label |
| `WashiField` | `frontend/src/shared/ui/WashiPrimitives.tsx` | Accessible form field wrapper with label, required marker, hint, and `role="alert"` error message |
| `WashiShell` | `frontend/src/shared/ui/WashiShell.tsx` | Scoped Washi application chrome for all 14 approved routes |
| `Shell` (modified) | `frontend/src/lab/Shell.tsx` | Delegates Washi routes to `<WashiShell />` while keeping `/` and Dark Shell routes intact |

---

## 3. Theme Isolation Strategy

1. **Attribute-Based Root Scoping (`[data-torii-theme="washi"]`):**
   - Every token (`--washi-*`), typography rule, layout style, primitive class (`.washi-*`), `.ak-*` override, and transitional compatibility rule in `washi-theme.css` is strictly nested under `[data-torii-theme="washi"]`.
   - Zero global `:root`, `html`, or `body` overrides exist in `washi-theme.css` (enforced by automated unit test in `frontend/tests/washi-theme-scope.test.ts`).
2. **Route-Scoped Shell Delegation:**
   - `Shell.tsx` retains `if (location.pathname === "/") return ...` as the very first branch, guaranteeing the Landing Page never mounts any shell or Washi attribute.
   - Only when `isWashiRoute(location.pathname)` returns `true` does `Shell.tsx` mount `<WashiShell />` (which sets `data-torii-theme="washi"` on its wrapper).
   - All non-Washi routes (`/landing-fallback`, `/kage-reference`, `/staff/*`, `/admin/*`, `/login*`, `/internal/login`, `/register`, `/account/profile`, `/wallet`, `/notifications`, `/seller/onboarding`, `/seller/profile`, `/about`, `/help`, `/policies`, `/auction-rules`, `/demo`) continue rendering the original Dark Shell (`header.site-header` / `footer.site-footer`) with zero style leakage.
3. **Transitional Contrast Safety for Un-Migrated Pages (Phases B–E):**
   - Several Phase B–E pages (`CartPage`, `CheckoutPage`, `OrderListPage`, `OrderDetailPage`, `AuctionDetailPage`, `SellerWorkspace`) still use inline dark-theme styles (e.g., `background: var(--color-surface-panel, #111827); color: #fff`).
   - `[data-torii-theme="washi"]` deliberately does **not** globally overwrite `--color-surface-panel`, `--color-surface-elevated`, or `--color-text-primary`, preventing unreadable white-on-white text inside those dark inline panels until Phases B–E migrate them to Washi surfaces.

---

## 4. Figma Design Fidelity Notes

- **Matched from Figma (`ZMAMK19tQTVTkEkBo3uNt6`):**
  - Core Washi surface palette: `#FBF9F5` canvas, `#FFFFFF` cards, `#F5F3EF` warm secondary surfaces, `#EFEEEA` tray, `#EAE8E4` micro-bar, `#DBDAD6` / `#E0BFBA` borders.
  - Sumi Ink & Torii Vermilion accents: `#1B1C1A` primary ink, `#30312E` dark pill (`#F2F0ED` inverse text), `#59413E` secondary ink, `#8C716D` muted ink, `#941D17` vermilion CTA (hover `#720004`), `#775A19` / `rgba(255,222,165,0.5)` gold status tone.
  - Typography: `Plus Jakarta Sans` (with `"Be Vietnam Pro"` Vietnamese fallback) + `JetBrains Mono` with `tabular-nums` for prices/counters/badges.
  - Sticky `80px` desktop glass header (`rgba(251, 249, 245, 0.92)` + `backdrop-filter: blur(12px)`), `鳥居` vermilion brand seal + `TORII`, embedded search field, cart icon with vermilion badge, `#720004` avatar initials, and responsive 3-column footer.
- **Intentionally Excluded Prototype-Only Figma Elements (Per Business Logic Preservation Rules):**
  - Excluded `VI / JA` language toggle (no i18n subsystem exists).
  - Excluded hardcoded `"TOKYO: 15:42 JST"` clock and `"USD/VND: 25,410"` FX rate ticker.
  - Replaced Japanese-antiques-only copy with accurate multi-category Vietnamese Torii marketplace copy.
  - Preserved all role-aware navigation links (`BUYER`, `SELLER`, `STAFF`, `ADMIN`, Guest) and `MOCK_MODE` Personal Lab trigger.

---

## 5. Screens / Routes Affected

### Washi Theme Active (14 Approved Scope Routes)
- `/products` & `/products/:id`
- `/cart`
- `/checkout`, `/checkout/vnpay-return`, `/buyer/payment/vnpay-return`
- `/orders` & `/orders/:id`
- `/auctions` & `/auctions/:id`
- `/seller`, `/seller/products`, `/seller/orders`, `/seller/auctions`, `/seller/finance` (and `/seller?tab=*`)

### Explicitly Preserved in Original Theme (Unaffected)
- `/` (Landing Page — no shell)
- `/landing-fallback`, `/kage-reference`
- `/staff`, `/staff/*`
- `/admin`, `/admin/*`
- `/login`, `/login/buyer`, `/login/seller`, `/internal/login`, `/register`
- `/account/profile`, `/wallet`, `/notifications`
- `/seller/onboarding`, `/seller/profile`
- `/about`, `/help`, `/policies`, `/auction-rules`, `/demo`

---

## 6. Regression Commands Executed & Actual Results

### 1. Frontend Static & Unit Verification
Executed from `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`:

| Command | Result | Observed Output |
|---|---|---|
| `npm --prefix frontend run typecheck` | **PASS** | `tsc --noEmit` exited with code `0` (0 errors) |
| `npm --prefix frontend test` | **PASS** | `16` test files passed (`190 passed \| 2 todo (192)`), including `tests/landing-integrity.test.ts` (4/4) and `tests/washi-theme-scope.test.ts` (4/4) |
| `npm --prefix frontend run lint` | **PASS** | `eslint src` exited with code `0` (0 errors, 0 warnings) |
| `npm --prefix frontend run build` | **PASS** | `tsc -b && vite build` succeeded in `5.60s` (`dist/assets/index-*.css` `86.83 kB`) |

### 2. Headless Browser Visual, Responsive & Functional Verification
Executed Playwright headless Chrome against live Vite dev server (`VITE_USE_MOCK_API=true` on `http://127.0.0.1:4179`):

- **Console & Page Errors:** `0` console errors, `0` page errors.
- **Theme Isolation (5/5 PASS):**
  - `/` — `hasWashiRoot: false`, `hasDarkHeader: false`, `hasWashiHeader: false` (Landing Page 100% intact).
  - `/login` — `hasWashiRoot: false`, `hasDarkHeader: true`, `hasWashiHeader: false` (Original Dark Shell intact).
  - `/about` — `hasWashiRoot: false`, `hasDarkHeader: true`, `hasWashiHeader: false` (Original Dark Shell intact).
  - `/products` — `hasWashiRoot: true`, `hasWashiHeader: true`, computed background `rgb(251, 249, 245)` (`#FBF9F5`), computed font `"Plus Jakarta Sans", "Be Vietnam Pro", ...`.
  - `/auctions` — `hasWashiRoot: true`, `hasWashiHeader: true`, computed background `rgb(251, 249, 245)` (`#FBF9F5`).
- **Responsive Viewport Matrix (24/24 PASS):**
  - Tested `/products`, `/auctions`, `/`, and `/login` across all 6 required widths: `320px`, `375px`, `768px`, `1024px`, `1280px`, `1920px`.
  - Every single route × viewport reported `overflowPx: 0`, `navOverflowRight: false`, `navOverlap: false`.
- **Interactive & Accessibility Checks (4/4 PASS):**
  - Header search on `/products` (`"gom su"` + Enter) navigated to `/products?q=gom%20su`.
  - Header search on `/auctions` (`"dong ho"` + Enter) navigated to `/auctions?q=dong%20ho`.
  - Mobile drawer at `375px` opened via `.washi-mobile-toggle` and closed cleanly on `Escape`.
  - Keyboard `Tab` on `/products` focused `.washi-skip-link` first with visible focus ring.

### 3. Full Backend+DB Regression Note
- `scripts/qa/run-regression.ps1 -Mode Full` was **not** executed in this Phase A turn because the backend Spring Boot server / PostgreSQL service was not started for this frontend-only shell phase, and no backend/API logic was touched. Full-stack Playwright regression against live backend will be executed as part of Phases B–F functional verification when page flows are redesigned.

---

## 7. Visual or Functional Deviations

1. **Transitional Dark Filter Bar on `/products` and `/auctions`:** Because `Discovery.css` and `ProductCatalog` / `AuctionList` are scheduled for **Phase B**, the legacy dark filter bar (`Danh mục / Tình trạng / Giá từ / Giá đến / Sắp xếp`) inside `Products` and `Auctions` remains dark-styled on top of the Washi canvas during Phase A. It remains fully readable and functional and will be migrated to Washi surfaces in Phase B.
2. **Tablet/Compact-Laptop Nav Breakpoint (`1024px`):** During visual inspection at `1024px`, displaying 5–7 desktop nav links simultaneously with the brand subtitle, header search input, cart icon, and Register CTA caused the trailing nav items to crowd the search bar. To guarantee zero overlap across all roles (`BUYER` has 7 nav links), desktop inline `.washi-nav` activates at `min-width: 1200px`, while `768px–1199px` displays the clean Brand + Search + Actions + Hamburger Drawer toggle.

---

## 8. Remaining Issues / Technical Debt for Subsequent Phases

- **Phase B (`Products`, `ProductDetail`, `Auctions`, `AuctionDetail`):** Migrate legacy `Discovery.css` dark filter panel and inline dark cards in `AuctionDetailPage.tsx` onto `.washi-card` / `.washi-btn` / `.washi-badge` primitives.
- **Phase C (`CartPage`, `CheckoutPage`, `VnpayReturnPage`):** Replace inline `style={{ background: "var(--color-surface-panel, #111827)", color: "#fff" }}` panels with Washi card components while preserving GHN quote, VNPay redirect, and checkout validation logic.
- **Phase D (`OrderListPage`, `OrderDetailPage`):** Migrate order cards, status timeline, and return/dispute modals to Washi tokens.
- **Phase E (`SellerWorkspace` tabs):** Migrate seller overview, products, orders, auctions, and finance tabs to Washi surfaces without touching `/seller/onboarding` or `/seller/profile`.

---

## 9. Readiness Assessment for Phase B

**Status: READY FOR PHASE B (PENDING USER APPROVAL)**

- The route-scoped Washi theme (`data-torii-theme="washi"`), typography (`Plus Jakarta Sans` + `JetBrains Mono`), reusable primitives (`WashiPrimitives.tsx`), and responsive Washi App Shell (`WashiShell.tsx`) are complete, verified in a real browser across `320px–1920px`, and isolated with zero regressions to Landing Page, Staff, Admin, Auth, or existing tests (`190 passed`).
- Phase B implementation has **not** started and awaits authorization.
