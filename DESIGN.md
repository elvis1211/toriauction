# Design System

<!-- impeccable:design-schema 1 -->

## Visual Identity: Torii Kage & Torii Aesthetics

Torii kết hợp chiều sâu văn hóa Á Đông (Cổng trời Torii, bóng trăng Kage, sắc son chu sa) với kỷ luật khắt khe của hệ thống sàn giao dịch nghệ thuật cao cấp.

- **Theme cốt lõi:** Dark Theme chủ đích (Sâu thẳm, bí ẩn, tôn vinh hình ảnh cổ vật).
- **Màu sắc chủ đạo:**
  - `Surface Root`: Nền đen thẫm mực nho `#090D16` / `#05070B`
  - `Surface Elevated`: Nền thẻ và bảng điều khiển `#0F172A` / `#131C31`
  - `Surface Highlight`: Đường viền và trạng thái tương tác `#1E293B` / `#334155`
  - `Accent Vermilion (Son Chu Sa)`: Điểm nhấn thương hiệu Torii `#E11D48` / `#BE123C`
  - `Accent Amber (Vàng Đồng Cổ)`: Điểm nhấn đấu giá, tiền cọc và uy tín `#D97706` / `#F59E0B`
  - `Accent Emerald (Ngọc Bích)`: Thành công, chứng nhận thẩm định `#059669` / `#10B981`
  - `Text Primary`: Trắng ngà `#F8FAFC` (Tương phản ≥ 12:1 trên nền tối)
  - `Text Secondary`: Xám bạc sương mai `#94A3B8` (Tương phản ≥ 5.5:1 trên nền tối)
  - `Text Muted`: Xám đá `#64748B` (Tương phản ≥ 4.5:1 cho nhãn phụ)

---

## Typography Hierarchy

- **Font Family:** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif`
- **Chữ số tài chính:** Bắt buộc sử dụng `font-variant-numeric: tabular-nums` cho mọi số tiền VNĐ, bước giá, thời gian đếm ngược và mã định danh.
- **Tỷ lệ phân cấp (Type Scale):**
  - `Display / Page Title (H1)`: `2rem` (32px) - `2.5rem` (40px) | `font-bold` | `tracking-tight (-0.025em)`
  - `Section Title (H2)`: `1.5rem` (24px) - `1.75rem` (28px) | `font-bold` | `tracking-tight (-0.02em)`
  - `Card / Modal Title (H3)`: `1.125rem` (18px) - `1.25rem` (20px) | `font-semibold` | `tracking-normal`
  - `Body Standard`: `0.9375rem` (15px) | `leading-relaxed (1.6)` | Tối đa `70ch` độ dài dòng
  - `Body Small / Labels`: `0.8125rem` (13px) | `font-medium` | `leading-normal`
  - `Caption / Badge Text`: `0.75rem` (12px) | `font-semibold` | `tracking-wide (0.02em)`

---

## Spacing & Elevation System

- **Hệ thống Spacing (Thang 4px / 8px):**
  - `xs`: 4px | `sm`: 8px | `md`: 16px | `lg`: 24px | `xl`: 32px | `2xl`: 48px | `3xl`: 64px
- **Bo góc (Corner Radius):**
  - Controls (Input, Button, Select): `8px` (`rounded-lg`)
  - Cards & Panels: `12px` - `16px` (`rounded-xl`)
  - Modals & Drawers: `16px` - `20px` (`rounded-2xl`)
  - Status Badges / Pills: `9999px` (`rounded-full`)
- **Độ sâu (Elevation & Shadows):**
  - `Elevation 1 (Card)`: Border `1px solid rgba(255, 255, 255, 0.08)` + Soft shadow `0 4px 20px -2px rgba(0, 0, 0, 0.5)`
  - `Elevation 2 (Dropdown / Popover)`: Border `1px solid rgba(255, 255, 255, 0.12)` + Shadow `0 10px 25px -5px rgba(0, 0, 0, 0.7)`
  - `Elevation 3 (Modal / Dialog)`: Border `1px solid rgba(255, 255, 255, 0.16)` + Shadow `0 20px 40px -10px rgba(0, 0, 0, 0.9)`

---

## Impeccable Craft Floor & Anti-Pattern Bans

Tuân thủ nghiêm ngặt chuẩn mực Impeccable Craft Floor (`reference/craft-floor.md`):

1. **Tuyệt đối không dùng Kicker / Eyebrow:** Tiêu đề tự mang đầy đủ trọng lượng, không dùng các nhãn nhỏ vô nghĩa phía trên tiêu đề.
2. **Tuyệt đối không dùng Gradient Text:** Độ nhấn mạnh đến từ kích thước, độ dày font và màu sắc thực tế.
3. **Tuyệt đối không dùng Card lồng trong Card:** Bố cục phẳng, tinh gọn, nhóm thông tin theo khoảng trống (whitespace) thay vì nhét container chồng chéo.
4. **Tuyệt đối không dùng Hard Offset Shadow (Box shadow không mờ):** Đổ bóng phải có blur mềm mại tự nhiên.
5. **Tuyệt đối không dùng Emoji/Unicode icon làm biểu tượng điều hướng:** 100% sử dụng thư viện icon Lucide với độ dày stroke đồng nhất (`size={16}` hoặc `size={18}`).
6. **Bắt buộc hỗ trợ đầy đủ các trạng thái:** Default, Hover, Focus-visible (vòng focus rõ ràng cho bàn phím), Active, Disabled, Loading (Spinner/Skeleton), Empty State, và Error State cụ thể.
7. **Custom Scrollbar & Selection:** Thống nhất màu bôi đen văn bản `::selection` theo sắc đỏ Torii `rgba(225, 29, 72, 0.3)`.

---

## Component Specifications

- **Button:**
  - `Primary`: Nền son chu sa `bg-rose-600 hover:bg-rose-500`, text trắng, bo góc 8px, font đậm, độ cao 40px (desktop) / 44px (touch target).
  - `Secondary`: Nền `bg-slate-800 hover:bg-slate-700`, viền `border-slate-700`, text xám trắng.
  - `Outline`: Nền trong suốt, viền `border-slate-700 hover:border-slate-500`, text xám bạc.
  - `Danger`: Nền `bg-red-950/60 hover:bg-red-900`, viền `border-red-800`, text đỏ tươi.
- **Form Controls (Input, Select, Textarea):**
  - Chiều cao chuẩn 42px, nền `bg-slate-900/90`, viền `border-slate-700 focus:border-rose-500`, nhãn rõ ràng phía trên input, thông báo lỗi màu đỏ rõ ràng kèm mã lỗi khi phát sinh.
- **Status Badges:**
  - `PENDING / REVIEW`: Nền `bg-amber-500/10`, viền `border-amber-500/30`, chữ vàng hổ phách.
  - `APPROVED / ACTIVE / SOLD`: Nền `bg-emerald-500/10`, viền `border-emerald-500/30`, chữ xanh ngọc.
  - `REJECTED / UNSOLD / CANCELLED`: Nền `bg-rose-500/10`, viền `border-rose-500/30`, chữ đỏ son.
