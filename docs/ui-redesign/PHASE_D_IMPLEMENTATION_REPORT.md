# TORII — PHASE D IMPLEMENTATION REPORT
## Auction Marketplace (`/auctions`) & Auction Detail (`/auctions/:id`) — Warm Washi UI Redesign

- **Ngày hoàn thành:** 20/11/2026
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **Phạm vi được cấp phép:** **PHASE D ONLY**
  1. Auction Marketplace (`/auctions`) — Figma node `1:5871`
  2. Auction Detail (`/auctions/:id`) — Figma node `1:6306`
- **Các khu vực bảo toàn nguyên vẹn (0 thay đổi):**
  - Landing Page (`LandingEntrance.tsx`, `KageLanding.tsx`, `FallbackLanding.tsx`, `public/landing-pages/**`)
  - Seller Center, Staff Center, Admin Workspace
  - Backend (`backend/**`), PostgreSQL, Flyway migrations
  - Kho độc lập `Nexus` và `Nexus-Personal-Lab`

---

## 1. Danh sách tệp tạo mới và chỉnh sửa chính xác

### Tệp tạo mới (3 tệp)
1. `frontend/src/features/buyer/auction/mockAuctionAdapter.ts`
   - Adapter thuần (`mapLabAuctionToDto(auction, state, user, now)`) chỉ chạy khi `MOCK_MODE === true`.
   - Ánh xạ dữ liệu phiên đấu giá trong `lab/domain` (`Auction`, `Product`, `Deposit`, `balance()`) sang `AuctionDTO`, `BidDTO[]`, `ProductResponseDTO | null` và `walletAvailable` với đầy đủ quy tắc tính `minIncrement` (bước giá theo biểu mức `bidStep`), `nextMinBid`, `depositAmount` (10% `startPrice`), `reserveMet`, `highestOwnBid`, `myDepositLocked`.
   - Không có bất kỳ fallback nào sang mock khi `MOCK_MODE === false`.
2. `frontend/src/styles/washi-phase-d.css`
   - Bảng style hoàn toàn cô lập dưới selector `[data-torii-theme="washi"]` cho màn hình `/auctions` (`1:5871`) và `/auctions/:id` (`1:6306`), bao gồm: telemetry header, live pulsing pill, thanh lọc nhanh trạng thái phiên, bố cục `7+5` cột (`>= 1024px`), sticky bidding console, đồng hồ đếm ngược tabular-nums, thẻ khóa cọc, nút bước giá nhanh động, nút Mua ngay, thẻ chốt đơn thắng phiên, nhật ký đặt giá trực tiếp và breakpoint `320px–1920px`.
3. `frontend/tests/phase-d-auctions.test.ts`
   - 4 unit test mới kiểm tra:
     - Mọi rule CSS trong `washi-phase-d.css` đều được phạm vi hóa dưới `[data-torii-theme="washi"]`.
     - Tính toán của `mockAuctionAdapter` (`depositAmount = 10%`, `minIncrement`, `nextMinBid`, `highestOwnBid`, `reserveMet`, `myDepositLocked`).
     - Bảo toàn contract API, `AUCTION_RULES` gate, `requestVersion`, `submitLock`, `buyNowPrice > 0`, không có Auto Bid hay copy mẫu Figma bịa đặt trong `AuctionDetailPage.tsx`.
     - Bộ lọc trạng thái phiên thực tế (`ALL`, `LIVE`, `SCHEDULED`, `ENDED`, `SOLD`, `UNSOLD`, `RELISTED`) và kết nối `auctionApi.getAuctions` trong `Discovery.tsx`.

### Tệp chỉnh sửa (3 tệp)
1. `frontend/src/App.tsx`
   - Import thêm `./styles/washi-phase-d.css` ngay sau `./styles/washi-phase-c2.css`.
2. `frontend/src/features/buyer/discovery/Discovery.tsx`
   - Chỉ nâng cấp nhánh `auctions === true` (`/auctions`) của component `Catalog` sang giao diện Warm Washi (`1:5871`).
   - Giữ nguyên toàn bộ nhánh `!auctions` (`/products`), `ProductDetail` (`/products/:id`), `ProductCard`, tìm kiếm URL-synced, lọc danh mục, bộ lọc giá/tình trạng, drawer mobile có focus-trap, grid `.product-grid > *`, và phân trang backend (`page`, `size`, `totalPages`).
   - Loại bỏ import `PageHead` không còn sử dụng.
