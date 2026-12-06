# ĐẶC TẢ NGHIỆP VỤ & KIẾN TRÚC SPRINT E — ORDER & PAYMENT

**Dự án:** Nexus-Personal-Lab (Akatsuki Platform v0.6)  
**Tác giả:** Senior Spring Boot Backend Engineer & Financial Ledger Architect  
**Trạng thái kiểm thử:** 12/12 Tests PASS (REAL_H2_VERIFIED)  

---

## 1. MÔ HÌNH ĐƠN HÀNG HỢP NHẤT (UNIFIED ORDER DOMAIN)

Akatsuki v0.6 hợp nhất 3 nguồn tạo đơn hàng vào một miền thực thể `Order` duy nhất:
1. **FIXED_PRICE (Bán trực tiếp):** Người mua đặt hàng từ sản phẩm bán trực tiếp của Người bán.
2. **ONLINE_AUCTION (Đấu giá trực tuyến):** Phát sinh tự động khi chốt phiên đấu giá trực tuyến và Người thắng thanh toán phần tiền còn lại.
3. **PREMIUM_AUCTION (Đấu giá cao cấp):** Tương tự đấu giá trực tuyến nhưng hàng hóa được lưu kho vật lý tại Akatsuki Operations Warehouse.

### Cấu trúc thực thể `Order`
- `order_code`: Mã đơn định dạng duy nhất `NEX-YYYY-XXXXX`.
- `order_type`: `FIXED_PRICE`, `ONLINE_AUCTION`, `PREMIUM_AUCTION`.
- `status`: `PAYMENT_PENDING`, `AWAITING_SELLER`, `CONFIRMED`, `SHIPPING`, `DELIVERED`, `COMPLETED`, `CANCELLED`.
- `payment_method`: `VNPAY`, `COD`, `WALLET`.
- `payment_status`: `UNPAID`, `PENDING`, `PAID`, `FAILED`.
- `reservation_status`: `NONE`, `ACTIVE`, `COMMITTED`, `RELEASED`, `EXPIRED`, `VERIFYING`.
- `reservation_expires_at`: Mốc thời gian hết hạn giữ tồn kho (15 phút đối với VNPay).

---

## 2. GIỮ HÀNG & CHỐNG TRANH CHẤP ĐỒNG THỜI (CONCURRENCY-SAFE RESERVATION)

### Nguyên lý khóa dòng bi-quan (`PESSIMISTIC_WRITE`)
- Khi đặt hàng, hệ thống thực hiện truy vấn `Product` với `SELECT ... FOR UPDATE`:
  $$\text{Available Stock} = \text{stock} - \text{reserved} - \text{sold}$$
- Nếu $\text{Available Stock} < \text{Requested Quantity}$, giao dịch lập tức bị từ chối với lỗi `OUT_OF_STOCK`.
- **Thanh toán VNPay (`BR-RES-01`, `BR-RES-02`):**
  - Tồn kho được chuyển vào `reserved += quantity`.
  - Hạn giữ hàng là đúng **15 phút** (`reservation_expires_at = now + 15m`).
  - Cho phép người mua thử lại thanh toán trên cùng đơn hàng trong suốt 15 phút.
  - Hết 15 phút mà chưa thanh toán thành công, hệ thống đánh dấu `EXPIRED`, hủy đơn hàng và hoàn trả lại số lượng tồn kho `reserved -= quantity`.
- **Thanh toán COD:**
  - Tồn kho được cam kết (`COMMITTED`) ngay khi đặt hàng, chuyển thẳng sang trạng thái `AWAITING_SELLER` để người bán xác nhận.

---

## 3. TỰ ĐỘNG XÁC NHẬN ĐƠN HÀNG TRONG 30 PHÚT (`BR-FP-01`)

- Đối với đơn COD bán trực tiếp, Người bán có thời hạn **30 phút** để bấm xác nhận chuẩn bị hàng (`SELLER_CONFIRM`).
- Nếu sau 30 phút Người bán chưa thao tác:
  - Tiến trình định kỳ / kiểm tra thời gian sẽ tự động chuyển đơn sang trạng thái `CONFIRMED`.
  - Ghi nhận `confirmed_by = 'SYSTEM'` và `confirmed_at = now`.
  - Đảm bảo người mua không bị giữ đơn vô thời hạn.

---

## 4. TÍCH HỢP THANH TOÁN VNPAY SANDBOX

- **Khởi tạo URL thanh toán:**
  - Tạo chuỗi tham số chuẩn mã hóa URL (HMAC SHA512 với `vnp_HashSecret`).
  - Gắn mã tham chiếu giao dịch duy nhất `vnp_TxnRef = orderId`.
  - Hạn thanh toán `vnp_ExpireDate` khớp chính xác với hạn giữ tồn 15 phút.
- **Xử lý IPN / Callback:**
  - Bắt buộc kiểm tra chữ ký số HMAC SHA512 trước khi cập nhật dữ liệu.
  - Nếu mã phản hồi `vnp_ResponseCode == "00"`:
    - Chuyển `payment_status = PAID`.
    - Chuyển `reservation_status = COMMITTED`.
    - Chuyển `status = CONFIRMED`.
  - **Bảo toàn tính lũy đẳng (Idempotency):** Callback lặp lại nhiều lần không tạo thêm giao dịch hoặc biến động số dư ví.
  - **Callback trễ sau 15 phút:** Nếu IPN đến sau khi đơn đã hết hạn 15 phút, hệ thống ghi nhận `PaymentAttempt` và kích hoạt luồng hoàn tiền Sandbox tự động cho người mua.

---

## 5. THANH TOÁN COD & ĐỐI SOÁT THU HỘ (COD RECONCILIATION)

- **Quy tắc vàng:** Đơn COD khi giao thành công vẫn mang trạng thái `payment_status = UNPAID`.
- Chỉ khi Đơn vị vận chuyển (GHN) gửi bảng kê đối soát tiền thu hộ (`reconciliation_records`), nhân viên Kế toán tài chính (`FINANCE`) mới thực hiện:
  - Đối soát mã vận đơn và số tiền thu hộ.
  - Cập nhật đơn hàng sang `payment_status = PAID`.
  - Kích hoạt thời gian phong tỏa giải ngân 7 ngày (`BR-FIN-01`).
