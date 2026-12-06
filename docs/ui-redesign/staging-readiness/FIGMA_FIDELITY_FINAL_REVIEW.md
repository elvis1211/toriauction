# TORII — FIGMA FIDELITY FINAL REVIEW (8 REMAINING FRAMES)

- **Audit Date:** 2026-11-20
- **Figma Source:** `https://www.figma.com/design/ZMAMK19tQTVTkEkBo3uNt6/Untitled?node-id=0-1`
- **Frames Reviewed in This Report (8 of 14 Approved Frames):**
  1. Order Detail — `1:6622` (`/orders/:id`)
  2. Auction Marketplace — `1:5871` (`/auctions`)
  3. Auction Detail — `1:6306` (`/auctions/:id`)
  4. Seller Center — `1:9733` (`/seller`)
  5. My Products — `1:10103` (`/seller?tab=inventory`)
  6. Create/Edit Product — `1:9424` (`/seller` modal `ProductCreateForm`)
  7. Create Consignment — `1:10569` (`/seller` modal `ConsignmentModal`)
  8. My Consignments — `1:10936` (`/seller?tab=consignment`)

---

## 1. Honest Disclosure of Figma MCP Quota Status

- **Live MCP Re-Verification (2026-11-20):** Attempted `figma_figma:get_screenshot` on node `1:6622` during this Post-Phase F preflight. The Figma MCP server returned:
  > `You've reached the Figma MCP tool call limit on the Starter plan (mcp_rate_limit_paywall).`
- **What IS Verified:**
  - **6/14 frames** (`1:7615`, `1:9201`, `1:8188`, `1:7329`, `1:6868`, `1:7056`) have full `get_design_context` CSS/layout specs and established the canonical Warm Washi design tokens (`#fbf9f5`, `#ffffff`, `#f5f3ef`, `#efeeea`, `#eae8e4`, `#e4e2de`, `#1b1c1a`, `#30312e`, `#59413e`, `#8c716d`, `#941d17`, `#775a19`, `Plus Jakarta Sans` + `JetBrains Mono` `tabular-nums`, `2px–8px` architectural radii, `1280px` editorial grid).
  - **All 8 frames below** have verified structural layer trees extracted via `get_metadata` XML (documented in `docs/ui-redesign/FIGMA_SCREEN_MAPPING.md`), verified desktop (`1280px`) and mobile (`375px`) rendered Playwright screenshots captured in Phases C2, D, and E, and **378/378 Real Backend** (`320px–1920px`) zero-overflow measurements.
- **What Is NOT Claimed:**
  - **Do NOT claim pixel-perfect 1:1 visual diff** against Figma PNG renders for these 8 frames while `mcp_rate_limit_paywall` blocks automated screenshot extraction. Final side-by-side pixel sign-off requires either exporting static PNGs of these 8 nodes from Figma Desktop/Web or re-running `get_screenshot` after Starter quota reset / plan upgrade.

---

## 2. Frame-by-Frame Fidelity & Business-Rule Alignment Review

### 1) Order Detail — `1:6622` (`/orders/:id`, `OrderDetailPage.tsx`)
- **Figma XML Structure Verified:** Header + order status progress track (`Section 1: Lộ trình vận chuyển GHN`), 2-column content layout (`1:6716`) with line-item list & shipping summary on the left, payment/status summary & stacked action card (`1:6793`, `1:6797`) on the right.
- **Rendered Evidence Inspected:** `phase-c2-shots/order-detail-1280.png`, `order-detail-375.png`, `order-detail-seller-1280.png`; Real Backend `torii-route-browser.mjs` (`/orders/demo-order-103` across 7 widths, `0px` overflow).
- **Desktop & Mobile Parity:** 2-column asymmetric split at `>= 1024px` collapsing cleanly to single-column stack at `375px` and `320px`; `tabular-nums` alignment on totals/shipping fees; Warm Washi surface hierarchy (`#fbf9f5` canvas, `#ffffff` cards, `#eae8e4` section headers).
- **Intentional Business-Rule Divergences (DO NOT REVERT TO FIGMA):**
  - **Removed Buyer "Confirm Delivery / Đã nhận được hàng" CTA:** Torii has no buyer receipt-confirmation endpoint; delivery completion is driven strictly by GHN carrier sync (`ShippingServiceImpl.java`).
  - **Stripped static Kyoto Chawan / Japanese-only sample copy** (`1:6735`/`1:6738`); renders live `OrderResponseDTO` items, real GHN fee (`order.toDistrictId != null || order.shippingFee > 0`), and honest `canCancel` / `canRequestOrderReturn` / `"Mở VNPAY Sandbox"` / `"Cập nhật trạng thái"` actions.
