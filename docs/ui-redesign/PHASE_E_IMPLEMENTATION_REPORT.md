# TORII — PHASE E IMPLEMENTATION REPORT
## Seller Workspace, Products & Consignments — Warm Washi UI Redesign

- **Ngày hoàn thành:** 20/11/2026
- **Workspace:** `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`
- **Phạm vi được cấp phép:** **PHASE E ONLY** — 5 frame Seller đã phê duyệt trong Figma `ZMAMK19tQTVTkEkBo3uNt6`:
  1. Seller Center — `1:9733` (`/seller`)
  2. My Products — `1:10103` (`/seller?tab=inventory`)
  3. Create/Edit Product — `1:9424` (Modal trong `/seller`)
  4. Create Consignment — `1:10569` (Modal trong `/seller`)
  5. My Consignments — `1:10936` (`/seller?tab=consignment`)
- **Bảo toàn nguyên vẹn ngoài phạm vi (0 chỉnh sửa):**
  - Landing Page (`LandingEntrance.tsx`, `KageLanding.tsx`, `FallbackLanding.tsx`, `public/landing-pages/**`)
  - Seller Onboarding (`/seller/onboarding`) & Seller Profile (`/seller/profile`) — giữ nguyên giao diện tối ngoài Washi
  - Staff (`/staff/*`), Admin (`/admin/*`), Auth (`/login*`, `/register*`)
  - Backend (`backend/**`), PostgreSQL, Flyway migrations
  - Kho độc lập `Nexus` và `Nexus-Personal-Lab`

---

## 1. Danh sách tệp tạo mới và chỉnh sửa chính xác

### Tệp tạo mới (4 tệp)
1. `frontend/src/styles/washi-phase-e.css`
   - Stylesheet Warm Washi cô lập hoàn toàn dưới `[data-torii-theme="washi"]` cho 5 màn hình Seller + lớp đồng bộ tối thiểu cho tab Orders/Finance + kiểu `<dialog>` Modal căn giữa trong phạm vi Washi.
2. `frontend/src/features/seller/consignment/ConsignmentList.tsx`
   - Tách sạch phần quản lý hồ sơ ký gửi đấu giá (`1:10936`) ra khỏi `SellerWorkspace.tsx` thành component độc lập với bộ lọc trạng thái, thẻ đề xuất thẩm định, che nhãn `PENDING_POLICY`, nút phản hồi có kiểm soát trạng thái, hiển thị lỗi inline theo từng hồ sơ và biểu mẫu vận đơn gửi kho chỉ cho `PREMIUM`.
3. `frontend/src/features/seller/consignment/mockConsignmentStore.ts`
   - Bộ lưu trữ mô phỏng thuần chỉ chạy khi `MOCK_MODE === true` (không có fallback trong Real Mode), giúp kiểm thử E2E/Unit đầy đủ các kịch bản tạo hồ sơ `ONLINE`/`PREMIUM`, kiểm tra quyền sở hữu/điều kiện sản phẩm, xung đột `409`, chấp thuận/từ chối đề xuất, `PENDING_POLICY`, và khai báo vận đơn gửi kho `PREMIUM`.
4. `frontend/tests/phase-e-seller.test.ts`
   - 7 bộ test thực thi Vitest kiểm tra cô lập CSS/route, vòng đời `ONLINE`/`PREMIUM` & xung đột `409`, chấp thuận/từ chối đề xuất, kiểm định file ảnh `readImage()` (MIME, giới hạn `2 MB`, magic bytes), lan truyền lỗi HTTP (`400`, `401`, `403`, `404`, `409`, `422`, network) của `sprintBApi`/`sprintCApi`, và đối chiếu hợp đồng nguồn.

