# AKATSUKI v0.6 — BÁO CÁO ĐỐI CHIẾU XUNG ĐỘT NGHIỆP VỤ (CONFLICT REPORT)

**Dự án**: Nexus-Personal-Lab (Chuyển đổi sang Akatsuki v0.6)  
**Thời điểm đối chiếu**: 11/11/2026  
**Nguồn đối chiếu chính thức**:
1. `Akatsuki_Dac_ta_Nghiep_vu_Tong_hop_v0.6_2026-11-07.docx` (Master Spec v0.6 — Nguồn có hiệu lực cao nhất)
2. `main_flows_business_rules_catalog (1).md` (Main Flows & BR Catalog chuẩn hóa)
3. `NEXUS_MASTER_BUSINESS_SPEC_v0.4.md` (Nguồn cũ — Chỉ kế thừa khi không mâu thuẫn)
4. Frontend Master Prompt & `src/lab/*` (Hiện trạng mã nguồn)

---

## 1. NGUYÊN TẮC GIẢI QUYẾT XUNG ĐỘT & ĐỘ ƯU TIÊN (PRECEDENCE RULES)

1. **Quy tắc thứ bậc hiệu lực**:
   $$\text{v0.6 (07/11/2026)} > \text{v0.5 (05/11/2026)} > \text{v0.4 (03/11/2026)} > \text{v0.3 (02/11/2026)}$$
2. **Quy tắc nhãn xác nhận**:
   - **`[CHỐT]`**: Đã được phê duyệt chính thức $\rightarrow$ Dùng làm baseline bắt buộc cho Backend & Database.
   - **`[CHỐT MỘT PHẦN]`**: Đã chốt nguyên tắc, chưa chốt tham số/ngoại lệ $\rightarrow$ Chỉ triển khai phần đã xác nhận, các tham số để cấu hình mở.
   - **`[ĐỀ XUẤT]`**: Khuyến nghị BA/kiến trúc $\rightarrow$ Tuyệt đối không hardcode, triển khai dưới dạng cờ tính năng (Feature Flag) hoặc để ngỏ.
   - **`[CẦN CHỐT]`**: Đang chờ Product Owner ra quyết định $\rightarrow$ Đánh dấu **BLOCKED** hoặc **PROVISIONAL**, không tự suy đoán chính sách.
   - **`[KẾ THỪA]`**: Kế thừa nguyên vẹn từ v0.5 khi không có chỉ định thay đổi.
3. **Mục tiêu triển khai đối với xung đột luồng**:
   - Sử dụng **Main Flows (07/11/2026)** làm phương án thiết kế mục tiêu cho toàn bộ quy trình.
   - Bảo toàn dữ liệu và không phá vỡ tính tương thích ngược của các bước cũ chưa có quyết định hủy bỏ.

---

## 2. BẢNG TỔNG HỢP CÁC ĐIỂM XUNG ĐỘT CHÍNH (MAJOR CONFLICTS MATRIX)

