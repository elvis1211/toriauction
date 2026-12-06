# DANH MỤC CÁC QUYẾT ĐỊNH CHÍNH SÁCH CHƯA CHỐT (REMAINING POLICY DECISIONS)
**Dự án:** Nexus-Personal-Lab — Akatsuki v0.6  
**Mục đích:** Liệt kê minh bạch toàn bộ các điều khoản nghiệp vụ đang ở trạng thái `[CẦN CHỐT]` hoặc `[ĐỀ XUẤT]` trong tài liệu đặc tả Akatsuki v0.6 để Ban Lãnh đạo phê duyệt chính thức trước khi triển khai môi trường Production thực tế.

---

## 1. BẢNG TỔNG HỢP CÁC CHÍNH SÁCH CẦN PHÊ DUYỆT CHÍNH THỨC

| STT | Mã Nghiệp Vụ | Nội dung cần chốt | Đề xuất hiện tại trong v0.6 | Rủi ro nếu không chốt | Giải pháp kỹ thuật đã áp dụng trong Sprint F |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **BR-FP-02** | **Biểu phí hoa hồng nền tảng (Platform Commission Rate)** | - Bán trực tiếp (Fixed): 5%<br>- Ký gửi Online: 8%<br>- Ký gửi Premium: 10% | Thất thoát doanh thu sàn hoặc tranh chấp với Người bán nếu trừ tiền không báo trước. | **Khóa cứng giải ngân (`BLOCKED_BY_POLICY`).** Cấm tự ý áp dụng tỷ lệ 0%. Bắt buộc Kế toán nhập tỷ lệ được HĐQT duyệt bằng văn bản. |
| **2** | **BR-FIN-04** | **Ngưỡng kiểm soát Phê duyệt kép (Dual-Approval Threshold)** | Payout hoặc Hoàn tiền có giá trị trên **50.000.000 VNĐ** bắt buộc 2 cấp duyệt (Kế toán viên lập lệnh + Kế toán trưởng duyệt). | Rủi ro nhân viên tài chính thao túng giải ngân số tiền lớn. | Ghi nhận audit log cảnh báo mức cao khi giá trị vượt ngưỡng; sẵn sàng kích hoạt cờ `requires_second_approval` khi quy chế ban hành. |
| **3** | **BR-RET-03** | **Phân định chịu phí vận chuyển hàng đổi trả (Return Shipping Fee Liability)** | - Hàng lỗi/sai mô tả: Người bán chịu 100% phí hoàn trả.<br>- Khách đổi ý/không vừa ý: Người mua chịu phí vận chuyển 2 chiều. | Tranh chấp giữa Người mua và Người bán về tiền cước GHN khi hoàn hàng. | Mặc định cấu hình Người bán chịu phí nếu lỗi thẩm định/mô tả; cho phép Kế toán điều chỉnh cước phí trong biên bản hoàn tiền. |
| **4** | **BR-PROD-03** | **Giới hạn số lượng tin đăng đồng thời cho Người bán mới** | Người bán mới (chưa đủ 5 giao dịch thành công) tối đa đăng 5 sản phẩm cùng lúc. | Người bán mới spam hàng loạt sản phẩm kém chất lượng. | Hỗ trợ cờ cấu hình `max_active_listings_per_seller` trong cơ sở dữ liệu. |
| **5** | **BR-CON-04** | **Phí lưu kho quá hạn cho hàng Ký gửi Premium** | Hàng ký gửi đấu giá không thành công, sau 30 ngày Người bán không nhận lại sẽ tính phí lưu kho 20.000 VNĐ/ngày. | Chiếm dụng diện tích kho trung tâm lâu ngày. | Lưu vết trường `warehouse_entry_date`; bổ sung trường ghi nhận ngày quá hạn trong bản ghi nhập kho. |
| **6** | **BR-ENV-01** | **Tài khoản Cổng thanh toán & Vận chuyển Production** | - VNPay: `vnp_TmnCode`, `vnp_HashSecret`<br>- GHN: `ShopId`, `Token`, `ClientID` | Chưa thể giao vận hoặc nhận tiền thật ngoài đời thực. | Đóng gói toàn bộ cấu hình vào biến môi trường hệ thống (`.env` / Environment Variables). Sandbox hoạt động hoàn hảo. |

---

## 2. KẾ HOẠCH HÀNH ĐỘNG TIẾP THEO

1. **Trình Ban Giám Đốc:** Trình văn bản quyết định biểu phí hoa hồng chính thức cho 3 hình thức kinh doanh (Bán trực tiếp, Ký gửi Online, Ký gửi Premium).
2. **Ký Hợp Đồng Đối Tác:** Ký kết phụ lục hợp đồng dịch vụ thu hộ COD với Giao Hàng Nhanh (GHN) và Cổng thanh toán VNPay để nhận thông tin định danh Production.
3. **Môi Trường Máy Chủ Thực Tế:** Thiết lập PostgreSQL 17 trên server staging/production và chạy script Flyway tự động.
