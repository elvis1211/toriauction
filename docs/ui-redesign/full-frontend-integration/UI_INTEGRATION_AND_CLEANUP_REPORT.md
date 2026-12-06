# TORII — UI Integration & Dead Code Cleanup Report

- **Date:** 2026-11-23
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **Scope Completed:** G1 (Auth & Shared Account), G2 (Buyer Utilities & Profile), G3 (Seller Onboarding Consistency), G4 (Staff Shared Sidebar & 5 Centers), G5 (Admin Workspace & Policies), G6 (Public Editorial & Shared 403/404/Session-Expired States), G7 (Dead Code Cleanup & Full Regression).

---

## 1. Summary of Changes & Unified Design System

All application workspaces outside the isolated Landing Page (`/`, `/landing-fallback`, `/kage-reference`) now run under one coherent **TORII Warm Washi** design system (`#FBF9F5` canvas, `#FFFFFF` cards, `#F5F3EF` warm secondary surfaces, `#1B1C1A` Sumi Ink, `#941D17` Torii Vermilion, `Plus Jakarta Sans` / `JetBrains Mono`).

### New Files Created
1. `frontend/src/styles/washi-workspaces.css` — Route-scoped (`[data-torii-theme="washi"]`) unified styles for Auth, Account/Wallet/Profile/Onboarding, Staff/Admin operational sidebar & dense tables, Public editorial pages, Shared error/state cards, and light-surface normalization for shared `.panel` / `.ak-*` primitives.
2. `frontend/src/shared/ui/WashiStateViews.tsx` — Reusable `ForbiddenState` (`F03`), `NotFoundState` (`F04`), `SessionExpiredNotice` (`F05`), `WashiErrorState`, `WashiEmptyState`, and `WashiLoadingState`.
3. `frontend/src/features/notifications/NotificationsPage.tsx` — Extracted active Notifications view out of legacy `lab/pages/Workflows.tsx` into Warm Washi.
4. `frontend/src/features/staff/review/IdentityReviewPanel.tsx` — Extracted active Seller KYC review panel out of legacy `lab/pages/Workflows.tsx` into Warm Washi.
5. `frontend/src/features/staff/StaffWorkspaceLayout.tsx` — Shared Warm Washi operational sidebar across `/staff` and all 5 permission-group centers (`/staff/review`, `/staff/auction`, `/staff/operations`, `/staff/support`, `/staff/finance`).
6. `frontend/src/features/public/about/AboutTorii.tsx` — Replaced legacy `AboutAkatsuki.tsx` with multi-category Warm Washi copy (removed `"Torii (暁)"` and fake GHN full-value insurance claims).
7. `frontend/tests/full-frontend-integration.test.ts` — Automated guardrail test verifying dead-code removal, zero unsupported claims, shared 403/404/session-expired wiring, and accurate 7-day return / multi-category copy.

### Existing Files Upgraded / Repaired
- **Theme Scope & Shell:** `frontend/src/shared/theme/washiScope.ts`, `frontend/src/App.tsx`, `frontend/src/lab/Shell.tsx`, `frontend/src/shared/ui/WashiShell.tsx`, `frontend/src/app/router/AppRouter.tsx`
- **Session Expiry Preservation:** `frontend/src/services/api/httpClient.ts`, `frontend/src/lab/context.tsx`, `frontend/src/lab/store.ts` (fires `onSessionExpired` strictly when a previously authenticated session receives `401` and `refreshOnce()` fails; never interrupts anonymous loads or explicit logout)
- **G1 Auth Portals:** `LoginLanding.tsx`, `BuyerLogin.tsx`, `SellerLogin.tsx`, `InternalLogin.tsx`, `RegisterLanding.tsx`, `CommercialRegister.tsx`, `OtpVerification.tsx` (replaced legacy dark Tailwind shims with Warm Washi cards, added accessible `<label htmlFor>` bindings, surfaced `?expired=1` notice, stripped antique-only wording)
- **G2/G3 Buyer Utilities & Seller Onboarding:** `WalletPage.tsx`, `ProfilePage.tsx`, `SellerOnboardingPage.tsx` (eliminated all 104 dark inline hex overrides while preserving 100% of API hooks, `MOCK_MODE` guards, and GHN address management)
- **G4 Staff Workspace:** `StaffHub.tsx`, `ReviewStaffCenter.tsx`, `AuctionStaffCenter.tsx`, `OperationsStaffCenter.tsx`, `SupportStaffCenter.tsx`, `FinanceStaffCenter.tsx` (wrapped in unified `StaffWorkspaceLayout` sidebar; eliminated all 316 dark inline hex overrides while preserving all claim/release/approval/reconciliation workflows and RBAC checks)
- **G5 Admin Workspace:** `AdminWorkspace.tsx`, `PolicyWorkspace.tsx` (upgraded to Warm Washi sidebar + searchable/role-filtered Users & RBAC table + Categories + Policies + Audit Logs + Read-only Provider Configuration Diagnostics via `/api/v1/health/providers`)
- **G6 Public Pages:** `features/public/index.ts`, `HelpCenter.tsx`, `PlatformPolicies.tsx`, `AuctionRules.tsx` (removed 6 unsupported claims: antique-only copy, fixed 5% bid step, fake winner COD/wallet payment, fake 100% insurance promises, wrong 48h return window -> actual **7 ngày**)
- **Tests Updated for Expanded Washi Scope:** `frontend/tests/washi-theme-scope.test.ts`, `frontend/tests/phase-e-seller.test.ts`