### Tệp chỉnh sửa (7 tệp)
1. `frontend/src/App.tsx` — Import `./styles/washi-phase-e.css` sau `./styles/washi-phase-d.css`.
2. `frontend/src/features/seller/SellerWorkspace.tsx` — Thiết kế lại Seller Center (`1:9733`) theo Warm Washi, giữ nguyên đồng bộ URL `?tab=inventory|consignment|orders|finance`, 4 thẻ KPI dữ liệu thật, dải `"Việc cần xử lý ngay"` chỉ hiển thị từ dữ liệu thực, banner KYC, khóa đồng bộ chống double-click và gắn `ConsignmentList`.
3. `frontend/src/features/seller/products/ProductList.tsx` — Thiết kế lại My Products (`1:10103`) với thanh tìm kiếm co giãn (bỏ `width: 300px` cứng), bảng desktop (`>= 860px`) + thẻ mobile (`< 860px`) bảo đảm `0px` tràn ngang tại `320px`.
4. `frontend/src/features/seller/products/ProductCreateForm.tsx` — Thiết kế lại Create/Edit Product (`1:9424`) chia 4 phân mục rõ ràng, gắn `<label htmlFor>`, giữ nguyên toàn bộ kiểm định `FIXED`/`CONSIGNMENT`, `submitRevision` khóa danh mục/thương hiệu/serial/tồn kho cho sản phẩm `APPROVED`, `resubmitProduct`, `readImage()`, giữ nguyên dữ liệu đã nhập khi có lỗi và thêm khóa đồng bộ `submitLock`.
5. `frontend/src/features/seller/consignment/ConsignmentModal.tsx` — Thiết kế lại Create Consignment (`1:10569`) phân biệt rõ `ONLINE` và `PREMIUM`, loại bỏ hoàn toàn các giả định chưa được xác minh từ Figma, giữ nguyên `sprintCApi.createConsignmentRequest` và thêm `submitLock`.
6. `frontend/src/features/seller/orders/SellerOrderList.tsx` — Áp dụng style Washi tối thiểu thay thế inline màu tối `#111827`/`#fff`, bảo toàn 100% nghiệp vụ đơn hàng, GHN banner, hủy đơn và xác nhận nhận hàng trả.
7. `frontend/src/features/seller/finance/SellerFinanceOverview.tsx` — Áp dụng style Washi tối thiểu thay thế inline màu tối, bảo toàn 100% `sumPaidPayouts`, `payoutBucket`, `aria-pressed`, `aria-live="polite"` và phân tách trạng thái giải ngân.

---

## 2. Thiết kế lại Seller Center (`1:9733`)

- **Header biên tập & định danh Người bán:** Hiển thị tên shop/người bán (`u?.shopName || u?.name`), vai trò hiện tại (`WashiBadge`), trạng thái KYC (`KYC đã xác thực` / `Chưa xác thực KYC`), nút điều hướng `/seller/onboarding` (giữ nguyên ngoài phạm vi Washi), nút `Làm mới` (ở Real Mode), và CTA chính `+ Thêm sản phẩm mới`.
- **Cảnh báo KYC:** Khi `!isKycVerified`, hiển thị banner `role="alert"` dẫn tới `/seller/onboarding`.
- **4 thẻ KPI dữ liệu thật (không bịa số liệu):**
  1. `Vật phẩm trong kho` (`products.length`) → drill-down vào `tab=inventory` (`ALL`)
  2. `Đơn chờ xác nhận` (`awaitingOrderCount`) → drill-down vào `tab=orders` (`AWAITING`)
  3. `Doanh thu giải ngân` (`settledRevenueDisplay === undefined ? "Chưa có dữ liệu" : money(settledRevenueDisplay)` dùng `sumPaidPayouts(payouts).net`) → drill-down vào `tab=finance`
  4. `Hồ sơ ký gửi (N) · Uy tín` (`u?.sellerScore || 100 / 100`) → drill-down vào `tab=consignment`
- **Dải `"Việc cần xử lý ngay"`:** Chỉ hiển thị các mục có số lượng thực tế `> 0` (đơn chờ Seller xác nhận, đề xuất định giá chờ phản hồi, hồ sơ Premium chờ khai báo gửi kho, sản phẩm bị từ chối cần sửa lại).
- **Đồng bộ tab qua URL:** Giữ nguyên chính xác `/seller?tab=inventory`, `/seller?tab=consignment`, `/seller?tab=orders`, `/seller?tab=finance` — không xóa tab Orders hay Finance.

---

## 3. Thiết kế lại My Products (`1:10103`)

