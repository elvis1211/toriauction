# AKATSUKI v0.6 — RECOVERY & REALIGNMENT IMPLEMENTATION REPORT

**Dự án:** Nexus-Personal-Lab  
**Mục tiêu:** Khắc phục triệt để các sai lệch giữa Frontend, Tài liệu nghiệp vụ Akatsuki v0.6 và REST API Backend  
**Ngày hoàn thành:** 2026-11-11  

---

## 1. CÁC TẬP TIN ĐÃ THAY ĐỔI & TÁI CẤU TRÚC

### 1.1. `src/services/api/sprintBApi.ts`
- **Mục đích:** Đồng bộ hoàn toàn kiểu dữ liệu DTO và API Contract với Spring Boot Backend Controller.
- **Chi tiết thay đổi:**
  - Đồng bộ kiểu ID từ số nguyên sang `string` (UUIDs / string slugs) cho toàn bộ DTO: `CategoryDTO.id: string`, `ProductCreateRequest.categoryId: string`, `ProductResponseDTO.id: string`, `sellerId: string`, `categoryId: string`.
  - Cập nhật `StaffTaskDTO` phản ánh chính xác schema `staff_tasks`: `id: string`, `resourceId: string` (thay thế giả định `targetId`), `status: "PENDING" | "IN_PROGRESS" | "RESOLVED" | "RELEASED" | "EXPIRED"`, `assignedTo?: string`.
  - Bổ sung hàm API:
    - `getPublicProducts(categoryId, page, size)`: Gọi `GET /api/v1/products`, bóc tách `PageResponse<ProductResponseDTO>`.
    - `createConsignmentRequest(productId)`: Gọi `POST /api/v1/seller/products/{id}/consignment-request`.
    - `getStaffTasks(group, page, size)`: Gọi `GET /api/v1/staff/tasks/queue?group={group}`.
  - Loại bỏ toàn bộ `any` type assertion, đảm bảo ESLint 100% pass.

---

### 1.2. `src/lab/services/labService.ts`
- **Mục đích:** Sửa lỗi gọi sai endpoint xác thực tài khoản.
- **Chi tiết thay đổi:**
  - Chuyển đổi lệnh gọi từ `GET /api/v1/auth/me` sang `GET /api/v1/users/me` đúng theo `UserController.getCurrentUser()` của Spring Boot.
  - Sử dụng `sprintBApi.getPublicProducts()` để tải dữ liệu sản phẩm chuẩn hóa qua `PageResponse`.

---

### 1.3. `src/lab/pages/Operations.tsx`
- **Mục đích:** Tái thiết kế giao diện Ký gửi Đấu giá, Trung tâm Vận hành Staff 5 nhóm và Bảng Quản trị Admin.
- **Chi tiết thay đổi:**
  - **`ConsignmentAuctionModal`:**
    - Cập nhật nhãn trường nhập giá: *"Giá kỳ vọng của Người bán (chỉ mang tính tham khảo cho Staff thẩm định)"*.
    - Thêm thông báo lưu ý: Mức giá này chỉ là mong muốn tham khảo của Seller; mức giá bảo lưu chính thức sẽ do bộ phận AUCTION đề xuất dựa trên giá trị thẩm định thực tế.
    - Kết nối gọi API thật: `sprintBApi.createConsignmentRequest(product.id)`.
  - **`Staff` Component:**
    - Tái cấu trúc thanh điều hướng thành 5 tab chuyên trách: `review` (REVIEW), `auction` (AUCTION), `operations` (OPERATIONS), `support` (SUPPORT), `finance` (FINANCE).
    - Cập nhật `StaffTaskDTO` sử dụng `resourceId` và `status` (`PENDING` / `IN_PROGRESS`).
    - Triển khai phân hệ **Kho & Lưu ký (Warehouse Operations)** trong tab `operations`: Nghiệm thu nhập kho vật lý (`CustodyVerificationCard`), Quản lý hiện vật lưu kho độc quyền (`isVerifiedNexusCustody`), Điều phối xuất kho và bàn giao GHN, Tiếp nhận hàng hoàn trả về kho.
    - Xóa bỏ việc hiển thị `AuditTable` trong giao diện Staff; chuyển giao toàn bộ về Admin.
    - Cập nhật logic từ chối kiểm duyệt yêu cầu lý do $\ge 10$ ký tự kèm lưu giữ form input khi xảy ra lỗi.
  - **`Admin` Component:**
    - Bổ sung Callout thông báo minh bạch trạng thái Backend: API thật `PATCH /api/v1/users/{id}/active` đã hoạt động; tính năng phân nhóm Staff và cấp Đa vai trò trên Database thuộc lộ trình Sprint C/D.
    - Xóa bỏ quy định suy diễn "Hội đồng Quản trị phải duyệt thay đổi danh mục"; chuẩn hóa thông báo 15 danh mục sản phẩm do Admin quản trị và đồng bộ PostgreSQL Database.

---

### 1.4. `src/lab/styles.css`
- **Mục đích:** Tối ưu hóa trải nghiệm chạm trên thiết bị di động (WCAG Touch Targets).
- **Chi tiết thay đổi:**
  - Thêm Media Query `@media (max-width: 768px)`: Đảm bảo nút bấm, input, select có chiều cao tối thiểu 44px; thẻ chip có chiều cao tối thiểu 36px với padding hợp lý.

---

### 1.5. `tests/akatsuki-final-verification.test.ts`
- **Mục đích:** Bổ sung bộ kiểm thử hồi quy tự động 13 ca kiểm thử cốt lõi cho Akatsuki v0.6.
- **Chi tiết thay đổi:** Đạt 13/13 tests pass, nâng tổng số test của dự án lên 137 tests pass.

---

### 1.6. `scripts/browser-qa.mjs`
- **Mục đích:** Tự động hóa kiểm thử trình duyệt thực tế (Playwright Chromium) trên 6 viewports.
- **Chi tiết thay đổi:** Xác nhận không phát sinh tràn ngang màn hình (0px overflow), bảng dữ liệu cuộn ngang độc lập, chụp 12 ảnh bằng chứng tại `docs/frontend/browser-qa/`.
