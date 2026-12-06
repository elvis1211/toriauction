# TORII — Final Functional QA & Real-Browser Verification Report

- **Date:** 2026-11-23
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **Full Disposable Real-Backend QA Evidence:** `.local/continuous-qa/20261123-182654-577-15344` (**Exit Code `0` — 15/15 steps PASS**)
- **Interactive 5-Actor & Functional Button Audit Evidence:** `scratch/button-audit-report.json` (**`43/43 PASS`, `0` failures, `0` pageErrors**)
- **Overall Release Status:** **CONDITIONAL GO** (Frontend integration & cleanup verified clean; external Staging/Production blockers `P0-1`, `P0-2`, `P0-3`, `P0-5` remain OPEN per QA-3A; `P0-4` remains CLOSED)

---

## 1. Automated Static, Unit & Build Regression Results

| Gate | Command | Result | Delta vs QA-3A Baseline |
| :--- | :--- | :--- | :--- |
| TypeScript Check | `npm run typecheck` | **PASS** (`0` errors) | `0` regressions |
| ESLint | `npm run lint` | **PASS** (`0` errors, `0` warnings) | `0` regressions |
| Frontend Vitest | `npm test` | **PASS — 25/25 files, `226 passed \| 2 todo (228)`** | **+4 new guardrail tests** (`full-frontend-integration.test.ts`), `landing-integrity` 4/4, `washi-theme-scope` 4/4 |
| Frontend Production Build | `npm run build` | **PASS** (`1694` modules built cleanly) | `0` build warnings/errors |
| Backend JUnit 5 + MockMvc | `mvn test` | **PASS — `167` run, `0` failures, `0` errors, `0` skipped** | `0` backend regressions (untouched) |

---

## 2. Real-Backend Disposable QA Suite (`run-regression.ps1 -Mode Full`)

Executed against isolated disposable PostgreSQL (`torii_demo_db`, port `5656`, Flyway `V1–V26`), Spring Boot (`127.0.0.1:8284`, `GHN_ENABLED=false`, `VNPAY_TMN_CODE=`), and Real-Mode Vite frontend (`127.0.0.1:5284`, `VITE_API_MOCK=false`):

| Real-Backend Gate | Scope Covered | Verified Outcome |
| :--- | :--- | :--- |
| Multi-Actor Demo Browser E2E (`torii-demo-browser.mjs`) | Guest pagination/filter/retry/policies, Auction self-outbid rejection, Buy Now obligation creation, COD checkout real order, Buyer, Seller, all 5 Staff teams, Admin | **PASS** |
| Commerce Responsive & Buy Now (`commerce-regression.mjs`) | Cart responsive at 7 widths (`320`, `360`, `390`, `768`, `1024`, `1366`, `1920`) with `overflow: 0`; Buy Now preserves other seller's cart item | **PASS** |
| Full Route × Viewport Visual & Leak Sweep (`torii-route-browser.mjs`) | **`378/378` route × viewport measurements** across Public, Buyer, Seller, Review, Auction, Operations, Support, Finance, and Admin at 7 widths (`320`..`1920px`) | **PASS — `378` measured, `0` issues** (`0` overflow > 1px, `0` broken images, `0` forbidden text leaks, `0` pageErrors) |
| Seller Real-Mode Browser E2E (`seller-real-mode-e2e.mjs`) | All 8 Seller E2E groups (`STG-SEL-01` through `STG-SEL-08`) + 12 failure/RBAC/policy-leak checks | **PASS — 8/8 groups** |
| PostgreSQL Invariant Verification (`verify-database.sql`) | `order_scope_mismatch`, `wallet_mismatch`, `locked_balance_mismatch`, schema constraints | **PASS — `0` mismatches** (`69` CHECK, `68` FK, `24` UNIQUE intact) |

---

## 3. Functional Button, Navigation, Modal, State & Responsive Audit (Playwright/Chromium)

Executed with real Playwright clicks (**zero `force: true`**, zero pointer-event bypasses) across all 5 actors and 6 requested viewports (`320px`, `375px`, `768px`, `1024px`, `1280px`, `1920px`):

