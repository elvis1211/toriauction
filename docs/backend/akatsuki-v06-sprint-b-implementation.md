# Báo cáo Triển khai Backend Sprint B — Quản lý Sản phẩm, Danh mục & Kho hàng
**Dự án:** Nexus Platform — Phiên bản Akatsuki v0.6  
**Module:** Catalog, Product Management, Two-Tier Inventory & Shared Moderation Queue  
**Tác giả:** Senior Spring Boot Engineer & Database Architect  
**Trạng thái:** HOÀN THÀNH (Verified by 62/62 Automated Tests)  

---

## 1. Kiến trúc 15 Danh mục Chuẩn Hệ thống (Standard System Catalog)

### 1.1. Mục tiêu Nghiệp vụ
Akatsuki v0.6 quy định danh mục sản phẩm là tài nguyên dùng chung cấp hệ thống do Ban Quản trị sàn kiểm soát tập trung, ngăn chặn triệt để tình trạng người bán tự ý tạo danh mục rác hoặc sai lệch nhóm ngành hàng.

### 1.2. Danh mục Chuẩn Hệ thống
Hệ thống khởi tạo sẵn 15 danh mục chuẩn thông qua Flyway Migration (`V4__akatsuki_v06_schema.sql`):
1. **Đồng hồ cao cấp** (`dong-ho-cao-cap`)
2. **Trang sức & Kim cương** (`trang-suc-kim-cuong`)
3. **Túi xách hàng hiệu** (`tui-xach-hang-hieu`)
4. **Đồ cổ & Sưu tầm** (`do-co-suu-tam`)
5. **Tranh & Nghệ thuật** (`tranh-nghe-thuat`)
6. **Rượu vang & Whisky quý hiếm** (`ruou-vang-whisky-quy-hiem`)
7. **Xe cổ & Siêu xe** (`xe-co-sieu-xe`)
8. **Bút ký cao cấp** (`but-ky-cao-cap`)
9. **Đá quý & Trầm hương** (`da-quy-tram-huong`)
10. **Đồ gốm sứ & Điêu khắc** (`do-gom-su-dieu-khac`)
11. **Nhạc cụ cổ điển** (`nhac-cu-co-dien`)
12. **Sách hiếm & Bản thảo** (`sach-hiem-ban-thao`)
13. **Tiền cổ & Huân chương** (`tien-co-huan-chuong`)
14. **Đồ thủ công mỹ nghệ cao cấp** (`do-thu-cong-my-nghe-cao-cap`)
15. **Thiết bị âm thanh Hi-End** (`thiet-bi-am-thanh-hi-end`)

### 1.3. Phân quyền API Danh mục (RBAC)
- **Public API:** `GET /api/v1/catalog/categories` cho phép tất cả các Actor (Guest, Buyer, Seller, Staff) tra cứu công khai không cần đăng nhập.
- **Admin API:** `POST`, `PUT`, `DELETE` tại `/api/v1/admin/categories/**` được bảo vệ bằng `@PreAuthorize("hasRole('ADMIN')")`. Mọi yêu cầu từ Seller hoặc Buyer sẽ bị chặn ngay tại tầng bảo mật với mã HTTP `403 Forbidden`.

---

## 2. Quản lý Sản phẩm & Xác thực Nghiệp vụ Phía Server (Product Validation)

### 2.1. Xác thực Hình ảnh Thực tế bằng Magic Bytes (`ProductImageValidator`)
Không chỉ kiểm tra phần mở rộng file (file extension) hay MIME header giả lập, hệ thống triển khai cơ chế kiểm tra **Magic Bytes** trực tiếp trên mảng byte nhị phân của ảnh:
- **Số lượng:** Bắt buộc từ **3 đến 10 hình ảnh** cho mỗi sản phẩm.
- **Dung lượng:** Tối đa **2MB / ảnh** (kiểm tra dung lượng byte thực tế).
- **Định dạng cho phép:**
  - `JPEG`: Magic bytes `FF D8 FF`
  - `PNG`: Magic bytes `89 50 4E 47 0D 0A 1A 0A`
  - `WebP`: Header `RIFF....WEBP`
  - `TIFF`: Little-endian `49 49 2A 00` hoặc Big-endian `4D 4D 00 2A`
