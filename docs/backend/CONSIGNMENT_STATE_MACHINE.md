# AKATSUKI v0.6 — MÁY TRẠNG THÁI HỒ SƠ KÝ GỬI ĐẤU GIÁ
## CONSIGNMENT REQUEST STATE MACHINE & LIFECYCLE SPECIFICATION

**Dự án:** `Nexus-Personal-Lab`  
**Chuẩn nghiệp vụ:** Akatsuki Business Specification v0.6 [CHỐT]  
**Áp dụng cho:** Ký gửi Đấu giá Online (Online Consignment) & Ký gửi Đấu giá Premium (Premium Consignment)  

---

## 1. BIỂU ĐỒ CHUYỂN TRẠNG THÁI TỔNG QUAN

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED : Seller tạo yêu cầu ký gửi\n(Product APPROVED & CONSIGNMENT)
    
    SUBMITTED --> PROPOSAL_PENDING : Chuyên viên AUCTION tạo Proposal\n(Starting, Reserve, Buy Now, Valuation)
    
    PROPOSAL_PENDING --> SUBMITTED : Seller yêu cầu điều chỉnh (feedback >= 10 ký tự)\nProposal cũ chuyển REJECTED
    PROPOSAL_PENDING --> PROPOSAL_ACCEPTED : Seller chấp thuận Proposal\nProposal chuyển ACCEPTED
    
    PROPOSAL_ACCEPTED --> FEE_PAID : Thanh toán phí dịch vụ ký gửi hợp lệ\n(BR-FEE-01 / BR-FEE-02)
    
    FEE_PAID --> SCHEDULED : Đủ điều kiện lập lịch (Scheduling Eligible)\nOnline: Seller giữ hàng\nPremium: Đã lưu kho Akatsuki
    
    SCHEDULED --> ACTIVE : Đến giờ mở phiên đấu giá LIVE
    
    ACTIVE --> SETTLED : Đấu giá thành công & hoàn tất giao dịch
    ACTIVE --> UNSOLD : Hết giờ không đạt Reserve Price hoặc không ai trả giá
    
    UNSOLD --> PROPOSAL_ACCEPTED : Đấu giá lại không thu thêm phí (BR-CON-03)
    
    SUBMITTED --> WITHDRAWN : Seller rút yêu cầu trước khi chốt
    PROPOSAL_PENDING --> WITHDRAWN : Seller rút yêu cầu
    PROPOSAL_ACCEPTED --> CANCELLED : Hủy hồ sơ theo chính sách