| Area Verified | Real Interactions Tested | Result |
| :--- | :--- | :---: |
| Landing Page Isolation (`/`) | Confirmed `0` `[data-torii-theme="washi"]` nodes on `/`, WebGL/entrance iframe intact, `landing-integrity` 4/4 SHA-256 checks green | **PASS** |
| Warm Washi Palette Consistency | Verified computed canvas `#FBF9F5` (`rgb(251, 249, 245)`) on integrated Auth/Account/Staff/Admin/Public routes | **PASS** |
| Auth Portals & `F05` Session Expired | `/login?expired=1` renders Session Expired notice; real clicks `/login` -> `/login/buyer` -> `/login/seller`; `/register` -> `/register/buyer` | **PASS** |
| Public Editorial (`F01` About, `F02` Help) | Multi-category copy verified on `/about` (zero `暁` / fake insurance); CTA click -> `/products`; all 4 Help tabs (`Người Mua`, `Người Bán`, `Nội Bộ`, `FAQ`) switch `aria-selected="true"` | **PASS** |
| Shared Error States (`F03` 403, `F04` 404) | `/khong-ton-tai-404` renders `404 · NOT FOUND` + CTA -> `/products`; Buyer -> `/admin` and Seller -> `/admin` render `403 · FORBIDDEN` + CTA -> home | **PASS** |
| Buyer Utilities | `/wallet` real clicks between `Tiền cọc tham gia đấu giá` & `Sổ giao dịch ví`; `/notifications` & `/account/profile` verified in Warm Washi | **PASS** |
| Seller Workspace & Onboarding | Create Product modal opens via real click & closes cleanly via keyboard `Escape`; `/seller/onboarding` verified in Warm Washi | **PASS** |
| Staff Shared Sidebar & 5 Groups | `/staff` renders unified Warm Washi sidebar; real clicks across all 5 groups (`Kiểm duyệt & KYC`, `Ký gửi & Đấu giá`, `Kho vận & Lưu ký`, `CSKH & Khiếu nại`, `Tài chính & Đối soát`) + `/staff/profile` link | **PASS** |
| Admin Unified Sidebar | `/admin` real clicks across all 5 tabs (`Tài khoản & RBAC`, `Danh mục sản phẩm`, `Chính sách & Quy chế`, `Nhật ký kiểm toán`, `Trạng thái tích hợp`) with `aria-current="page"` | **PASS** |
| Mobile Drawer & Keyboard Escape | At `320px` and `375px`, mobile hamburger menu opens via click and closes cleanly via `Escape` | **PASS** |
| 6-Viewport Overflow Sweep | 42 route × viewport checks (`/admin`, `/staff`, `/staff/review`, `/about`, `/help`, `/login`, `/wallet` × `320, 375, 768, 1024, 1280, 1920`) | **PASS (`maxOverflow = 0px`)** |
| Runtime Console / Page Errors | Monitored across Guest, Buyer, Seller, Staff, Admin sessions | **PASS (`0` pageErrors)** |

---

## 4. Protected Boundaries & Cleanup Confirmed

- **Untouched / Preserved:** Persistent dev DB (`5432`/`5544`), Backend production Java source & Flyway migrations, Landing Page & Kage 3D entrance, `ApprovedFeePolicy`, VNPay/GHN QA-3A safeguards, `Nexus` & `Nexus-Personal-Lab` repos.
- **No External Transactions:** Zero external VNPay or GHN API requests executed; zero Git push/merge/reset/rebase performed.
- **Process Cleanup:** Confirmed zero stray listeners remaining on temporary QA/test ports (`5294`, `5656`, `8284`, `5284`).

---

## 5. Remaining P0/P1 Items

- **P0 (External / Governance — unchanged from QA-3A):** `P0-1` (VNPay Production URL lock), `P0-2` (VNPay Sandbox HTTPS IPN), `P0-3` (GHN Staging + 10 pickup-origin env vars), `P0-5` (`ApprovedFeePolicy` sign-off).
- **P1 (Design Reference Gap):** Exact pixel-parity visual sign-off for post-2026-11-20 Figma frames (`F01 14:11846`, `F02 14:11384`, `F03 14:11065`, `F04 14:11192`, `F05 14:10906` and any newly added frames) remains pending Figma MCP Starter quota reset or exported PNG/HTML visual specs.
