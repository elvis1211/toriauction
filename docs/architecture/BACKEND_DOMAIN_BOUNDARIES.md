# RANH GIỚI CÁC MIỀN NGHIỆP VỤ BACKEND (BACKEND DOMAIN BOUNDARIES)

**Dự án:** Nexus-Personal-Lab  
**Phiên bản:** v0.7 — Domain-Driven Spring Boot Architecture  
**Ngày lập:** 12/11/2026

---

## 1. NGUYÊN TẮC THIẾT KẾ MIỀN BACKEND (BACKEND DDD PRINCIPLES)

1. **Controller Layer (HTTP Transport):** Chỉ tiếp nhận HTTP Request, giải mã tham số, thực thi validation cú pháp và ủy quyền xử lý cho Service tương ứng. Tuyệt đối không chứa logic tính toán tài chính hay quyết định trạng thái nghiệp vụ.
2. **Service Layer (Domain Business Engine):** Nơi duy nhất chứa quy tắc nghiệp vụ, kiểm tra tính toàn vẹn (invariant validation), phân xử quyền hạn miền và quản lý transaction boundaries (`@Transactional`).
3. **Repository Layer (Persistence):** Chỉ chịu trách nhiệm truy vấn và lưu trữ thực thể JPA vào PostgreSQL.
4. **DTO Layer:** DTO hoàn toàn phân tách khỏi JPA Entity nhằm ngăn chặn rò rỉ dữ liệu nhạy cảm (như mật khẩu, giá sàn ẩn `reservePrice`, số dư quỹ sàn).

---

## 2. MA TRẬN 11 MIỀN NGHIỆP VỤ TRỌNG TÂM (`backend/src/main/java/com/nexus/modules/`)

| Module | Tên Miền | Trách Nhiệm Cốt Lõi | Các Thực Thể Chính |
| :--- | :--- | :--- | :--- |
| **`auth`** | Xác thực & Định danh | Đăng ký theo vai trò, kiểm soát cổng chuyên biệt, cấp phát và làm mới JWT Token. | `User`, `Role`, `UserRole` |
| **`policy`** | Văn bản Quy phạm | Quản lý 12 văn bản chính sách, phiên bản có hiệu lực, biên bản chấp thuận điện tử. | `PolicyDocument`, `PolicyVersion`, `UserPolicyAcceptance` |
| **`product`** | Danh Mục & Sản Phẩm | Quản lý danh mục 15 nhóm, vòng đời sản phẩm cố định, kiểm duyệt hồ sơ ảnh và mô tả. | `Product`, `Category`, `ProductImage` |
| **`consignment`** | Ký Gửi & Thẩm Định | Tiếp nhận hồ sơ ký gửi Online/Premium, lập đề xuất giá sàn/biểu phí, biên bản nhập kho. | `ConsignmentRequest`, `AppraisalProposal`, `WarehouseReceipt` |
| **`auction`** | Động Cơ Đấu Giá | Khóa cọc 10%, bước giá 5%, chống giật giá 10m/3m, giá sàn ẩn, Mua Ngay, phạt cọc 70/30. | `AuctionLot`, `AuctionBid`, `AuctionDeposit` |
| **`order`** | Đơn Hàng | Đơn mua trực tiếp và đơn trúng đấu giá, khấu trừ cọc, thời hạn thanh toán 24h. | `Order`, `OrderItem` |
| **`payment`** | Thanh Toán & Ký Quỹ | Tích hợp VNPay Sandbox, COD, cơ chế tạm giữ ký quỹ (Escrow Hold), hoàn tiền bồi hoàn. | `Payment`, `EscrowHold` |
| **`shipping`** | Vận Chuyển Hỏa Tốc | Tạo mã vận đơn GHN tự động, theo dõi hành trình giao nhận, cảnh báo SLA 48h/72h. | `Shipment`, `TrackingEvent` |
| **`task`** | Hàng Đợi Nhân Sự | Điều phối công việc công bằng cho 5 nhóm nhân sự chuyên trách, thời hạn lease, hết hạn lease. | `StaffTask`, `TaskLease` |
| **`system`** | Sổ Cái & Tài Chính | Sổ cái kế toán kép bất biến, đối soát tài chính, giải ngân cho Người bán. | `FinancialTransaction`, `LedgerEntry` |
| **`user`** | Người Dùng & Hồ Sơ | Quản lý điểm uy tín sàn (khởi tạo 100 điểm, trừ điểm vi phạm), hồ sơ định danh KYC. | `UserProfile`, `UserIdentity`, `ReputationScore` |