---

## 2. Verified Deletion Manifest (25 Dead / Duplicate Files Removed)

Every deleted file below was reference-verified across `frontend/src/**`, `frontend/tests/**`, and `scripts/**` prior to deletion, and verified after deletion by `typecheck` (0 errors), `eslint` (0 errors), `vitest` (226/226 passed), `vite build` (success), and Full Real-Backend QA (exit 0).

| # | Deleted File Path | Reason for Deletion | Replacement / Active Canonical File | Post-Deletion Test Result |
| :-: | :--- | :--- | :--- | :---: |
| 1 | `frontend/src/features/public/about/AboutAkatsuki.tsx` | Legacy Akatsuki filename & dark-theme component with wrong `Torii (暁)` kanji and fake insurance claim | `frontend/src/features/public/about/AboutTorii.tsx` | PASS |
| 2 | `frontend/src/lab/pages/Workflows.tsx` | Legacy monolithic Lab page; only 2 exports (`Notifications`, `IdentityReview`) were still imported | `features/notifications/NotificationsPage.tsx`, `features/staff/review/IdentityReviewPanel.tsx` | PASS |
| 3 | `frontend/src/lab/pages/Operations.tsx` | 133 KB unreferenced duplicate legacy Staff/Admin/Seller monolith (0 external imports) | `features/seller/*`, `features/staff/*`, `features/admin/*` | PASS |
| 4 | `frontend/src/lab/pages/Commerce.tsx` | 30 KB unreferenced duplicate legacy Buyer commerce monolith (0 external imports) | `features/buyer/discovery/*`, `cart/*`, `checkout/*`, `orders/*` | PASS |
| 5 | `frontend/src/lab/pages/Auctions.tsx` | 22 KB unreferenced duplicate legacy Auction page (0 external imports) | `features/buyer/auction/AuctionDetailPage.tsx` | PASS |
| 6 | `frontend/src/lab/pages/HelpCenter.tsx` | 18 KB unreferenced duplicate legacy Help page | `features/public/help/HelpCenter.tsx` | PASS |
| 7 | `frontend/src/lab/pages/SellerRegister.tsx` | 11 KB unreferenced duplicate legacy Seller Register page | `features/auth/pages/SellerRegister.tsx` (`CommercialRegister`) | PASS |
| 8 | `frontend/src/lab/pages/Auth.tsx` | 9.5 KB unreferenced legacy Auth page containing `"TÀI KHOẢN AKATSUKI"` | `features/auth/pages/*` | PASS |
| 9 | `frontend/src/lab/pages/BuyerRegister.tsx` | 8.9 KB unreferenced duplicate legacy Buyer Register page | `features/auth/pages/BuyerRegister.tsx` (`CommercialRegister`) | PASS |
| 10 | `frontend/src/lab/pages/RegisterLanding.tsx` | 7.7 KB unreferenced duplicate legacy Register Landing | `features/auth/pages/RegisterLanding.tsx` | PASS |
| 11 | `frontend/src/lab/pages/AboutAkatsuki.tsx` | 7.6 KB unreferenced duplicate legacy About page | `features/public/about/AboutTorii.tsx` | PASS |
| 12 | `frontend/src/lab/pages/InternalLogin.tsx` | 5.6 KB unreferenced duplicate legacy Internal Login | `features/auth/pages/InternalLogin.tsx` | PASS |
| 13 | `frontend/src/lab/pages/SellerLogin.tsx` | 5.0 KB unreferenced duplicate legacy Seller Login | `features/auth/pages/SellerLogin.tsx` | PASS |
| 14 | `frontend/src/lab/pages/BuyerLogin.tsx` | 4.9 KB unreferenced duplicate legacy Buyer Login | `features/auth/pages/BuyerLogin.tsx` | PASS |
| 15 | `frontend/src/lab/pages/KageLanding.tsx` | Unreferenced duplicate of active `features/public/home/KageLanding.tsx` | `features/public/home/KageLanding.tsx` | PASS |
| 16 | `frontend/src/lab/pages/KageReference.tsx` | Unreferenced duplicate of active `features/public/home/KageReference.tsx` | `features/public/home/KageReference.tsx` | PASS |
| 17 | `frontend/src/lab/pages/LandingEntrance.tsx` | Unreferenced duplicate of active `features/public/home/LandingEntrance.tsx` | `features/public/home/LandingEntrance.tsx` | PASS |
| 18 | `frontend/src/lab/pages/PlatformPolicies.tsx` | Deprecated re-export wrapper (0 imports) | `features/public/policies/PlatformPolicies.tsx` | PASS |
| 19 | `frontend/src/lab/pages/AuctionRules.tsx` | Deprecated re-export wrapper (0 imports) | `features/public/auction-rules/AuctionRules.tsx` | PASS |
| 20 | `frontend/src/lab/pages/staff/index.ts` | Deprecated staff barrel wrapper (0 imports) | `features/staff/index.ts` | PASS |
| 21 | `frontend/src/lab/pages/staff/ReviewStaffCenter.tsx` | Deprecated re-export wrapper (0 imports) | `features/staff/review/ReviewStaffCenter.tsx` | PASS |
| 22 | `frontend/src/lab/pages/staff/AuctionStaffCenter.tsx` | Deprecated re-export wrapper (0 imports) | `features/staff/auction/AuctionStaffCenter.tsx` | PASS |
| 23 | `frontend/src/lab/pages/staff/OperationsStaffCenter.tsx` | Deprecated re-export wrapper (0 imports) | `features/staff/operations/OperationsStaffCenter.tsx` | PASS |
| 24 | `frontend/src/lab/pages/staff/SupportStaffCenter.tsx` | Deprecated re-export wrapper (0 imports) | `features/staff/support/SupportStaffCenter.tsx` | PASS |
| 25 | `frontend/src/lab/pages/staff/FinanceStaffCenter.tsx` | Deprecated re-export wrapper (0 imports) | `features/staff/finance/FinanceStaffCenter.tsx` | PASS |