| Mã xung đột | Lĩnh vực | Nội dung tài liệu cũ (Nexus v0.4 / v0.5) | Nội dung tài liệu mới (Akatsuki v0.6 / Main Flows) | Mức độ xung đột | Trạng thái xác nhận | Quyết định kỹ thuật áp dụng |
|---|---|---|---|---|---|---|
| **CONF-01** | **Ký gửi Premium: Trình tự thẩm định & đóng phí** | **Master v0.6 (Mục 4.1 & 4.3 kế thừa v0.5)**: Seller gửi ảnh định giá sơ bộ $\rightarrow$ gửi hàng về kho $\rightarrow$ Staff kiểm định thực tế $\rightarrow$ Staff chốt giá cuối $\rightarrow$ Seller đồng ý $\rightarrow$ Mới nộp phí Premium. | **Main Flows (Flow 3)**: Seller tạo sản phẩm $\rightarrow$ REVIEW duyệt $\rightarrow$ Seller đăng ký Premium $\rightarrow$ AUCTION đề xuất giá/phí $\rightarrow$ Seller đồng ý $\rightarrow$ **Seller thanh toán phí Premium trước** $\rightarrow$ Tạo vận đơn gửi kho $\rightarrow$ OPERATIONS nhận hàng & lập biên bản. | **XUNG ĐỘT QUY TRÌNH NGHIÊM TRỌNG** | **Main Flows là mục tiêu; Điều khoản phí khi rút: `[CẦN CHỐT]`** | Áp dụng **Main Flows Flow 3** làm kiến trúc mục tiêu. Lưu vết bảng `consignment_requests`, `appraisal_proposals`, `service_fee_payments`. Các bước phụ thuộc vào việc hoàn phí khi hủy được đánh dấu `PROVISIONAL`. |
| **CONF-02** | **Thời hạn Seller xác nhận đơn trực tiếp** | **Nexus v0.4**: Seller có 24 giờ để xác nhận đơn hàng (`confirm`) hoặc từ chối (`rejectOrder`). | **Akatsuki v0.6 (Mục 0.3, Flow 1, BR-ORD-02)**: Seller phải xác nhận trong vòng **30 phút**. Quá 30 phút hệ thống **Auto-Confirm**. | **THAY THẾ TOÀN DIỆN** | **`[CHỐT]`** | Thay thế tham số SLA xác nhận từ 24h thành 30 phút. Triển khai tác vụ nền tự động Auto-Confirm khi quá 30 phút. |
| **CONF-03** | **Thời gian giữ tiền & giải ngân Escrow** | **Nexus v0.4**: Giải ngân T+3 sau khi đơn hàng chuyển sang `DELIVERED`. | **Akatsuki v0.6 (Mục 0.3, Flow 1, BR-RET-01, BR-FIN-01)**: Cửa sổ khiếu nại Trả hàng/Hoàn tiền là **7 ngày**. Toàn bộ tiền giải ngân bị **HOLD 7 ngày** sau `DELIVERED`. | **THAY THẾ TOÀN DIỆN** | **`[CHỐT]`** | Thay thế mốc giải ngân từ T+3 thành 7 ngày. Khi có Return Request hoặc Dispute mở đúng hạn, lập tức khóa giải ngân (`DISPUTE_LOCKED`). |
| **CONF-04** | **Cơ cấu phí sàn & chiết khấu** | **Nexus v0.4**: Cố định 5% cho đơn trực tiếp, 8% cho đấu giá. | **Akatsuki v0.6 (BR-FEE-01 đến BR-FEE-04)**: Tách riêng 5 loại phí: Phí giao dịch bán trực tiếp (Đề xuất 6% + 3.000đ), Phí dịch vụ Online, Phí dịch vụ Premium, Hoa hồng đấu giá thành công (Đề xuất 6%), Cước vận chuyển. | **XUNG ĐỘT CẤU TRÚC PHÍ** | **Tách loại phí: `[CHỐT]`; Mức cụ thể: `[ĐỀ XUẤT]` / `[CẦN CHỐT]`** | Tách riêng cấu trúc các loại phí trong Database (`service_fee_payments`, `payout_records`). Lưu version và giá trị tính tại thời điểm giao dịch, không hardcode tỷ lệ cố định. |
| **CONF-05** | **Phân quyền Staff & Trách nhiệm kho** | **Nexus v0.4**: Tài khoản `STAFF` có quyền chung; Tab Kho ký gửi trên UI coi như kho vật lý sàn. | **Akatsuki v0.6 (Mục 01, 03, BR-STA-01 đến BR-STA-03)**: Chia thành **5 nhóm chuyên môn**: `SUPPORT`, `REVIEW`, `AUCTION`, `OPERATIONS`, `FINANCE`. Kho logic của Seller hoàn toàn tách biệt với Kho vật lý Akatsuki do Operations quản lý. | **TÁI CẤU TRÚC KIẾN TRÚC RBAC** | **`[CHỐT]`** | Thay thế kiểm tra `hasRole('STAFF')` bằng bảng phân quyền đa lớp: Role $\rightarrow$ Permission Group $\rightarrow$ Action Permission $\rightarrow$ Resource Scope. |
| **CONF-06** | **Tạo phiên đấu giá từ sản phẩm** | **Nexus v0.4**: Seller có thể trực tiếp xuất bản phiên đấu giá (`publishAuction`) cho bất kỳ sản phẩm nào trong kho ký gửi. | **Akatsuki v0.6 (Flow 2 & Flow 3, Tiền điều kiện)**: Sản phẩm phải qua **REVIEW Staff phê duyệt** vào kho ký gửi mới được tạo yêu cầu Online/Premium. Sau đó AUCTION Staff mới thẩm định và lên lịch. | **THAY THẾ QUY TRÌNH** | **`[CHỐT]`** | Bổ sung Guard chặt chẽ: `product.getModeration() == ModerationStatus.APPROVED` mới được tạo `consignment_requests`. |
| **CONF-07** | **Xử lý Winner đấu giá bùng thanh toán** | **Nexus v0.4**: Chưa có quy định rõ ràng về việc xử lý cọc hay chuyển tiếp bidder thứ hai. | **Akatsuki v0.6 (BR-AUC-03, BR-AUC-04)**: Winner có 24 giờ thanh toán; quá 24 giờ: Mất 100% cọc (chia 70% Seller / 30% Sàn), phạt -20 uy tín, đóng giao dịch. **TUYỆT ĐỐI KHÔNG CHUYỂN SANG BIDDER THỨ HAI**. | **QUY ĐỊNH BẮT BUỘC MỚI** | **`[CHỐT]`** | Triển khai đóng phiên dứt điểm khi Winner bùng cọc; không hỗ trợ bất kỳ logic nào mời người về nhì. |
| **CONF-08** | **Quy trình định danh tài khoản (eKYC)** | **Nexus v0.4**: Mô phỏng nộp CCCD và tự động cấp quyền SELLER khi duyệt. | **Akatsuki v0.6 (Mục 0.3, BR-ACC-01)**: Bỏ eKYC tự động; yêu cầu hoàn chỉnh hồ sơ thông tin trước khi thực hiện các giao dịch nhạy cảm. | **ĐIỀU CHỈNH CHÍNH SÁCH** | **`[CHỐT]`** | Không phụ thuộc vào eKYC AI của bên thứ ba; quản lý hồ sơ định danh qua quy trình kiểm soát của REVIEW Staff. |
| **CONF-09** | **Cơ chế khóa giữ tồn kho (Inventory Reservation)** | **Nexus v0.4**: Giữ tồn kho mềm tại giỏ hàng hoặc thanh toán sandbox. | **Akatsuki v0.6 (Flow 1, BR-ORD-01)**: Thanh toán VNPAY giữ tồn kho **15 phút**. Thử lại cùng đơn trong 15 phút không được cộng dồn thời gian giữ. | **LÀM RÕ THAM SỐ** | **`[CHỐT]`** | Áp dụng thời hạn khóa giữ tồn kho 15 phút tính từ thời điểm khởi tạo giao dịch VNPAY. |
| **CONF-10** | **Quy trình đổi trả hàng (Return Window)** | **Nexus v0.4**: Cửa sổ đổi trả 48 giờ sau khi nhận hàng. | **Akatsuki v0.6 (BR-RET-01, BR-RET-02)**: Cửa sổ đổi trả là **7 ngày** tính từ khi GHN quét `DELIVERED`. Chỉ chấp nhận lý do kỹ thuật/bể vỡ/sai mô tả; từ chối lý do đổi ý. | **MỞ RỘNG THỜI HẠN** | **`[CHỐT]`** | Cập nhật thời hạn khiếu nại Trả hàng/Hoàn tiền thành 7 ngày. |