3. `frontend/src/features/buyer/auction/AuctionDetailPage.tsx`
   - Nâng cấp toàn diện giao diện sang Warm Washi (`1:6306`) với bố cục `7+5` cột trên desktop và stack 1 cột trên mobile/tablet.
   - Bảo toàn 100% Real Mode API (`auctionApi`, `productApi`, `orderApi`, `policyApi`, `requestVersion`, polling 5 giây có dừng khi `document.hidden`), đồng thời bổ sung hỗ trợ `MOCK_MODE` nhất quán qua `mockAuctionAdapter` và khóa đồng bộ `submitLock` chống double-click.

---

## 2. Triển khai Auction Marketplace (`/auctions`)

- **Header biên tập + Telemetry thực tế:**
  - Breadcrumb `TORII / SÀN ĐẤU GIÁ`.
  - Huy hiệu trực tiếp có chấm pulse màu Vermilion hiển thị số lượng phiên đang diễn ra thực tế (`{liveAuctionCount} PHIÊN ĐANG DIỄN RA`) — ẩn khi bằng `0` thay vì dùng số giả.
  - Tiêu đề Warm Washi (`Sàn đấu giá trực tuyến`) kèm hộp telemetry tính từ dữ liệu phiên hiện có (`ĐANG MỞ`, `SẮP DIỄN RA`, `TỔNG PHIÊN`).
- **Bộ lọc trạng thái phiên khớp đúng enum backend:**
  - Thanh tab nhanh đồng bộ 2 chiều với select `Trạng thái phiên` và query param `?status=`:
    - `ALL` (`Tất cả phiên`)
    - `LIVE` (`Đang diễn ra`)
    - `SCHEDULED` (`Sắp diễn ra`)
    - `ENDED` (`Đã kết thúc`)
    - `SOLD` (`Đã bán`)
    - `UNSOLD` (`Không bán được`)
    - `RELISTED` (`Đã lập phiên lại`)
- **Tìm kiếm, bộ lọc & lưới thẻ phiên:**
  - Giữ nguyên thanh tìm kiếm URL-synced, hàng pill danh mục, bảng lọc desktop (danh mục, trạng thái phiên, tình trạng vật phẩm, khoảng giá, sắp xếp), nút mở drawer bộ lọc mobile có focus-trap, thẻ `ProductCard` với đếm ngược thời gian thực, trạng thái Empty State có nút `Xóa bộ lọc`, và thanh phân trang.

---

## 3. Triển khai Auction Detail (`/auctions/:id`)

- **Breadcrumb & trạng thái lỗi / loading:**
  - Trạng thái loading hiển thị thẻ thông báo gọn gàng; ID không tồn tại hiển thị trạng thái 404 rõ ràng kèm nút quay về `/auctions`.
  - Thanh breadcrumb: `← SÀN ĐẤU GIÁ / {DANH MỤC} / {TÊN VẬT PHẨM}` cùng nhãn `Phiên #{ID}`.
- **Cột trái (`7/12` trên `>= 1024px`):**
  - Khung ảnh chính (`washi-auction-stage`, tỷ lệ `16/10`, `object-fit: contain`) + huy hiệu vị trí ảnh `01 / NN` và dải thumbnail chuyển ảnh khi vật phẩm có nhiều hình.
  - Hộp **Thông tin hiện vật & Thẩm định** (`washi-spec-box`): tên vật phẩm, mô tả từ backend, bảng thông số xen kẽ (Tình trạng, Số Serial / Định danh, Thương hiệu, Người ký gửi, Mở phiên, Kết thúc dự kiến).
  - Khối **Nhật ký đặt giá trực tiếp**: hiển thị số lượt hợp lệ, nhãn `Đồng bộ 5s` (ở Real Mode), danh sách lượt trả giá sắp xếp mới nhất lên đầu, gắn nhãn `Cao nhất` và `(Bạn)` cho lượt của chính người dùng.
