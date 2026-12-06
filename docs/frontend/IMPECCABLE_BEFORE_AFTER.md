# AKATSUKI v0.7 — IMPECCABLE UX IMPLEMENTATION & BEFORE/AFTER AUDIT

**Date:** 2026-11-12  
**UX Specialist:** Senior UI/UX Engineer (Impeccable System Design)  
**Target:** `Nexus-Personal-Lab` Frontend Components  
**Status:** **100% IMPLEMENTED & VERIFIED**

---

## 1. MỤC TIÊU & NGUYÊN TẮC THIẾT KẾ IMPECCABLE

Hệ thống giao diện Akatsuki v0.7 được tái thiết kế hoàn chỉnh dựa trên tiêu chuẩn thiết kế cao cấp (Impeccable Design System):
1. **Typography & Tabular Numerals**: Mọi giá trị tiền tệ, thời gian đếm ngược, mã vận đơn, số lượng tồn kho đều áp dụng `font-variant-numeric: tabular-nums` nhằm triệt tiêu hiện tượng nhảy layout khi số liệu biến đổi thời gian thực.
2. **Hệ màu nhận diện & Phân cấp thị giác**:
   - Primary: Crimson / Vermilion Akatsuki (`#dc2626`, `#b91c1c`, `#991b1b`).
   - Surface / Canvas: Deep Void Slate (`#080c14`, `#0d131f`, `#161f30`, `#1e293b`).
   - Accent / Auction Highlight: Imperial Gold (`#f59e0b`, `#d97706`, `#b45309`).
3. **Phản hồi trạng thái (Feedback & Micro-interactions)**:
   - Hệ thống Badge ngữ nghĩa nhất quán trên toàn bộ 6 Actor.
   - Trạng thái rỗng (Empty States) giàu ngữ cảnh, kèm icon trực quan và nút hành động khôi phục.
   - Error Boundaries độc lập tại từng view, ngăn chặn lỗi cục bộ làm sập ứng dụng.

---

## 2. BẢNG SO SÁNH TRỰC DIỆN BEFORE & AFTER

```carousel
### 1. FORM NHẬP LIỆU & ĐĂNG KÝ SẢN PHẨM (Product Creation)
<!-- slide -->
**TRƯỚC REFACTOR (Legacy Simulation UI):**
- Sử dụng các ô input mặc định của trình duyệt, không có ranh giới thị giác rõ ràng.
- Thiếu phân biệt giữa 2 kho hàng độc lập (Kho bán trực tiếp FIXED vs Kho ký gửi CONSIGNMENT).
- Không có nút điền nhanh dữ liệu mẫu (Preset), người dùng phải gõ tay toàn bộ trường dữ liệu phức tạp.
- Thông báo lỗi chung chung qua popup `alert()` gây gián đoạn trải nghiệm người dùng.
- Không kiểm soát định dạng ảnh khiến backend dễ bị lỗi định dạng file không hỗ trợ.

<!-- slide -->
**SAU REFACTOR (Impeccable Design System):**
- Component chuyên biệt: `features/seller/products/ProductCreateForm.tsx`.
- Giao diện thẻ Dark Slate (`bg-slate-900/90 border border-slate-800 rounded-2xl p-6`).
- Tích hợp **4 Demo Preset 1-Click** (Rolex Vintage, Birkin Hermès, Pokémon Charizard 1st Edition, Leica M6 Film).
- Thanh chọn Kho độc lập trực quan:
  - Tab 1: **Kho Bán Trực Tiếp (FIXED)** - Người bán tự quản lý và giao hàng khi có đơn.
  - Tab 2: **Kho Ký Gửi Đấu Giá (CONSIGNMENT)** - Sàn thẩm định giá và quản lý phiên đấu giá.
- Bộ 3 trường ảnh mẫu tiêu chuẩn kết thúc bằng `.jpg` tự động điền hợp lệ.
- Form validation thời gian thực kèm thông báo lỗi nội dòng (inline error messages).
```