- **Visual Review Status:** **STRUCTURALLY ALIGNED — Pending Designer PNG Sign-Off.**

### 2) Auction Marketplace — `1:5871` (`/auctions`, `Discovery.tsx` with `auctions={true}`)
- **Figma XML Structure Verified:** Editorial auction banner, live status filter ribbon (`1:5908`), 3-column auction lot grid (`1:5947`), assurance ribbon (`1:6210`).
- **Rendered Evidence Inspected:** `phase-d-shots/auctions-1280.png`, `auctions-375.png`; Phase D responsive matrix (`6/6` widths `320–1920px`, `0px` overflow); Real Backend `torii-route-browser.mjs` (`0px` overflow).
- **Desktop & Mobile Parity:** 3-column desktop grid (`>= 1024px`), 2-column tablet (`768px`), 1-column mobile (`320–390px`) with accessible filter drawer and distinct `aria-label` between quick status pills and `<select>` (`BUG-F-005` fixed).
- **Intentional Business-Rule Divergences (DO NOT REVERT TO FIGMA):**
  - **Removed Japanese-only NBTHK Tokyo certificate copy (`1:6024`) and fake live-viewer counts.**
  - Preserved real Torii auction status filters (`ALL`, `SCHEDULED`, `LIVE`, `ENDED`, `SOLD`, `UNSOLD`, `RELISTED`), dynamic categories, and `.product-grid > *` DOM contract.
- **Visual Review Status:** **STRUCTURALLY ALIGNED — Pending Designer PNG Sign-Off.**

### 3) Auction Detail — `1:6306` (`/auctions/:id`, `AuctionDetailPage.tsx`)
- **Figma XML Structure Verified:** 2-column editorial gallery + live bidding console, `Live Bidding History Micro-Table` (`1:6414`), `Quick Increment Pill Buttons` (`1:6493`), `Buy It Now Option` (`1:6533`).
- **Rendered Evidence Inspected:** `phase-d-shots/auction-detail-live-1280.png`, `auction-detail-bidding-1280.png`, `auction-detail-scheduled-1280.png`, `auction-detail-375.png`; Phase D responsive matrix (`6/6` widths `320–1920px`, `0px` overflow after Phase D `320px` console fix).
- **Desktop & Mobile Parity:** Clean 2-column desktop split (`gallery + bid history` left, `sticky bidding console` right), single-column stacked console on `375px`/`320px` with `JetBrains Mono` countdown & bid ladder.
- **Intentional Business-Rule Divergences (DO NOT REVERT TO FIGMA):**
  - **No Auto Bid / Proxy Bid:** Not supported by Torii backend.
  - **No Hardcoded Step Amounts:** Quick-bid helpers compute dynamically strictly from backend `nextMinBid + k * minIncrement` (`BR-BID-01` 5% step).
  - **Strict Buy Now & Self-Outbid Gating:** Buy Now renders **only** when `biddingOpen && auction.buyNowPrice > 0` and requires locked 10% deposit; `highestOwnBid` blocks self-outbidding (`HIGHEST_BIDDER_CANNOT_OUTBID_SELF`).
  - **Preserved 24h Winner VNPay Checkout** panel (`SOLD && isUserWinner && !paid`) and `AUCTION_RULES` acceptance check before 10% wallet deposit lock.
- **Visual Review Status:** **STRUCTURALLY ALIGNED — Pending Designer PNG Sign-Off.**

