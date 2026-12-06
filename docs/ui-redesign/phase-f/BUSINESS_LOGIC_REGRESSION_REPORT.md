# TORII — PHASE F: BUSINESS LOGIC REGRESSION REPORT

- **Ngày kiểm toán:** 20/11/2026
- **Mục tiêu:** Đối chiếu từng quy tắc nghiệp vụ cốt lõi của Torii giữa Frontend sau 5 phase thiết kế lại Washi (Phases A–E) và Backend nguồn sự thật (`backend/src/main/java/**`).

---

## 1. Thương mại Người mua (Marketplace → Detail → Cart → Checkout → Orders)

| Quy tắc nghiệp vụ | Trạng thái | Ghi chú kiểm chứng |
| --- | --- | --- |
| Marketplace chỉ hiển thị `FIXED` + `APPROVED` + `!paused`; giữ đồng bộ URL `q/category/condition/minPrice/maxPrice/sort/page` | **PASS — Real Backend** | Xác minh qua `torii-demo-browser.mjs`, `torii-route-browser.mjs`, `phase-b-buyer-ui.test.ts` |
| Product Detail loại bỏ `"chuyển khoản ngân hàng"`, chuyển hướng `CONSIGNMENT` sang phòng đấu giá, chặn mua hàng của chính mình & vai trò không phải Buyer | **PASS — Real Backend** | Đã sửa `BUG-F-006` khôi phục nhãn truy cập duy nhất `"Số lượng"` |
| Direct Buy Now (`fromCart=false`) mua đúng số lượng đã chọn và bảo toàn vật phẩm của người bán khác trong giỏ hàng | **PASS — Real Backend** | `commerce-regression.mjs`: `PASS Buy Now purchases the selected quantity and preserves another seller's cart item` |
| Cart chặn checkout khi `hasInvalidItem`, khóa mutex `inFlight`, không fallback `mockItems` khi lỗi API Real Mode | **PASS — Real Backend** | Đã sửa `BUG-F-007` loại bỏ liên kết trùng lặp trên ảnh thumbnail; `phase-f-regression.test.ts` #5 |
| Order Detail không có nút Buyer "Xác nhận đã nhận hàng", bảo toàn `canRequestOrderReturn` (7 ngày) & hủy đơn có lý do `>= 5` ký tự | **PASS — Mock Mode & Real Backend** | `order-return-eligibility.test.ts` (7/7 PASS), `phase-c2-orders.test.ts` (4/4 PASS) |
| My Orders không lặp tổng tiền / mã vận đơn / nút chi tiết từ bản Figma `1:7056`; Seller tự chuyển sang `/seller?tab=orders` | **PASS — Real Backend** | Xác minh trực tiếp trong `OrderListPage.tsx` và `torii-route-browser.mjs` |

---

## 2. Kiểm toán tích hợp GHN

- **Kiểm chứng mã nguồn & Real Backend QA (`GHN_ENABLED=false`):**
  - `CheckoutPage.tsx` gọi `orderApi.getProviderStatus()` và chỉ gọi `orderApi.estimateShippingFee({ buyerAddressId, items })` khi `shippingRequired` và địa chỉ có đủ `ghnDistrictId` + `ghnWardCode`.
  - Khi đổi địa chỉ hoặc thay đổi giỏ hàng, `quoteKey` thay đổi làm vô hiệu báo giá cũ và khóa nút đặt hàng cho tới khi nhận `verifiedFee` mới từ backend (`verifiedFee === undefined` → disabled).
  - Tách bạch rõ **báo giá phí vận chuyển (`estimateShippingFee`)** với **tạo vận đơn (`createSellerShipmentLabel`)**: báo giá không bao giờ tạo vận đơn hay bịa mã theo dõi (`trackingNumber`).
  - `SellerOrderList.tsx` hiển thị rõ trạng thái kết nối GHN (`ghnReady` vs `blockedReason`), khóa nút tạo vận đơn khi GHN chưa cấu hình, và ghi rõ đơn `PREMIUM_AUCTION` do Operations xuất vận đơn.
- **Trạng thái GHN External Staging:** **`NOT TESTED`** (không gọi API tạo vận đơn GHN Staging/Production theo giới hạn an toàn).

---

## 3. Kiểm toán tích hợp VNPay

- **Kiểm chứng mã nguồn & Unit/Contract:**
  - `VNPayReturn.tsx` **không tin tham số query trên trình duyệt** để tuyên bố thành công; luôn gọi `orderApi.verifyVNPayReturn(...)`, chỉ hiển thị `PAYMENT_SUCCESS` khi backend xác nhận `PAID`, chạy polling 4 giây (tối đa 10 lần) cho `PAYMENT_PENDING`, và hiển thị rõ `RECONCILIATION_REQUIRED` khi quá hạn giữ chỗ mà giao dịch vẫn `PENDING`.
  - `CheckoutPage.tsx` duy trì `idempotencyKey` + lưu khóa `torii.checkout.<userId>` trong `sessionStorage` + khôi phục bằng `orderApi.findCheckout(pendingKey)` chống tạo đơn trùng.
  - Không hiển thị thanh chuyển trạng thái mẫu `"CHẾ ĐỘ XEM MẪU (STATE PREVIEWS)"` từ Figma `1:6868`.