- **Cột phải — Sticky Bidding Console (`5/12` trên `>= 1024px`):**
  - Hàng đầu: huy hiệu trạng thái phiên (`WashiBadge`) + mã `PHIÊN #{ID}`.
  - Hộp đếm ngược `tabular-nums`:
    - `LIVE`: `THỜI GIAN CÒN LẠI` + thông báo cơ chế anti-sniping hiện có của backend (gia hạn 3 phút nếu có lượt trả giá hợp lệ trong 10 phút cuối).
    - `SCHEDULED`: `MỞ PHIÊN SAU`.
    - Các trạng thái kết thúc: hiển thị trạng thái đã đóng phiên.
  - Khối giá hiện tại: hiển thị `currentPrice` (nổi bật màu Vermilion), `Khởi điểm`, `Bước giá tối thiểu`, và badge `Đã đạt giá sàn bảo lưu` / `Chưa đạt giá sàn bảo lưu` khi có `reservePrice`.
  - Dải số dư ví khả dụng cho Buyer (`Số dư khả dụng trong ví`), khối hành động theo đúng vai trò và trạng thái phiên (Guest / Non-buyer / Scheduled / Deposit Gate / Bidding Form / Buy Now / Winner Checkout / Closed), cùng các ghi chú minh bạch ở cuối console.

---

## 4. Tái sử dụng Washi Primitives & Shared Components

Phase D tái sử dụng trực tiếp hệ thống Phase A–C2 mà không tạo duplicate shell hay stylesheet ngoài scope:
- `WashiShell` & `isWashiRoute` (Phase A): `/auctions` và `/auctions/:id` đã nằm sẵn trong allowlist Washi.
- `WashiBadge`, `WashiButton` (`frontend/src/components/washi/WashiPrimitives.tsx`).
- `ProductCard`, `ProductImage`, `Modal`, `Countdown` (`frontend/src/components/Primitives.tsx`).
- Các lớp layout và card dùng chung từ Phase A–C2: `.washi-container`, `.washi-breadcrumb-bar`, `.washi-spec-box`, `.washi-order-section-card`, `.washi-checkout-error`, `.washi-checkout-manage-link`, `.washi-catalog-chip`, `.washi-empty`.

---

## 5. Bằng chứng độ trung thực với thiết kế Figma

- **Nguồn thiết kế:** `https://www.figma.com/design/ZMAMK19tQTVTkEkBo3uNt6/Untitled?node-id=0-1`
  - Frame `1:5871` — Auction Marketplace (`/auctions`)
  - Frame `1:6306` — Auction Detail (`/auctions/:id`)
- **Minh bạch phạm vi truy xuất Figma:**
  - Trong chu kỳ kiểm toán trước, Figma MCP ở gói Starter đã đạt giới hạn tốc độ gọi `get_design_context` trực tiếp trên 2 frame `1:5871` và `1:6306`. Do đó, bố cục cấu trúc (phân cấp khối, tỷ lệ lưới `7+5`, telemetry bar, sticky console, bảng thông số, bid history feed) được đối chiếu từ kết quả **`get_metadata` XML đã trích xuất trực tiếp của `1:5871` và `1:6306`**, kết hợp với toàn bộ **Washi design tokens đã xác minh đầy đủ** từ 6 frame đã lấy `get_design_context` ở các phase trước (`1:7615`, `1:9201`, `1:8188`, `1:7329`, `1:6868`, `1:7056`).
- **Quy tắc chống bịa đặt từ Figma (đã tuân thủ nghiêm ngặt):**
  - Không thêm tính năng **Auto Bid / Proxy Bid** (không tồn tại trong backend Torii).
  - Không copy các chuỗi tĩnh mẫu của Figma như `"Phiên Mùa Thu #89"`, `"Bảo hiểm 100%"`, hay số liệu giả.
  - Mọi bộ đếm, bước giá, mức cọc, trạng thái phiên và nút bước giá nhanh đều được tính động từ dữ liệu phiên.

---

## 6. Kiểm tra hợp lệ lượt đặt giá & Bảo vệ đồng thời (Concurrency)

