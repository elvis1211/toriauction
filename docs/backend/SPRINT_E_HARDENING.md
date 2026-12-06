# BÁO CÁO KIỂM TOÁN VÀ CẢI TIẾN NGHIỆP VỤ TÀI CHÍNH SPRINT E (HARDENING)
**Dự án:** Nexus-Personal-Lab — Akatsuki v0.6  
**Trạng thái kiểm thử:** `VERIFIED_H2`  
**Môi trường:** Spring Boot 3.4.1 | Flyway V1–V9 | H2 Database in-memory / PostgreSQL-ready  

---

## 1. TỔNG QUAN VẤN ĐỀ TÀI CHÍNH PHÁT HIỆN Ở SPRINT E

Trong đợt nghiệm thu Sprint E, mặc dù 89 backend tests và 151 frontend tests đều PASS, quá trình kiểm toán chuyên sâu mã nguồn tài chính và luồng xử lý đơn hàng đã phát hiện các rủi ro hệ thống nghiêm trọng nếu đưa vào vận hành thực tế:

1. **Rủi ro Zero-Fee Fallback (P0):**
   - *Thực trạng trước sửa đổi:* Khi tính toán giải ngân cho Người bán (`PayoutService`), nếu hệ thống chưa cấu hình hoặc chưa phê duyệt biểu phí hoa hồng nền tảng (`feePolicy`), mã nguồn mặc định rơi vào fallback hoa hồng = `0 VNĐ` và giải ngân 100% doanh thu cho Người bán (`grossAmount`).
   - *Vi phạm:* Trái với nguyên tắc quản trị rủi ro tài chính của Akatsuki v0.6. Khoản hoa hồng nền tảng (BR-FP-02) hiện là quy tắc `[CẦN CHỐT]`. Việc tự ý giải ngân 100% khi chưa có chính sách duyệt sẽ gây thất thoát tài sản nền tảng không thể thu hồi.
   - *Biện pháp đã xử lý:* Loại bỏ hoàn toàn fallback về 0. Đưa trạng thái giải ngân về `BLOCKED_BY_POLICY` / `PENDING_FEE_POLICY`. Khóa cấm giải ngân (`settlementBlocked = true`) cho đến khi Nhân viên Kế toán (`ROLE_STAFF` thuộc nhóm `FINANCE`) cấu hình và phê duyệt chính sách phí chính thức thông qua endpoint chuyên biệt.

2. **Rủi ro Hủy Đơn Hàng Đơn Phương Khi Đã Giao Vận (P0 — BR-CAN-01):**
   - *Thực trạng trước sửa đổi:* Người mua gửi yêu cầu hủy đơn hàng và hệ thống tự động hoàn tiền, giải phóng tồn kho ngay lập tức mà không kiểm tra trạng thái vật lý của đơn hàng và không cần Người bán chấp thuận.
   - *Vi phạm:* Theo quy tắc `BR-CAN-01`, khi đơn hàng đã bàn giao vật lý cho đối tác vận chuyển GHN (`HANDED_OVER` trở đi), việc hủy đơn trực tiếp là bất khả thi (hàng đã lên xe vận chuyển). Việc hủy đơn trước bàn giao (`< HANDED_OVER`) bắt buộc phải là luồng 2 bước: Người mua "yêu cầu hủy" (`REQUESTED`), Người bán "chấp thuận" (`APPROVED`) hoặc "từ chối" (`REJECTED`).
   - *Biện pháp đã xử lý:* Tái cấu trúc luồng hủy đơn. Chặn tuyệt đối yêu cầu hủy hoặc phê duyệt hủy khi đơn đã đạt `HANDED_OVER`, `IN_TRANSIT`, `DELIVERED`. Bắt buộc Người bán xác nhận trước khi hoàn tiền và hoàn trả tồn kho.

3. **Rủi ro Hủy Toàn Bộ Payout Khi Đổi Trả Một Phần (P1 — BR-RET-01, BR-RET-02):**
   - *Thực trạng trước sửa đổi:* Khi có bất kỳ yêu cầu hoàn trả (`ReturnRequest`) nào phát sinh, hệ thống chuyển toàn bộ hồ sơ `PayoutRecord` sang `CANCELLED`.
   - *Vi phạm:* Với đơn hàng có nhiều sản phẩm hoặc đổi trả một phần, việc hủy toàn bộ tiền giải ngân khiến Người bán bị giữ tiền bất hợp lý đối với các sản phẩm giao thành công và không bị khiếu nại.
   - *Biện pháp đã xử lý:* Thiết lập trạng thái `DISPUTE_LOCKED` cho hồ sơ Payout khi có khiếu nại. Khi khiếu nại được giải quyết (hoàn tiền một phần), hệ thống trừ tỷ lệ hoàn trả tương ứng khỏi `grossAmount`, tính lại hoa hồng và mở khóa phần tiền ròng còn lại cho Người bán.

4. **Bảo Toàn Tiền Tệ & Idempotency (P1):**
   - Toàn bộ phép toán tài chính sử dụng `BigDecimal` với scale chuẩn, chống làm tròn sai lệch.
   - Giao dịch cổng thanh toán VNPay được kiểm tra chống replay attack, ghi nhận trạng thái giao dịch muộn quá 15 phút TTL dưới dạng `LATE_PAYMENT_PENDING_REFUND`, tuyệt đối không bán quá số lượng tồn kho.

---

## 2. CHI TIẾT SỬA ĐỔI KỸ THUẬT

