# CHÍNH SÁCH PHÂN LẬP ĐẶC QUYỀN TÀI KHOẢN THƯƠNG MẠI
## BUYER & SELLER EXCLUSIVITY POLICY — AKATSUKI v0.7 BASELINE

- **Mã Chính sách:** `POL-ACTOR-EXCLUSIVITY-2026-V1`
- **Ngày ban hành:** 2026-11-12
- **Cấp phê duyệt:** Hội đồng Nghiệp vụ & Ban An toàn Thông tin Akatsuki
- **Phạm vi áp dụng:** Toàn bộ người dùng thương mại, nhân viên vận hành và các dịch vụ REST API của hệ thống.

---

## 1. NGUYÊN TẮC BẤT BIẾN (CORE INVARIANTS)

1. **Tính Loại trừ Nhị phân (Binary Mutual Exclusivity):**
   - Tài khoản thương mại được khởi tạo với một và chỉ một vai trò thương mại duy nhất: hoặc là **Người mua (`BUYER`)**, hoặc là **Người bán (`SELLER`)**.
   - Tuyệt đối không cho phép bất kỳ tài khoản thương mại nào được cấp phát hoặc sở hữu đồng thời cả 2 vai trò `BUYER` và `SELLER`.

2. **Tính Bất biến Vai trò (Role Immutability):**
   - Tài khoản Người mua (`BUYER`) vĩnh viễn không thể tự chuyển đổi, nâng cấp hoặc đăng ký bổ sung thành Người bán (`SELLER`).
   - Tài khoản Người bán (`SELLER`) vĩnh viễn không thể tự chuyển đổi, hạ cấp hoặc đăng ký bổ sung thành Người mua (`BUYER`).

3. **Tính Toàn vẹn Ranh giới Nghiệp vụ (Commercial Boundary Integrity):**
   - Người mua chỉ được phép: Xem sản phẩm, tìm kiếm, đặt hàng bán trực tiếp, tham gia đấu giá, nạp tiền ví, đặt cọc, đặt thầu, mua ngay, thanh toán, nhận hàng và yêu cầu đổi trả.
   - Người bán chỉ được phép: Đăng bán sản phẩm (khi đã hoàn tất KYC), quản lý kho hàng độc lập (Kho Bán trực tiếp và Kho Ký gửi), lập yêu cầu ký gửi Online/Premium, xác nhận đơn hàng, tạo nhãn vận chuyển GHN, xử lý khiếu nại đổi trả và nhận giải ngân doanh thu (Payout).

---

## 2. QUY ĐỊNH CẤM ĐOÁN CHI TIẾT (EXPLICIT PROHIBITIONS)

### 2.1. Đối với Tài khoản Người mua (Buyer)
- **Cấm Đăng bán Sản phẩm:** Không có quyền truy cập vào endpoint `POST /api/v1/seller/products`. Mọi request sẽ bị từ chối với mã lỗi `403 Forbidden`.
- **Cấm Yêu cầu Ký gửi Đấu giá:** Không có quyền truy cập vào endpoint `POST /api/v1/seller/products/{id}/consignment-request`.
- **Cấm Can thiệp Kho hàng:** Không có quyền truy vấn kho hàng Seller qua `GET /api/v1/seller/products/inventory`.
- **Cấm Tự Nâng cấp Vai trò:** Không tồn tại bất kỳ button, form hay API công khai nào cho phép Buyer tự nâng cấp thành Seller. Mọi cố gắng gửi payload bổ sung role `SELLER` đều bị vô hiệu hóa.

### 2.2. Đối với Tài khoản Người bán (Seller)
- **Cấm Đặt cọc Đấu giá (No Deposit Participation):** Không có quyền khóa tiền cọc tham gia bất kỳ phiên đấu giá nào (`POST /api/v1/buyer/auctions/{id}/deposit`).
- **Cấm Đặt giá Thầu (No Manual Bidding):** Không có quyền đặt giá thầu (`POST /api/v1/buyer/auctions/{id}/bids`) trên bất kỳ phiên đấu giá nào của sàn, loại bỏ hoàn toàn khả năng can thiệp giá thầu hoặc thông đồng đẩy giá (Shill Bidding).
- **Cấm Mua ngay (No Buy Now):** Không có quyền mua ngay (`POST /api/v1/buyer/auctions/{id}/buy-now`) trên phiên đấu giá.
- **Cấm Chuyển sang Cổng Người mua:** Khi Seller đăng nhập vào Cổng Người mua (`/login/buyer`), hệ thống sẽ phát hiện sai lệch và từ chối cấp quyền truy cập vào Workspace của Buyer.