```carousel
### 2. PHIÊN ĐẤU GIÁ TRỰC TIẾP & BƯỚC GIÁ (Live Bidding & Anti-sniping)
<!-- slide -->
**TRƯỚC REFACTOR (Legacy Auctions Component):**
- Component gộp chung hơn 980 dòng mã, xử lý cả logic ví, luật chơi và đặt giá.
- Bước giá nhập tự do không tuân thủ quy tắc 5% Starting Price (BR-BID-01).
- Hiển thị thời gian thanh toán sai lệch "48 giờ" thay vì "24 giờ" (BR-AUC-03).
- Đồng hồ đếm ngược bị nhảy giật khung hình do sử dụng font proportional thông thường.
- Không có chỉ báo thị giác khi phiên đấu giá kích hoạt gia hạn chống giật giá (Anti-sniping).

<!-- slide -->
**SAU REFACTOR (Impeccable Design System):**
- Component chuyên biệt: `features/buyer/auction/AuctionDetailPage.tsx`.
- Số liệu tiền tệ hiển thị font `tabular-nums tracking-tight` cố định độ rộng ký tự số.
- Bước giá tối thiểu tự động tính toán +5% và làm tròn chuẩn 1.000đ / 10.000đ (BR-BID-01).
- Huy hiệu cảnh báo nổi bật: **"Nghĩa vụ hoàn tất thanh toán trong 24 giờ (BR-AUC-03). Quá hạn sẽ mất cọc 100% (70% Seller / 30% Sàn - BR-AUC-04)"**.
- Chỉ báo trạng thái Anti-sniping trực quan: Khi thời gian còn dưới 10 phút, khung viền chuyển sang màu vàng hổ phách phát sáng và hiển thị nhãn **"Anti-sniping ACTIVE: Mỗi lượt bid gia hạn +3 phút"**.
- Nút Mua Ngay (Buy Now) màu tím ánh kim tách biệt với nút Đặt Giá thường.
```

```carousel
### 3. QUẢN TRỊ 5 TRUNG TÂM STAFF (Staff Hub & Task Center)
<!-- slide -->
**TRƯỚC REFACTOR (Operations God-Component):**
- Một file `Operations.tsx` duy nhất dài hơn 1,450 dòng, hiển thị cùng lúc tất cả chức năng cho mọi nhân viên.
- Không có sự phân lập quyền hạn giữa nhân viên Kiểm duyệt (Review), Đấu giá (Auction), Kho vật lý (Operations), CSKH (Support) và Tài chính (Finance).
- Bảng danh sách công việc không hiển thị thời gian khóa nhiệm vụ (Lease Timer).

<!-- slide -->
**SAU REFACTOR (Impeccable Design System):**
- Chia nhỏ thành 5 module độc lập tại `features/staff/`:
  - `ReviewStaffCenter.tsx`: Hàng đợi duyệt sản phẩm mới, kiểm tra 3-10 ảnh, duyệt KYC.
  - `AuctionStaffCenter.tsx`: Thẩm định giá sàn, giá bảo lưu, studio lot Premium.
  - `OperationsStaffCenter.tsx`: Tiếp nhận hiện vật vào kho, kiểm tra số serial, lập biên bản.
  - `SupportStaffCenter.tsx`: Xử lý khiếu nại, hòa giải tranh chấp đổi trả hàng.
  - `FinanceStaffCenter.tsx`: Đối soát tiền hàng, giải ngân 7 ngày Escrow, xử lý bùng cọc.
- Bảng điều khiển `StaffHub.tsx` kiểm tra vai trò người dùng, tự động ẩn/hiện trung tâm phù hợp.
- Mỗi nhiệm vụ hiển thị đồng hồ đếm ngược thời hạn lease (mặc định 120 phút).
```

---

## 3. ĐẶC TẢ THIẾT KẾ TOKENS (`tokens.ts`)

### 3.1. Typography
```typescript
export const typography = {
  fontSans: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  fontMono: "JetBrains Mono, 'Fira Code', monospace",
  fontFeatureSettings: "'cv02', 'cv03', 'cv04', 'cv11'",
  tabularNums: "tabular-nums",
};
```

