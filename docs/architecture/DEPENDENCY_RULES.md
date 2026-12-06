# QUY TẮC PHỤ THUỘC KIẾN TRÚC (DEPENDENCY RULES)

**Dự án:** Nexus-Personal-Lab  
**Phiên bản:** v0.7 — Impeccable Architecture Refactoring  
**Ngày lập:** 12/11/2026

---

## 1. NGUYÊN TẮC PHỤ THUỘC GIỮA CÁC TẦNG (CROSS-LAYER RULES)

```
[UI Components / Features]
          |
          v
[State & Domain Services]
          |
          v
[REST API Clients & DTOs]
          |
          v (HTTP Network Boundary)
[Spring Boot Controllers]
          |
          v
[Spring Boot Services (Business Rules)]
          |
          v
[Spring Data JPA Repositories]
          |
          v
[PostgreSQL Database (Flyway Migrations)]
```

### Các điều cấm tuyệt đối (Strict Prohibitions):
1. **Frontend không bao giờ import Backend Java code hoặc JPA Entity:** Mọi trao đổi dữ liệu bắt buộc thông qua HTTP REST API với JSON payloads đã được định kiểu TypeScript (`DTOs`).
2. **Frontend UI không bao giờ tự ý quyết định các trạng thái tài chính:** Các phép tính như: phạt cọc 70/30, trừ điểm uy tín, gia hạn anti-sniping +3 phút, phân bổ dòng tiền đều do Backend Service và Database thực thi.
3. **Không tạo vòng lặp phụ thuộc (No Circular Dependencies):** Nếu module A cần module B và module B cần module A, mã nguồn phải được tách thành một service thứ ba hoặc sử dụng Domain Event.
4. **Shared Components không phụ thuộc vào Feature cụ thể:** Thư mục `shared/ui` hoặc `shared/forms` tuyệt đối không được import từ `features/buyer`, `features/seller` hay `features/staff`.
5. **Staff Feature không import trực tiếp từ Staff Feature khác để vượt quyền:** Mỗi nhóm nhân sự có quyền hạn riêng biệt được phân bổ từ Backend qua token claims.

---

## 2. QUY TẮC NHẬP XUẤT VÀ PATH ALIASES TRONG FRONTEND

- Bắt buộc sử dụng Path Alias `@/` trỏ tới `frontend/src/` để đảm bảo đường dẫn nhập khẩu nhất quán:
  - `@/features/*`: Điểm truy cập tính năng theo vai trò.
  - `@/shared/*`: Giao diện và tiện ích dùng chung.
  - `@/services/api/*`: API clients kết nối trực tiếp với Spring Boot backend.
  - `@/styles/*`: Design system tokens, typography và components.