### 4) Seller Center — `1:9733` (`/seller`, `SellerWorkspace.tsx`)
- **Figma XML Structure Verified:** `Top Curatorial Banner & Quick Actions` (`1:9736`), `Compact 4-Card Performance Matrix` (`1:9761`), `"Việc Cần Xử Lý Ngay"` action callouts (`1:9827`), and tabbed workspace sections (`1:9886`).
- **Rendered Evidence Inspected:** `phase-e-shots/seller-center-1280.png`, `seller-center-375.png`, `seller-orders-1280.png`, `seller-finance-1280.png`; Real Backend `torii-route-browser.mjs` (`/seller`, `/seller?tab=orders`, `/seller?tab=finance` across 7 widths, `0px` overflow).
- **Desktop & Mobile Parity:** 4-column KPI strip on desktop collapsing to 2×2 / 1-column on mobile; `?tab=inventory|consignment|orders|finance` URL synchronization preserved; KYC alert banner links cleanly to `/seller/onboarding` (which stays outside Washi scope).
- **Intentional Business-Rule Divergences (DO NOT REVERT TO FIGMA):**
  - **Excluded unimplemented analytics/revenue line charts;** all 4 KPI cards render live data (`products.length`, `awaitingOrderCount`, `sumPaidPayouts` with `"Chưa có dữ liệu"` fallback on partial API failure, and `consignments.length` / `sellerScore`).
  - Preserved real `SellerOrderList` and `SellerFinanceOverview` tabs inside `/seller` without inventing dead routes.
- **Visual Review Status:** **STRUCTURALLY ALIGNED — Pending Designer PNG Sign-Off.**

### 5) My Products — `1:10103` (`/seller?tab=inventory`, `ProductList.tsx`)
- **Figma XML Structure Verified:** `Status Tabs Strip` (`1:10130`), `Product Structured Table Matrix` (`1:10176`), `Editorial Pagination Footer Bar` (`1:10471`), `Japanese Heritage Seal Footnote` (`1:10498`).
- **Rendered Evidence Inspected:** `phase-e-shots/seller-inventory-1280.png`, `seller-center-375.png`; Phase E responsive matrix (`24/24`, `0px` overflow).
- **Desktop & Mobile Parity:** Structured Washi table (`#eae8e4` `<thead>`, `#59413e` column headers — dark-theme leak fixed in Phase E) on `>= 860px`, seamlessly switching to stacked product cards on `< 860px` with full accessible action buttons (`Chỉnh sửa`, `Tạm ẩn/Mở bán`, `Mở ký gửi đấu giá`).
- **Intentional Business-Rule Divergences (DO NOT REVERT TO FIGMA):**
  - **Omitted `Japanese Heritage Seal Footnote` (`1:10498`)** to keep multi-category Torii marketplace positioning.
  - Preserved `FIXED`/`CONSIGNMENT` sub-filter, `available / stock / reserved+allocated / sold` inventory telemetry, custody badges, and `rejectionNote` visibility.
- **Visual Review Status:** **STRUCTURALLY ALIGNED — Pending Designer PNG Sign-Off.**

### 6) Create / Edit Product — `1:9424` (`/seller` Modal, `ProductCreateForm.tsx`)
- **Figma XML Structure Verified:** 2-column architectural form (`Section 1: Thông tin cơ bản` `1:9448`, `Section 2: Hình ảnh` `1:9496`, `Section 3: Tình trạng` `1:9542` on left; `Section 4: Giá bán & Tồn kho` `1:9586`, `Section 5: Tùy chọn niêm yết` `1:9632` on right).
- **Rendered Evidence Inspected:** `phase-e-shots/seller-product-modal-1280.png`; centered native `<dialog>` modal (`margin: auto`, `#ffffff` paper card, `Escape` & focus trap verified in Phase E).
- **Desktop & Mobile Parity:** 2-column form inside Washi `<dialog>` on desktop collapsing cleanly to 1-column scrollable modal on mobile.
- **Intentional Business-Rule Divergences (DO NOT REVERT TO FIGMA):**
  - **Kept as native `<Modal>` inside `/seller`** (avoiding unnecessary extra routes) while preserving all 3 save endpoints (`createProduct`, `resubmitProduct`, `submitRevision`).
  - **Locked category & listing kind on `APPROVED` edits (`isApprovedEdit`)** and enforced strict backend limits (`FIXED`: `25–250` chars, `3–10` images; `CONSIGNMENT`: `>= 15` chars, `>= 1` image, `stock = 1`).
  - Removed wording implying automatic consignment enrollment without submitting `ConsignmentModal`.
