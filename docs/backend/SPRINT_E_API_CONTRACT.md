# TÀI LIỆU API CONTRACT & ENDPOINTS — SPRINT E

**Dự án:** Nexus-Personal-Lab (Akatsuki Platform v0.6)  
**Phân hệ:** Order, Payment, Shipping, Return & Escrow Payout  
**Trạng thái tích hợp:** Frontend `src/services/api/orderApi.ts` đã kết nối 100% API thật  

---

## 1. BUYER ENDPOINTS (`/api/v1/buyer`)

### 1.1. Đặt hàng (`POST /api/v1/buyer/checkout`)
- **Mô tả:** Đặt mua sản phẩm Bán trực tiếp (FIXED) với cơ chế khóa tồn kho an toàn (`PESSIMISTIC_WRITE`).
- **Phân quyền:** Bắt buộc role `BUYER` đã đăng nhập.
- **Request Body (`CheckoutRequest`):**
  ```json
  {
    "productId": "prod-01",
    "quantity": 1,
    "paymentMethod": "VNPAY", // hoặc "COD"
    "recipientName": "Nguyễn Văn A",
    "recipientPhone": "0901234567",
    "shippingAddress": "123 Lê Lợi, Quận 1, TP. Hồ Chí Minh",
    "idempotencyKey": "IDEM-CHK-001"
  }
  ```
- **Response (`ApiResponse<OrderResponseDTO>`):**
  - Trả về chi tiết đơn hàng: `orderCode`, `status = PAYMENT_PENDING` (hoặc `AWAITING_SELLER` nếu COD), `reservationStatus = ACTIVE`, `reservationExpiresAt = now + 15m`.

### 1.2. Khởi tạo thanh toán VNPay (`POST /api/v1/buyer/orders/{id}/vnpay-init`)
- **Mô tả:** Tạo URL chuyển hướng sang cổng thanh toán VNPay Sandbox với thời hạn hiệu lực 15 phút (`BR-RES-01`).
- **Response (`ApiResponse<VNPayInitResponseDTO>`):**
  ```json
  {
    "orderId": "ord-01",
    "amount": 5000000.00,
    "paymentUrl": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=500000000&...",
    "expiresAt": "2026-11-11T16:15:00Z",
    "transactionRef": "ord-01"
  }
  ```

### 1.3. Hủy đơn hàng trước bàn giao (`POST /api/v1/buyer/orders/{id}/cancel?reason=...`)
- **Mô tả:** Người mua hủy đơn trước khi GHN quét nhận (`BR-CAN-01`).
- **Ràng buộc:** Nếu đơn hàng đã bàn giao (`HANDED_OVER`), hệ thống trả lỗi `409 Conflict`.
- **Response:** `OrderResponseDTO` với `status = CANCELLED`, `reservationStatus = RELEASED`.

### 1.4. Yêu cầu đổi trả (`POST /api/v1/buyer/orders/{id}/returns`)
- **Mô tả:** Tạo khiếu nại đổi trả trong cửa sổ 7 ngày (`BR-RET-01`).
- **Request Body (`ReturnCreateRequest`):**
  ```json
  {
    "reason": "DEFECTIVE", // "MISDESCRIPTION" | "TRANSIT_DAMAGE" | "MISSING_ACCESSORIES"
    "detail": "Mặt kính đồng hồ có vết nứt dài không đúng mô tả",
    "evidenceUrls": ["https://nexus.vn/img/evidence-1.jpg"]
  }
  ```
- **Ràng buộc:** Bắt buộc thuộc 4 lý do hợp lệ (`BR-RET-02`); mô tả tối thiểu 10 ký tự; thời gian $\le 168$ giờ kể từ `delivered_at`.

---

## 2. SELLER ENDPOINTS (`/api/v1/seller`)

