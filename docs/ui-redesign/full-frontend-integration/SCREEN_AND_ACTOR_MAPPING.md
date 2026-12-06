# TORII — Complete Screen Inventory & Canonical Actor Mapping

- **Date:** 2026-11-23
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **Figma Source:** `https://www.figma.com/design/ZMAMK19tQTVTkEkBo3uNt6/Untitled?node-id=0-1`
- **Design Source Access Disclosure:**
  - **Verified Figma Snapshot (2026-11-20, 34 top-level `1:*` frames):** 6 frames inspected with full `get_design_context` + screenshot (`1:7615`, `1:9201`, `1:8188`, `1:7329`, `1:6868`, `1:7056`), and 28 frames inspected via complete `get_metadata` XML layer tree (`steps/14353/output.txt`, 29,098 lines).
  - **Post-2026-11-20 Figma Frames (`14:*` F-series & any newer A–E frames):** Live Figma MCP calls returned Starter plan quota exhaustion (`mcp_rate_limit_paywall`), and no local Stitch HTML/PNG export folders exist inside the workspace. Therefore `F01`–`F05` (`14:11846`, `14:11384`, `14:11065`, `14:11192`, `14:10906`) and any unexported newer frames are classified accurately below as **BLOCKED for exact Figma pixel parity** while their actual React screens were functionally repaired and unified to the verified TORII Warm Washi Design System (`#FBF9F5`, `#FFFFFF`, `#F5F3EF`, `#1B1C1A`, `#941D17`, Plus Jakarta Sans / JetBrains Mono).

---

## 1. Complete Design-to-React Disposition Matrix (All 39 Inventoried Frames)

