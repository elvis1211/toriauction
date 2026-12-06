# ĐẶC TẢ TÀI CHÍNH KÝ QUỸ & GIẢI NGÂN (SPRINT E — ESCROW & PAYOUT)

**Dự án:** Nexus-Personal-Lab (Akatsuki Platform v0.6)  
**Phân hệ:** Escrow Holding, Eligibility Criteria, Commission Policy & Finance RBAC  
**Tài liệu chuẩn:** Akatsuki Business Specification v0.6  

---

## 1. NGUYÊN TẮC GIỮ TIỀN KÝ QUỸ 7 NGÀY (`BR-FIN-01`)

- **Thời điểm kích hoạt ký quỹ:** Ngay khi đơn vị vận chuyển GHN phát hàng thành công cho Người mua (`delivered_at`).
- **Thời hạn đóng băng tiền hàng:** **Đúng 168 giờ (7 ngày $\times$ 24 giờ)** tính từ `delivered_at`.
- **Mục đích:** Bảo vệ quyền lợi Người mua trong suốt thời hạn bảo hành đổi trả và ngăn chặn rủi ro gian lận / hàng lỗi.
- **Trạng thái Payout:** Trong 7 ngày đầu, bản ghi giải ngân mang trạng thái `HOLDING_7_DAYS`.

---

## 2. ĐIỀU KIỆN ĐỦ ĐỂ GIẢI NGÂN (`BR-FIN-02`)

Một đơn hàng chỉ đủ điều kiện giải ngân (`ELIGIBLE`) khi thỏa mãn đồng thời **4 điều kiện bắt buộc**:
1. Đã giao hàng thành công (`delivered_at != null`).
2. Đã hết thời hạn phong tỏa 7 ngày (`now >= delivered_at + 168h`).
3. Đơn hàng không có khiếu nại đổi trả hoặc tranh chấp nào đang mở (`payout.status != DISPUTE_LOCKED`).
4. Tiền hàng đã được ghi nhận thanh toán thực tế:
   - Với đơn VNPay: `payment_status == PAID`.
   - Với đơn COD: Tiền thu hộ đã được bưu tá/đơn vị GHN đối soát thành công sang `PAID`.

---

## 3. CHÍNH SÁCH PHÍ HOA HỒNG SÀN (`BLOCKED_BY_POLICY`)

- **Quy tắc tuyệt đối của Akatsuki v0.6:**
  - Các mức phí chưa được Hội đồng Nghiệp vụ phê duyệt chính thức (ví dụ: công thức 6% + 3.000 VNĐ cho bán trực tiếp, hoặc 6% hoa hồng đấu giá) **tuyệt đối không được phép tự động khấu trừ vào tiền bán của Người bán**.
  - Tất cả các khoản phí chưa chốt phải được đánh dấu rõ ràng là `BLOCKED_BY_POLICY`.
  - Mức phí hoa hồng tự động khấu trừ trong Sprint E tạm thời ghi nhận bằng 0 VNĐ (`platform_fee = 0`), số tiền giải ngân thực nhận của Người bán bằng 100% giá trị hàng hóa (`net_payout = gross_amount`).

---

## 4. PHÂN QUYỀN DUYỆT & GIẢI NGÂN (FINANCE RBAC)

- Chỉ nhân viên thuộc nhóm **`FINANCE`** (hoặc `ADMIN`) mới có thẩm quyền thực hiện các thao tác:
  - Bấm duyệt lệnh giải ngân (`approvePayout`).
  - Kích hoạt giải ngân tiền vào ví Người bán (`releasePayout`).
  - Thực hiện lệnh hoàn tiền Sandbox (`executeRefund`).
  - Đối soát thu hộ COD (`reconcileCodPayment`).
- Mọi yêu cầu từ Người bán, Người mua hoặc nhân sự các bộ phận khác (`OPERATIONS`, `SUPPORT`, `AUCTION`) đều bị từ chối với mã lỗi `ACCESS_DENIED`.
