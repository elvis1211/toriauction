# ĐÁNH GIÁ TRẢI NGHIỆM GIAO DIỆN THEO TỪNG TÁC NHÂN (ACTOR UI/UX REVIEW)

**Dự án:** Nexus-Personal-Lab  
**Phiên bản:** v0.7 — Impeccable Design & Role Segregation  
**Ngày thực hiện:** 12/11/2026

---

## 1. ĐÁNH GIÁ TRẢI NGHIỆM THEO TỪNG VAI TRÒ

### 1.1. Khách Vãng Lai (Guest / Public)
- **Điểm cải tiến:** Trang chủ đón tiếp với cổng Torii mang đậm bản sắc văn hóa; khi bước qua cổng, thanh điều hướng cung cấp liên kết trực tiếp tới Khám phá (`/products`), Đấu giá (`/auctions`), Quy chế đấu giá (`/auction-rules`) và Cổng đăng ký tài khoản (`/register`).
- **Trải nghiệm:** Minh bạch, không gây cảm giác khó hiểu, dễ dàng tìm thấy thông tin pháp lý và quy tắc hoạt động.

### 1.2. Người Mua (Buyer)
- **Điểm cải tiến:** 
  - Cổng đăng nhập riêng tại `/login/buyer` giúp người mua không bị phân tâm bởi các tính năng bán hàng.
  - Trang chi tiết đấu giá thể hiện rõ ràng tiền cọc 10%, bước giá 5%, đồng hồ đếm ngược với tính năng gia hạn tự động +3 phút khi có tranh chấp giá trong 10 phút cuối.
  - Trang `/wallet` tách bạch rõ số dư khả dụng và số dư tiền cọc đang bị khóa theo từng phiên đấu giá.
  - Nghĩa vụ thanh toán 24h khi trúng đấu giá được hiển thị nổi bật kèm đồng hồ đếm ngược.

### 1.3. Người Bán & Nghệ Nhân (Seller)
- **Điểm cải tiến:**
  - Cổng đăng ký `/register/seller` với 4 cam kết pháp lý rõ ràng, xác lập vị thế người bán ngay từ đầu.
  - Form đăng ký ký gửi Online/Premium (`ConsignmentAuctionModal`) hỗ trợ tải lên 3-10 hình ảnh chất lượng cao.
  - Bảng kho hàng cá nhân quản lý chi tiết trạng thái từng món đồ: Chờ duyệt $\rightarrow$ Đã duyệt $\rightarrow$ Nhập kho lưu ký $\rightarrow$ Đang đấu giá $\rightarrow$ Đã bán.
  - Khu vực tài chính thể hiện minh bạch khoản bồi thường 70% tiền cọc phạt khi người mua bỏ cọc.

### 1.4. Đội Ngũ Nhân Sự Vận Hành (5 Nhóm Chuyên Trách)
- **Review Staff:** Hàng đợi nhiệm vụ (`StaffTaskQueue`) hiển thị rõ thời hạn lease, nút tiếp nhận (Claim) và duyệt/từ chối sản phẩm trực tiếp.
- **Auction Staff:** Workspace thẩm định hồ sơ ký gửi, giao diện thiết lập mức giá sàn ẩn và gửi đề xuất biểu phí cho người bán.
- **Operations Staff:** Quản lý biên bản nhập kho thực thể, xác nhận tình trạng niêm phong và tạo mã vận đơn GHN.
- **Finance Staff:** Bảng đối soát 8 luồng tài chính, theo dõi tiền cọc, giải phóng ký quỹ và xử lý giải ngân.
- **Support Staff:** Quản lý khiếu nại, tiếp nhận bằng chứng hình ảnh/video mở gói của người mua để giải quyết bồi hoàn.

### 1.5. Quản Trị Viên (Admin)
- **Điểm cải tiến:** Giao diện quản lý người dùng, phân quyền nhân sự theo 5 nhóm nghiệp vụ chuyên trách, quản trị 15 danh mục hệ thống và kiểm tra audit log bất biến.
