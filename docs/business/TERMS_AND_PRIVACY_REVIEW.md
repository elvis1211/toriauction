# RÀ SOÁT HỆ THỐNG ĐIỀU KHOẢN, QUY CHẾ & CHÍNH SÁCH BẢO MẬT
## TERMS OF SERVICE & PRIVACY POLICY COMPLIANCE REVIEW — AKATSUKI v0.7

- **Tài liệu:** Đánh giá Danh mục 12 Chính sách Nền tảng và Kiến trúc Quản lý Chấp thuận Phiên bản
- **Ngày lập:** 2026-11-12
- **Cấp độ:** Bắt buộc tuân thủ (Mandatory Compliance)

---

## 1. DANH MỤC 12 CHÍNH SÁCH NỀN TẢNG AKATSUKI

| STT | Mã Chính sách | Tên Chính sách Tiếng Việt | Đối tượng áp dụng | Trạng thái Pháp lý |
| :---: | :--- | :--- | :--- | :--- |
| **01** | `TERMS_OF_SERVICE` | Điều khoản Sử dụng Nền tảng Chung | Toàn bộ Khách & Người dùng | `APPROVED` (v1.0) |
| **02** | `PRIVACY_POLICY` | Chính sách Quyền Riêng tư & Dữ liệu Cá nhân | Toàn bộ Người dùng | `APPROVED` (v1.0) |
| **03** | `BUYER_RULES` | Quy chế Hoạt động dành cho Người mua | Tài khoản `BUYER` | `APPROVED` (v1.0) |
| **04** | `SELLER_RULES` | Quy chế Hoạt động dành cho Người bán | Tài khoản `SELLER` | `APPROVED` (v1.0) |
| **05** | `AUCTION_RULES` | Quy chế Tham gia Đấu giá Trực tuyến | Tài khoản `BUYER` tham gia đấu giá | `APPROVED` (v1.0) |
| **06** | `CONSIGNMENT_POLICY`| Chính sách Dịch vụ Ký gửi Online & Premium | Tài khoản `SELLER` ký gửi | `APPROVED` (v1.0) |
| **07** | `PAYMENT_POLICY` | Chính sách Thanh toán, Tiền cọc & Ví cá nhân | `BUYER` & `SELLER` | `APPROVED` (v1.0) |
| **08** | `SHIPPING_POLICY` | Chính sách Đóng gói & Vận chuyển (GHN) | `BUYER`, `SELLER`, `OPERATIONS` | `APPROVED` (v1.0) |
| **09** | `CANCELLATION_POLICY`| Chính sách Hủy Đơn hàng & Thời hạn Phê duyệt | `BUYER` & `SELLER` | `APPROVED` (v1.0) |
| **10** | `RETURN_POLICY` | Chính sách Đổi trả Hàng hóa & Hoàn tiền | `BUYER`, `SELLER`, `FINANCE` | `APPROVED` (v1.0) |
| **11** | `SANCTION_POLICY` | Chính sách Chế tài & Điểm Uy tín Vi phạm | Toàn bộ Người dùng | `APPROVED` (v1.0) |
| **12** | `DISPUTE_POLICY` | Quy trình Giải quyết Khiếu nại & Tranh chấp | `BUYER`, `SELLER`, `SUPPORT` | `APPROVED` (v1.0) |

---

## 2. NGUYÊN TẮC THIẾT KẾ ĐỒNG Ý MINH BẠCH (ANTI-DARK PATTERNS)

Hệ thống tuân thủ chặt chẽ tiêu chuẩn trải nghiệm người dùng có đạo đức:
1. **Không Tích sẵn Hộp chọn (No Pre-checked Boxes):** Mọi ô checkbox đồng ý Điều khoản sử dụng và Chính sách quyền riêng tư tại màn hình đăng ký đều phải để trống; người dùng bắt buộc phải tự tay nhấp chọn.
2. **Tách biệt Đồng ý Điều khoản và Quảng cáo:** Điều khoản bắt buộc để sử dụng dịch vụ (`TERMS_OF_SERVICE`) được tách riêng hoàn toàn với các tùy chọn nhận tin khuyến mãi hoặc khảo sát.
3. **Hiển thị Rõ ràng Nghĩa vụ Tài chính:** Các thông tin về tiền cọc 10%, chế tài tịch thu 100% khi bỏ cọc (`BR-AUC-04`) và phí dịch vụ không bao giờ được viết dưới dạng chữ nhỏ khó đọc (fine-print) hoặc che giấu trong popup.
4. **Dễ dàng Xem lại Lịch sử:** Người dùng có thể truy cập `/terms` hoặc xem lại toàn bộ các phiên bản điều khoản mà mình đã chấp nhận tại trang Quản lý Tài khoản cá nhân.

---

## 3. KIẾN TRÚC LƯU TRỮ VÀ XÁC MINH PHIÊN BẢN (VERSIONED CONSENT MODEL)

Trong CSDL PostgreSQL (Flyway V11):
- Bảng `policy_documents`: Lưu mã định danh chính sách (`policy_code`), tên gọi, mô tả.
- Bảng `policy_versions`: Lưu phiên bản cụ thể (`version_tag` như `v1.0`, `v1.1`), trạng thái (`APPROVED`, `DRAFT`), nội dung văn bản đầy đủ định dạng Markdown, ngày có hiệu lực (`effective_date`) và chữ ký duyệt (`approved_by`).
- Bảng `user_policy_acceptances`: Lưu lịch sử chấp thuận của từng người dùng:
  - `user_id`: Định danh người dùng.
  - `policy_code`: Chính sách được chấp thuận.
  - `version_tag`: Phiên bản chính xác tại thời điểm nhấp đồng ý.
  - `accepted_at`: Dấu thời gian chính xác (Timestamp).
  - `acceptance_context`: Bối cảnh (ví dụ `REGISTRATION_BUYER`, `REGISTRATION_SELLER`, `FIRST_AUCTION_BID`).
  - `ip_address` & `user_agent`: Bằng chứng kỹ thuật phục vụ kiểm toán khi có tranh chấp.

Khi một chính sách quan trọng được cập nhật phiên bản mới (ví dụ `v1.0` $\rightarrow$ `v2.0`):
- Hệ thống không tự động suy diễn rằng người dùng đã đồng ý nội dung mới.
- Đối với các hành động rủi ro cao (như Đặt cọc đấu giá), hệ thống kiểm tra nếu phiên bản chấp thuận gần nhất của người dùng thấp hơn phiên bản bắt buộc hiện hành, giao diện sẽ hiển thị thông báo yêu cầu đọc và chấp thuận bản cập nhật trước khi cho phép tiếp tục giao dịch.
