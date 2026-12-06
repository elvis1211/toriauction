# AKATSUKI v0.6 — SPRINT C OPEN DECISIONS & SCOPE BOUNDARIES

**Dự án:** Nexus-Personal-Lab  
**Đơn vị thực hiện:** Senior Solution Architect, Senior Spring Boot & React Engineer, Business Analyst  
**Phiên bản:** 1.0 (Hoàn thành triển khai Sprint C)  
**Ngày lập:** 2026-11-11  

---

## 1. MỤC TIÊU TÀI LIỆU

Tài liệu này ghi nhận toàn diện các **Quyết định Nghiệp vụ đang mở (Open Business Decisions)** cần phê duyệt từ Product Owner (PO), Hội đồng Quản trị và Ban Tài chính trước khi đưa vào vận hành thực tế.

Đồng thời, văn bản phân định ranh giới phạm vi nghiêm ngặt (**Strict Scope Boundaries**) giữa **Sprint C** (Ký gửi, Thẩm định, Lưu kho & Biên tập Content Studio) và **Sprint D/E** (Đấu giá thời gian thực, Thanh toán, Vận chuyển GHN & Quyết toán Escrow).

---

## 2. RANH GIỚI PHẠM VI (SCOPE BOUNDARIES)

Theo nguyên tắc kiến trúc và chỉ đạo từ Akatsuki v0.6:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           SPRINT C (ĐÃ HOÀN TẤT)                            │
│  - Tiếp nhận Yêu cầu Ký gửi (Online / Premium)                              │
│  - Thẩm định chuyên môn bởi AUCTION Staff                                   │
│  - Quản lý phiên bản đề xuất (Proposal Versioning v1, v2, v3...)            │
│  - Phản hồi từ Người bán (Chấp thuận / Từ chối kèm lý do >= 10 ký tự)       │
│  - Thu phí dịch vụ ký gửi (Precondition Guard: FEE_PAID)                    │
│  - Vận đơn gửi hàng về kho Premium (Inbound Shipping Tracking)              │
│  - Tiếp nhận thực tế tại kho Nexus (Warehouse Receipt & Discrepancy Flag)   │
│  - Lưu ký vật lý độc quyền (Verified Physical Custody)                      │
│  - Biên tập Media Studio chuyên nghiệp (Title, Description, Clean Assets)   │
│  - Chốt điều kiện đủ để lập lịch phiên đấu giá (Scheduling Eligibility)     │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼ (Bàn giao sang)
┌─────────────────────────────────────────────────────────────────────────────┐
│                        SPRINT D / E (PHẠM VI KẾ TIẾP)                       │
│  - Auction Engine: Bidding WebSocket, Bước giá, Chống Sniping, Soft Close   │
│  - Khóa cọc đấu giá (10% Starting Price) của người tham gia                 │
│  - Kết thúc phiên: Winner Settlement, Hoàn cọc người trượt, Xử lý Unsold    │
│  - Bùng cọc: Tịch thu cọc, bồi thường 70% cho Seller, biên bản tra soát     │
│  - Thanh toán & Giỏ hàng đơn hàng thường (Checkout, Escrow 7 ngày)          │
│  - Tích hợp vận chuyển GHN Outbound, API tra cứu hành trình theo thời gian  │
│  - Quyết toán Payout giải ngân cho Seller qua ngân hàng thật                │
└─────────────────────────────────────────────────────────────────────────────┘
```

> [!IMPORTANT]
> **Tuyệt đối không xây dựng dở dang hoặc đưa các chức năng Sprint D/E vào Sprint C.**
> Sprint C tập trung bảo đảm dữ liệu đầu vào (hiện vật, giá sàn, tình trạng vật lý, ảnh chụp, phí dịch vụ) đạt độ tin cậy và pháp lý 100% trước khi đưa lên sàn đấu giá.

---

## 3. CÁC QUYẾT ĐỊNH NGHIỆP VỤ ĐANG MỞ (OPEN BUSINESS DECISIONS)

### 3.1. Quyết định 1: Biểu phí Dịch vụ Ký gửi (Consignment Fee Policy Tier Rates)
- **Thực trạng tại v0.6:** Tài liệu đặc tả nêu rõ nguyên tắc *"Thu phí dịch vụ ký gửi trước khi SCHEDULED"*, nhưng chưa có bảng số liệu chính thức được phê duyệt về mức phí cho từng phân khúc hiện vật.
- **Giải pháp kỹ thuật tại Sprint C:**
  - Không hardcode con số giả lập tùy tiện.
  - Trường `service_fee` trong `AppraisalProposal` do AUCTION Staff nhập trực tiếp trong từng đề xuất thẩm định dựa trên độ phức tạp của hiện vật.
  - Entity `ServiceFeePayment` ghi nhận trạng thái thanh toán (`fee_policy_status = FEE_PAID`) để thỏa mãn điều kiện lập lịch (`scheduling_eligible = true`).
- **Nội dung cần PO & Finance phê duyệt:**
  1. Biểu phí chuẩn cho **Online Consignment** (Đề xuất: 50.000đ – 100.000đ phí thẩm định hồ sơ hoặc miễn phí cho VIP Seller).
  2. Biểu phí chuẩn cho **Premium Consignment** (Đề xuất: Phí kiểm định kho 200.000đ – 500.000đ + Phí chụp ảnh Studio 150.000đ).
  3. Mức hoa hồng sàn (Commission Rate) khi đấu giá thành công (Đề xuất: 5% – 8% GMV).

---

### 3.2. Quyết định 2: Chính sách Hoàn phí khi Người bán Rút ký gửi (Fee Refund Policy on Seller Withdrawal)
- **Bối cảnh:** Người bán đã thanh toán phí dịch vụ Premium, hàng đã về kho kiểm định hoặc đang chụp ảnh studio, sau đó Người bán đổi ý muốn rút lại hiện vật không đấu giá nữa.
- **Các phương án:**
  - *Phương án A (Khuyến nghị):* Không hoàn lại phí dịch vụ nếu kho đã hoàn tất tiếp nhận (`RECEIVED`) hoặc đã chụp ảnh studio (`STUDIO_COMPLETED`), vì Nexus đã phát sinh chi phí nhân sự và vận hành. Người bán chịu phí vận chuyển trả hàng về.
  - *Phương án B:* Hoàn trả 50% phí dịch vụ nếu hàng mới đến kho nhưng chưa qua biên tập Studio.
  - *Phương án C:* Cho phép bảo lưu số tiền phí đã đóng thành voucher cấn trừ vào lần ký gửi kế tiếp trong 90 ngày.
- **Trạng thái:** **[CẦN CHỐT VỚI PRODUCT OWNER]**

---

### 3.3. Quyết định 3: Thời hạn Lưu kho Tối đa và Phí Lưu kho Quá hạn (Custody Duration & Holding Fee)
- **Bối cảnh:** Hiện vật ký gửi Premium được lưu ký độc quyền trong kho an ninh cao của Nexus (`isVerifiedNexusCustody = true`). Nếu phiên đấu giá bị hủy hoặc UNSOLD nhiều lần, hiện vật nằm lại kho quá lâu gây tốn kém diện tích.
- **Đề xuất chính sách:**
  - Thời hạn lưu kho miễn phí: Tối đa 30 ngày kể từ ngày nghiệm thu kho (`WarehouseReceipt.receivedAt`).
  - Hết 30 ngày: Hệ thống gửi thông báo yêu cầu Seller lập lịch đấu giá lại hoặc rút hàng về.
  - Từ ngày 31 đến ngày 60: Áp dụng phí lưu kho quá hạn (Holding Fee, đề xuất 20.000đ/ngày).
  - Sau 60 ngày nếu Seller không phản hồi: Nexus có quyền xử lý hiện vật theo quy định pháp luật về hàng hóa vô chủ / bỏ quên theo điều khoản dịch vụ (ToS).
- **Trạng thái:** **[CẦN BAN PHÁP CHẾ & PO PHÊ DUYỆT]**

---

### 3.4. Quyết định 4: Cơ chế Giải quyết Tranh chấp Hiện trạng Kho (Warehouse Discrepancy Dispute Resolution)
- **Bối cảnh:** Khi nhân sự OPERATIONS kiểm tra hiện vật tại kho Nexus và phát hiện sai lệch so với mô tả ban đầu của Seller (hàng xước xát, thiếu phụ kiện, hàng nghi vấn không chính hãng), trạng thái được chuyển thành `DISCREPANCY_HOLD`.
- **Quy trình xử lý đề xuất:**
  1. Hệ thống tự động gửi thông báo kèm ảnh chụp hiện trạng sai lệch và ghi chú kiểm kho (`discrepancyNotes`) tới Seller.
  2. Seller có 48 giờ để phản hồi:
     - *Đồng ý với hiện trạng mới:* AUCTION Staff phát hành Proposal mới (v2, v3) với giá khởi điểm/reserve price điều chỉnh phù hợp với hiện trạng thực tế.
     - *Không đồng ý / Tranh chấp:* Hàng được trả lại cho Seller qua GHN Return; Seller chịu phí vận chuyển 2 chiều.
     - *Hàng giả / Vi phạm pháp luật:* Kho niêm phong bằng chứng, khóa vĩnh viễn tài khoản Seller, chuyển hồ sơ cho cơ quan chức năng (nếu có dấu hiệu lừa đảo hình sự).
- **Trạng thái:** **[ĐÃ THỂ HIỆN TRÊN STATE MACHINE — CẦN PO KÝ DUYỆT SLA]**

---

### 3.5. Quyết định 5: Chính sách Đấu giá lại sau Phiên Thất bại (Unsold Re-auction Policy)
- **Quy tắc Akatsuki v0.6 đã chốt:** Phiên UNSOLD được phép đấu giá lại lần 2 không thu thêm phí dịch vụ thẩm định.
- **Nội dung còn mở:**
  1. Số lần tối đa được tái đấu giá miễn phí: Đề xuất tối đa 2 lần. Sau 2 lần thất bại, bắt buộc rút hàng hoặc giảm Starting Price tối thiểu 20%.
  2. Thời gian giãn cách tối thiểu giữa 2 phiên đấu giá lại (đề xuất: 3 - 7 ngày để tìm kiếm tệp người mua mới).
- **Trạng thái:** **[CẦN CHỐT CHO SPRINT D]**

---

## 4. TỔNG KẾT VÀ BƯỚC CHUẨN BỊ CHO SPRINT D

Toàn bộ nền tảng cốt lõi của Sprint C đã hoàn thành và sẵn sàng cung cấp dữ liệu sạch cho Sprint D:

| Phân hệ Sprint C | Kết quả bàn giao | Sẵn sàng cho Sprint D |
|---|---|---|
| **Consignment Request** | Entity DB + Flyway V6 + REST APIs | Sẵn sàng liên kết vào Auction Lot |
| **Appraisal Proposal** | Versioning v1/v2/v3 + Phê duyệt 2 chiều | Cung cấp Starting Price & Reserve Price chính thức |
| **Warehouse Custody** | 6 giai đoạn kho + Nghiệm thu biên bản + Phân hệ giữ hàng sai lệch | Cung cấp cờ `isVerifiedNexusCustody` cho nhãn uy tín của phiên |
| **Media Studio** | Tiêu đề & bài viết chuyên nghiệp + Asset chuẩn hóa | Dùng làm nội dung hiển thị trong Live Auction Room |
| **Scheduling Eligibility** | API `checkSchedulingEligibility` | Guard bảo vệ ngăn chặn mở phiên đấu giá bừa bãi |

Mọi thay đổi tiếp theo đối với các quyết định trên sẽ được cập nhật vào phiên bản tài liệu tiếp theo khi có văn bản phê duyệt chính thức từ cấp quản trị.