- **Kiểm tra client-side trước khi gửi yêu cầu:**
  - Giá đặt phải là số hợp lệ và `>= minBid` (`nextMinBid` từ backend hoặc tính từ `currentPrice + minIncrement` / `startPrice`). Khi người dùng nhập giá thấp hơn mức tối thiểu (kể cả khi bỏ thuộc tính HTML `min`), biểu mẫu chặn gửi và hiển thị thông báo lỗi `.washi-checkout-error`.
  - Khi `auction.highestOwnBid === true` (người dùng đang dẫn đầu), vô hiệu hóa input giá, nút bước giá nhanh và nút `Đặt giá ngay`, đồng thời hiển thị cảnh báo rõ ràng (`Bạn đang dẫn đầu. Có thể đặt giá tiếp khi người khác trả cao hơn.`).
- **Nút bước giá nhanh động:**
  - 3 nút gợi ý được tính động theo `[minBid, minBid + step, minBid + step * 2]` với `step = Math.max(1000, auction.minIncrement)` — chỉ điền giá vào ô input, không tự gửi lệnh bid.
- **Bảo vệ đồng thời & stale-response:**
  - Giữ nguyên `requestVersion` (`useRef(0)`) trong `AuctionDetailPage.tsx` để loại bỏ phản hồi cũ khi polling/refresh chồng chéo.
  - Bổ sung khóa đồng bộ `submitLock = useRef(false)` cho các thao tác mutate (`handleLockDeposit`, `handlePlaceBid`, `handleBuyNow`, `handleWinnerCheckout`) kết hợp trạng thái `busy` để ngăn double-click/double-submit trước khi React re-render.
  - Tự động tạm dừng polling 5 giây khi tab ẩn (`document.hidden`) và reload lại dữ liệu sau khi đặt giá / khóa cọc thành công.

---

## 7. Hành vi Ví & Tiền cọc (Wallet & Deposit)

- Hiển thị `walletAvailable` (số dư khả dụng trong ví Buyer) ngay trong console đấu giá.
- Khi Buyer chưa khóa cọc (`!auction.myDepositLocked`):
  - Ẩn biểu mẫu đặt giá, hiển thị thẻ `Yêu cầu đặt cọc tham gia` ghi rõ số tiền cọc cần khóa (`auction.depositAmount`, tính theo backend/10% giá khởi điểm).
  - Nếu `walletAvailable !== null && walletAvailable < auction.depositAmount`: khóa nút `Khóa cọc` và hiển thị thông báo thiếu số dư kèm liên kết trực tiếp tới `/wallet`.
  - Sau khi khóa cọc thành công: hiển thị trạng thái `Đã xác nhận tiền cọc tham gia phiên`, cập nhật số dư ví khả dụng (trong Mock Mode giảm đúng `200.000 ₫` từ `2.000.000 ₫` xuống `1.800.000 ₫`), và mở biểu mẫu đặt giá.

---

## 8. Điều kiện hiển thị & thực thi Mua ngay (Buy Now)

- Nút `Mua ngay với giá cố định ...` chỉ được render khi thỏa mãn đồng thời:
  - Phiên đang mở (`biddingOpen === true`, tức `status === "LIVE"` và chưa hết giờ),
  - Người dùng là `BUYER` đã khóa cọc,
  - `auction.buyNowPrice != null && auction.buyNowPrice > 0`.
- Trên phiên `SCHEDULED` (`a3`, không có `buyNow`) nút Mua ngay hoàn toàn không xuất hiện; trên phiên `LIVE` có `buyNow` (`a1`, `6.500.000 ₫`), nút chỉ mở modal xác nhận rõ ràng trước khi gọi `auctionApi.buyerBuyNow` (Real Mode) hoặc `buyNow` (Mock Mode).

---

## 9. Trạng thái phiên & Đồng hồ đếm ngược

| Trạng thái phiên | Nhãn hiển thị | Hành vi Console & Timer |
| --- | --- | --- |
| `LIVE` | `Đang diễn ra` (Emerald) | Đếm ngược tới `endsAt`, mở khóa cọc / đặt giá / Mua ngay (nếu đủ điều kiện) cho Buyer; Guest thấy nút đăng nhập; Seller/Staff/Admin thấy chế độ quan sát |
| `SCHEDULED` | `Sắp diễn ra` (Gold) | Đếm ngược `MỞ PHIÊN SAU` tới `opensAt`; hiển thị hộp `Phiên đấu giá chưa mở`, tuyệt đối không có nút Đặt giá / Khóa cọc / Mua ngay |
| `ENDED` / `SOLD` | `Đã kết thúc` / `Đã bán` | Đóng đấu giá; nếu người dùng là người thắng phiên và chưa thanh toán (`canWinnerCheckout`), hiển thị biểu mẫu chốt đơn & thanh toán; nếu không, hiển thị trạng thái kết thúc phiên |
| `UNSOLD` / `RELISTED` / `CANCELLED` | `Không bán được` / `Đã lập phiên lại` / `Đã hủy` | Đóng hoàn toàn các thao tác đặt giá & mua ngay |

