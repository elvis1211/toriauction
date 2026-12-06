# BÁO CÁO ÁP DỤNG HỆ THỐNG THIẾT KẾ IMPECCABLE DESIGN SYSTEM — v0.7

**Tham chiếu thiết kế:** `PRODUCT.md`, `DESIGN.md`, bộ kỹ năng Impeccable (`.agents/skills/impeccable/SKILL.md`), `frontend/src/styles/tokens.css`, `frontend/src/styles/typography.css`.

---

## 1. Hệ thống Token & Thư viện Component Chuẩn hóa (`shared/ui/`)

Đã xây dựng và đưa vào sử dụng thực tế tại `App.tsx` + `ProfilePage.tsx` + `WalletPage.tsx`:

- **Stylesheet chuẩn hóa:** [ui-kit.css](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/frontend/src/styles/ui-kit.css) (359 dòng CSS quy chuẩn spacing, surface `#10161e`/`#0c1118`, border tinh tế, vermilion accent `#e11d48`, focus ring `:focus-visible`, tabular numerals cho toàn bộ con số tài chính và thống kê).
- **Thư viện Component dùng chung:** [shared/ui/index.tsx](file:///c:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/frontend/src/shared/ui/index.tsx):
  - `Button`: Hỗ trợ các biến thể `primary`, `secondary`, `outline`, `ghost`, `danger`, kích thước `sm`/`md`/`lg`, trạng thái `loading` kèm spinner và `icon`.
  - `FormField`, `Input`, `Textarea`, `Select`, `PasswordInput`: Chuẩn hóa label, dấu `*` bắt buộc, hint giải thích rõ ràng, thông báo lỗi `role="alert"`, nút hiện/ẩn mật khẩu có `aria-label`.
  - `StatusBadge`: Gắn trực tiếp với `StatusVisual` từ `statusMapper.ts` (`neutral`, `info`, `success`, `warning`, `danger`).
  - `Tabs`: Hỗ trợ `role="tablist"`, `aria-selected`, cuộn ngang gọn gàng trên mobile, badge đếm số mục.
  - `Dialog` & `ConfirmDialog`: Có `role="dialog"`, `aria-modal="true"`, đóng bằng phím `Escape` hoặc click backdrop, xác nhận thao tác nguy hiểm (xóa địa chỉ, thu hồi phiên, bỏ qua thay đổi chưa lưu).
  - `SectionCard`, `EmptyState`, `ErrorState`, `Skeleton`, `Breadcrumb`.

---

## 2. Cải thiện Tính nhất quán & Khắc phục Cảm giác "Demo"

1. **Loại bỏ thông điệp và nhãn Lab khỏi chế độ chạy thật:** Header, Footer, màn hình loading và lỗi trong `Shell.tsx` và `context.tsx` sử dụng thương hiệu **AKATSUKI NEXUS · VIỆT NAM · 2026**; khối Personal Lab chỉ xuất hiện khi bật `VITE_USE_MOCK_API=true`.
2. **Typography & Thứ bậc thị giác (Hierarchy):** Tiêu đề trang sử dụng `clamp(1.4rem, 2.5vw, 1.85rem)` rõ ràng; sử dụng `font-variant-numeric: tabular-nums` cho điểm uy tín, số dư ví (`15.000.000 đ`), tiền cọc tạm giữ và số liệu thống kê; loại bỏ chữ in hoa thừa và icon emoji thô thay bằng bộ icon Lucide đồng nhất.
3. **Tính trung thực trong dữ liệu:** Các trạng thái xác minh (`Email đã xác minh`, `Chưa xác minh OTP SĐT`), thời gian tham gia, lần đổi mật khẩu gần nhất và điểm uy tín đều lấy 100% từ PostgreSQL thay vì điền số liệu minh họa tĩnh.