- Giữ nguyên phân tách 2 kho `Kho bán trực tiếp (FIXED)` và `Kho ký gửi đấu giá (CONSIGNMENT)`.
- Thanh công cụ đáp ứng: ô tìm kiếm (`flex: 1 1 200px; max-width: 380px`, không cố định `300px`), bộ lọc trạng thái kiểm duyệt (`ALL`, `APPROVED`, `PENDING`, `REJECTED`), bộ đếm kết quả.
- **Responsive 2 chế độ:**
  - `>= 860px`: Bảng dữ liệu Warm Washi (header `#eae8e4`, ảnh đại diện `50×50`, huy hiệu kiểm duyệt & loại kho, số liệu tồn kho `available(p)` / Tổng / Giữ / Đã bán theo `tabular-nums`, giá niêm yết/tham khảo, cụm nút thao tác căn phải).
  - `< 860px` (`320px`, `375px`, `768px`): Thẻ xếp dọc gọn gàng, bảo đảm `0px` tràn ngang và nút bấm chạm thân thiện.
- **Kỷ luật trạng thái:** Không hiển thị sản phẩm `PENDING` hay `REJECTED` như đã duyệt; hiển thị rõ `rejectionNote`, `Đang tạm dừng bán`, trạng thái lưu kho `isVerifiedNexusCustody(p)`; nút `Tạm dừng`/`Mở bán lại` chỉ mở cho `FIXED && APPROVED`; nút `Mở hồ sơ đấu giá` chỉ bật cho `CONSIGNMENT && APPROVED && !alreadyConsigned`.

---

## 4. Thiết kế lại Create / Edit Product (`1:9424`)

- Giữ nguyên dưới dạng `<Modal>` (`<dialog>` gốc trình duyệt có focus trap & đóng bằng `Escape`), được nâng cấp style Warm Washi căn giữa màn hình.
- Cấu trúc 4 phần rõ ràng: (1) Hình thức niêm yết (`FIXED`/`CONSIGNMENT` khi tạo mới), (2) Thông tin sản phẩm (danh mục lấy trực tiếp từ `sprintBApi.getCategories()` kèm nút `Tải lại danh mục` khi lỗi — không dùng danh mục cổ vật bịa đặt), (3) Giá bán & Tồn kho + Mô tả chi tiết có bộ đếm ký tự trực tiếp, (4) Thư viện hình ảnh (`readImage` kiểm tra JPG/PNG/WebP, `<= 2 MB`, magic bytes; thêm bằng URL; tối đa 10 ảnh; nút `+ Điền nhanh 3 ảnh mẫu chuẩn`).
- Giữ nguyên toàn bộ 3 đường lưu backend: `createProduct`, `submitRevision` (khóa danh mục, thương hiệu, serial, số lượng khi `product.moderation === "APPROVED"` kèm thông báo minh bạch), và `resubmitProduct`.
- Mọi dữ liệu đã nhập được bảo toàn nguyên vẹn khi kiểm định client hoặc máy chủ từ chối (`400`, `401`, `403`, `404`, `409`, `422`, lỗi mạng).

---

## 5. Thiết kế lại Create Consignment (`1:10569`)

- Giữ nguyên dưới dạng `<Modal>` và gọi `sprintCApi.createConsignmentRequest(product.id, { serviceType, expectedPrice, note })` ở Real Mode.
- Phân biệt minh bạch 2 mô hình:
  - `ONLINE` (Ký gửi Trực tuyến): Người bán tự bảo quản hiện vật (sàn không giữ hàng vật lý) và tự đóng gói bàn giao sau phiên.
  - `PREMIUM` (Ký gửi Lưu kho Cao cấp): Sau khi chấp thuận đề xuất định giá, Người bán gửi hiện vật về kho bảo an Torii và khai báo mã vận đơn gửi kho — **không tự tạo vận đơn GHN**.
- **Loại bỏ 100% giả định không được hỗ trợ từ Figma:** Không có phí cố định `8%`, không có thời lượng `48–72 giờ` hay `30–90 ngày`, không có bước giá cứng `200.000 đ / bước`, không có công thức `70–80%`, không có cam kết bảo hiểm/lưu kho bịa đặt.

---

## 6. Thiết kế lại My Consignments (`1:10936`)

