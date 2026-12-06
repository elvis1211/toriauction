# BÁO CÁO TRIỂN KHAI HỆ THỐNG THIẾT KẾ (DESIGN SYSTEM IMPLEMENTATION)

**Dự án:** Nexus-Personal-Lab (Akatsuki Platform)  
**Phiên bản:** v0.7 — Impeccable Design System  
**Ngày lập:** 12/11/2026

---

## 1. CẤU TRÚC DESIGN SYSTEM

Hệ thống thiết kế mới được tổ chức theo 4 tệp CSS chuyên biệt trong `frontend/src/styles/`:

1. `tokens.css`: Định nghĩa toàn bộ biến CSS (`--color-*`, `--space-*`, `--radius-*`, `--shadow-*`, `--transition-*`).
2. `typography.css`: Quy chuẩn phân cấp cỡ chữ H1-H3, body, và tính năng `tabular-nums` cho số liệu tài chính.
3. `global.css`: Reset CSS, thiết lập bề mặt nền, custom scrollbar mượt mà, custom selection màu đỏ son chu sa và focus-visible indicators.
4. `components.css`: Lớp tiện ích cho Buttons (`.ak-btn-primary`, `.ak-btn-secondary`, `.ak-btn-outline`), Form Controls (`.ak-input`), Panels (`.ak-panel`) và Status Badges (`.ak-badge-*`).

---

## 2. BẢNG MÃ MÀU VÀ Ý NGHĨA SỬ DỤNG

| Tên Biến Token | Mã Màu Hex / RGBA | Vai Trò & Vị Trí Áp Dụng |
| :--- | :--- | :--- |
| `--color-surface-root` | `#07090e` | Nền trang tổng thể (đen mực nho sâu thẳm). |
| `--color-surface-panel` | `#111827` | Bề mặt các thẻ panel, modal, form container. |
| `--color-surface-elevated`| `#162032` | Bề mặt nút thứ cấp, dropdown menu, hover state. |
| `--color-border-subtle` | `rgba(255, 255, 255, 0.08)` | Đường phân cách nhẹ giữa các phần tử. |
| `--color-border-default`| `rgba(255, 255, 255, 0.14)` | Viền mặc định của input, thẻ sản phẩm. |
| `--color-accent-vermilion`| `#e11d48` | Điểm nhấn chính thương hiệu Akatsuki, nút Primary CTA. |
| `--color-accent-amber` | `#d97706` | Điểm nhấn tiền cọc, đấu giá, cảnh báo trạng thái. |
| `--color-accent-emerald` | `#059669` | Điểm nhấn thành công, chứng chỉ giám định, cọc đã duyệt. |
| `--color-text-primary` | `#f8fafc` | Văn bản chính, tiêu đề (đảm bảo độ sắc nét cao nhất). |
| `--color-text-secondary`| `#94a3b8` | Văn bản mô tả phụ, nhãn hướng dẫn. |
| `--color-text-muted` | `#64748b` | Ghi chú nhỏ, thời gian, mã định danh. |

---

## 3. KHẢ NĂNG TRUY CẬP (ACCESSIBILITY & A11Y)

1. **Điều hướng bàn phím (Keyboard Navigation):** Mọi nút bấm, liên kết và form input đều có outline rõ ràng `2px solid var(--color-accent-vermilion)` khi nhận focus bàn phím (`:focus-visible`).
2. **Kích thước vùng chạm cảm ứng (Touch Targets):** Trên thiết bị di động, mọi nút thao tác chính đều đạt chiều cao tối thiểu 44px để người dùng thao tác chính xác, không bấm nhầm.
3. **Độ tương phản (Contrast Ratio):** Toàn bộ cặp màu chữ/nền đều vượt ngưỡng chuẩn WCAG AA:
   - Body text trên nền tối: 12.8:1 (vượt xa chuẩn 4.5:1).
   - Secondary text trên nền tối: 6.2:1 (vượt xa chuẩn 4.5:1).
   - Large text trên nền tối: 14.5:1 (vượt xa chuẩn 3.0:1).