- **Visual Review Status:** **STRUCTURALLY ALIGNED — Pending Designer PNG Sign-Off.**

### 7) Create Consignment — `1:10569` (`/seller` Modal, `ConsignmentModal.tsx`)
- **Figma XML Structure Verified:** Service model selection cards (`ONLINE` vs `PREMIUM`), reference price input, appraisal notes, summary footer.
- **Rendered Evidence Inspected:** `phase-e-shots/seller-consignment-modal-1280.png`; centered Washi `<dialog>` modal verified in Phase E.
- **Desktop & Mobile Parity:** 2-card radio fieldset (`ONLINE` vs `PREMIUM`) stacking cleanly on mobile; full keyboard/radio accessibility via `useId()`.
- **Intentional Business-Rule Divergences (CRITICAL — DO NOT REVERT TO FIGMA):**
  - **Stripped `8%` platform commission claim (`1:10852`)** — Torii fee policy is governed by `ApprovedFeePolicy` (`BR-FP-02`).
  - **Stripped hardcoded `200.000 đ / bước bid` (`1:10729`), Seller reserve toggle (`1:10735`), and invented `48–72h` duration guarantees** — official valuation, starting price, reserve price, and Buy Now are proposed by `AUCTION` Staff.
- **Visual Review Status:** **STRUCTURALLY ALIGNED — Pending Designer PNG Sign-Off.**

### 8) My Consignments — `1:10936` (`/seller?tab=consignment`, `ConsignmentList.tsx`)
- **Figma XML Structure Verified:** Expandable consignment ledger (`Main Ledger View` `1:11026`, expandable detail drawer/row `1:11043`).
- **Rendered Evidence Inspected:** `phase-e-shots/seller-consignments-1280.png`, `seller-consignments-375.png`; Phase E responsive matrix (`0px` overflow across 6 widths).
- **Desktop & Mobile Parity:** Clean Warm Washi expandable ledger rows on desktop and stacked cards on `375px`/`320px`; Vietnamese status & proposal labels (`CONSIGNMENT_STATUS_MAP`, `PROPOSAL_STATUS_MAP` — `PROPOSAL_ACCEPTED` raw enum eliminated in Phase E/F).
- **Intentional Business-Rule Divergences (DO NOT REVERT TO FIGMA):**
  - **Stripped static auto-settlement guarantee (`1:11174`: *"Nếu giá gõ búa chạm mốc bảo lưu 3.500.000 đ, hệ thống tự động xác nhận..."*).**
  - Preserved `PENDING_POLICY` display masking (zero raw policy code leak in DOM), inline `"Chấp nhận đề xuất"` / `"Yêu cầu thẩm định lại"` (`>= 10` chars), and `PREMIUM` inline inbound shipment form (`!physicalCustody && needsInbound`).
- **Visual Review Status:** **STRUCTURALLY ALIGNED — Pending Designer PNG Sign-Off.**

---

## 3. Recommended Designer Sign-Off Procedure (Closing the Remaining Visual Gap)

To convert these 8 frames from **STRUCTURALLY ALIGNED** to **DESIGN-SIGNED-OFF** without risking any functional regression:
1. Designer exports PNG references for the 8 node IDs (`1:6622`, `1:5871`, `1:6306`, `1:9733`, `1:10103`, `1:9424`, `1:10569`, `1:10936`) from Figma Desktop/Web (or re-runs `figma_figma:get_screenshot` after Starter quota reset).
2. Side-by-side review against the live Staging build at `1280×800` and `375×812` (respecting the **Intentional Business-Rule Divergences** listed above — never re-introducing stripped Figma assumptions).
3. Any minor cosmetic CSS spacing/typography adjustments discovered during visual review must remain scoped inside `[data-torii-theme="washi"]` and pass the full `218` Vitest + `378` route×viewport regression suite.