Mọi payload ảnh sai định dạng (ví dụ file text giả lập base64) hoặc dung lượng vượt quá 2MB đều bị từ chối với mã HTTP `400 Bad Request` kèm thông báo chi tiết.

### 2.2. Kiểm tra Biên độ Mô tả Sản phẩm (`BR-CAT-02`)
- **Kho Bán thẳng (FIXED):** Độ dài mô tả bắt buộc nằm trong khoảng **25 đến 250 ký tự**. Nếu dưới 25 ký tự hoặc vượt quá 250 ký tự, request bị từ chối.
- **Kho Ký gửi (CONSIGNMENT):** Mô tả cần chi tiết cho công tác thẩm định nên chỉ áp dụng giới hạn dưới: **tối thiểu 25 ký tự** (không giới hạn trần 250 ký tự).

### 2.3. Ràng buộc Số Serial & Tồn kho
- Nếu sản phẩm có khai báo số định danh riêng (`serial != null` và không rỗng): hệ thống bắt buộc số lượng tồn kho `stock = 1`.
- Cấm tạo sản phẩm có số Serial kèm số lượng > 1.

### 2.4. Điều kiện Tình trạng Hàng hóa (`BR-CAT-03`)
- Đối với hàng ký gửi đấu giá (`CONSIGNMENT`), trường `condition` là **BẮT BUỘC** (chọn từ: `NEW`, `LIKE_NEW`, `VERY_GOOD`, `GOOD`, `ACCEPTABLE`).
- Đối với hàng bán thẳng (`FIXED`), nếu Seller không nhập, hệ thống tự động gán mặc định an toàn là `NEW`.

### 2.5. Kiểm soát Trạng thái Người bán (Seller Preconditions)
- Tài khoản Seller phải đang hoạt động (`active = true`).
- Seller bắt buộc phải hoàn thành và được duyệt hồ sơ CCCD/KYC (`identityStatus = VERIFIED`). Nếu chưa KYC hoặc đang chờ duyệt (`PENDING`), hệ thống chặn đăng bán với mã HTTP `403 Forbidden` (`KYC_NOT_VERIFIED`).

---

## 3. Kiến trúc Hai Kho hàng Độc lập (Two Independent Inventories)

### 3.1. Phân lập Tuyệt đối
Hệ thống chia tách rõ rệt hai kho hàng:
1. **Kho Bán thẳng (Fixed Price Inventory):** Dành cho sản phẩm giao dịch thông thường, niêm yết giá cố định.
2. **Kho Ký gửi (Consignment / Auction Inventory):** Dành cho sản phẩm ký gửi thẩm định để đưa lên sàn đấu giá.

### 3.2. Chống Chuyển đổi Kho Tùy tiện
Cơ sở dữ liệu và API không cung cấp bất kỳ chức năng nào cho phép chuyển đổi vật phẩm qua lại giữa hai kho (`FIXED <-> CONSIGNMENT`). Một sản phẩm khi tạo thuộc kho nào sẽ vĩnh viễn thuộc về quy trình vận hành của kho đó.

### 3.3. API Kho hàng Người bán
Endpoint: `GET /api/v1/seller/products/inventory?kind=FIXED | CONSIGNMENT`
Dữ liệu phản hồi (`ProductInventoryDTO`) trả về đầy đủ các chỉ số:
- `onHand`: Tồn kho thực tế của người bán.
- `allocated`: Số lượng đã phân bổ vào đơn hàng chờ giao.
- `available`: Số lượng khả dụng sẵn sàng bán (`onHand - allocated - reserved`).
- `moderationStatus`: Trạng thái kiểm duyệt (`PENDING`, `APPROVED`, `REJECTED`).
- `rejectionReason`: Lý do từ chối nếu bị từ chối kiểm duyệt.
- `canAuction`: Cờ báo hiệu vật phẩm ký gửi đã được duyệt và đủ điều kiện lập lịch đấu giá (`true` khi `CONSIGNMENT` và `APPROVED`).

