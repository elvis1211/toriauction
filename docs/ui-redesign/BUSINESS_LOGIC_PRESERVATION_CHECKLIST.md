# 4. Business Logic Preservation Checklist

Every redesigned screen **MUST pass 100%** of the invariants below during code review and QA verification.

---

## Mandatory Audit Classification Summary

- **Verified Existing Functionality:** Catalogued verbatim from live React components, domain helpers, API adapters, and Vitest/Playwright suites.
- **UI-Only Changes:** Visual presentation only — CSS, markup hierarchy, spacing, typography, Lucide icons, and accessible feedback.
- **Required Functional Integration:** Real API endpoints, validation limits, polling, idempotency, RBAC guards, and policy checks must stay wired identically.
- **Unsupported Design Assumptions:** Documented explicitly below as *"Do NOT Implement from Figma"*.
- **Risks and Blockers:** Violating any rule below re-introduces financial, stock, GHN, VNPay, RBAC, or actor-exclusivity defects previously fixed by Torii.

---

## Cross-Cutting Platform Invariants

- [ ] **Landing Page Untouched (`CRITICAL RULE #1`):** Zero edits to `LandingEntrance.tsx`, `KageLanding.tsx`, `FallbackLanding.tsx`, `KageReference.tsx`, `landingSession.ts`, `public/landing-pages/**`. `landing-integrity.test.ts` stays 100% PASS.
- [ ] **No Backend / Schema Changes (`CRITICAL RULE #9`):** Zero edits in `backend/`.
- [ ] **RBAC & Actor Exclusivity (`ACTOR-EXCL-01..03`):**
  - Buyers cannot access `/seller/*`, `/staff/*`, `/admin/*`.
  - Sellers cannot add to cart, buy products (`isOwnProduct` / `isOtherSeller`), lock deposits, or place bids (`AuctionDetailPage` shows observer notice).
  - Staff & Admin cannot purchase, bid, or submit buyer returns (`isOperationalRole`).
- [ ] **Multi-Category Brand Positioning:** Do NOT describe Torii exclusively as a Japanese antiques marketplace. Keep `sprintBApi.getCategories()` dynamic categories (Luxury Watches, Cameras & Lenses, Musical Instruments, Collectibles, Art Toys, Ceramics, Antiques, etc.).
- [ ] **Vietnamese Language & Technical Code Masking:** Keep 100% normalized Vietnamese copy. Use `statusMapper.ts` / `StatusBadge` / `Badge`; **never** render raw `PENDING_POLICY`, `BR-*`, `ACTOR-EXCL-*`, `StackTrace`, `localhost`, or `127.0.0.1` on screen.
- [ ] **Dual Mode Parity:** Preserve `USE_MOCK` / `MOCK_MODE` switches so existing Vitest suites (`engine.test.ts`, `main-flows.test.ts`, `akatsuki-final-verification.test.ts`, etc.) continue to pass, while Real Mode never silently substitutes mock data on API failure.

---

## Screen-by-Screen Functional Checklist (14 Screens)

### 1. Marketplace (`1:7615`) & 8. Auction Marketplace (`1:5871`)
- [ ] Marketplace displays only `kind === "FIXED" && moderation === "APPROVED" && !paused`.
- [ ] URL query parameters (`q`, `category`, `status`, `condition`, `minPrice`, `maxPrice`, `sort`, `page`) remain bidirectional and shareable.
- [ ] Price range validation (`invalidPriceRange`) blocks invalid negative/non-integer/inverted ranges with reset button.
- [ ] Auction filter supports `ALL`, `SCHEDULED`, `LIVE`, `ENDED`, `SOLD`, `UNSOLD`, `RELISTED` accurately.
- [ ] Mobile filter drawer preserves keyboard focus trap, `Escape` key handler, and focus return to `filterTrigger`.
- [ ] Cards remain inside `.product-grid > *` and show exact `money(...)` in `tabular-nums`.