- Component `ConsignmentList.tsx` hiển thị đầy đủ: ảnh & tên hiện vật, huy hiệu `ONLINE`/`PREMIUM`, huy hiệu trạng thái tiếng Việt đầy đủ (không rò rỉ enum thô như `PROPOSAL_ACCEPTED` hay `PENDING_POLICY`), huy hiệu lưu kho bảo an (`physicalCustody`), dấu thời gian do backend cung cấp (`createdAt`, `updatedAt`, `respondedAt`), giá kỳ vọng, vận đơn gửi kho (nếu có), và mô tả hành động kế tiếp dựa trên trạng thái thật.
- Khối đề xuất định giá (`latestProposal`): phiên bản, định giá thị trường, giá khởi điểm, giá sàn bảo lưu, giá mua ngay (`Không áp dụng` nếu trống), phí dịch vụ ước tính **che `PENDING_POLICY` thành `"Chờ xác nhận chính sách"`** kèm giải thích rõ ràng.
- Nút `Chấp nhận đề xuất` và `Yêu cầu thẩm định lại` (`>= 10` ký tự) chỉ hiển thị khi `proposal.status === "SUBMITTED"`, có khóa chống double-click và báo lỗi inline khi xung đột `409` / quá hạn.
- Form `Gửi hiện vật về kho lưu ký bảo an` chỉ hiển thị khi `serviceType === "PREMIUM" && !physicalCustody && status ∈ {PROPOSAL_ACCEPTED, AWAITING_INBOUND_SHIPMENT, FEE_PENDING}` — không bao giờ hiển thị trên hồ sơ `ONLINE`.

---

## 7. Bảo toàn tab Orders & Finance

- **`SellerOrderList.tsx`:** Bảo toàn 100% `getSellerOrders`, `getSellerReturns`, `confirmSellerReturnReceipt`, `confirmSellerOrder`, `rejectSellerOrder`, `createSellerShipmentLabel`, `syncSellerShipment`, `processSellerCancellation`, `getProviderStatus`, `.order-list-shipping-badge`, liên kết `Chi tiết đơn`, và thông báo đơn `PREMIUM_AUCTION` do Operations xuất vận đơn. Không khởi tạo vận đơn GHN thật trong quá trình kiểm thử.
- **`SellerFinanceOverview.tsx`:** Bảo toàn 100% `sumPaidPayouts`, `payoutBucket`, bộ lọc theo nhóm trạng thái (`PAID`, `PENDING`, `HOLDING`, `BLOCKED`, `DISPUTE`, `CANCELLED`), không bao giờ cộng khoản tạm giữ/chờ xử lý vào doanh thu đã giải ngân.

---

## 8. Độ trung thực thiết kế Figma & Giới hạn truy xuất

- **Kiểm tra trực tiếp Figma MCP:** Lệnh `get_design_context` gọi vào node `1:9733` tiếp tục nhận lỗi giới hạn gói Starter (`mcp_rate_limit_paywall`).
- **Nguồn đối chiếu thực tế đã sử dụng:**
  - Cây phân cấp XML từ `get_metadata` đã trích xuất trước đó cho cả 5 frame Seller (`1:9733`, `1:10103`, `1:9424`, `1:10569`, `1:10936`) trong `FIGMA_SCREEN_MAPPING.md`.
  - Toàn bộ hệ thống token Warm Washi đã xác minh đầy đủ ở Phase A–D (`#fbf9f5`, `#ffffff`, `#f5f3ef`, `#efeeea`, `#eae8e4`, `#dbdad6`, `#1b1c1a`, `#59413e`, `#941d17`, `#166534`, `#775a19`, `Plus Jakarta Sans`, `JetBrains Mono`).
- **Tuyên bố trung thực:** Cả 5 màn hình Seller đều khớp cấu trúc bố cục, hệ thống token và tinh thần Warm Washi của Figma, nhưng **chưa thể đối chiếu pixel 1:1 qua ảnh render trực tiếp từ Figma MCP** do giới hạn `mcp_rate_limit_paywall` của tài khoản Starter.

---

## 9. Bảo toàn API & RBAC

- Đối chiếu chỉ đọc với 3 controller backend (`SellerProductController.java`, `SellerConsignmentController.java`, `SellerOrderController.java`) và `ConsignmentServiceImpl.java`: giữ nguyên 100% URL, HTTP method, payload và rule phân quyền `@PreAuthorize("hasRole('SELLER')")`.
- Kiểm thử RBAC trên trình duyệt (`PASS in Mock Mode`):
  - Khách chưa đăng nhập vào `/seller` → chuyển hướng về `/login?next=%2Fseller`.
  - Tài khoản chỉ có vai trò `BUYER` (`buyer@nexus.lab`) vào `/seller` → bị chặn bởi `<Guard roles={["SELLER"]} />` với thông báo `"Không có quyền truy cập"`.
  - Tài khoản vai trò kép `BUYER`/`SELLER` (`seller@nexus.lab`) đăng nhập qua `/login/seller` → truy cập đầy đủ `/seller`, còn `/seller/onboarding` vẫn giữ giao diện tối độc lập.
  - Kiểm thử quyền sở hữu trong `phase-e-seller.test.ts`: Seller khác tạo hồ sơ ký gửi cho sản phẩm không thuộc sở hữu bị từ chối với `ApiError(403)`.