---

## 4. Quy trình Kiểm duyệt Sản phẩm & Shared Task Queue

### 4.1. Tự động Khởi tạo Task Kiểm duyệt
Khi Seller gửi hồ sơ đăng bán sản phẩm mới:
- Sản phẩm được lưu với trạng thái `moderationStatus = PENDING`.
- Hệ thống tự động tạo một `StaffTask` đưa vào Hàng đợi công việc dùng chung (**Shared Task Queue**):
  - Hàng bán thẳng: Task type `PRODUCT_FIXED_REVIEW`
  - Hàng ký gửi: Task type `PRODUCT_CONSIGNMENT_REVIEW`
  - Ưu tiên: `Priority = 5`

### 4.2. Nhận việc & Xử lý (Claim & Review)
1. **Claim Task:** Nhân sự kiểm duyệt bấm "Nhận việc" (`POST /api/v1/staff/tasks/{id}/claim`). Hệ thống kích hoạt thời hạn giữ quyền xử lý (**Lease 120 phút**).
2. **Duyệt hồ sơ (Approve):** Gọi `POST /api/v1/staff/products/tasks/{taskId}/review` với `action = APPROVE`. Sản phẩm chuyển sang `APPROVED`, task chuyển sang `RESOLVED`.
3. **Từ chối hồ sơ (Reject):** Gọi với `action = REJECT`. Bắt buộc phải có `reason` (tối thiểu 10 ký tự). Sản phẩm chuyển sang `REJECTED`, lưu lý do từ chối để Seller xem và chỉnh sửa.

---

## 5. Tách biệt Phiên bản Sửa đổi (`BR-MOD-02` Product Revision Decoupling)

### 5.1. Vấn đề Nghiệp vụ
Khi một sản phẩm đang niêm yết bán (`APPROVED`) được Seller chỉnh sửa thông tin (sửa mô tả, đổi ảnh, thay đổi giá):
- Nếu cập nhật trực tiếp vào sản phẩm đang bán, người mua có thể nhìn thấy thông tin chưa được kiểm duyệt.
- Nếu gỡ sản phẩm về trạng thái `PENDING`, Seller sẽ bị gián đoạn bán hàng bất hợp lý.

### 5.2. Giải pháp Thực thi
- Phiên bản sản phẩm đang `APPROVED` tiếp tục được giữ nguyên trạng thái hiển thị công khai trên sàn.
- Các thay đổi chỉnh sửa của Seller được lưu độc lập vào bảng `product_revisions` với trạng thái `PENDING`.
- Một Task kiểm duyệt bản sửa đổi (`PRODUCT_REVISION_REVIEW`) được đẩy vào hàng đợi Shared Queue.
- Khi Staff phê duyệt bản sửa đổi, hệ thống thực hiện thao tác **Atomic Switch**: cập nhật toàn bộ các trường thay đổi từ `product_revisions` vào bản ghi chính của sản phẩm trong một database transaction duy nhất.

---

## 6. Tiền điều kiện Yêu cầu Dịch vụ Đấu giá (Auction Precondition Guard)

Một sản phẩm thuộc kho Ký gửi chỉ được phép đưa vào quy trình thẩm định giá hoặc lập lịch phiên đấu giá khi thỏa mãn đồng thời:
1. `kind == CONSIGNMENT`
2. `moderationStatus == APPROVED`

Mọi yêu cầu lập lịch đấu giá đối với sản phẩm ký gửi đang ở trạng thái `PENDING` hoặc `REJECTED` đều bị hệ thống chặn đứng tại tầng Service với ngoại lệ `BUSINESS_RULE_VIOLATION`.