### 2.3. Đối với Nhân sự Nội bộ (Staff & Admin)
- **Cấm Lợi dụng Đặc quyền:** Nhân viên và Quản trị viên không được phép sử dụng tài khoản nội bộ để tham gia đấu giá hoặc niêm yết tài sản cá nhân.
- **Phân lập Cổng đăng nhập:** Nhân sự bắt buộc phải đăng nhập qua Cổng Nội bộ chuyên dụng (`/internal/login`), không thể đăng ký qua các form công khai.

---

## 3. CÁC TẦNG BẢO VỆ KỸ THUẬT (ENFORCEMENT LAYERS)

Hệ thống thi hành chính sách phân lập đặc quyền qua 4 tầng bảo vệ độc lập:

```
[Layer 1: Frontend Route Guards & Portals]
          │ (Chặn truy cập giao diện sai vai trò, ẩn các chức năng không hợp lệ)
          ▼
[Layer 2: REST API Security Filters]
          │ (Spring Security @PreAuthorize kiểm tra Role trên HTTP Request)
          ▼
[Layer 3: Service Layer & Business Invariants]
          │ (Kiểm tra chéo User.roles trong AuctionServiceImpl, ProductServiceImpl)
          ▼
[Layer 4: Database Constraints & Audit Logs]
          │ (Bảng legacy_dual_role_reconciliations, Flyway Migrations, Audit Entries)
```

---

## 4. XỬ LÝ TÀI KHOẢN KẾ THỪA CÓ HAI VAI TRÒ (LEGACY ACCOUNTS)

Đối với các tài khoản thử nghiệm kế thừa từ phiên bản cũ (như `usr-seller-01` sở hữu cả `SELLER` và `BUYER`):
1. **Bảo tồn Dữ liệu Lịch sử:** Không thực hiện câu lệnh xóa dữ liệu thô (`DELETE FROM user_roles`) để tránh làm đứt gãy tính toàn vẹn tham chiếu của các đơn hàng, giao dịch ví hoặc hồ sơ đấu giá đã phát sinh.
2. **Cách ly Trạng thái Nghiệp vụ:** Tài khoản được đưa vào danh sách kiểm soát `legacy_dual_role_reconciliations` với trạng thái `PENDING_ADMIN_DECISION`.
3. **Chặn Đột biến Trái quy tắc:** Tại tầng Service, hệ thống kiểm tra nếu tài khoản thuộc danh sách này, vai trò `SELLER` được ưu tiên thực thi và chức năng `BUYER` bị vô hiệu hóa (không thể đặt Bid hoặc Deposit mới).

---

## 5. CƠ CHẾ PHÒNG CHỐNG LÁCH QUYỀN ĐA TÀI KHOẢN (MULTI-ACCOUNT ABUSE DEFENSE)

Hệ thống thiết lập quy trình kiểm soát rủi ro có trách nhiệm, tuân thủ quyền riêng tư:
- **Kiểm soát Trùng lặp Định danh (Identity Duplicate Risk):** Khi một tài khoản Người bán nộp hồ sơ KYC với số Căn cước công dân / Hộ chiếu đã tồn tại trên một tài khoản khác, hệ thống tự động đưa hồ sơ vào hàng đợi `KYC_DUPLICATE_REVIEW` để nhân sự thẩm định thủ công.
- **Theo dõi Nguồn gốc Vật phẩm (Product Provenance):** Mỗi sản phẩm đấu giá được cấp mã định danh nguồn gốc duy nhất. Nếu một sản phẩm đã có lịch sử thắng cuộc được một Seller khác đăng bán lại với các thông tin trùng khớp (Serial, hình ảnh, chứng nhận), hệ thống tự động gắn cờ `SUSPICIOUS_RELISTING` để kiểm duyệt nguồn gốc trước khi phê duyệt.
- **Không Tự động Kết tội (No Algorithmic Blacklisting):** Tuyệt đối không tự động khóa tài khoản chỉ dựa trên địa chỉ IP hoặc thông số trình duyệt (Fingerprint), tránh gây thiệt hại cho người dùng hợp pháp dùng chung mạng gia đình hoặc văn phòng.