---

## 10. Cổng chấp thuận Quy chế Đấu giá (`AUCTION_RULES`)

- **Real Mode:** Gọi `policyApi.getMyAcceptances()` và `policyApi.getPolicyByCode("AUCTION_RULES")`. Khi chưa chấp thuận phiên bản hiệu lực, nút `Khóa cọc` bị vô hiệu hóa (`disabled`) và hiển thị liên kết `Đọc và chấp thuận quy chế đấu giá hiện hành` dẫn tới `/auction-rules`.
- **Mock Mode:** Kiểm tra `localStorage.getItem("torii.mock.auction_rules_accepted") !== "false"` để cho phép kiểm thử tự động cả hai trạng thái:
  - Khi chưa chấp thuận (`"false"`): nút `Khóa cọc` bị vô hiệu hóa và liên kết tới `/auction-rules` hiển thị rõ ràng (`PASS in Mock Mode`).
  - Khi đã chấp thuận (`"true"` / mặc định): mở khóa nút `Khóa cọc` (`PASS in Mock Mode`).

---

## 11. Kết quả kiểm thử Static, Unit & Mock Mode E2E

### A. Static Checks, Unit Tests & Production Build — **PASS**
Chạy trong `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`:
1. `npm --prefix frontend run typecheck` → **PASS** (`0` lỗi)
2. `npm --prefix frontend test` → **PASS** (`20/20` test files, **`204 passed | 2 todo (206)`**):
   - `tests/phase-d-auctions.test.ts` — **4/4 PASS** (mới)
   - `tests/sprint-d-auction.test.ts` — **7/7 PASS**
   - `tests/landing-integrity.test.ts` — **4/4 PASS**
   - `tests/washi-theme-scope.test.ts` — **4/4 PASS**
   - `tests/phase-b-buyer-ui.test.ts` — **3/3 PASS**
   - `tests/phase-c1-checkout-vnpay.test.ts` — **3/3 PASS**
   - `tests/phase-c2-orders.test.ts` — **4/4 PASS**
   - `tests/order-return-eligibility.test.ts` — **7/7 PASS**
3. `npm --prefix frontend run lint` → **PASS** (`0` errors, `0` warnings)
4. `npm --prefix frontend run build` → **PASS** (`built in 5.57s`, `dist/assets/AuctionDetailPage-URM8YxP0.js` `20.77 kB`, `dist/assets/Discovery-l4mrYgyr.js` `32.26 kB`, `dist/assets/index-Bl6MbHIN.css` `141.70 kB`)

### B. Playwright E2E Verification (`verify-phase-d.mjs`) — **PASS in Mock Mode**
Chạy trên bản build/dev Mock Mode (`http://127.0.0.1:4187`), kết quả `0` console errors và `0` page errors:
- **Auction Marketplace (`/auctions`):**
  - Hiển thị 3 thẻ phiên mẫu + telemetry card (`ĐANG MỞ: 2`, `SẮP DIỄN RA: 1`, `TỔNG PHIÊN: 3`) — **PASS in Mock Mode**
  - Lọc nhanh tab `Đang diễn ra` (`2` phiên) & `Sắp diễn ra` (`1` phiên) — **PASS in Mock Mode**
  - Tìm kiếm không có kết quả hiển thị Empty State + nút xóa bộ lọc — **PASS in Mock Mode**