---

## 10. Kiểm định sản phẩm, sửa đổi & gửi duyệt lại

- `FIXED`: mô tả `25–250` ký tự, `3–10` ảnh, giá `> 0`, tồn kho nguyên `>= 1`.
- `CONSIGNMENT`: mô tả `>= 15` ký tự, `1–10` ảnh, `stock = 1` cố định.
- File ảnh (`readImage`): từ chối MIME sai (`application/pdf`), dung lượng `> 2 MB`, và tệp giả mạo magic bytes (`PASS` trong `phase-e-seller.test.ts`).
- Sản phẩm `APPROVED`: khóa `category`, `brand`, `serial`, `stock`, gọi `sprintBApi.submitRevision` (`Gửi duyệt chỉnh sửa`).
- Sản phẩm `PENDING` / `REJECTED`: hiển thị `rejectionNote` (nếu có) và gọi `sprintBApi.resubmitProduct` (`Lưu & Gửi duyệt lại`).
- Xử lý lỗi HTTP `400`, `401`, `403`, `404`, `409`, `422` và lỗi mạng đã kiểm chứng bằng test `fetch` mock; dữ liệu đã nhập trong form được bảo toàn khi có lỗi.

---

## 11. Xác minh luồng ONLINE vs PREMIUM

- **Tạo hồ sơ `ONLINE` (`PASS in Mock Mode` & Unit):** `physicalCustody = false`, chuyển về tab `consignment`, không hiển thị biểu mẫu gửi hàng về kho bảo an, từ chối gọi `submitMockInboundShipment` (`ApiError 400`).
- **Tạo hồ sơ `PREMIUM` (`PASS in Mock Mode` & Unit):** Sau khi chấp thuận đề xuất định giá (`PROPOSAL_ACCEPTED`), biểu mẫu `Gửi hiện vật về kho lưu ký bảo an` mở ra; khai báo `Viettel Post` + `VN-VAULT-2026` lưu thành công và hiển thị rõ trên thẻ hồ sơ mà không gọi API GHN.
- **Yêu cầu không hợp lệ / trùng lặp (`PASS in Mock Mode` & Unit):** Sản phẩm `FIXED`, sản phẩm `PENDING`, giá kỳ vọng `< 100.000 ₫`, hoặc tạo trùng trên cùng `productId` (`409 Conflict`) đều bị chặn với thông báo rõ ràng.

---

## 12. Xác minh chấp thuận / từ chối đề xuất & Xung đột trạng thái

- Phản hồi từ chối `< 10` ký tự bị chặn với thông báo lỗi inline `role="alert"`.
- Phản hồi từ chối hợp lệ (`>= 10` ký tự) cập nhật đề xuất sang `REJECTED` và lưu `sellerFeedback`.
- Chấp thuận đề xuất hợp lệ chuyển `PROPOSAL_PENDING → PROPOSAL_ACCEPTED`, lưu `respondedAt`.
- Thử chấp thuận hoặc từ chối lại đề xuất đã phản hồi/không còn `SUBMITTED` trả `409 Conflict` (`PASS` trong `phase-e-seller.test.ts`).
- Ràng buộc `PENDING_POLICY`: chuỗi thô `"PENDING_POLICY"` hoàn toàn không xuất hiện trong `document.body.innerText`, thay bằng `"Chờ xác nhận chính sách"`.

---

## 13. Kết quả kiểm tra Responsive & Ảnh chụp màn hình trình duyệt

### Ma trận 24 tổ hợp Route × Viewport (`PASS in Mock Mode` — `0px` tràn ngang)
Toàn bộ **24/24** tổ hợp đạt `overflowPx === 0`:
- `/seller?tab=inventory` × `320`, `375`, `768`, `1024`, `1280`, `1920` → **6/6 PASS (0px)**
- `/seller?tab=consignment` × `320`, `375`, `768`, `1024`, `1280`, `1920` → **6/6 PASS (0px)**
- `/seller?tab=orders` × `320`, `375`, `768`, `1024`, `1280`, `1920` → **6/6 PASS (0px)**
- `/seller?tab=finance` × `320`, `375`, `768`, `1024`, `1280`, `1920` → **6/6 PASS (0px)**

