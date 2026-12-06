# KIỂM TOÁN LỖ HỔNG CHÍNH SÁCH TÀI KHOẢN & ĐỊNH DANH
## ACCOUNT & IDENTITY POLICY GAPS AUDIT — AKATSUKI v0.7

- **Tài liệu:** Báo cáo Phân tích Lỗ hổng Chính sách và Quy trình Định danh (KYC)
- **Ngày lập:** 2026-11-12
- **Tác giả:** Identity & Access Management Specialist, Privacy Compliance Analyst

---

## 1. TỔNG QUAN HIỆN TRẠNG QUY TRÌNH ĐỊNH DANH

Hệ thống Akatsuki v0.6 phân biệt 4 trạng thái định danh cá nhân:
- `NONE`: Chưa gửi thông tin định danh (mặc định sau khi xác minh email).
- `PENDING`: Đã tải lên giấy tờ định danh (CCCD/Hộ chiếu), chờ thẩm định.
- `VERIFIED`: Đã được nhân viên `REVIEW` phê duyệt hồ sơ định danh.
- `REJECTED`: Hồ sơ bị từ chối do mờ, thiếu thông tin hoặc giấy tờ không hợp lệ.

---

## 2. CÁC LỖ HỔNG CHÍNH SÁCH ĐÃ ĐƯỢC NHẬN DIỆN & GIẢI PHÁP

### 2.1. Lỗ hổng 1: Đánh đồng Email OTP với Hoàn tất KYC
- **Hiện trạng:** Một số luồng UI trước đây hiển thị thông báo "Tài khoản đã sẵn sàng bán hàng" ngay sau khi người dùng nhập đúng mã Email OTP.
- **Rủi ro:** Người bán chưa qua xác minh danh tính có thể đăng bán sản phẩm rác hoặc hàng giả mạo.
- **Giải pháp v0.7:**
  - Tách bạch 2 cấp độ xác thực:
    1. *Cấp độ 1 (Email Verification):* Kích hoạt quyền đăng nhập cơ bản.
    2. *Cấp độ 2 (Identity Verification / KYC):* Bắt buộc đối với Người bán (`SELLER`) trước khi có thể mở kho hàng hoặc tạo sản phẩm.
  - Phân loại rõ ràng trạng thái Người bán:
    - `EMAIL_VERIFIED` $\rightarrow$ `IDENTITY_PENDING` $\rightarrow$ `IDENTITY_VERIFIED` $\rightarrow$ `SELLER_ELIGIBLE` $\rightarrow$ `SELLER_TRADING_ENABLED`.

### 2.2. Lỗ hổng 2: Lách Quyền Qua Đa Tài khoản (Multi-Account Evasion)
- **Kịch bản rủi ro:** Một cá nhân tạo tài khoản Buyer A và tài khoản Seller B bằng hai email khác nhau. Khi Seller B mở phiên đấu giá, cá nhân đó dùng Buyer A để tự đẩy giá thầu lên cao (Shill Bidding).
- **Ranh giới Chính sách & Quyền riêng tư:**
  - *Không áp dụng:* Tự động gộp hoặc khóa tài khoản chỉ dựa trên địa chỉ IP, User-Agent hoặc cookies, vì có thể dẫn đến việc phạt oan người dùng ở mạng công cộng hoặc văn phòng.
  - *Biện pháp có kiểm soát:*
    1. Khóa số định danh công dân (National ID Uniqueness): Một số CCCD/Hộ chiếu chỉ được gắn với một tài khoản Seller duy nhất.
    2. Hàng đợi Kiểm tra Xung đột Đấu giá (Auction Conflict Queue): Khi phát hiện tài khoản đặt thầu có liên kết tài khoản ngân hàng hoặc địa chỉ nhận hàng trùng khớp với Người bán của Lot đó, hệ thống tạm dừng giao dịch và gửi cảnh báo tới nhân viên `SUPPORT` / `AUCTION` để rà soát.

### 2.3. Lỗ hổng 3: Tái Niêm Yết Vật Phẩm Đấu Giá Trái Quy Chế (Relisting Provenance)
- **Kịch bản rủi ro:** Người mua A thắng đấu giá sản phẩm X, sau đó muốn bán lại sản phẩm X trên sàn. Do chính sách mới cấm Buyer tự đăng bán, Người mua A tìm cách chuyển quyền sở hữu cho một Seller B hoặc tự tạo Seller B để bán lại mà không có hồ sơ kiểm định mới.
- **Giải pháp v0.7:**
  - Thiết lập chuỗi nguồn gốc vật phẩm (Provenance Chain): Mỗi sản phẩm đấu giá được lưu trữ lịch sử: `Original Product ID`, `Auction Lot ID`, `Winning Buyer`, `Transaction Hash`, `Fulfillment Date`.
  - Nếu sản phẩm được nộp hồ sơ ký gửi lại, hệ thống nhận diện số Serial/Chứng nhận và bắt buộc quy trình:
    1. Thẩm định vật lý lại tại kho (`PREMIUM CONSIGNMENT`).
    2. Xác nhận chuyển giao quyền sở hữu hợp pháp từ Người mua thắng cuộc trước đó.
    3. Cập nhật chuỗi sự kiện sở hữu (Provenance Event Log) công khai trên thông tin đấu giá.

---

## 3. CÁC QUY TRÌNH CHƯA CÓ NHÀ CUNG CẤP CHÍNH THỨC (EXTERNAL INTEGRATIONS)

- **Dịch vụ eKYC Tự động (VNPT eKYC / FPT.AI):** Hiện tại hệ thống chưa tích hợp API production của bên thứ ba.
- **Cam kết Trung thực Kỹ thuật:** Hệ thống duy trì quy trình kiểm duyệt thủ công qua `ReviewStaffCenter` (`POST /api/v1/staff/kyc/{id}/review`), hiển thị trạng thái `PENDING_REVIEW` chân thực, tuyệt đối không tạo cờ giả lập eKYC tự động thành công (fake verification success) trong Real Mode.