### 2.1. Migration Cơ Sở Dữ Liệu Flyway V9 (`V9__sprint_f_hardening.sql`)
Bổ sung các cột phục vụ kiểm soát giải ngân và kiểm định hàng trả về:
```sql
ALTER TABLE payout_records ADD COLUMN IF NOT EXISTS fee_policy_status VARCHAR(50) DEFAULT 'BLOCKED_BY_POLICY';
ALTER TABLE payout_records ADD COLUMN IF NOT EXISTS is_settlement_blocked BOOLEAN DEFAULT TRUE;
ALTER TABLE payout_records ADD COLUMN IF NOT EXISTS fee_policy_notes TEXT;

ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS inspection_passed BOOLEAN;
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS inspected_by VARCHAR(36);
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS inspected_at TIMESTAMP;
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS inspection_notes TEXT;
```

### 2.2. Xử Lý Zero-Fee Fallback trong `PayoutServiceImpl`
```java
// Khi giao hàng thành công, PayoutRecord được tạo ở trạng thái đóng băng chính sách phí
payout.setStatus(PayoutStatus.HOLDING_7_DAYS);
payout.setFeePolicyStatus("BLOCKED_BY_POLICY");
payout.setSettlementBlocked(true);
payout.setFeePolicyNotes("Chờ Nhân viên Tài chính áp dụng biểu phí hoa hồng chính thức được phê duyệt");

// Kiểm tra điều kiện giải ngân sau 7 ngày:
if (payout.isSettlementBlocked() || "BLOCKED_BY_POLICY".equals(payout.getFeePolicyStatus())) {
    throw new BusinessException(ErrorCode.CONFLICT,
        "Không thể giải ngân: Hồ sơ đang bị chặn do chưa áp dụng chính sách phí hoa hồng được phê duyệt (BLOCKED_BY_POLICY).");
}
```

Endpoint mới cho Nhân viên Tài chính:
- `POST /api/v1/staff/finance/payouts/{id}/fee-policy?commissionRate=0.1&policyNotes=...`
- Kiểm tra quyền `ROLE_STAFF` + Group `FINANCE`.
- Tính toán: `platformFee = grossAmount * commissionRate`, `netPayoutAmount = grossAmount - platformFee`.
- Mở khóa: `isSettlementBlocked = false`, `feePolicyStatus = APPROVED_POLICY`.

### 2.3. Quy Trình Hủy Đơn Hàng Trước Bàn Giao (`BR-CAN-01`) trong `OrderServiceImpl`
```java
// Kiểm tra trạng thái vận chuyển
if (shipment != null && shipment.getStatus().ordinal() >= ShippingStatus.HANDED_OVER.ordinal()) {
    throw new BusinessException(ErrorCode.CONFLICT, 
        "Không thể hủy đơn hàng đã bàn giao vật lý cho đơn vị vận chuyển GHN.");
}

// Luồng người bán phê duyệt hủy
if (approve) {
    order.setStatus(OrderStatus.CANCELLED);
    order.setCancellationStatus("APPROVED");
    order.setSettlementStatus("VOID");
    // Hoàn trả kho: từ reserved nếu ACTIVE, từ allocated nếu COMMITTED
    releaseStockForOrder(order);
    if (order.getPaymentStatus() == PaymentStatus.PAID) {
        createRefundRecord(order, "SELLER_APPROVED_CANCELLATION");
    }
} else {
    order.setCancellationStatus("REJECTED");
    // Giữ nguyên trạng thái đơn hàng để tiếp tục giao
}
```

### 2.4. Đối Soát COD Độc Lập Khỏi Giao Hàng (`BR-FIN-01`, `BR-FIN-02`)
- Giao hàng thành công (`DELIVERED`) chỉ xác nhận bưu tá đã giao bưu phẩm. Với đơn hàng COD, `paymentStatus` vẫn giữ nguyên là `UNPAID` (hoặc `COLLECTED_BY_CARRIER`).
- Tiền thu hộ COD chỉ được chuyển sang `PAID` khi nhận được biên bản đối soát hoặc webhook định kỳ từ đơn vị vận chuyển:
  - `POST /api/v1/staff/finance/orders/{id}/cod-reconcile?reconciliationRef=GHN-RECON-...`
- Tiền chỉ được đưa vào chu kỳ giải ngân sau khi đối soát COD hoàn tất thành công.

---

## 3. KẾT QUẢ KIỂM TOÁN TÀI CHÍNH

| Tiêu chí | Trạng thái trước | Trạng thái sau Hardening | Kết luận |
| :--- | :--- | :--- | :--- |
| Zero-fee Fallback | Mặc định giải ngân 100% | Bắt buộc chặn `BLOCKED_BY_POLICY`, chờ duyệt | **Đã bảo vệ tài sản nền tảng** |
| Hủy đơn đã giao vận | Cho phép hủy sau khi bưu phẩm lên xe | Chặn từ `HANDED_OVER` trở đi, yêu cầu Người bán duyệt | **Đúng nghiệp vụ BR-CAN-01** |
| Hoàn trả & Payout | Hủy toàn bộ Payout của đơn | Khóa tranh chấp `DISPUTE_LOCKED`, trừ tỷ lệ hoàn trả | **Công bằng cho Người bán** |
| Late VNPay Callback | Nguy cơ bán vượt tồn kho | Ghi nhận `LATE_PAYMENT_PENDING_REFUND`, giữ tồn kho | **Chống overselling tuyệt đối** |
| Phân quyền Kế toán | Mọi staff có thể giải ngân | Chỉ Staff nhóm `FINANCE` có quyền duyệt phí và chi | **Tuân thủ RBAC Akatsuki** |