### Lỗi giao diện phát hiện qua kiểm tra ảnh chụp trực quan & đã sửa trong Phase E
1. `<dialog>` modal bị lệch góc trên bên trái do kế thừa reset margin → đã thêm `margin: auto;` trong `washi-phase-e.css`.
2. `<select class="washi-inv-select">` bị kéo giãn 100% bề rộng trên desktop do rule `select { width: 100%; }` toàn cục → đã cố định `width: auto !important; min-width: 210px` trên `>= 560px`.
3. `<thead>` bảng My Products & Finance bị nền đen do rule `table thead th` tối có độ ưu tiên cao hơn → đã ghi đè có phạm vi `background: var(--washi-bar) !important; color: var(--washi-ink-secondary) !important;`.
4. Trạng thái `PROPOSAL_ACCEPTED` hiển thị chuỗi enum tiếng Anh trong `ConsignmentList` → đã bổ sung bộ ánh xạ tiếng Việt `CONSIGNMENT_STATUS_MAP` và `PROPOSAL_STATUS_MAP`.
5. Tiêu đề `h2`/`h3` trong Seller Center hơi sát chữ do kế thừa tracking cũ → đã chuẩn hóa `letter-spacing: -0.01em`.

### Bằng chứng ảnh chụp màn hình đã kiểm tra trực quan
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-e-shots\seller-center-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-e-shots\seller-inventory-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-e-shots\seller-product-modal-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-e-shots\seller-consignment-modal-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-e-shots\seller-consignments-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-e-shots\seller-orders-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-e-shots\seller-finance-1280.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-e-shots\seller-center-375.png`
- `C:\Users\ACER\.gemini\antigravity\brain\6838482e-f9e3-49af-8ac6-24ae2e7fe67e\scratch\phase-e-shots\seller-consignments-375.png`

---

## 14. Kết quả Typecheck, Vitest, ESLint & Production Build

Chạy tại `C:\Users\ACER\Documents\ChatGPT\OJT\Torii`:
1. `npm --prefix frontend run typecheck` → **PASS** (`0` lỗi)
2. `npm --prefix frontend test` → **PASS** (**21/21** test files, **`211 passed | 2 todo (213)`**):
   - `tests/phase-e-seller.test.ts` — **7/7 PASS** (mới)
   - `tests/sprint-c-consignment.test.ts` — **7/7 PASS**
   - `tests/seller-payout-summary.test.ts` — **2/2 PASS**
   - `tests/landing-integrity.test.ts` — **4/4 PASS**
   - `tests/washi-theme-scope.test.ts` — **4/4 PASS**
   - `tests/phase-b-buyer-ui.test.ts` — **3/3 PASS**
   - `tests/phase-c1-checkout-vnpay.test.ts` — **3/3 PASS**
   - `tests/phase-c2-orders.test.ts` — **4/4 PASS**
   - `tests/phase-d-auctions.test.ts` — **4/4 PASS**
   - `tests/order-return-eligibility.test.ts` — **7/7 PASS**
3. `npm --prefix frontend run lint` → **PASS** (`0` errors, `0` warnings)
4. `npm --prefix frontend run build` → **PASS** (`built in 4.28s`, `dist/assets/SellerWorkspace-PcB8P04Z.js` `67.02 kB`, `dist/assets/index-DTZxK1lr.js` `486.76 kB`, `dist/assets/index-B--to4av.css` `167.51 kB`)

---

## 15. Xác minh Mock Mode (`verify-phase-e.mjs`)

- **Trạng thái:** **`PASS in Mock Mode`** trên tất cả nhóm kiểm thử trong phạm vi Phase E (`rbacChecks`, `sellerCenterChecks`, `inventoryChecks`, `productModalChecks`, `consignmentModalChecks`, `consignmentsTabChecks`, `ordersAndFinanceChecks`, `24/24 responsiveMatrix`).
- **Console & Page Errors:**
  - `0` page errors trên toàn bộ phiên chạy.
  - `0` console errors trên tất cả các route thuộc phạm vi Phase E (`/seller`, `/seller?tab=*`, các modal, `/products`, `/auctions`, `/`, `/staff`, `/admin`).
  - Ghi nhận minh bạch: 2 lỗi mạng `500` từ proxy Vite phát sinh riêng tại route ngoài phạm vi `/seller/onboarding` (`SellerOnboardingPage.tsx` gọi API KYC thật khi backend Spring Boot đang tắt — giữ nguyên không chỉnh sửa theo giới hạn Phase E).

---

## 16. Xác minh Real Backend & External Sandbox

- **Kiểm tra sức khỏe backend:** `GET http://127.0.0.1:8080/actuator/health` → `Unable to connect to the remote server` (Spring Boot / PostgreSQL chưa khởi chạy).
- **Trạng thái chính thức:**
  - **Mock Mode:** **`PASS in Mock Mode`**
  - **Real Backend:** **`REAL BACKEND: NOT TESTED`** (chưa kiểm chứng trực tiếp `getInventory`, `getMyConsignmentRequests`, `getSellerOrders`, `getSellerPayouts`, `getCategories` với Spring Boot thật)
  - **External Sandbox (VNPay / GHN):** **`NOT TESTED`** (không khởi tạo vận đơn GHN hay giao dịch thật)

