# ĐẶC TẢ ĐỔI TRẢ, HOÀN TIỀN & HỦY ĐƠN (SPRINT E — RETURNS & REFUNDS)

**Dự án:** Nexus-Personal-Lab (Akatsuki Platform v0.6)  
**Phân hệ:** Return Requests, Valid Grounds, Pre-handover Cancellation & Sandbox Refund  
**Tài liệu chuẩn:** Akatsuki Business Specification v0.6  

---

## 1. HỦY ĐƠN TRƯỚC BÀN GIAO (`BR-CAN-01`)

- **Điều kiện cho phép:** Người mua có quyền bấm "Hủy đơn hàng" khi đơn hàng **chưa được bàn giao cho đơn vị vận chuyển** (`shipping_status < HANDED_OVER`).
- **Quyền lợi:**
  - Nếu đã thanh toán qua VNPay/Ví: Hoàn trả 100% số tiền đã trả cho người mua (`REFUND_100_PERCENT`).
  - Tồn kho được giải phóng ngay lập tức (`reservation_status = RELEASED`).
  - Không phạt phí hủy đối với người mua.
- **Chặn hủy sau bàn giao:** Khi GHN đã quét nhận (`HANDED_OVER`), yêu cầu hủy tự động bị chặn với lỗi `CONFLICT`. Người mua bắt buộc phải đợi nhận hàng và sử dụng quy trình Đổi trả (`ReturnRequest`).

---

## 2. CỬA SỔ ĐỔI TRẢ 7 NGÀY & LÝ DO HỢP LỆ (`BR-RET-01`, `BR-RET-02`)

### Cửa sổ thời gian 7 ngày (`BR-RET-01`)
- Thời hạn đổi trả: **Đúng 168 giờ (7 ngày $\times$ 24 giờ)** tính từ mốc thời gian GHN phát hàng thành công (`delivered_at`).
- Quá 168 giờ, hệ thống khóa toàn bộ chức năng tạo khiếu nại đổi trả (`BAD_REQUEST`).

### 4 Lý do khiếu nại hợp lệ duy nhất (`BR-RET-02`)
Hệ thống từ chối mọi yêu cầu đổi trả không thuộc 4 danh mục sau:
1. `DEFECTIVE`: Hiện vật có lỗi kỹ thuật, hỏng hóc chức năng, hư hại kết cấu cơ học.
2. `MISDESCRIPTION`: Sai lệch nghiêm trọng so với mô tả kiểm định hoặc hình ảnh niêm yết.
3. `TRANSIT_DAMAGE`: Hư hại, nứt vỡ, móp méo do quá trình vận chuyển.
4. `MISSING_ACCESSORIES`: Thiếu chứng thư kiểm định, thiếu phụ kiện hoặc hộp đi kèm nguyên bản.

> [!IMPORTANT]
> **Tuyệt đối không chấp nhận lý do "Đổi ý / Không còn thích" (`CHANGE_OF_MIND`).**

---

## 3. KHÓA GIẢI NGÂN TỨC THÌ KHI CÓ TRANH CHẤP (`BR-FIN-01`)

- Ngay khi Người mua gửi khiếu nại đổi trả hợp lệ:
  - Bản ghi giải ngân của Người bán (`payout_records`) lập tức chuyển sang trạng thái `DISPUTE_LOCKED`.
  - **Kể cả khi đơn hàng bước sang ngày thứ 8**, tiền giải ngân vẫn tiếp tục bị phong tỏa cho đến khi tranh chấp được giải quyết dứt điểm bởi Nhân viên Hỗ trợ (`SUPPORT`) và Kế toán (`FINANCE`).

---

## 4. ĐỊA ĐIỂM NHẬN HÀNG HOÀN TRẢ (`BR-RET-03`)

- **Đơn hàng Đấu giá cao cấp (PREMIUM_AUCTION):**
  - Hàng hoàn trả bắt buộc chuyển về **Kho vận hành Akatsuki (Operations Warehouse)**.
  - Nhân viên nhóm `OPERATIONS` thực hiện mở kiện hàng, giám định niêm phong và đối chiếu tình trạng vật lý so với biên bản lưu kho ban đầu.
- **Đơn hàng Bán trực tiếp (FIXED) & Đấu giá trực tuyến (ONLINE):**
  - Hàng hoàn trả được gửi trực tiếp về **Địa chỉ của Người bán**.
  - Người bán thực hiện xác nhận đã nhận lại hàng hoàn trên hệ thống.

---

## 5. THỰC HIỆN HOÀN TIỀN MÔ PHỎNG (SANDBOX REFUND)

- **Phân quyền:** Chỉ nhân viên kế toán nhóm `FINANCE` mới có quyền bấm duyệt lệnh hoàn tiền.
- **Ghi nhận kế toán:**
  - Tạo bản ghi `RefundRecord` lưu vết số tiền, lý do hoàn tiền và khóa chống trùng lặp `idempotency_key`.
  - Trạng thái yêu cầu đổi trả chuyển sang `REFUNDED`.
  - Bản ghi giải ngân cho người bán bị hủy vĩnh viễn (`payout.status = CANCELLED`).
  - Đơn hàng chuyển sang trạng thái kết thúc hoàn tiền: `order.status = CANCELLED`, `order.settlement_status = VOID`, `order.returns_status = APPROVED`.
