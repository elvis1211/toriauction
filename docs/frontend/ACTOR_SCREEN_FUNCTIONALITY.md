# AKATSUKI v0.7 — ACTOR SCREEN FUNCTIONALITY & BUSINESS MAPPING

**Date:** 2026-11-12  
**Target:** Full-Stack Actor Screens & Interaction Boundaries  
**Framework:** React 19 + TypeScript + Spring Boot 3.4.1 + PostgreSQL 17  
**Status:** **100% OPERATIONAL & VERIFIED**

---

## 1. TỔNG QUAN PHÂN BỔ VAI TRÒ (ACTOR ROLE TOPOLOGY)

Hệ thống Akatsuki v0.7 phân tách triệt để 6 nhóm Actor:
1. **GUEST**: Khách vãng lai chưa xác thực.
2. **BUYER**: Người mua độc quyền (tìm kiếm, giỏ hàng, thanh toán, đấu giá, ví tiền).
3. **SELLER**: Người bán độc quyền (2 kho hàng, tạo sản phẩm, ký gửi, đối soát doanh thu).
4. **STAFF**: Nhân sự vận hành chia thành 5 Trung tâm chức năng độc lập (Review, Auction, Operations, Support, Finance).
5. **ADMIN**: Quản trị viên cấp cao (phân quyền, danh mục, văn bản điều khoản, nhật ký kiểm toán).
6. **AUTH**: Hệ thống cổng định danh và kiểm soát ranh giới (`ACTOR-EXCL-01..03`).

---

## 2. MA TRẬN MÀN HÌNH THEO TỪNG ACTOR

### 2.1. GUEST (Khách Vãng Lai)

| Tuyến Đường (Route) | Tên Màn Hình | Tính Năng Nghiệp Vụ Cốt Lõi |
|:---|:---|:---|
| `/` | **Landing Entrance** | Hiển thị sản phẩm tuyển chọn, phiên đấu giá trực tiếp, số liệu sàn thực tế. |
| `/catalog` | **Danh Mục & Tìm Kiếm** | Lọc theo 15 danh mục chuẩn, tìm kiếm theo từ khóa, lọc theo khoảng giá và hình thức mua (Mua ngay / Đấu giá). |
| `/products/:id` | **Chi Tiết Sản Phẩm (Fixed)** | Hình ảnh đa góc chụp, tình trạng (Condition), uy tín người bán, thông tin bảo hành và chính sách đổi trả 48 giờ. |
| `/auctions/:id` | **Chi Tiết Đấu Giá (Public View)** | Giá khởi điểm, giá hiện tại, bước giá gợi ý, cảnh báo nghĩa vụ thanh toán trong 24 giờ. Nút đặt cọc yêu cầu đăng nhập Buyer. |
| `/policies` | **Chính Sách & Quy Định Sàn** | Xem toàn văn 12 văn bản pháp lý chính thức được phê duyệt bởi Ban Quản Trị. |
| `/auction-rules` | **Quy Chế Đấu Giá Chi Tiết** | Công bố chi tiết các quy tắc: `BR-AUC-01` (Cấu hình), `BR-AUC-02` (Hủy/Đóng phiên), `BR-AUC-03` (Thanh toán 24h), `BR-AUC-04` (Xử lý bùng cọc 70/30), `BR-BID-01` (Bước giá 5%), `BR-BID-02` (Anti-sniping 10m/3m), `BR-BID-03` (Mua ngay). |
| `/help` | **Trung Tâm Trợ Giúp & FAQ** | Quy trình 12 bước giao dịch trên sàn, giải đáp thắc mắc về cọc và giao nhận. |
| `/about` | **Về Akatsuki** | Tôn chỉ hoạt động, tiêu chuẩn thẩm định đồ sưu tầm cao cấp phong cách Nhật Bản. |

---

### 2.2. AUTHENTICATION (Cổng Xác Thực & Phân Tách Vai Trò)