- **Auction Detail (`/auctions/:id`):**
  - ID không tồn tại (`/auctions/non-existent-id-404`) hiển thị trang 404 — **PASS in Mock Mode**
  - Guest thấy nút đăng nhập Buyer, không thấy nút `Đặt giá ngay` — **PASS in Mock Mode**
  - Seller (`seller@nexus.lab`) thấy chế độ quan sát, không thấy nút `Đặt giá ngay` — **PASS in Mock Mode**
  - Phiên `SCHEDULED` (`/auctions/a3`) hiển thị `Phiên đấu giá chưa mở`, không có nút `Đặt giá ngay` hay `Mua ngay` — **PASS in Mock Mode**
  - Cổng `AUCTION_RULES` chưa chấp thuận → nút `Khóa cọc` bị disable + hiển thị link quy chế — **PASS in Mock Mode**
  - Buyer 1 (`buyer@nexus.lab`) khóa cọc thành công → xác nhận tiền cọc, ví giảm còn `1.800.000 ₫`, nút `Mua ngay với giá cố định 6.500.000 ₫` hiển thị trên phiên `a1` — **PASS in Mock Mode**
  - Nhập giá thấp hơn mức tối thiểu (`1000` sau khi bỏ HTML `min`) → bị chặn kèm thông báo lỗi `.washi-checkout-error` — **PASS in Mock Mode**
  - Đặt giá hợp lệ `2.000.000 ₫` → thành công, hiện cảnh báo `Bạn đang dẫn đầu`, gắn thẻ `(Bạn)` và `Cao nhất` trong nhật ký đặt giá — **PASS in Mock Mode**
  - Buyer 2 (`buyer2@nexus.lab`) khóa cọc & đặt giá vượt Buyer 1 với `nextMinAfterBuyer1 = 2.100.000 ₫` (`> 2.000.000 ₫`) → trở thành người dẫn đầu — **PASS in Mock Mode**

---

## 12. Trạng thái xác minh Real Backend & External Sandbox

- **Kiểm tra kết nối backend:** `GET http://127.0.0.1:8080/actuator/health` trả về `Unable to connect to the remote server` (backend Spring Boot chưa khởi chạy trong phiên này).
- **Trạng thái báo cáo chính thức:**
  - **Mock Mode:** `PASS in Mock Mode`
  - **Real Backend:** **`REAL BACKEND: NOT TESTED`** (chưa chạy kiểm thử trình duyệt đối với Spring Boot / PostgreSQL thực tế)
  - **External Sandbox (VNPay / GHN):** **`NOT TESTED`** (không thuộc phạm vi Phase D và không thực hiện giao dịch thật)

---

## 13. Kết quả kiểm tra Responsive & Ảnh chụp màn hình trình duyệt

### Ma trận 12 tổ hợp Route × Viewport (`PASS in Mock Mode` — `0px` tràn ngang)
*(Trong lần chạy Playwright đầu tiên phát hiện tràn ngang `2px` tại `320x700` trên `/auctions/:id` do `.washi-btn` có `white-space: nowrap`; đã sửa trong `washi-phase-d.css` bằng cho phép wrap trong `.washi-auction-console` và điều chỉnh padding `@media (max-width: 399px)`, sau đó chạy lại đạt `0px` trên toàn bộ 12/12 tổ hợp.)*

| Route | Viewport | `innerWidth` | `scrollWidth` | `overflowPx` | Kết quả |
| --- | --- | ---: | ---: | ---: | --- |
| `/auctions` | `320x700` | 320 | 320 | 0 | PASS in Mock Mode |
| `/auctions` | `375x812` | 375 | 375 | 0 | PASS in Mock Mode |
| `/auctions` | `768x1024` | 768 | 768 | 0 | PASS in Mock Mode |
| `/auctions` | `1024x768` | 1024 | 1024 | 0 | PASS in Mock Mode |
| `/auctions` | `1280x800` | 1280 | 1280 | 0 | PASS in Mock Mode |
| `/auctions` | `1920x1080` | 1920 | 1920 | 0 | PASS in Mock Mode |
| `/auctions/:id` | `320x700` | 320 | 320 | 0 | PASS in Mock Mode |
| `/auctions/:id` | `375x812` | 375 | 375 | 0 | PASS in Mock Mode |
| `/auctions/:id` | `768x1024` | 768 | 768 | 0 | PASS in Mock Mode |
| `/auctions/:id` | `1024x768` | 1024 | 1024 | 0 | PASS in Mock Mode |
| `/auctions/:id` | `1280x800` | 1280 | 1280 | 0 | PASS in Mock Mode |
| `/auctions/:id` | `1920x1080` | 1920 | 1920 | 0 | PASS in Mock Mode |