| Design ID | Name | Actor | Route | React Component | API | Disposition | Reason | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `1:2` | Live Auctions & Discovery (v1) | Guest/Buyer | `/auctions` | `Discovery.tsx` | `auctionApi.getAuctions` | **DELETE** | Older English duplicate of approved `1:5871`; includes antique-only & JPY/VND ticker claims | Superseded by `1:5871` |
| `1:593` | Curated Marketplace Catalog (v1) | Guest/Buyer | `/products` | `Discovery.tsx` | `sprintBApi.getPublicProducts` | **DELETE** | Older duplicate of approved `1:7615` | Superseded by `1:7615` |
| `1:1359` | Buyer Checkout & GHN Shipping (v1) | Buyer | `/checkout` | `CheckoutPage.tsx` | `orderApi.estimateShippingFee`, `buyerCheckout` | **DELETE** | Older duplicate of approved `1:7329` | Superseded by `1:7329` |
| `1:1812` | Seller Center: Đăng Ký Ký Gửi (v1) | Seller | `/seller` (modal) | `ConsignmentModal.tsx` | `sprintCApi.createConsignmentRequest` | **DELETE** | Older duplicate of approved `1:10569` | Superseded by `1:10569` |
| `1:2385` | Lot Detail & Live Bidding Console (v1) | Guest/Buyer | `/auctions/:id` | `AuctionDetailPage.tsx` | `auctionApi.*` | **DELETE** | Older duplicate of approved `1:6306` | Superseded by `1:6306` |
| `1:2858` | Seller Center: Bảng Điều Khiển (v1) | Seller | `/seller` | `SellerWorkspace.tsx` | `sprintBApi`, `sprintCApi`, `orderApi` | **DELETE** | Older duplicate of approved `1:9733` + `1:10936` | Superseded by `1:9733` |
| `1:7615` | Marketplace | Guest/Buyer | `/products` | `features/buyer/discovery/Discovery.tsx` | `sprintBApi.getPublicProducts`, `getCategories` | **KEEP** | Approved Phase B screen (Warm Washi, multi-category) | PASS (Real Backend + 378 sweep) |
| `1:9201` | Product Detail | Guest/Buyer | `/products/:id` | `features/buyer/discovery/Discovery.tsx` | `sprintBApi.getProductDetails`, `cartApi.addToCart` | **KEEP** | Approved Phase B screen (bank transfer claim stripped) | PASS (Real Backend + 378 sweep) |
| `1:8188` | Shopping Cart | Buyer | `/cart` | `features/buyer/cart/CartPage.tsx` | `cartApi.*` | **KEEP** | Approved Phase B screen | PASS (Real Backend + 7 widths) |
| `1:7329` | Checkout | Buyer | `/checkout` | `features/buyer/checkout/CheckoutPage.tsx` | `orderApi.*`, `profileApi.getAddresses` | **KEEP** | Approved Phase C1 screen (live GHN quote, no flat 35k fee) | PASS (Real Backend + E2E) |
| `1:6868` | VNPay Payment Result | Buyer | `/checkout/vnpay-return` | `features/buyer/checkout/VNPayReturn.tsx` | `orderApi.verifyVNPayReturn`, `getBuyerOrderById` | **KEEP** | Approved Phase C1 screen (preview bar excluded) | PASS (Unit + Route sweep) |
| `1:7056` | My Orders | Buyer | `/orders` | `features/buyer/orders/OrderListPage.tsx` | `orderApi.getBuyerOrders` | **KEEP** | Approved Phase C2 screen (deduplicated cards) | PASS (Real Backend + 378 sweep) |
| `1:6622` | Order Detail | Buyer/Seller | `/orders/:id` | `features/buyer/orders/OrderDetailPage.tsx` | `orderApi.getBuyerOrderById`, `getBuyerReturns`, `createReturnRequest`, `cancelBuyerOrder` | **KEEP** | Approved Phase C2 screen (no fake buyer receipt confirm) | PASS (Real Backend + Unit) |
| `1:5871` | Auction Marketplace | Guest/Buyer | `/auctions` | `features/buyer/discovery/Discovery.tsx` | `auctionApi.getAuctions` | **KEEP** | Approved Phase D screen | PASS (Real Backend + 378 sweep) |
| `1:6306` | Auction Detail | Guest/Buyer | `/auctions/:id` | `features/buyer/auction/AuctionDetailPage.tsx` | `auctionApi.*`, `policyApi.*`, `orderApi.buyerAuctionCheckout` | **KEEP** | Approved Phase D screen (dynamic `minIncrement`, Buy Now gated) | PASS (Real Backend + E2E) |
| `1:9733` | Seller Center | Seller | `/seller` | `features/seller/SellerWorkspace.tsx` | `sprintBApi`, `sprintCApi`, `orderApi`, `auctionApi` | **KEEP** | Approved Phase E screen | PASS (8/8 Seller Real-Mode E2E) |
| `1:10103` | My Products | Seller | `/seller?tab=inventory` | `features/seller/products/ProductList.tsx` | `sprintBApi.getInventory`, `pauseProduct` | **KEEP** | Approved Phase E tab | PASS (8/8 Seller Real-Mode E2E) |
| `1:9424` | Create / Edit Product | Seller | `/seller` (modal) | `features/seller/products/ProductCreateForm.tsx` | `sprintBApi.createProduct`, `submitRevision`, `resubmitProduct` | **KEEP** | Approved Phase E modal | PASS (8/8 Seller Real-Mode E2E) |
| `1:10569` | Create Consignment | Seller | `/seller` (modal) | `features/seller/consignment/ConsignmentModal.tsx` | `sprintCApi.createConsignmentRequest` | **KEEP** | Approved Phase E modal (8% & fixed increment stripped) | PASS (8/8 Seller Real-Mode E2E) |
| `1:10936` | My Consignments | Seller | `/seller?tab=consignment` | `features/seller/consignment/ConsignmentList.tsx` | `sprintCApi.*` | **KEEP** | Approved Phase E tab (`PENDING_POLICY` masked) | PASS (8/8 Seller Real-Mode E2E) |
| `1:4117` | Staff — Hàng Đợi Thẩm Định & Giám Tuyển | Staff (`REVIEW`) | `/staff/review`, `/staff` | `StaffWorkspaceLayout.tsx` + `ReviewStaffCenter.tsx` + `IdentityReviewPanel.tsx` | `sprintBApi.*`, `kycApi.*` | **REPLACE** | Integrated Warm Washi sidebar + workbench (XML verified; stripped antique-only wording) | PASS (Real Backend + Button Audit) |
| `1:4713` | Staff — Phòng Đấu Trực Tiếp | Staff (`AUCTION`) | `/staff/auction`, `/staff` | `StaffWorkspaceLayout.tsx` + `AuctionStaffCenter.tsx` | `sprintCApi.*`, `auctionApi.*` | **REPLACE** | Integrated Warm Washi sidebar + workbench (XML verified) | PASS (Real Backend + Button Audit) |
| `1:3446` | Staff — Tiếp Nhận Hiện Vật & Kho | Staff (`OPERATIONS`) | `/staff/operations`, `/staff` | `StaffWorkspaceLayout.tsx` + `OperationsStaffCenter.tsx` | `sprintCApi.*`, `orderApi.*` | **REPLACE** | Integrated Warm Washi sidebar + workbench (stripped Tokyo/Hanoi vault & fleet claims) | PASS (Real Backend + Button Audit) |
| `1:11476` | Staff — Khiếu Nại & Hỗ Trợ | Staff (`SUPPORT`) | `/staff/support`, `/staff` | `StaffWorkspaceLayout.tsx` + `SupportStaffCenter.tsx` | `orderApi.*` | **REPLACE** | Integrated Warm Washi sidebar + workbench (stripped antique arbitration wording) | PASS (Real Backend + Button Audit) |
| `1:5253` | Staff — Đối Soát VNPay & Tài Chính | Staff (`FINANCE`) | `/staff/finance`, `/staff` | `StaffWorkspaceLayout.tsx` + `FinanceStaffCenter.tsx` | `orderApi.*` | **REPLACE** | Integrated Warm Washi sidebar + workbench (stripped fake Escrow Protocol claims) | PASS (Real Backend + Button Audit) |
| `1:12035` | Admin — Tài Khoản & Phân Quyền RBAC | Admin | `/admin` (Users tab) | `features/admin/AdminWorkspace.tsx` | `profileApi.admin*` | **REPLACE** | Integrated Warm Washi Admin sidebar + RBAC table & modal (stripped fake JIT escalation) | PASS (Real Backend + Button Audit) |
| `1:12817` | Admin — Nhật Ký Kiểm Toán | Admin | `/admin` (Audit tab) | `features/admin/AdminWorkspace.tsx` | `profileApi.adminGetAuditLogs` | **MERGE** | Merged into Admin Audit tab (stripped fake SHA-256/Merkle Root proof panel) | PASS (Real Backend + Button Audit) |
| `1:14981` | Admin — Chính Sách & Quy Chuẩn | Admin | `/admin` (Policies tab) | `features/admin/PolicyWorkspace.tsx` | `policyApi.*`, `/admin/policies/*` | **MERGE** | Merged into Admin Policies tab (stripped fake 3-member Quorum, Buyer's Premium, GHN Armor) | PASS (Real Backend + Button Audit) |
| `1:17291` | Admin — Cổng Kết Nối VNPay & GHN Telemetry | Admin | `/admin` (Providers tab) | `features/admin/AdminWorkspace.tsx` | `orderApi.getProviderStatus` (`/api/v1/health/providers`) | **MERGE** | Merged as read-only server diagnostics card (stripped fake webhook/CIDR/circuit-breaker UI) | PASS (Real Backend + Button Audit) |
| `1:8389` | Admin — Modal Cấu Hình Endpoint & Khóa HMAC | Admin | None | None | Unsupported | **DELETE** | Security violation: VNPay/GHN secrets & HMAC keys are server env-only, never browser-editable | Not implemented |
| `1:13442` | Admin — Hardware HSM & YubiKey | Admin | None | None | Unsupported | **DELETE** | Unsupported feature — no HSM/YubiKey backend contract exists | Not implemented |
| `1:14186` | Admin — Giám Sát Phiên & IP Whitelist | Admin | None | None | Unsupported | **DELETE** | Unsupported feature — no IP Whitelist/session monitor backend API exists | Not implemented |
| `1:15730` | Admin — Master Dealers & Hạn Mức Ký Gửi | Admin | None | None | Unsupported | **DELETE** | Unsupported feature — no Master Dealer/quota backend model exists | Not implemented |
| `1:16592` | Admin — Toast Xác Thực YubiKey Bio | Admin | None | None | Unsupported | **DELETE** | Unsupported hardware YubiKey Bio toast | Not implemented |
| `F01 (14:11846)` | About Torii | Guest/All | `/about` | `features/public/about/AboutTorii.tsx` | Static | **BLOCKED** *(pixel parity)* / **REPLACED** *(Washi system)* | Figma MCP Starter rate limit blocked inspecting `14:11846`; unified to verified Warm Washi, fixed multi-category copy & removed `Torii (暁)` + fake insurance claims | PASS (Functional + Washi + 0 overflow) |
| `F02 (14:11384)` | Help / Auction Rules | Guest/All | `/help`, `/guides`, `/faq`, `/auction-rules` | `HelpCenter.tsx`, `PlatformPolicies.tsx`, `AuctionRules.tsx` | `policyApi.*` | **BLOCKED** *(pixel parity)* / **REPLACED** *(Washi system)* | Figma MCP rate limit blocked `14:11384`; unified to Warm Washi, removed 6 unsupported claims (48h -> 7 days, fixed 5% step, fake insurance, antique-only), preserved canonical `/auction-rules` | PASS (Functional + 4 tabs clickable) |
| `F03 (14:11065)` | 403 Forbidden | All Authenticated | Inline `<Guard />` (no extra route) | `shared/ui/WashiStateViews.tsx` (`ForbiddenState`) | Client RBAC | **BLOCKED** *(pixel parity)* / **MERGED** *(shared state)* | Figma MCP rate limit blocked `14:11065`; implemented shared Warm Washi `ForbiddenState` inside `Guard` | PASS (Buyer->`/admin`, Seller->`/admin`) |
| `F04 (14:11192)` | 404 Not Found | All | `*` fallback | `shared/ui/WashiStateViews.tsx` (`NotFoundState`) | Router fallback | **BLOCKED** *(pixel parity)* / **REPLACED** *(shared state)* | Figma MCP rate limit blocked `14:11192`; implemented shared Warm Washi `NotFoundState` at `path="*"` | PASS (Playwright `/khong-ton-tai-404`) |
| `F05 (14:10906)` | Session Expired | Authenticated / Guest | Inline shell banner + `/login?expired=1` | `shared/ui/WashiStateViews.tsx` (`SessionExpiredNotice`) | `httpClient.onSessionExpired` | **BLOCKED** *(pixel parity)* / **MERGED** *(shared state)* | Figma MCP rate limit blocked `14:10906`; wired clean `onSessionExpired` event on refresh failure preserving refresh-token & logout flow | PASS (Playwright `/login?expired=1` + Unit) |

---

## 2. Canonical Final Actor Navigation Map

### Guest
- Landing Page (`/`, `/landing-fallback`, `/kage-reference` — isolated dark cinematic entrance, unchanged)
- Header / Footer Navigation: Marketplace (`/products` -> `/products/:id`), Đấu giá (`/auctions` -> `/auctions/:id`), Quy chế Đấu giá (`/auction-rules`), Trợ giúp (`/help`, `/guides`, `/faq`), Chính sách (`/policies`, `/terms`), Về Torii (`/about`), Đăng nhập (`/login` -> `/login/buyer`, `/login/seller`, `/internal/login`), Đăng ký (`/register` -> `/register/buyer`, `/register/seller` -> `/verify-otp`).

### Buyer
- Header Navigation: Marketplace (`/products`), Đấu giá (`/auctions`), Quy chế (`/auction-rules`), Đơn hàng (`/orders` -> `/orders/:id`), Ví (`/wallet`), Thông báo (`/notifications`), Trợ giúp (`/help`), Giỏ hàng (`/cart` -> `/checkout` -> `/checkout/vnpay-return`), Hồ sơ (`/account/profile`, `/account/profile?tab=addresses`), Đăng xuất.
- Protected RBAC: Visiting `/seller`, `/staff`, `/admin` renders shared `403 · FORBIDDEN` with return CTA to `/products`.

### Seller
- Header Navigation: Kênh Người Bán (`/seller` with `?tab=inventory|consignment|orders|finance` + Create/Edit Product & Create Consignment modals), Marketplace (`/products` — observe only), Đấu giá (`/auctions` — observe only), Ví & Doanh thu (`/seller?tab=finance`), Hồ sơ Cửa hàng (`/seller/profile`, `/seller/onboarding` for KYC), Thông báo (`/notifications`), Đăng xuất.
- Protected RBAC: Visiting `/orders` redirects to `/seller?tab=orders`; `/wallet` redirects to `/seller?tab=finance`; `/staff` and `/admin` render `403 · FORBIDDEN`.

### Staff (5 Permission Groups)
- Header Navigation: Trung tâm Vận hành / CSKH (`/staff`), Thông báo (`/notifications`), Xem Marketplace (`/products`), Xem Đấu giá (`/auctions`), Hồ sơ (`/account/profile`), Đăng xuất.
- Shared Left Sidebar (`StaffWorkspaceLayout.tsx`) active on `/staff` and all direct group routes:
  - `REVIEW` -> `/staff/review` (`ReviewStaffCenter` + `IdentityReviewPanel`)
  - `AUCTION` -> `/staff/auction` (`AuctionStaffCenter`)
  - `OPERATIONS` -> `/staff/operations` (`OperationsStaffCenter`)
  - `SUPPORT` -> `/staff/support` (`SupportStaffCenter`)
  - `FINANCE` -> `/staff/finance` (`FinanceStaffCenter`)
  - Unauthorized groups are clearly locked; direct URL access triggers `<Guard group="..." />` -> `403 · FORBIDDEN`.
  - Sidebar Footer: Effective group badges + direct link to `/staff/profile`.

### Admin
- Header Navigation: Bảng Quản trị (`/admin`), Trung tâm Staff (`/staff`), Thông báo (`/notifications`), Xem Marketplace (`/products`), Xem Đấu giá (`/auctions`), Hồ sơ (`/account/profile`), Đăng xuất.
- Shared Left Sidebar (`AdminWorkspace.tsx`):
  - Tài khoản & RBAC (User search/role filter, active toggle, Staff group & permission override modal)
  - Danh mục sản phẩm (Create + activate/hide categories)
  - Chính sách & Quy chế (`PolicyWorkspace` draft/submit/approve/publish lifecycle)
  - Nhật ký kiểm toán (Real backend audit logs)
  - Trạng thái tích hợp (Read-only VNPay/GHN server configuration diagnostics)
  - Sidebar Footer: Direct links to `/staff` and `/admin/profile`.