**Figma Frames Classified as DELETE (Not Implemented in Code):** `1:2`, `1:593`, `1:1359`, `1:1812`, `1:2385`, `1:2858` (older v1 duplicates of approved 14 frames), plus `1:8389`, `1:13442`, `1:14186`, `1:15730`, `1:16592` (unsupported HMAC-in-browser, HSM/YubiKey, IP Whitelist, Master Dealers, YubiKey Bio toast).

---

## 3. Design-Source Gaps & Remaining Blockers

1. **Figma MCP Starter Plan Rate Limit (`mcp_rate_limit_paywall`):**
   - Live inspection of newer `14:*` frames (`F01 14:11846`, `F02 14:11384`, `F03 14:11065`, `F04 14:11192`, `F05 14:10906` and any frames added to Figma after `2026-11-20`) was blocked by Figma's Starter plan MCP tool call limit, and no local Stitch HTML/PNG exports exist in the workspace.
   - **Mitigation:** Those screens were NOT skipped or left in legacy dark mode; they were functionally repaired, stripped of unsupported claims, and unified into the verified Warm Washi design system (`WashiPrimitives`, `WashiStateViews`, `washi-workspaces.css`), while explicitly documented as **BLOCKED for exact pixel-by-pixel Figma parity** until Figma MCP quota resets or PNG/HTML exports are supplied.
2. **Production Release Blockers (Unchanged from QA-3A):**
   - `P0-1` (VNPay Production URL Sandbox lock), `P0-2` (VNPay Sandbox HTTPS IPN acceptance), `P0-3` (GHN Staging acceptance + 10 pickup-origin env vars), and `P0-5` (`ApprovedFeePolicy` formal approval) remain **OPEN** (outside frontend integration scope; overall release status remains **CONDITIONAL GO**).
