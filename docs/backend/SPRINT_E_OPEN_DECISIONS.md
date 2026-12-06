# BẢNG THEO DÕI QUYẾT ĐỊNH MỞ (OPEN DECISIONS) — SPRINT E

**Dự án:** Nexus-Personal-Lab (Akatsuki Platform v0.6)  
**Ngày cập nhật:** 11/11/2026  
**Mục đích:** Phân loại rõ ràng các quy tắc [CHỐT], [CHỐT MỘT PHẦN], [ĐỀ XUẤT] và [CẦN CHỐT] theo đúng định hướng kiến trúc Akatsuki v0.6.  

---

## 1. CÁC QUY TẮC ĐÃ [CHỐT] TRONG SPRINT D & E

| Mã quy tắc | Quy tắc nghiệp vụ | Trạng thái kỹ thuật |
| :--- | :--- | :--- |
| **BR-FP-01** | Người bán xác nhận đơn COD trong 30 phút hoặc hệ thống Auto-Confirm sau 30 phút | Đã triển khai & Test PASS |
| **BR-RES-01** | Giữ tồn kho 15 phút cho đơn thanh toán VNPay | Đã triển khai & Test PASS |
| **BR-RES-02** | Hết hạn 15 phút VNPay tự động hủy đơn và giải phóng tồn kho | Đã triển khai & Test PASS |
| **BR-SHIP-01** | Bàn giao chỉ được công nhận khi GHN quét nhận thực tế (Label Created != Handed Over); SLA 48h/72h | Đã triển khai & Test PASS |
| **BR-CAN-01** | Người mua được hủy đơn trước khi bàn giao cho GHN (hoàn tiền 100%); Chặn hủy sau khi đã bàn giao | Đã triển khai & Test PASS |
| **BR-RET-01** | Cửa sổ đổi trả đúng 168 giờ (7 ngày) tính từ khi GHN giao hàng thành công | Đã triển khai & Test PASS |
| **BR-RET-02** | Bắt buộc thuộc 4 lý do hợp lệ (`DEFECTIVE`, `MISDESCRIPTION`, `TRANSIT_DAMAGE`, `MISSING_ACCESSORIES`); Từ chối "Đổi ý" | Đã triển khai & Test PASS |
| **BR-RET-03** | Đơn Premium hoàn về Kho Akatsuki Operations; Đơn Fixed/Online hoàn về Người bán | Đã triển khai & Test PASS |
| **BR-FIN-01** | Khóa giải ngân trong 7 ngày sau khi giao hàng; Khóa tức thì nếu có khiếu nại đổi trả đang mở | Đã triển khai & Test PASS |
| **BR-FIN-02** | Điều kiện giải ngân: Đã giao + Hết 7 ngày + Không có tranh chấp + Tiền đã thực nhận | Đã triển khai & Test PASS |
| **BR-PAY-02** | Hoàn tiền mô phỏng Sandbox được ghi nhận bằng `RefundRecord` có kiểm tra lũy đẳng | Đã triển khai & Test PASS |
| **BR-BID-02** | Anti-sniping: Cửa sổ 10 phút cuối, gia hạn 3 phút cho mỗi lượt trả giá hợp lệ | Đã triển khai & Test PASS |
| **BR-AUC-03** | Hạn thanh toán của Người thắng là 24 giờ | Đã triển khai & Test PASS |
| **BR-AUC-04** | Người thắng bùng hàng: Tịch thu cọc 70/30, trừ 20 uy tín, không chuyển quyền mua cho người nhì | Đã triển khai & Test PASS |
| **BR-AUC-05** | Sự cố kỹ thuật/cổng thanh toán được hoãn phạt cọc chờ đối soát | Đã triển khai & Test PASS |

---

## 2. CÁC ĐỀ XUẤT / CẦN CHỐT VỚI HỘI ĐỒNG SẢN PHẨM (PRODUCT BOARD)

### Quyết định 1: Công thức biểu phí hoa hồng sàn (Commission Fee Formula)
- **Tình trạng:** [CẦN CHỐT]
- **Hiện trạng kỹ thuật:** Các đề xuất (như 6% + 3.000 VNĐ cho bán trực tiếp, hoặc 6% hoa hồng đấu giá) **chưa được Hội đồng phê duyệt chính thức**.
- **Giải pháp bảo đảm trong Sprint E:** Đánh dấu `BLOCKED_BY_POLICY`. Mức hoa hồng tự động khấu trừ tạm thời đặt là 0 VNĐ, giải ngân 100% tiền hàng cho Người bán cho đến khi có văn bản biểu phí chính thức.

### Quyết định 2: Tự động hóa kết nối Webhook GHN ngoài đời thực
- **Tình trạng:** [ĐỀ XUẤT]
- **Hiện trạng kỹ thuật:** Đã xây dựng sẵn Controller nhận Webhook GHN (`POST /api/v1/webhooks/ghn`) và Service xử lý State Machine.
- **Cần hoàn thiện:** Đăng ký webhook token bí mật và IP Whitelist với Tổng công ty Cổ phần Giao Hàng Nhanh khi chuyển sang môi trường Production.

### Quyết định 3: Tự động hóa đối soát COD qua API ngân hàng / GHN Portal
- **Tình trạng:** [ĐỀ XUẤT]
- **Hiện trạng kỹ thuật:** Đã cung cấp API cho Finance Staff thực hiện đối soát thủ công theo lô mã bảng kê (`POST /api/v1/staff/finance/orders/{id}/cod-reconcile`).
- **Cần chốt:** Khi quy mô đơn hàng tăng cao, tích hợp thêm parser tự động đọc file Excel bảng kê đối soát do GHN xuất định kỳ hàng tuần.