---

## 3. DANH MỤC CÁC VẤN ĐỀ CHƯA CHỐT & RỦI RO NGHIỆP VỤ (OPEN & PENDING DECISIONS)

Theo đúng chỉ thị của tài liệu Akatsuki v0.6 (Mục 06) và Master Prompt, các nội dung sau đây **CHƯA ĐƯỢC CHỐT CHÍNH THỨC**, hệ thống sẽ **KHÔNG TỰ Ý HARDCODE**:

1. **Thẩm quyền quyết định tranh chấp/Refund (`V06-CASE-01`)**:
   - Hiện trạng: Support tiếp nhận $\rightarrow$ Admin hoặc người có `DISPUTE_RESOLVE` ra phán quyết $\rightarrow$ Finance thực hiện hoàn tiền.
   - Nhãn: **`[ĐỀ XUẤT]`**.
   - Hành động kỹ thuật: Thiết kế phân tách endpoint tiếp nhận (`SUPPORT`) và phê duyệt (`ADMIN`/`DISPUTE_RESOLVE`).
2. **Cơ chế phê duyệt kép (Dual Approval) (`V06-CASE-02`)**:
   - Hiện trạng: Đề xuất Payout $\ge 50$ triệu, điều chỉnh kho $\ge 20$ triệu cần 2 người duyệt.
   - Nhãn: **`[CẦN CHỐT]`**.
   - Hành động kỹ thuật: Bổ sung cờ `requires_dual_approval` trong bảng `payout_records` nhưng không chặn cứng luồng giao dịch thông thường.
3. **Giới hạn số task nhận đồng thời của Review Staff (`V06-TASK-02`)**:
   - Hiện trạng: Đề xuất mỗi Review Staff chỉ giữ tối đa 1 task `IN_PROGRESS`.
   - Nhãn: **`[ĐỀ XUẤT]`**.
   - Hành động kỹ thuật: Tham số `max_concurrent_tasks` cấu hình trong application properties (mặc định 1), có thể điều chỉnh mà không cần sửa code.
4. **Thời hạn Task Lease 2 giờ (`V06-TASK-01`)**:
   - Hiện trạng: Nguyên tắc hàng đợi chung đã `[CHỐT MỘT PHẦN]`; tham số 2 giờ là định hướng thảo luận.
   - Nhãn: **`[CHỐT MỘT PHẦN]`**.
   - Hành động kỹ thuật: Trường `lease_duration_minutes` lưu trên từng task (mặc định 120 phút), cho phép điều chỉnh theo từng loại task.
5. **Thời điểm mở phiên đấu giá sau khi duyệt (`V06-AUC-01`)**:
   - Hiện trạng: Mở ngay hay bắt buộc lên lịch trước?
   - Nhãn: **`[CẦN CHỐT]`**.
   - Hành động kỹ thuật: Hỗ trợ cả 2 trạng thái `SCHEDULED` (theo thời gian hẹn) và hỗ trợ kích hoạt thủ công có kiểm soát.
6. **Mức phí kiểm định khi Seller rút hàng Premium (`BR-FEE-03`)**:
   - Hiện trạng: Chỉ thu phí kiểm tra đã công bố, nhưng số tiền cụ thể chưa có biểu phí duyệt.
   - Nhãn: **`[CẦN CHỐT]`**.
   - Hành động kỹ thuật: Trường `inspection_fee` trong bảng `consignment_requests` cho phép nhập giá trị linh hoạt.