### Ảnh chụp màn hình đã kiểm tra trực quan (Scratch Evidence)
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-d-shots\auctions-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-d-shots\auctions-375.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-d-shots\auction-detail-live-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-d-shots\auction-detail-bidding-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-d-shots\auction-detail-375.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-d-shots\auction-detail-scheduled-1280.png`

---

## 14. Kết quả kiểm thử hồi quy Phase A–C2 & Cô lập chủ đề

Tất cả kiểm tra hồi quy trong Playwright và Vitest đều đạt **PASS in Mock Mode**:
- `/` (Landing Page): `[data-torii-theme="washi"]` = `false` (giữ nguyên 100%, `landing-integrity.test.ts` 4/4 PASS).
- `/products` (Phase B): hiển thị 4 sản phẩm trong `.product-grid > *`.
- `/cart` (Phase B): `[data-torii-theme="washi"]` = `true`.
- `/checkout/vnpay-return?vnp_ResponseCode=00` (Phase C1): `[data-torii-theme="washi"]` = `true`.
- `/orders` (Phase C2): `[data-torii-theme="washi"]` = `true`.
- `/staff` & `/admin`: `[data-torii-theme="washi"]` = `false` (không bị rò rỉ CSS Washi).
- Console errors = `0`, Page errors = `0`.

---

## 15. Rủi ro kỹ thuật còn tồn tại

1. **Chưa kiểm thử Real Backend end-to-end:** Các API thực tế (`POST /api/v1/buyer/auctions/{id}/deposit`, `POST /api/v1/buyer/auctions/{id}/bids`, `POST /api/v1/buyer/auctions/{id}/buy-now`, `POST /api/v1/buyer/orders/auction-checkout`, anti-sniping 3 phút từ server và polling 5 giây) đã được giữ nguyên hợp đồng gọi hàm ở tầng mã nguồn nhưng **chưa chạy qua backend Spring Boot đang mở** (`REAL BACKEND: NOT TESTED`).
2. **Winner Checkout trên phiên `ENDED` trong Mock Mode:** Đã giữ nguyên và kiểm tra tĩnh toàn bộ đường đi `canWinnerCheckout` + form nhập địa chỉ giao hàng và `handleWinnerCheckout`, nhưng kịch bản tự động trên trình duyệt hiện mới test trực tiếp trạng thái `LIVE` và `SCHEDULED` (chưa thúc đẩy đồng hồ giả để kết thúc phiên sang `ENDED` rồi submit Winner Checkout).
3. **Độ trung thực pixel Figma `1:5871` & `1:6306`:** Như đã nêu ở Mục 5, 2 frame này được dựng theo `get_metadata` XML kết hợp design tokens đã xác minh từ 6 frame Washi trước đó do giới hạn rate limit của Figma MCP; nếu cần đối chiếu từng chi tiết nhỏ ở cấp pixel sau khi quota Figma MCP được reset, có thể mở lại `get_design_context` để tinh chỉnh không phá vỡ logic.

---

## 16. Đánh giá mức độ sẵn sàng cho Phase E (Seller Center)

- **Sẵn sàng bước sang Phase E (khi được phê duyệt):** **CÓ** — về mặt kiến trúc frontend, toàn bộ 9/14 màn hình Buyer & Auction (Phase A, B, C1, C2, D) đã hoàn chỉnh trên nền Washi cô lập (`[data-torii-theme="washi"]`), vượt qua toàn bộ `typecheck`, `lint`, `build`, `204` unit tests, và kiểm thử responsive `320–1920px` với `0` lỗi console/page và không ảnh hưởng Landing/Staff/Admin.
- **Khuyến nghị trước hoặc song song với Phase E:** Khởi chạy Spring Boot + PostgreSQL QA để chạy một lượt kiểm thử Real Backend xác minh trực tiếp các luồng Checkout/Orders (Phase C1–C2) và Auction Deposit/Bid/Buy Now (Phase D) nhằm chuyển trạng thái từ `PASS in Mock Mode` sang `PASS with Real Backend`.
- **Dừng đúng ranh giới Phase D:** Chưa thực hiện bất kỳ chỉnh sửa nào cho Seller Center, Staff hoặc Admin.