```

---

## 2. ĐẶC TẢ TỪNG TRẠNG THÁI HỒ SƠ (CONSIGNMENT STATUS)

| Trạng thái | Điều kiện kích hoạt | Quyền hạn tương tác | Hành động tiếp theo |
|---|---|---|---|
| `DRAFT` | Seller khởi tạo bản nháp | SELLER | Gửi hồ sơ chính thức |
| `SUBMITTED` | Seller gửi yêu cầu với Service Mode (ONLINE/PREMIUM) và Giá kỳ vọng tham khảo | SELLER, AUCTION STAFF | Chuyên viên AUCTION nhận task và thẩm định |
| `PROPOSAL_PENDING` | Chuyên viên AUCTION submit đề xuất định giá kèm Giá khởi điểm, Giá bảo lưu, 10% cọc | SELLER, AUCTION STAFF | Seller xem xét, Chấp thuận hoặc Yêu cầu sửa đổi |
| `PROPOSAL_ACCEPTED` | Seller chấp thuận phiên bản đề xuất thẩm định | SELLER, FINANCE STAFF | Chờ phê duyệt biểu phí & thanh toán phí ký gửi |
| `FEE_PAID` | Phí dịch vụ ký gửi được ghi nhận thanh toán thành công | FINANCE STAFF, AUCTION STAFF | Kiểm tra điều kiện lưu kho (Premium) & Lập lịch |
| `SCHEDULED` | Đạt toàn bộ điều kiện Scheduling Guards, gán Lot vào phiên đấu giá cụ thể | AUCTION STAFF | Chờ đến thời gian bắt đầu phiên |
| `ACTIVE` | Phiên đấu giá đang diễn ra (LIVE) | BUYER, SYSTEM | Người mua đặt cọc 10% và trả giá theo bước |
| `UNSOLD` | Phiên kết thúc không đạt Reserve Price hoặc 0 lượt bid | SYSTEM, AUCTION STAFF | Lập lịch đấu giá lại miễn phí (BR-CON-03) |
| `SETTLED` | Người thắng thanh toán và đơn hàng hoàn tất | SYSTEM, FINANCE STAFF | Giải phóng Escrow hold sau 7 ngày |
| `CANCELLED` | Hồ sơ bị hủy bỏ theo quyết định quản trị | ADMIN, SUPPORT STAFF | Hoàn trả hiện vật / xử lý phí theo biên bản |
| `WITHDRAWN` | Seller rút hồ sơ trước khi lập lịch | SELLER | Hủy hồ sơ, đóng task |

---

## 3. ĐIỀU KIỆN RẼ NHÁNH: ONLINE VS PREMIUM CONSIGNMENT

### 3.1. Nhánh Ký gửi Online (Online Consignment)
- **Lưu ký vật lý:** `physicalCustody` **bắt buộc là FALSE**.
- **Kho bãi:** Tuyệt đối không sinh `WarehouseReceipt` hay phiếu nhập kho tại trung tâm Akatsuki.
- **Vận chuyển:** Seller giữ hiện vật tại kho riêng trong suốt quá trình thẩm định, niêm yết và đấu giá. Khi có người thắng đấu giá, Seller tự đóng gói và bàn giao GHN theo SLA 48h.
- **Điều kiện Scheduling:**
  - Status = `PROPOSAL_ACCEPTED` hoặc `FEE_PAID`.
  - Proposal mới nhất ở trạng thái `ACCEPTED`.
  - Phí dịch vụ đã thanh toán (hoặc chính sách phí miễn/hoãn).
  - `physicalCustody == false`.

### 3.2. Nhánh Ký gửi Premium (Premium Consignment)
- **Vận chuyển vào kho:** Sau khi Seller chấp thuận Proposal và đáp ứng điều kiện phí, Seller đăng ký mã vận đơn gửi hàng (`InboundShipmentRequest`: mã vận đơn, hãng vận chuyển).
- **Tiếp nhận & Nghiệm thu:**
  - Chuyên viên OPERATIONS tiếp nhận hiện vật thực tế, kiểm tra số serial, phụ kiện, hiện trạng, ảnh bằng chứng.
  - Nếu đạt chuẩn $\rightarrow$ Tạo `WarehouseReceipt` với `receiptStatus = COMPLETED` $\rightarrow$ Kích hoạt `physicalCustody = true`.
  - Nếu sai khác nghiêm trọng $\rightarrow$ Tạo `WarehouseReceipt` với `receiptStatus = ON_HOLD` $\rightarrow$ Chặn hoàn toàn `physicalCustody` và chặn lập lịch đấu giá.
- **Biên tập đặc quyền Studio:**
  - Chuyên viên AUCTION chụp ảnh studio tại kho và biên tập `premiumTitle`, `premiumDescription`.
- **Điều kiện Scheduling:**
  - Status = `PROPOSAL_ACCEPTED` hoặc `FEE_PAID`.
  - `physicalCustody == true`.
  - `receiptStatus == COMPLETED`.
  - `premiumTitle != null` và không rỗng.

---

## 4. QUY TẮC BẢO VỆ CHUYỂN TRẠNG THÁI (STATE GUARDS)

1. **Không tạo Auction Lot sớm:** Tuyệt đối không tạo Auction Lot hoặc cho phép trả giá khi hồ sơ chưa đạt `SCHEDULED`.
2. **Bảo toàn tính bất biến của Proposal Accepted:** Không thể chỉnh sửa hoặc tạo đề xuất mới đè lên đề xuất mà Seller đã chấp thuận mà không có quy trình hủy thỏa thuận phù hợp.
3. **Kỷ luật Discrepancy:** Khi phát sinh sai khác hiện trạng so với mô tả ban đầu của Seller, hệ thống tự động khóa hồ sơ ở mức an toàn cao nhất (`ON_HOLD`), không tự ý thu thêm phụ phí bất minh.