- **Trạng thái VNPay External Sandbox:** **`NOT TESTED`** (không khởi tạo giao dịch VNPay Sandbox ngoài theo giới hạn an toàn).

---

## 4. Kiểm toán nghiệp vụ Đấu giá (Auction Audit — Mục 8A/8B/8C/8D)

- **8A. Đối chiếu `mockAuctionAdapter.ts` với `AuctionServiceImpl.java`:**
  - **Cọc 10% (`BR-DEP-01`):** `AuctionServiceImpl.java:245` tính `auction.getStartPrice().multiply(BigDecimal.valueOf(0.10))`. `mockAuctionAdapter.ts:35` tính `Math.ceil(auction.start * 0.1)`. **Khớp hoàn toàn.**
  - **Bước giá tối thiểu (`BR-BID-01`):** `AuctionServiceImpl.java:85-103` tính `5% × startPrice`, làm tròn lên bội `1.000 đ` nếu `< 10.000 đ` hoặc bội `10.000 đ` nếu `>= 10.000 đ`. `domain.ts:bidStep` khớp chính xác 100%.
- **8B. Kiểm tra tính toán nút bước giá nhanh (`quickBids`):**
  - `AuctionDetailPage.tsx` **không hề dùng `Math.max(1000, ...)`**; khi `auction.minIncrement > 0` mới tạo `[minBid, minBid + minIncrement, minBid + 2*minIncrement]`, và sau bản sửa `BUG-F-001` đã lọc bỏ mọi mức giá `>= auction.buyNowPrice` (khớp `AuctionServiceImpl.java:309`).
- **8C. Điều kiện Buy Now & Khóa cọc (`BUG-F-001` — ĐÃ SỬA):**
  - Backend `AuctionServiceImpl.java:404-407` bắt buộc Buyer phải có cọc `LOCKED` mới được thực hiện Buy Now. `AuctionDetailPage.tsx` đã được sửa để chỉ hiển thị nút `Mua ngay` khi `biddingOpen && auction.hasUserDeposited && auction.buyNowPrice && auction.buyNowPrice > 0`.
- **8D. Winner Checkout sau khi phiên `SOLD` / kết thúc:**
  - Được xác minh thực thi xác định trong `phase-f-regression.test.ts` test #2 (`deposit 200.000 đ` → `buyNow 6.500.000 đ` → `status: "SOLD"`, `isUserWinner: true`, `paid: false` → `winnerPay` → tạo `Order` khấu trừ `depositCredit = 200.000 đ`, `amountDue = 6.300.000 đ`) và trong Real Backend `torii-demo-browser.mjs` (`Mua ngay chốt phiên và tạo nghĩa vụ thanh toán trong cơ sở dữ liệu demo kiểm toán`).
- **Bảo vệ đồng thời & polling:** Giữ nguyên `requestVersion`, `submitLock`, polling 5 giây có dừng khi `document.hidden`, chặn `highestOwnBid`, và kiểm tra `AUCTION_RULES`.

---

## 5. Kiểm toán nghiệp vụ Người bán & Ký gửi (Seller Audit — Mục 9A/9B/9C/9D)

- **9A. Tính trung thực KPI uy tín Seller (`BUG-F-003` — ĐÃ SỬA):**
  - Loại bỏ `u?.sellerScore || 100`; thay bằng `typeof u?.sellerScore === "number" ? \`${u.sellerScore} / 100\` : "Chưa có dữ liệu"`.
- **9B. Lỗi 500 trên `/seller/onboarding` trong Mock Mode (`BUG-F-004` — ĐÃ SỬA):**
  - Nguyên nhân gốc: `SellerOnboardingPage.tsx` đã import `MOCK_MODE` nhưng bỏ sót nhánh `if (MOCK_MODE)` trong `fetchKycProfile()`, khiến `React.StrictMode` gửi 2 yêu cầu `GET /api/v1/seller/kyc/me` qua Vite proxy khi backend tắt.
  - Sau khi thêm guard `if (MOCK_MODE)`, kết quả kiểm thử trình duyệt đạt **`0` console errors** trên toàn bộ luồng.
- **9C. Cô lập dữ liệu mock ký gửi (`mockConsignmentStore.ts`):**
  - Chỉ được gọi bên trong nhánh `if (MOCK_MODE)` của `SellerWorkspace.tsx` và `ConsignmentModal.tsx`; Real Mode chỉ dùng `sprintCApi.*`.
- **9D. Orders & Finance:**
  - Bảo toàn `sumPaidPayouts` (`seller-payout-summary.test.ts` 2/2 PASS) chỉ cộng các khoản `PAID` có `paidAt`; không gộp `HOLDING_7_DAYS`, `PENDING_APPROVAL`, `DISPUTE_LOCKED`, `PENDING_FEE_POLICY` vào doanh thu đã giải ngân.
  - Không có phí cố định `8%`, thời lượng `48–72h`, bước giá cứng `200.000 đ` hay cam kết tự động chốt sàn nào từ Figma được đưa vào mã nguồn.