---

## 17. Bằng chứng hồi quy Phase A–D & Cô lập chủ đề

- `/` (Landing Page): `[data-torii-theme="washi"]` = `false`, `landing-integrity.test.ts` 4/4 PASS.
- `/products` (Phase B) & `/auctions` (Phase D): `[data-torii-theme="washi"]` = `true`.
- `/seller/onboarding`: `[data-torii-theme="washi"]` = `false` (giữ giao diện tối ngoài phạm vi Washi).
- `/staff` & `/admin`: `[data-torii-theme="washi"]` = `false` (không rò rỉ CSS Washi).
- Toàn bộ test hồi quy Phase A–D (`washi-theme-scope`, `phase-b-buyer-ui`, `phase-c1-checkout-vnpay`, `phase-c2-orders`, `phase-d-auctions`) đạt 100% PASS.

---

## 18. Điểm tồn đọng / Blockers còn lại

1. **Real Backend chưa được kiểm thử trực tiếp (`REAL BACKEND: NOT TESTED`):** Cần khởi chạy Spring Boot + PostgreSQL QA ở Phase F để chạy kiểm thử read-only và hợp đồng thực tế cho cả 14 màn hình đã thiết kế lại (Phase A–E).
2. **Figma MCP `get_design_context` rate-limit trên gói Starter:** 5 frame Seller (`1:9733`, `1:10103`, `1:9424`, `1:10569`, `1:10936`) được dựng từ `get_metadata` XML + token Warm Washi đã xác minh; chưa đối chiếu pixel trực tiếp qua ảnh render Figma MCP.
3. **`SellerOnboardingPage.tsx` (ngoài phạm vi Phase E):** Trong Mock Mode, truy cập `/seller/onboarding` khi backend tắt vẫn gọi `/api/v1/seller/kyc/*` gây 2 lỗi 500 trên proxy dev; chưa sửa vì file này nằm ngoài phạm vi Phase E.
4. **Trạng thái KYC chưa xác thực trong giao diện trình duyệt:** Banner `!isKycVerified` đã được kiểm tra ở tầng mã nguồn (`SellerWorkspace.tsx` và `ConsignmentModal.tsx`), còn kịch bản E2E trình duyệt hiện dùng tài khoản seed `seller@nexus.lab` có sẵn `identity: "VERIFIED"`.

---

## 19. Đánh giá mức độ sẵn sàng cho Phase F (Full-System Verification)

- **Sẵn sàng bước sang Phase F (khi được phê duyệt):** **CÓ** — toàn bộ **14/14 màn hình đã phê duyệt** (Phase A, B, C1, C2, D, E) hiện đã hoàn chỉnh trên hệ thống Warm Washi cô lập (`[data-torii-theme="washi"]`), vượt qua `typecheck`, `lint`, `build`, `211` unit tests và kiểm thử responsive `320–1920px` với `0px` tràn ngang, đồng thời bảo toàn nguyên vẹn Landing Page, Staff, Admin, Backend và các kho ngoài phạm vi.
- **Dừng đúng ranh giới Phase E:** Chưa bắt đầu Phase F. Chờ phê duyệt của người dùng trước khi khởi chạy xác minh toàn hệ thống Phase F (và kiểm thử Real Backend nếu Spring Boot/PostgreSQL sẵn sàng).