### 2.1. Xác nhận đơn hàng COD (`POST /api/v1/seller/orders/{id}/confirm`)
- **Mô tả:** Người bán xác nhận đơn hàng COD trong vòng 30 phút (`BR-FP-01`).
- **Phân quyền:** Bắt buộc role `SELLER` là chủ sở hữu sản phẩm.

### 2.2. Từ chối đơn hàng COD (`POST /api/v1/seller/orders/{id}/reject`)
- **Request Body:** `{"reason": "Hết hàng tồn kho đột xuất"}`.
- **Hệ quả:** Hủy đơn, giải phóng tồn kho.

### 2.3. Tạo nhãn vận chuyển GHN (`POST /api/v1/seller/orders/{id}/shipment/create-label`)
- **Mô tả:** Tạo vận đơn và mã tracking GHN cho đơn FIXED hoặc ONLINE_AUCTION.
- **Quy tắc:** Tạo nhãn **chưa tính là bàn giao** (`BR-SHIP-01`). Hạn chót bàn giao SLA là 72 giờ.

### 2.4. Xác nhận nhận hàng hoàn trả (`POST /api/v1/seller/orders/{id}/returns/{returnId}/confirm?passed=true`)
- **Mô tả:** Người bán xác nhận đã nhận lại hiện vật hoàn trả từ bưu tá GHN.

---

## 3. OPERATIONS STAFF ENDPOINTS (`/api/v1/staff/operations`)

### 3.1. Tạo nhãn vận chuyển kho Akatsuki (`POST /api/v1/staff/operations/orders/{id}/shipment/create-label`)
- **Mô tả:** Nhân viên kho tạo vận đơn xuất kho cho đơn Đấu giá cao cấp (`PREMIUM_AUCTION`).
- **Phân quyền:** Nhân viên thuộc nhóm `OPERATIONS`.

### 3.2. Giám định & nhận hàng hoàn kho Akatsuki (`POST /api/v1/staff/operations/orders/{id}/returns/{returnId}/confirm?passed=true`)
- **Mô tả:** Nhân viên kho tiếp nhận hiện vật hoàn trả của đơn Premium, kiểm tra niêm phong và nhập kho.

---

## 4. FINANCE STAFF ENDPOINTS (`/api/v1/staff/finance`)

### 4.1. Đối soát thu hộ COD (`POST /api/v1/staff/finance/orders/{id}/cod-reconcile?reconciliationRef=...`)
- **Mô tả:** Kế toán đối soát tiền thu hộ từ bảng kê GHN; chuyển đơn hàng sang `PAID` và kích hoạt ký quỹ 7 ngày.

### 4.2. Thực hiện hoàn tiền Sandbox (`POST /api/v1/staff/finance/orders/{id}/returns/{returnId}/refund`)
- **Mô tả:** Kế toán thực hiện hoàn tiền sau khi hàng hoàn đã được tiếp nhận và giám định đạt chuẩn.
- **Hệ quả:** Tạo `RefundRecord`, hủy vĩnh viễn payout của người bán, chuyển đơn sang `CANCELLED` (`settlement_status = VOID`).

### 4.3. Phê duyệt & giải ngân (`POST /api/v1/staff/finance/payouts/{id}/approve` & `release`)
- **Mô tả:** Duyệt lệnh giải ngân và chuyển tiền vào ví Người bán sau khi hết 7 ngày không tranh chấp (`BR-FIN-01`, `BR-FIN-02`).

---

## 5. PUBLIC WEBHOOKS (`/api/v1/webhooks`)

- `GET /api/v1/webhooks/vnpay-return`: URL chuyển hướng người dùng trở lại từ cổng VNPay.
- `POST /api/v1/webhooks/vnpay-ipn`: Nhận thông báo thanh toán tức thời từ máy chủ VNPay (HMAC SHA512 verified, idempotent).
- `POST /api/v1/webhooks/ghn`: Nhận cập nhật trạng thái vận đơn từ hãng vận chuyển GHN.