| Tuyến Đường (Route) | Tên Màn Hình | Cơ Chế Bảo Mật & Ranh Giới (Exclusivity) |
|:---|:---|:---|
| `/login` | **Login Portal Hub** | Điểm điều hướng phân luồng trực quan cho 3 nhóm đối tượng: Người mua, Người bán và Nhân viên nội bộ. |
| `/login/buyer` | **Đăng Nhập Người Mua** | Chỉ chấp nhận tài khoản có vai trò `BUYER`. Chặn Seller cố tình đăng nhập bằng thông báo lỗi hướng dẫn. |
| `/login/seller` | **Đăng Nhập Người Bán** | Chỉ chấp nhận tài khoản có vai trò `SELLER`. Chặn Buyer cố tình đăng nhập. |
| `/login/internal` | **Đăng Nhập Nội Bộ** | Dành riêng cho `STAFF` (5 nhóm nghiệp vụ) và `ADMIN`. |
| `/register` | **Register Portal Hub** | Chọn rõ loại tài khoản muốn khởi tạo ngay từ đầu. |
| `/register/buyer` | **Đăng Ký Người Mua** | Kèm checkbox bắt buộc chấp thuận: *Điều khoản Sử dụng*, *Chính sách Bảo mật* và *Quy chế Người mua*. Không bao gồm quy trình mở kho. |
| `/register/seller` | **Đăng Ký Người Bán** | Kèm thỏa thuận nghĩa vụ định danh KYC, cam kết bảo hành và *Quy chế Người bán*. |

---

### 2.3. BUYER (Người Mua Hàng & Đấu Giá)

| Tuyến Đường (Route) | Tên Màn Hình | Hành Động & Ràng Buộc Nghiệp Vụ |
|:---|:---|:---|
| `/cart` | **Giỏ Hàng Cá Nhân** | Tự động kiểm tra nguồn gốc sản phẩm: **Chặn tuyệt đối hành vi mua sản phẩm do chính mình đăng bán (Self-purchase forbidden)**. |
| `/checkout` | **Thanh Toán Đơn Hàng** | Chọn hình thức: Cổng thanh toán trực tuyến **VNPay Sandbox** hoặc **COD** (Giao hàng thanh toán). Tự động tính toán tổng tiền với định dạng `tabular-nums`. |
| `/orders` | **Lịch Sử Đơn Hàng** | Lọc đơn theo trạng thái: Chờ xác nhận, Đã xác nhận, Đang giao GHN, Đã nhận hàng, Đã hủy, Đổi trả. |
| `/orders/:id` | **Chi Tiết Đơn Hàng** | Xem mã vận đơn GHN, tiến trình giao nhận và **nút Mở Yêu Cầu Đổi Trả (Return Request)** trong vòng 48h từ khi giao thành công. |
| `/auctions/:id` | **Đấu Giá Trực Tiếp (Live Bidding)** | **Đặt cọc 10%** Starting Price từ ví cá nhân (`BR-AUC-01`). Đặt bước giá tự động **+5%** (`BR-BID-01`). Kích hoạt **Anti-sniping (+3 phút)** trong 10 phút cuối (`BR-BID-02`). Đóng phiên ngay lập tức với **Mua Ngay (Buy Now)** (`BR-BID-03`). |
| `/wallet` | **Ví Điện Tử Cá Nhân** | Xem Số dư khả dụng, Số tiền cọc đang khóa tạm thời, Nạp tiền mô phỏng (Sandbox Top-up) và Sổ cái giao dịch bất biến. |

---

### 2.4. SELLER (Người Bán Hàng & Ký Gửi)

| Tuyến Đường (Route) | Tên Màn Hình | Hành Động & Ràng Buộc Nghiệp Vụ |
|:---|:---|:---|
| `/seller` | **Seller Workspace** | Bảng tổng hợp tồn kho, đơn hàng mới cần xác nhận và doanh thu đang giữ 7 ngày. |
| `/seller/products` | **Quản Lý Tồn Kho (2 Kho)** | Phân tách dứt khoát 2 kho: **Kho Bán Trực Tiếp (FIXED)** và **Kho Ký Gửi (CONSIGNMENT)**. Hiển thị trạng thái kiểm duyệt (Chờ duyệt, Đã duyệt, Bị từ chối). |
| `/seller/products/new` | **Tạo Sản Phẩm Mới** | Tích hợp 4 nút **Demo Preset 1-Click** (Rolex, Birkin, Pokémon, Leica). Validate nghiêm ngặt từ 3 đến 10 ảnh định dạng hợp lệ (`.jpg`, `.png`, `.webp`). Tự động gửi task vào hàng đợi kiểm duyệt của Staff. |
| `/seller/consignment` | **Đăng Ký Dịch Vụ Ký Gửi** | Đăng ký dịch vụ cho sản phẩm thuộc Kho ký gửi: Lựa chọn **Online Consignment** (Người bán tự giữ hàng) hoặc **Premium Consignment** (Bàn giao lưu kho vật lý Akatsuki). |
| `/seller/orders` | **Quản Lý Đơn Hàng & Vận Chuyển** | Xác nhận đơn hàng trong vòng 30 phút. Tạo mã vận đơn GHN và bàn giao đơn vị vận chuyển theo cam kết SLA 48h. |
| `/seller/finance` | **Tài Chính & Doanh Thu** | Theo dõi tiền hàng đang trong thời hạn tạm giữ **7 ngày Escrow**. Nhận tiền bồi thường **70% cọc** khi người thắng đấu giá bùng cọc (`BR-AUC-04`). |

