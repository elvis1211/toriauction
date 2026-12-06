# TORII — PHASE F: UI/UX VISUAL & RESPONSIVE AUDIT

- **Ngày kiểm toán:** 20/11/2026
- **Hệ thống thiết kế:** Warm Washi Route-Scoped Design System (`[data-torii-theme="washi"]`, `washi-theme.css` + `washi-phase-b.css` → `washi-phase-e.css`).
- **Tỷ lệ cô lập chủ đề:** **100%** (mọi selector Washi đều nằm dưới `[data-torii-theme="washi"]`; xác minh qua `washi-theme-scope.test.ts`, `phase-b-buyer-ui.test.ts`, `phase-c1-checkout-vnpay.test.ts`, `phase-c2-orders.test.ts`, `phase-d-auctions.test.ts`, `phase-e-seller.test.ts`, và `landing-integrity.test.ts`).

---

## 1. Phạm vi đối chiếu Figma (Báo cáo trung thực)

- **Nguồn Figma:** `https://www.figma.com/design/ZMAMK19tQTVTkEkBo3uNt6/Untitled?node-id=0-1`
- **6/14 frame có `get_design_context` đầy đủ (CSS + visual layout):**
  - Marketplace (`1:7615`), Product Detail (`1:9201`), Shopping Cart (`1:8188`), Checkout (`1:7329`), VNPay Payment Result (`1:6868`), My Orders (`1:7056`).
- **8/14 frame dựng từ `get_metadata` XML + hệ token Warm Washi đã xác minh (do giới hạn gói Starter `mcp_rate_limit_paywall`):**
  - Order Detail (`1:6622`), Auction Marketplace (`1:5871`), Auction Detail (`1:6306`), Seller Center (`1:9733`), My Products (`1:10103`), Create/Edit Product (`1:9424`), Create Consignment (`1:10569`), My Consignments (`1:10936`).
- **Tuyên bố minh bạch:** Không tuyên bố "trùng khớp pixel 1:1" cho 8 frame bị giới hạn quota Figma MCP; toàn bộ 14 frame đều nhất quán hệ màu Warm Washi (`#fbf9f5`, `#ffffff`, `#f5f3ef`, `#efeeea`, `#eae8e4`, `#1b1c1a`, `#59413e`, `#941d17`, `#166534`, `#775a19`), phông chữ (`Plus Jakarta Sans` + `JetBrains Mono` `tabular-nums`), tỷ lệ lưới và phân cấp biên tập.

---

## 2. Kết quả kiểm tra Responsive đa độ rộng (`320px–1920px`)

### A. Real Backend Route Sweep (`scripts/torii-route-browser.mjs`) — **PASS — Real Backend**
- **Tổng phép đo:** **378 phép đo** (toàn bộ route công khai + 8 nhóm vai trò đăng nhập × 7 độ rộng: `320`, `360`, `390`, `768`, `1024`, `1366`, `1920`).
- **Số phép đo lỗi:** **`0`**
  - `overflow = 0` trên toàn bộ 378 phép đo
  - `brokenImages = 0` trên toàn bộ 378 phép đo
  - `leaks = []` (không rò rỉ `PENDING_POLICY`, `BR-*`, `ACTOR-EXCL-*`, stack trace)
  - `pageErrors = []`

### B. Cart Responsive Regression (`scripts/qa/commerce-regression.mjs`) — **PASS — Real Backend**
- Kiểm tra 7 độ rộng (`320`, `360`, `390`, `768`, `1024`, `1366`, `1920`), xác nhận nút thanh toán nhìn thấy và bấm được tại `320px`, `overflow = 0` trên toàn bộ 7 độ rộng.

### C. Mock Mode Focused Responsive Matrices — **PASS — Mock Mode**
- Phase D (`/auctions`, `/auctions/:id` × 6 độ rộng `320–1920px`): **12/12 PASS (`0px` overflow)** sau khi sửa tràn ngang `2px` trên nút console tại `320px`.
- Phase E (`/seller?tab=inventory|consignment|orders|finance` × 6 độ rộng `320–1920px`): **24/24 PASS (`0px` overflow)** với bảng desktop (`>= 860px`) chuyển sang thẻ xếp dọc mobile (`< 860px`).

---

## 3. Kiểm tra Trực quan & Khả năng truy cập (Accessibility & Visual QA)

Các lỗi trực quan và khả năng truy cập phát hiện qua kiểm tra ảnh chụp và Playwright đã được sửa triệt để:
1. **Modal `<dialog>` trong Washi:** Căn giữa màn hình (`margin: auto`), nền giấy trắng `#ffffff`, lớp phủ mờ nhẹ, focus trap gốc trình duyệt và đóng bằng phím `Escape`.
2. **Bảng My Products & Finance `<thead>`:** Ghi đè quy tắc nền tối cũ để hiển thị dải tiêu đề `#eae8e4` chữ `#59413e` rõ nét.
3. **Toolbar kho hàng Seller:** Loại bỏ độ rộng cứng `300px` trên ô tìm kiếm và giới hạn độ rộng `<select>` để nằm gọn trên 1 hàng ở desktop và xếp dòng gọn ở `320px`.
4. **Nhãn truy cập duy nhất (`BUG-F-005`, `BUG-F-006`, `BUG-F-007`):**
   - Tách `aria-label` nhóm lọc nhanh trạng thái đấu giá khỏi `<select>` `Trạng thái phiên`.
   - Đổi `aria-label` hai nút `−`/`+` sang `"Bớt 1 sản phẩm"` / `"Thêm 1 sản phẩm"` để `"Số lượng"` gắn duy nhất với ô `<input type="number">`.
   - Đánh dấu liên kết ảnh thumbnail trong giỏ hàng `aria-hidden="true" tabIndex={-1}` để loại bỏ liên kết trùng lặp cho trình đọc màn hình và điều hướng bàn phím.
5. **Nhãn trạng thái tiếng Việt đầy đủ:** Thay thế chuỗi `PROPOSAL_ACCEPTED` bằng bộ ánh xạ `CONSIGNMENT_STATUS_MAP` và `PROPOSAL_STATUS_MAP` tiếng Việt trên `ConsignmentList.tsx`.

---

## 4. Cô lập Landing Page, Staff, Admin & Auth

- `/` (Landing Page Kage & entrance): `[data-torii-theme="washi"]` = **`false`**; `landing-integrity.test.ts` **4/4 PASS**.
- `/seller/onboarding` & `/seller/profile`: `[data-torii-theme="washi"]` = **`false`** (giữ giao diện tối hiện có).
- `/staff/*` (5 trung tâm Staff) & `/admin/*`: `[data-torii-theme="washi"]` = **`false`**; toàn bộ hoạt động vận hành vẫn vượt qua `torii-demo-browser.mjs` và `torii-route-browser.mjs`.