### 2. Product Detail (`1:9201`)
- [ ] **NO Bank Transfer:** Strip any Figma copy mentioning bank transfer ("chuyển khoản"). State only COD and online payment gateway (VNPay) with 15-minute inventory reservation & 7-day buyer protection.
- [ ] **Consignment Redirect:** When `p.kind === "CONSIGNMENT"`, hide Add-to-Cart & Buy Now and link directly to `/auctions/:linkedAuctionId` (or `/auctions`).
- [ ] **Role & Ownership Guards:** Own seller sees `"Quản lý trong Kênh Người Bán"`; other Seller/Staff/Admin see role-view notice without buy controls.
- [ ] **Stock & Moderation Guards:** Non-`APPROVED`, `paused`, or `avail <= 0` disables buy buttons with accurate status reason; quantity strictly clamped `[1, avail]`.
- [ ] **Buy Now (`fromCart=false`) Isolation:** Navigating to `/checkout?productId=...&qty=...` must NOT mutate `/buyer/cart`.

### 3. Shopping Cart (`1:8188`)
- [ ] **Error Transparency (`QA-012`):** Failed `GET`, `PUT`, or `DELETE` shows visible `role="alert"` message + `"Thử lại"`, sets `controlsDisabled` cleanly, and **never** falls back to `mockItems` when `!USE_MOCK`.
- [ ] **No Fake Free Shipping:** Shipping row reads `"Tính theo địa chỉ khi thanh toán"` (never `"Miễn phí bảo an"` or invented flat rate).
- [ ] **Invalid Items Blocked:** `hasInvalidItems === true` keeps `"Tiến hành đặt hàng"` disabled and shows warning banner.
- [ ] **Single-Flight Mutex:** Preserve `inFlight` lock so rapid quantity clicks do not race `PUT /buyer/cart/items/{productId}`.

### 4. Checkout (`1:7329`)
- [ ] **Real GHN Fee Quote ONLY:** When `shippingRequired` is true (`providerStatus.ghn.enabled || configured`), **never** render Figma sample shipping amounts. Require `deliveryCodesReady` (`ghnDistrictId` + `ghnWardCode`) and call `orderApi.estimateShippingFee({ buyerAddressId, items })`.
- [ ] **Submit Disabled Until Verified:** Checkout submit stays disabled while `total <= 0`, `vnpayUnavailable`, or `shippingRequired && verifiedFee === undefined`.
- [ ] **Locked Verified Address Fields:** When `shippingRequired` is true, `recipient`, `phone`, `address` stay `readOnly` matching the selected `buyerAddressId` so text cannot diverge from GHN `districtId`/`wardCode`.
- [ ] **Multi-Seller Split:** Preserve seller selector when cart items span `>1` seller and reset `idempotencyKey` on seller switch.
- [ ] **Idempotency & Recovery:** Keep `sessionStorage` `torii.checkout.<userId>` + `orderApi.findCheckout(pendingKey)` recovery and `409` quote refresh (`setQuoteRetry`).

### 5. VNPay Payment Result (`1:6868`)
- [ ] **Backend Authority Only:** Never trust browser URL params alone; call `orderApi.verifyVNPayReturn(payload)` and map via `lifecycleState` + `mapPaymentLifecycleState`.
- [ ] **Pending Polling:** Keep 4-second polling (`10` iterations) when `PAYMENT_PENDING` until `PAID`, `FAILED`, `CANCELLED`, or `EXPIRED`.
- [ ] **Reconciliation Clarity:** Surface `RECONCILIATION_REQUIRED` when `reservationStatus === "EXPIRED" && paymentStatus === "PENDING"` or `verified.reviewRequired`.

### 6. My Orders (`1:7056`)
- [ ] **No Figma Duplications:** Display order total (`totalAmount`), tracking/shipping status (`mapOrderShipping` with `.order-list-shipping-badge`), and `"Chi tiết đơn"` link **exactly once** per order card.
- [ ] **Seller Redirect:** Keep `<Navigate to="/seller?tab=orders" replace />` if `user?.role === "SELLER"`.
- [ ] **Status Filter Buckets:** Keep `ALL`, `PENDING` (`PAYMENT_PENDING`), `AWAITING_SELLER`, `CONFIRMED` (`CONFIRMED`/`SHIPPING`), `DELIVERED` (`DELIVERED`/`COMPLETED`), `CANCELLED`.

