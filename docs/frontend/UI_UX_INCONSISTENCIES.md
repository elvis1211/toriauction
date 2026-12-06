# AKATSUKI v0.6 — UI/UX INCONSISTENCIES & RESOLUTION REPORT

**Dự án:** Nexus-Personal-Lab  
**Tiêu chuẩn áp dụng:** Akatsuki Master Business Spec v0.6, WCAG 2.1 AA  
**Ngày cập nhật:** 2026-11-11  

---

## 1. DANH SÁCH CÁC ĐIỂM BẤT HỢP LÝ ĐÃ PHÁT HIỆN & XỬ LÝ TRIỆT ĐỂ

Trong quá trình đối chiếu thực tế giữa mã nguồn Frontend, tài liệu nghiệp vụ v0.6 và hành vi trên trình duyệt, các điểm bất hợp lý sau đã được nhận diện và khắc phục hoàn toàn:

### 1.1. Nhầm lẫn Thẩm quyền Định giá trong Modal Ký gửi Đấu giá
- **Hiện tượng cũ:** Form đăng ký đấu giá ký gửi cho phép Seller nhập một trường có tiêu đề gây hiểu lầm là Seller có thể tự ý ấn định Giá bảo lưu (Reserve Price).
- **Mâu thuẫn với v0.6:** Điều khoản Đấu giá Ký gửi Akatsuki v0.6 [CHỐT] quy định: Người bán chỉ có quyền đề xuất mức giá kỳ vọng mang tính tham khảo. Chuyên viên AUCTION của nền tảng là người tiến hành thẩm định thị trường và đề xuất Giá khởi điểm, Giá bảo lưu, Mua ngay và phí dịch vụ chính thức.
- **Giải pháp xử lý:**
  - Cập nhật nhãn trường nhập thành: *"Giá kỳ vọng của Người bán (chỉ mang tính tham khảo cho Staff thẩm định)"*.
  - Bổ sung thông điệp cảnh báo rõ ràng ngay dưới input: *"Mức giá này là mong muốn tham khảo của Seller. Mức giá bảo lưu chính thức (Reserve Price) sẽ do bộ phận AUCTION đề xuất dựa trên giá trị thẩm định thực tế của hiện vật"*.
  - Kết nối trực tiếp tới API Backend thật: `sprintBApi.createConsignmentRequest(product.id)`.

---

### 1.2. Nhầm lẫn Nghiệp vụ "Lịch sử xử lý (Audit)" với "Vận hành Kho (Operations)"
- **Hiện tượng cũ:** Tab thứ 7 trong giao diện Staff mang tên "Lịch sử xử lý (Audit)", hiển thị bảng Audit log hệ thống và được gán nhóm `OPERATIONS`.
- **Mâu thuẫn với v0.6:** Nhóm `OPERATIONS` trong Akatsuki v0.6 là **Chuyên viên Vận hành Kho & Lưu ký**, phụ trách hàng vật lý:
  - Tiếp nhận hiện vật ký gửi Premium tại kho Nexus (`CustodyVerificationCard`).
  - Quản lý hàng tồn kho vật lý đang được lưu ký độc quyền (`isVerifiedNexusCustody`).
  - Điều phối xuất kho và bàn giao đối tác vận chuyển GHN.
  - Tiếp nhận và kiểm định gói hàng hoàn trả từ người mua về kho Nexus.
  - *Audit Log* là công cụ kiểm toán dành cho Admin, không phải nghiệp vụ kho.
- **Giải pháp xử lý:**
  - Tái cấu trúc thanh điều hướng Staff chuẩn 5 nhóm Akatsuki: `review` (REVIEW), `auction` (AUCTION), `operations` (OPERATIONS), `support` (SUPPORT), `finance` (FINANCE).
  - Tab `operations` được triển khai đầy đủ 4 phân hệ vận hành kho thực thụ.
  - Bảng `AuditTable` được chuyển giao toàn bộ về giao diện Admin Quản trị.

---

### 1.3. Xuất hiện Quy định Tự sáng tạo "Hội đồng Quản trị phải duyệt Danh mục"
- **Hiện tượng cũ:** Trong Admin Categories hiển thị thông báo: *"Mọi quyết định thêm mới hoặc đổi tên danh mục yêu cầu thẩm định và biểu quyết từ Hội đồng Quản trị"*.
- **Mâu thuẫn với v0.6:** Quy định trên là suy diễn không có trong tài liệu Akatsuki v0.6. Theo đặc tả v0.6, hệ thống sử dụng 15 danh mục sản phẩm chuẩn hóa do Quản trị viên (Admin) trực tiếp quản lý và đồng bộ với bảng `categories` trong PostgreSQL Database qua `AdminCategoryController`.
- **Giải pháp xử lý:** Xóa bỏ câu chữ tự sáng tác; thay bằng thông báo chuẩn hóa phân quyền Admin và đồng bộ PostgreSQL Database.

---

### 1.4. Thiếu Minh bạch Trạng thái Mock vs Backend trong Giao diện Admin
- **Hiện tượng cũ:** Khi Admin điều chỉnh vai trò người dùng (chuyển sang Seller, cấp nhóm Staff), giao diện không nêu rõ thao tác này đang lưu cục bộ hay đã ghi vào Database thật.
- **Giải pháp xử lý:**
  - Bổ sung Callout thông báo trực quan: Thao tác khóa/mở tài khoản được gửi trực tiếp tới `PATCH /api/v1/users/{id}/active`.
  - Minh bạch rằng tính năng phân nhóm Staff và cấp Đa vai trò (Buyer + Seller) trên Backend đang thuộc lộ trình Sprint C/D, hiện tại được mô phỏng trên Client/Mock State.

---

### 1.5. Kích thước Touch Target trên Mobile chưa đạt Chuẩn WCAG
- **Hiện tượng cũ:** Trên viewport màn hình hẹp (360px, 390px), một số nút bấm nhỏ và tag filter (`chip`) có chiều cao < 36px, gây khó khăn cho thao tác chạm ngón tay.
- **Giải pháp xử lý:**
  - Bổ sung quy tắc Media Query `@media (max-width: 768px)`:
    - Nút bấm, input, select, textarea có `min-height: 44px`.
    - Thẻ chip lọc có `min-height: 36px` với padding `6px 12px`.
  - Kết quả kiểm thử Playwright: Không còn cảnh báo chạm hụt nghiêm trọng trên mobile.

---

### 1.6. Tràn Màn hình Modal khi Nội dung Dài
- **Hiện tượng cũ:** Khi modal kiểm duyệt sản phẩm chứa nhiều ảnh độ phân giải cao hoặc form chi tiết, modal có nguy cơ vượt quá chiều cao viewport.
- **Giải pháp xử lý:**
  - Ép chuẩn container modal: `max-height: 85vh` và `overflow-y: auto`.
  - Nội dung form cuộn mượt mà độc lập, header và nút hành động luôn nằm trong tầm nhìn của người dùng.
  - Hỗ trợ đầy đủ phím `Escape` và click vào vùng backdrop mờ để đóng modal an toàn.
