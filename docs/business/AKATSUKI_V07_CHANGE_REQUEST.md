# BUSINESS RULE CHANGE REQUEST — AKATSUKI v0.6 → v0.7
## CR-2026-AKATSUKI-V07-001: Strict Commercial Actor Exclusivity & Policy Architecture Baseline

- **Mã yêu cầu thay đổi (CR ID):** `CR-2026-AKATSUKI-V07-001`
- **Phiên bản đề xuất:** Akatsuki Business Specification v0.7 (Addendum to v0.6)
- **Ngày lập:** 2026-11-12
- **Tác giả:** Principal Business Analyst, Solution Architect & Security Engineering Team
- **Trạng thái:** `APPROVED_FOR_IMPLEMENTATION` (Chấp thuận triển khai làm Baseline v0.7)
- **Tài liệu tham chiếu gốc:**
  - `Akatsuki_Dac_ta_Nghiep_vu_Tong_hop_v0.6_2026-11-07.docx`
  - `main_flows_business_rules_catalog.md`
  - `NEXUS_MASTER_BUSINESS_SPEC_v0.4.md` (SELL-ON-01, SELL-ON-02, SELL-ON-03)
  - Flyway Migrations `V1`–`V10`

---

## 1. BỐI CẢNH VÀ LÝ DO THAY ĐỔI (CONTEXT & RATIONALE)

### 1.1. Hiện trạng tại Akatsuki v0.6 và v0.4
Trong tài liệu đặc tả ban đầu (`NEXUS_MASTER_BUSINESS_SPEC_v0.4.md` mục 3.2):
- **Quy tắc cũ `SELL-ON-02`:** *"Bất kỳ người dùng đủ điều kiện xác minh danh tính đều có thể trở thành Seller; không mặc định cần duyệt thủ công từng tài khoản."*
- **Mô hình tài khoản cũ:** Người dùng đăng ký tài khoản mặc định có vai trò `BUYER`, sau đó hoàn tất KYC để được bổ sung vai trò `SELLER`, sở hữu đồng thời cả 2 vai trò `['BUYER', 'SELLER']` trên cùng một tài khoản thương mại.
- **Dữ liệu hạt giống kế thừa:** Flyway migration `V2__seed_initial_data.sql` đã gán cả 2 vai trò `SELLER` và `BUYER` cho tài khoản `usr-seller-01`.

### 1.2. Rủi ro Nghiệp vụ & Pháp lý Phát sinh
1. **Xung đột Lợi ích & Gian lận Đấu giá (Shill Bidding Risk):** Khi một tài khoản vừa là Người bán vừa là Người mua, rủi ro tự đặt giá thầu (hoặc thông đồng đẩy giá) trên các phiên đấu giá của nền tảng tăng vọt. Mặc dù hệ thống có quy tắc cấm tự đấu giá trên sản phẩm của mình (`BR-AUC-02`), việc sở hữu quyền Buyer cho phép Seller thao túng thanh khoản và giá thị trường trên các sản phẩm cùng danh mục.
2. **Nguy cơ Tái niêm yết Trái phép (Unauthorized Relisting):** Người mua sau khi thắng đấu giá nhận hàng có thể lập tức đăng bán lại chính sản phẩm đó mà không qua thẩm định nguồn gốc (Provenance) chặt chẽ, phá vỡ tính minh bạch và uy tín của sàn đấu giá di vật cao cấp.
3. **Phức tạp hóa Nghĩa vụ Tài chính & Thuế:** Nghĩa vụ thuế và hợp đồng dịch vụ ký gửi giữa Người bán (kinh doanh) và Người mua (tiêu dùng) hoàn toàn khác nhau. Việc trộn lẫn số dư ví, điểm uy tín (`buyer_score` vs `seller_score`) gây khó khăn cho việc kiểm toán sổ cái.

---

## 2. QUY TẮC MỚI: CHÍNH SÁCH PHÂN LẬP TÁC NHÂN NGHIÊM NGẶT (NEW RULES)

### 2.1. Quy tắc Cốt lõi: `ACTOR-EXCL-01` (Tính Loại trừ Tuyệt đối)
> **`ACTOR-EXCL-01`:** Tài khoản thương mại trên Akatsuki bắt buộc phải là một trong hai loại riêng biệt: **BUYER** hoặc **SELLER**. Một tài khoản thương mại tuyệt đối không được đồng thời sở hữu cả hai vai trò `BUYER` và `SELLER`.

