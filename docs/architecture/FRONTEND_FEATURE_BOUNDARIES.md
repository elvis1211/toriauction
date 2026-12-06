# RANH GIỚI CÁC PHÂN HỆ FRONTEND (FRONTEND FEATURE BOUNDARIES)

**Dự án:** Nexus-Personal-Lab  
**Phiên bản:** v0.7 — Impeccable Feature-Based Architecture  
**Ngày lập:** 12/11/2026

---

## 1. NGUYÊN TẮC THIẾT KẾ RANH GIỚI (DESIGN PRINCIPLES)

1. **Feature Cohesion:** Mỗi feature sở hữu trọn vẹn giao diện người dùng (pages/components), định nghĩa kiểu dữ liệu (types), và các hook đặc thù của miền nghiệp vụ đó.
2. **Isolation:** Không một feature nào được can thiệp trực tiếp vào trạng thái nội bộ của một feature khác nếu không thông qua giao tiếp đã được định nghĩa tại `app/` hoặc `shared/`.
3. **Staff Workspace Segregation:** 5 Workspaces nhân viên (`review`, `auction`, `operations`, `support`, `finance`) là 5 module độc lập. Quyền truy cập được xác định từ Backend token capabilities, không được tự động giả định quyền chéo.

---

## 2. MA TRẬN PHÂN CHIA THƯ MỤC TÍNH NĂNG (`frontend/src/features/`)

### 2.1. `features/auth/` (Phân Hệ Định Danh & Cổng Xác Thực)
- **Trách nhiệm:** Quản lý quy trình đăng ký, xác thực OTP và đăng nhập vào 3 cổng chuyên biệt.
- **Components:** `RegisterLanding`, `BuyerRegister`, `SellerRegister`, `BuyerLogin`, `SellerLogin`, `InternalLogin`.
- **Ranh giới:** Chịu trách nhiệm lưu trữ và làm mới JWT token tại `localStorage`; không can thiệp vào logic đấu giá hay giỏ hàng.

### 2.2. `features/buyer/` (Phân Hệ Khách Hàng / Người Mua)
- **Trách nhiệm:** Trải nghiệm mua sắm, đặt hàng và đấu giá dành riêng cho tài khoản mang vai trò `BUYER`.
- **Sub-domains:**
  - `catalog/`: Duyệt danh mục, xem chi tiết sản phẩm, chứng thư giám định.
  - `cart/`: Giỏ hàng mua bán trực tiếp (Fixed-price).
  - `checkout/`: Chọn phương thức thanh toán (COD hoặc VNPay Sandbox).
  - `orders/`: Quản lý đơn hàng, theo dõi mã vận đơn GHN, gửi khiếu nại đổi trả.
  - `auction/`: Theo dõi phiên đấu giá, khóa cọc 10%, trả giá theo bước giá 5%, chọn Mua Ngay (Buy Now).
  - `wallet/`: Xem số dư khả dụng, số dư cọc đang bị khóa và lịch sử giao dịch.

### 2.3. `features/seller/` (Phân Hệ Người Bán & Ký Gửi)
- **Trách nhiệm:** Quản lý hàng hóa, hồ sơ ký gửi và doanh thu dành riêng cho tài khoản `SELLER`.
- **Sub-domains:**
  - `products/`: Form đăng bán sản phẩm trực tiếp (yêu cầu 3-10 ảnh, mô tả 25-250 ký tự).
  - `consignment/`: Đăng ký ký gửi Online hoặc Premium, nhận kết quả thẩm định, duyệt biểu phí và giá sàn ẩn.
  - `inventory/`: Bảng quản lý kho hàng cá nhân, số lượng tồn kho (bắt buộc = 1 đối với hiện vật có serial).
  - `finance/`: Bảng kê doanh thu, lịch sử nhận bồi thường 70% tiền cọc phạt nếu người mua vi phạm, yêu cầu giải ngân.

### 2.4. `features/staff/` (Phân Hệ Nhân Sự Vận Hành Chuyên Trách)
- **Review Staff (`staff/review/`):** Tiếp nhận hàng đợi kiểm duyệt sản phẩm cố định, thẩm định hồ sơ định danh KYC.
- **Auction Staff (`staff/auction/`):** Thẩm định hiện vật ký gửi, thiết lập đề xuất giá sàn và biểu phí, lên lịch phiên đấu giá, theo dõi phiên trực tiếp.
- **Operations Staff (`staff/operations/`):** Tiếp nhận hàng gửi vào kho (Inbound), lập biên bản nhập kho (`warehouse_receipts`), kiểm tra tình trạng vật lý, giao kiện cho GHN.
- **Finance Staff (`staff/finance/`):** Đối soát giao dịch VNPay/COD, giám sát 8 luồng tài chính, quản lý tiền tạm giữ ký quỹ (Escrow Hold), xử lý phạt cọc 70/30 và hoàn tiền.
- **Support Staff (`staff/support/`):** Tiếp nhận vé hỗ trợ CSKH, sự cố giao hàng quá hạn 48h/72h, phân xử khiếu nại sai lệch giám định.

### 2.5. `features/admin/` (Phân Hệ Quản Trị Hệ Thống)
- **Trách nhiệm:** Quản lý người dùng, phân bổ nhân sự vào 5 nhóm chuyên trách, quản trị 15 danh mục hệ thống, xem nhật ký audit log.

### 2.6. `features/public/` (Phân Hệ Công Khai & Nhận Diện Nền Tảng)
- **Trách nhiệm:** Trải nghiệm tiếp đón khách ghé thăm, giới thiệu nền tảng và công bố các văn bản quy phạm.
- **Components:** `KageLanding`, `LandingEntrance`, `AboutAkatsuki`, `HelpCenter`, `PlatformPolicies`, `AuctionRules`.