### 7. Order Detail (`1:6622`)
- [ ] **NO Unauthorized Receipt Confirmation:** Do **NOT** render any buyer button to "Confirm Received / Delivered" (known unsupported Figma feature).
- [ ] **Strict Cancellation Gating:** Show `"Hủy đơn hàng"` only when `!seller && (order.status === "PAYMENT_PENDING" || order.status === "AWAITING_SELLER")` with `>=5` char reason validation.
- [ ] **Strict Return Eligibility (`canRequestOrderReturn`):** Enable `"Yêu cầu trả hàng / hoàn tiền (7 ngày)"` only when `!seller && !returnsFailed`, order/shipping is `DELIVERED`/`COMPLETED`, AND every prior return is `REJECTED`. Enforce `>=10` char detail + valid `ReturnReason`.
- [ ] **VNPay Reopen Gating:** `"Mở VNPAY Sandbox"` stays disabled if `!order.reservationExpiresAt || Date.parse(order.reservationExpiresAt) <= Date.now()`.
- [ ] **Reconciliation Banner:** Keep `order.reservationStatus === "EXPIRED" && order.paymentStatus === "PENDING"` status banner + refresh button.

### 9. Auction Detail (`1:6306`)
- [ ] **NO Invented Bid Increments:** Calculate minimum next bid strictly from backend `auction.nextMinBid || auction.startPrice` and display backend `auction.minIncrement`. If quick-bid chips are added later, they MUST compute `minBid + k * auction.minIncrement` (never hardcoded % or fixed amounts).
- [ ] **NO Forced Buy Now:** Render Buy Now CTA & Modal **strictly** when `biddingOpen && auction.buyNowPrice && auction.buyNowPrice > 0`.
- [ ] **Pre-Bid Compliance Gates:** Keep `acceptedRules` (`AUCTION_RULES` latest version check), 10% deposit lock confirmation, `highestOwnBid` self-outbid block, and Seller bid lock notice.
- [ ] **Realtime & Race Integrity:** Keep `clockOffset` sync, 5s polling + `visibilitychange` refresh, `requestVersion` stale response drop, and `idempotencyKey` on `buyerPlaceBid` & `buyerAuctionCheckout`.

### 10. Seller Center (`1:9733`)
- [ ] **URL Tab Contract:** Preserve `?tab=inventory|consignment|orders|finance` sync so Header links, OrderList redirect, and QA scripts work identically.
- [ ] **KYC Onboarding Banner:** Display `/seller/onboarding` verification callout whenever `!isKycVerified`.
- [ ] **Accurate Financial Metric:** Preserve `sumPaidPayouts(payouts)` (summing only `PAID` with `paidAt`, and showing `"Chưa có dữ liệu"` if payouts failed to load instead of showing `0₫`).

### 11. My Products (`1:10103`) & 12. Create/Edit Product (`1:9424`)
- [ ] Keep `FIXED` vs `CONSIGNMENT` separation, `available(p)` formula, pause/unpause toggle, and `"Mở ký gửi đấu giá"` lock if `consignedProductIds.has(p.id)`.
- [ ] Preserve Create/Resubmit vs Approved-Revision validation:
  - `FIXED`: description `25–250` chars, `3–10` images.
  - `CONSIGNMENT`: description `>=15` chars, `>=1` image, `stock = 1`.
  - `product.moderation === "APPROVED"` calls `sprintBApi.submitRevision` and locks category modification.
- [ ] Category dropdown strictly loads active categories via `sprintBApi.getCategories()` with retry on error.

### 13. Create Consignment (`1:10569`) & 14. My Consignments (`1:10936`)
- [ ] **NO Unverified 8% Fee / Duration / Pricing Formulas:** Do not display `"8% hoa hồng"`, guaranteed auction durations, or auto-reserve calculators from Figma. Use backend `serviceFee` when `feePolicyStatus !== "PENDING_POLICY"`, otherwise `"Chờ xác nhận chính sách"`.
- [ ] **Keep Proposal Negotiation:** `SUBMITTED` proposals allow Accept (`acceptProposal`) and Re-appraise (`rejectProposal` with `>=10` char reason).
- [ ] **Keep Inbound Custody Form:** `PREMIUM && !physicalCustody && needsInbound` allows submitting `carrier` and `tracking`.
- [ ] Keep `/seller?tab=orders` seller return-receipt (`APPROVED -> confirmSellerReturnReceipt`), confirm/reject, label create, GHN sync, and buyer cancellation approve/reject controls completely functional in `SellerOrderList.tsx`.