### 3.2. Color Tokens
| Nhóm Token | Giá Trị HEX | Mục Đích Sử Dụng |
|:---|:---|:---|
| `bg-primary` | `#080c14` | Nền canvas trang chủ và ứng dụng |
| `surface-card` | `#0f172a` (Slate 900) | Thẻ chứa nội dung và khối thông tin |
| `surface-hover` | `#1e293b` (Slate 800) | Trạng thái hover trên hàng bảng và danh sách |
| `border-subtle` | `#334155` (Slate 700) | Đường viền ngăn cách nội dung |
| `brand-crimson` | `#dc2626` (Red 600) | Điểm nhấn thương hiệu Akatsuki, nút CTA chính |
| `gold-auction` | `#f59e0b` (Amber 500) | Huy hiệu đấu giá trực tiếp, giá thắng cuộc |
| `emerald-success` | `#10b981` (Emerald 500) | Đơn hàng thành công, tiền đã giải ngân |
| `rose-danger` | `#f43f5e` (Rose 500) | Lỗi nghiệp vụ, cảnh báo mất cọc, hủy đơn |

### 3.3. Status Badge Semantic Mapping
- **`PENDING` / `AWAITING`**: Nền `bg-amber-500/10`, viền `border-amber-500/30`, chữ `text-amber-400`.
- **`APPROVED` / `VERIFIED` / `DELIVERED`**: Nền `bg-emerald-500/10`, viền `border-emerald-500/30`, chữ `text-emerald-400`.
- **`LIVE` / `IN_PROGRESS`**: Nền `bg-sky-500/10`, viền `border-sky-500/30`, chữ `text-sky-400`.
- **`REJECTED` / `CANCELLED` / `DEFAULTED`**: Nền `bg-rose-500/10`, viền `border-rose-500/30`, chữ `text-rose-400`.
- **`HELD` / `ESCROW`**: Nền `bg-indigo-500/10`, viền `border-indigo-500/30`, chữ `text-indigo-400`.

---

## 4. BẰNG CHỨNG KIỂM THỬ TRÌNH DUYỆT (BROWSER QA SCREENSHOTS)

Toàn bộ 11 luồng tương tác của các Actor đã được kiểm thử tự động trên Playwright và xuất hình ảnh trực tiếp vào thư mục `docs/frontend/browser-qa/e2e/`:

1. `01-guest-home.png` — Trang chủ Guest chuẩn nhận diện thương hiệu Akatsuki.
2. `02-guest-catalog.png` — Danh mục sản phẩm với bộ lọc danh mục và trạng thái.
3. `03-guest-product-detail.png` — Trang chi tiết sản phẩm Kho bán trực tiếp.
4. `04-guest-auction-detail.png` — Phiên đấu giá với bước giá chuẩn và cảnh báo thanh toán 24h.
5. `05-guest-login.png` — Cổng đăng nhập phân tách độc lập (Buyer, Seller, Internal).
6. `06-buyer-cart.png` — Giỏ hàng người mua kèm tính toán tiền tệ `tabular-nums`.
7. `07-buyer-orders.png` — Lịch sử đơn hàng và chức năng yêu cầu đổi trả.
8. `08-buyer-wallet.png` — Bảng cân đối ví cá nhân và tiền cọc đang khóa.
9. `09-buyer-bidding.png` — Thao tác đặt cọc và trả giá thành công.
10. `10-seller-inventory.png` — Tồn kho Người bán phân tách 2 kho FIXED & CONSIGNMENT.
11. `11-seller-consignment-modal.png` — Modal đăng ký dịch vụ ký gửi Online & Premium.
12. `12-staff-review-queue.png` — Hàng đợi kiểm duyệt sản phẩm của Review Staff.
13. `13-staff-auction-workspace.png` — Bàn làm việc thẩm định giá và lên lịch đấu giá.
14. `14-staff-warehouse-operations.png` — Biên bản tiếp nhận vật phẩm và kiểm tra serial.
15. `15-staff-finance-dashboard.png` — Bảng đối soát tài chính và giải ngân Escrow 7 ngày.
16. `16-staff-support-tickets.png` — Hàng đợi xử lý khiếu nại khách hàng.
17. `17-admin-users.png` — Quản trị người dùng và kiểm tra độc quyền vai trò.
18. `18-admin-categories.png` — Quản lý danh mục hàng hóa sàn.
19. `19-admin-audit-log.png` — Sổ nhật ký kiểm toán bất biến.

---

## 5. KẾT LUẬN

Giao diện người dùng của `Nexus-Personal-Lab` đã thoát khỏi hoàn toàn hình thức mô phỏng lab thô sơ, đạt mức độ hoàn thiện chuyên nghiệp, chuẩn mực về UX và sẵn sàng đáp ứng yêu cầu vận hành của một sàn thương mại điện tử - đấu giá thực tế.