### 2.2. Quy tắc Chuyển đổi: `ACTOR-EXCL-02` (Cấm Chuyển đổi Vai trò Trực tiếp)
> **`ACTOR-EXCL-02`:** 
> - **Cấm Buyer $\rightarrow$ Seller:** Tài khoản Người mua (Buyer) không thể tự chuyển đổi, nâng cấp hoặc được gán thêm vai trò Người bán (Seller). Thay thế hoàn toàn phạm vi tự nâng cấp của `SELL-ON-02`.
> - **Cấm Seller $\rightarrow$ Buyer:** Tài khoản Người bán (Seller) không thể tự chuyển đổi hoặc được gán thêm vai trò Người mua (Buyer).
> - **Cấm Bypass qua API / Client:** Mọi yêu cầu HTTP POST/PUT nhằm sửa đổi mảng vai trò của chính mình hoặc vượt rào phân quyền đều bị Backend từ chối với mã lỗi `403 Forbidden`.

### 2.3. Quy tắc Ranh giới Nghiệp vụ: `ACTOR-EXCL-03`
> **`ACTOR-EXCL-03`:**
> 1. **Giới hạn của Buyer:** Buyer không thể tạo sản phẩm bán trực tiếp (`POST /api/v1/seller/products`), không thể đăng ký dịch vụ ký gửi đấu giá (`POST /api/v1/seller/products/{id}/consignment-request`), không thể xem hoặc thao tác kho hàng của Seller.
> 2. **Giới hạn của Seller:** Seller không thể đặt cọc tham gia đấu giá (`POST /api/v1/buyer/auctions/{id}/deposit`), không thể đặt giá thầu (`POST /api/v1/buyer/auctions/{id}/bids`), không thể mua ngay (`POST /api/v1/buyer/auctions/{id}/buy-now`) trên bất kỳ phiên đấu giá nào của toàn hệ thống.
> 3. **Giới hạn Quản trị (Admin/Staff):** Nhân viên nội bộ và Quản trị viên không được sử dụng đặc quyền quản trị để vượt qua các quy tắc giao dịch thương mại (không thể dùng tài khoản Staff/Admin để tham gia đấu giá hoặc niêm yết hàng cá nhân).

---

## 3. MA TRẬN ĐỐI CHIẾU THAY ĐỔI (BASELINE COMPARISON)

| Hạng mục | Quy tắc v0.6 cũ | Quy tắc v0.7 mới | Tác động Hệ thống |
| :--- | :--- | :--- | :--- |
| **Vai trò Thương mại** | Đa vai trò (`roles: ['BUYER', 'SELLER']`). | Đơn vai trò loại trừ (`BUYER` HOẶC `SELLER`). | DB check constraint, User Entity, Security Principal. |
| **Đăng ký Tài khoản** | Đăng ký chung tại `/register`, mặc định là Buyer, sau đó KYC để thành Seller. | Tách riêng ngay từ đầu: `/register/buyer` và `/register/seller` với luồng điều kiện độc lập. | UI Registration Landing, API register request DTO. |
| **Đăng nhập Tài khoản** | Form đăng nhập chung `/login`, giao diện tự switch portal. | Tách cổng đăng nhập: `/login/buyer`, `/login/seller`, và `/internal/login` cho Staff. | Route Guards, Authentication Provider portal checks. |
| **Quyền Đấu giá** | Kiểm tra `product.sellerId != buyerId` (chống tự đấu giá chính mình). | Kiểm tra `!user.hasRole(SELLER)`: Cấm Seller đấu giá trên **mọi** phiên đấu giá. | `AuctionServiceImpl.lockDeposit` và `placeManualBid`. |
| **Quyền Đăng bán** | Kiểm tra KYC `VERIFIED` + vai trò `SELLER`. | Kiểm tra `hasRole(SELLER)` VÀ `!hasRole(BUYER)` + KYC `VERIFIED`. | `ProductServiceImpl.createProduct` và `ConsignmentServiceImpl`. |
| **Điều khoản Nền tảng** | Cờ nhị phân `acceptedTerms = true` (không có version). | Hệ thống chính sách phiên bản: `policy_documents`, `policy_versions`, `user_policy_acceptances`. | Flyway V11, Policy Entity, Audit Logs. |

---

## 4. KẾ HOẠCH XỬ LÝ DỮ LIỆU KẾ THỪA (EXISTING DATA MIGRATION STRATEGY)

Theo chỉ thị nghiêm ngặt: **Không phá vỡ các giao dịch đang có, không tự xóa role cũ làm mất dữ liệu Orders, Bids, Deposits, Inventory hay Ledger.**