---

### 2.5. STAFF (5 Trung Tâm Nghiệp Vụ Phân Lập)

| Trung Tâm | Quyền Hạn (Permission) | Nghiệp Vụ Trọng Tâm |
|:---|:---|:---|
| **1. Review Center** (`/staff/review`) | `SELLER_REVIEW_APPROVE`<br>`PRODUCT_REVIEW_APPROVE`<br>`PRODUCT_REVISION_REVIEW` | Tiếp nhận và khóa lease 120 phút. Phê duyệt hồ sơ KYC Người bán. Thẩm định mô tả và 3-10 ảnh sản phẩm. Duyệt các chỉnh sửa thông tin nhạy cảm. |
| **2. Auction Center** (`/staff/auction`) | `CONSIGNMENT_APPRAISE`<br>`AUCTION_SCHEDULE_MANAGE`<br>`PREMIUM_CONTENT_EDIT` | Thẩm định giá thị trường. Thiết lập Starting Price, Reserve Price và Buy Now Price. Quản lý ảnh chụp Studio chuyên nghiệp và lên lịch mở phiên. |
| **3. Operations Center** (`/staff/operations`) | `WAREHOUSE_RECEIVE`<br>`SHIPMENT_CREATE`<br>`WAREHOUSE_RELEASE` | Tiếp nhận hiện vật Premium vào kho an ninh. Kiểm tra đối chiếu số serial vật lý. Lập biên bản bàn giao kho và điều phối đơn vị vận chuyển GHN. |
| **4. Support Center** (`/staff/support`) | `SUPPORT_TICKET_CLAIM`<br>`DISPUTE_RESOLVE` | Tiếp nhận ticket khiếu nại của Buyer/Seller. Thu thập chứng cứ ảnh chụp hàng lỗi. Hòa giải và ban hành phán quyết đổi trả hàng công bằng. |
| **5. Finance Center** (`/staff/finance`) | `PAYMENT_RECONCILE`<br>`PAYOUT_APPROVE`<br>`DEPOSIT_MANAGE`<br>`REFUND_EXECUTE` | Đối soát luồng tiền VNPay/COD. Phê duyệt giải ngân tiền bán hàng sau 7 ngày kết thúc đơn. Xử lý chế tài tịch thu cọc 70% Seller / 30% Sàn khi quá hạn 24 giờ (`BR-AUC-04`). |

---

### 2.6. ADMIN (Bàn Làm Việc Quản Trị Hệ Thống)

| Tab Quản Trị | Nghiệp Vụ Cốt Lõi |
|:---|:---|
| **Quản Trị Người Dùng** | Xem danh sách toàn bộ tài khoản, điểm uy tín, trạng thái kích hoạt. Khóa/Mở tài khoản vi phạm. Xác nhận giải quyết xung đột tài khoản kế thừa (`legacy_dual_role_reconciliations`). |
| **Quản Lý Danh Mục** | Theo dõi 15 danh mục hàng hóa chuẩn, kích hoạt hoặc tạm dừng danh mục khi có yêu cầu thị trường. |
| **Chính Sách & Điều Khoản** | Quản lý 12 văn bản pháp lý nền tảng Akatsuki v0.7. Xem chi tiết các phiên bản và lịch sử chấp thuận của người dùng. |
| **Nhật Ký Kiểm Toán (Audit Trail)** | Truy vấn sổ nhật ký bất biến ghi nhận mọi hành vi trọng yếu: Đăng nhập, Thay đổi giá, Khóa cọc, Giải ngân, Chế tài bùng cọc. |

---

## 3. KẾT LUẬN

Tất cả màn hình nghiệp vụ trên đều được kết nối trực tiếp với Backend API thật của Spring Boot và lưu trữ bền vững trên PostgreSQL 17. Toàn bộ các quy định tại Catalog v0.6 và v0.7 đều được phản ánh trung thực, loại bỏ hoàn toàn các giả lập tạm thời.