### 4.1. Preflight Audit
Trong cơ sở dữ liệu hiện tại, tài khoản hạt giống `usr-seller-01` (`seller@nexus.vn`) đang sở hữu cả 2 vai trò `SELLER` và `BUYER` theo script `V2`.

### 4.2. Chiến lược Di chuyển An toàn (Safe Migration Strategy)
1. **Bảng Hòa giải Tài khoản Cũ (`legacy_dual_role_reconciliations`):**
   - Tạo bảng kiểm toán ghi nhận mọi tài khoản tồn tại cả 2 vai trò trước thời điểm ban hành Akatsuki v0.7.
   - Trạng thái ban đầu: `PENDING_ADMIN_DECISION`.
   - Giữ nguyên toàn bộ lịch sử đơn hàng, tồn kho và số dư ví.
2. **Cơ chế Khóa Hành vi Mới Trái Chính sách:**
   - Tại tầng nghiệp vụ, tài khoản nằm trong danh sách `legacy_dual_role_reconciliations` bị đóng băng quyền Buyer (không cho phép tạo mới Bids hoặc Deposits) và định hướng hoạt động thuần túy dưới tư cách `SELLER`.
3. **Ràng buộc Database mới:**
   - Không áp dụng CHECK constraint cứng ngay lập tức lên bảng `user_roles` nếu chưa hòa giải xong dữ liệu lịch sử để tránh làm thất bại Flyway Migration.
   - Triển khai Trigger / Application-level constraint đảm bảo mọi lệnh `INSERT` hoặc `UPDATE` vai trò từ thời điểm v0.7 trở đi không bao giờ sinh ra cặp `BUYER` + `SELLER`.

---

## 5. TIÊU CHÍ NGHIỆM THU (ACCEPTANCE CRITERIA)

1. **AC-EXCL-01:** Khách truy cập vào `/register` thấy rõ 2 cổng đăng ký riêng biệt với cảnh báo không thể chuyển đổi chéo vai trò.
2. **AC-EXCL-02:** Tài khoản đăng ký qua `/register/buyer` chỉ nhận duy nhất vai trò `BUYER`. Khi cố gọi API đăng sản phẩm $\rightarrow$ HTTP 403 Forbidden.
3. **AC-EXCL-03:** Tài khoản đăng ký qua `/register/seller` chỉ nhận duy nhất vai trò `SELLER`. Khi cố gọi API đặt cọc đấu giá $\rightarrow$ HTTP 403 Forbidden.
4. **AC-EXCL-04:** Không có nút "Trở thành Seller" trên giao diện Buyer Dashboard và không có API công khai nào cho phép Buyer tự nâng cấp thành Seller.
5. **AC-EXCL-05:** Cổng đăng nhập nội bộ `/internal/login` chỉ cho phép `STAFF` và `ADMIN`. Khách hàng cố đăng nhập vào đây bị từ chối truy cập.
6. **AC-EXCL-06:** Người mua trước khi đặt cọc đấu giá lần đầu bắt buộc phải xác nhận chấp thuận Quy chế đấu giá phiên bản hiện hành (`AUCTION_RULES` v1.0).
7. **AC-EXCL-07:** Toàn bộ 101 backend tests và 161 frontend tests tiếp tục vượt qua mà không bị thoái lui (regression).

---

## 6. CÁC QUYẾT ĐỊNH CHÍNH SÁCH CHƯA CHỐT (UNRESOLVED POLICY DECISIONS)

1. **Chính sách Đa tài khoản Cùng một Cá nhân (Multi-Account Linkage):** Nếu một cá nhân muốn vừa mua vừa bán trên sàn, họ có được phép dùng 2 địa chỉ email khác nhau với cùng 1 căn cước công dân (eKYC) không?
   - *Hiện trạng v0.7:* Đưa vào diện `MANUAL_REVIEW_REQUIRED` (Hàng đợi kiểm tra nghi vấn trùng lặp danh tính) theo chính sách bảo mật quyền riêng tư; không tự động khẳng định trùng lặp chỉ dựa trên IP hay thiết bị.
2. **Quy chế Tái niêm yết Hàng thắng Đấu giá (Relisting Provenance):** Khi một Buyer thắng đấu giá Product X và muốn bán lại sau một thời gian, quy trình chuyển nhượng quyền sở hữu vật phẩm sang một tài khoản Seller hợp pháp của đối tác diễn ra như thế nào?
   - *Hiện trạng v0.7:* Đánh dấu cờ `PROVENANCE_TRACKED`, yêu cầu lập hồ sơ ký gửi mới thông qua một Seller đối tác có thẩm định kho vật lý (`PREMIUM`).
