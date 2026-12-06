# KIẾN TRÚC TÍCH HỢP TOÀN HỆ THỐNG SPRINT F (FULL-SYSTEM INTEGRATION)
**Dự án:** Nexus-Personal-Lab — Akatsuki v0.6  
**Trạng thái kiểm thử:** `VERIFIED_H2` | 101 Backend Tests PASS | 161 Frontend Tests PASS  
**Kiến trúc:** Clean Architecture / Domain-Driven Modular Monolith (Spring Boot 3.4.1)  

---

## 1. TỔNG QUAN KIẾN TRÚC TOÀN HỆ THỐNG

Sprint F đánh dấu giai đoạn hoàn thiện tích hợp xuyên suốt giữa tất cả các phân hệ độc lập đã xây dựng từ Sprint A đến Sprint E, bao gồm:
1. **Phân hệ Quản trị & Xác thực (Auth, Users, KYC, Staff RBAC Groups)**.
2. **Phân hệ Hàng hóa & Danh mục (Products, Categories, Inventory Reservation)**.
3. **Phân hệ Ký gửi (Online Consignment & Premium Consignment with Inbound Receiving)**.
4. **Phân hệ Đấu giá (Auction Engine, Anti-sniping 10m/3m, Buy-Now, Deposit Ledger, Winner Settlement)**.
5. **Phân hệ Đơn hàng & Vận hành (Orders, Shipping GHN Integration, VNPay Payment, Returns, Settlement)**.

```mermaid
flowchart TD
    subgraph ClientLayer ["Lớp Giao Diện (React 19 Frontend)"]
        UI_Guest[Khách vãng lai]
        UI_Buyer[Người mua / Đấu giá viên]
        UI_Seller[Người bán / Chủ hàng]
        UI_Staff[Nhân viên Chuyên trách: MOD/AUCTION/OPERATIONS/FINANCE]
        UI_Admin[Quản trị viên Hệ thống]
    end

    subgraph ApiGateway ["Lớp Điều Hướng & Bảo Mật (Spring Security)"]
        SecFilter[JWT Authentication & Role/Group Authorization Filter]
    end

    subgraph CoreModules ["Lớp Nghiệp Vụ Backend (Modular Core)"]
        AuthMod[Auth & KYC Module]
        TaskMod[Staff Shared Task Queue Module]
        ProdMod[Product & Inventory Module]
        ConsignMod[Consignment Workflow Module]
        AuctMod[Auction Engine & Deposit Module]
        OrderMod[Order, Payment & Shipping Module]
        FinMod[Settlement, Return & Ledger Module]
    end

    subgraph StorageLayer ["Lớp Dữ Liệu & Giao Tác (PostgreSQL / H2)"]
        DB[(RDBMS Flyway V1–V9)]
        AuditStore[(Audit Logs & Event History)]
    end

    UI_Guest --> SecFilter
    UI_Buyer --> SecFilter
    UI_Seller --> SecFilter
    UI_Staff --> SecFilter
    UI_Admin --> SecFilter

    SecFilter --> AuthMod
    SecFilter --> TaskMod
    SecFilter --> ProdMod
    SecFilter --> ConsignMod
    SecFilter --> AuctMod
    SecFilter --> OrderMod
    SecFilter --> FinMod

    ProdMod --> DB
    ConsignMod --> DB
    AuctMod --> DB
    OrderMod --> DB
    FinMod --> DB
    TaskMod --> DB
    AuthMod --> DB
    CoreModules --> AuditStore
```

---

## 2. NĂM LUỒNG NGHIỆP VỤ XUYÊN SUỐT (5 END-TO-END BUSINESS FLOWS)

### 2.1. Luồng 1: Bán Hàng Trực Tiếp Giá Cố Định (Fixed Price Sales Flow)
- **Bước 1 (Đăng bán):** Người bán tạo sản phẩm loại `FIXED`, mô tả 25–250 ký tự, 3–10 ảnh (< 2MB/ảnh). Sản phẩm vào trạng thái `PENDING_REVIEW`.
- **Bước 2 (Kiểm duyệt):** Task `PRODUCT_FIXED_REVIEW` tự động đẩy vào hàng đợi nhóm `MODERATION`. Nhân viên Moderation tiếp nhận (`claimTask`), kiểm tra ảnh/nội dung và bấm Phê duyệt (`APPROVE`). Sản phẩm chuyển sang `APPROVED` và lên sàn.
- **Bước 3 (Mua hàng & Khóa tồn kho):** Người mua đặt mua (`checkout`). Hệ thống tạo đơn hàng `PAYMENT_PENDING`, tạo bản ghi giữ kho `RESERVED` với thời hạn TTL 15 phút.
- **Bước 4 (Thanh toán VNPay):** Người mua thanh toán thành công qua VNPay trong vòng 15 phút. Callback hợp lệ chuyển trạng thái đơn hàng sang `CONFIRMED`, thanh toán sang `PAID`, và chuyển giữ kho sang `COMMITTED`.
- **Bước 5 (Giao hàng):** Người bán đóng gói, tạo vận đơn GHN (`LABEL_CREATED`), bàn giao cho bưu tá (`HANDED_OVER`). Đơn hàng chuyển sang `SHIPPING` rồi `DELIVERED`.
- **Bước 6 (Bảo lưu & Giải ngân):** Tiền bán vào hồ sơ `PayoutRecord` tạm giữ 7 ngày (`HOLDING_7_DAYS`). Nhân viên Kế toán áp dụng biểu phí hoa hồng chính thức (`feePolicyStatus = APPROVED_POLICY`). Sau ngày thứ 7 không có khiếu nại, tiền được giải ngân (`RELEASED`) vào ví Người bán.

### 2.2. Luồng 2: Ký Gửi Đấu Giá Trực Tuyến (Online Consignment Flow)
- **Bước 1 (Tạo hồ sơ):** Người bán tạo sản phẩm loại `CONSIGNMENT` với tình trạng hiện vật (`condition`), sau đó gửi yêu cầu ký gửi chế độ `ONLINE`.
- **Bước 2 (Thẩm định từ xa):** Task `ONLINE_APPRAISAL` được gán cho nhóm `AUCTION`. Chuyên viên thẩm định ảnh chụp chi tiết, tạo Đề xuất Ký gửi v1 (`AppraisalProposal`) gồm: Giá khởi điểm đề xuất, Bước giá, Tỷ lệ hoa hồng, và Hạn trả lời (48 giờ).
- **Bước 3 (Người bán xác nhận):** Người bán xem xét và bấm Đồng ý (`ACCEPTED`). Hồ sơ ký gửi chuyển sang `APPROVED`. Sản phẩm sẵn sàng để mở phiên đấu giá trực tuyến. Hiện vật vẫn do Người bán lưu giữ.
- **Bước 4 (Thực hiện giao hàng sau đấu giá):** Khi có Người mua thắng đấu giá và thanh toán, Người bán trực tiếp in phiếu gửi và bàn giao hiện vật cho GHN.

### 2.3. Luồng 3: Ký Gửi Đấu Giá Cao Cấp (Premium Consignment Flow)
- **Bước 1 (Tạo hồ sơ & Thẩm định sơ bộ):** Người bán tạo yêu cầu ký gửi chế độ `PREMIUM`. Chuyên viên Đấu giá thẩm định sơ bộ và phê duyệt mức giá đề xuất.
- **Bước 2 (Thanh toán phí dịch vụ):** Người bán thanh toán phí dịch vụ ký gửi ban đầu (250.000 VNĐ) để đảm bảo cam kết.
- **Bước 3 (Giao hàng vào Trung tâm Kiểm định):** Người bán gửi hiện vật về Kho trung tâm qua bưu cục GHN.
- **Bước 4 (Tiếp nhận & Kiểm định vật lý):** Task `WAREHOUSE_RECEIVING` được gán cho nhóm `OPERATIONS`. Nhân viên kho mở kiện, đối chiếu hiện vật thực tế với ảnh mô tả:
  - Nếu hiện vật trùng khớp: Xác nhận biên bản nhập kho thành công (`COMPLETED`), xác lập quyền giám sát vật lý của sàn.
  - Nếu có sai lệch/hư hại nặng: Đưa vào trạng thái tạm giữ (`ON_HOLD`), thông báo cho Người bán và Chuyên viên Đấu giá xử lý.
- **Bước 5 (Chụp ảnh Studio & Đóng gói Lot):** Task `PREMIUM_STUDIO_LOT` được kích hoạt để chụp ảnh chuyên nghiệp và niêm phong lô đấu giá.

### 2.4. Luồng 4: Đấu Giá Thời Gian Thực & Xử Lý Bỏ Cọc (Auction Engine & Winner Default)
- **Bước 1 (Mở phiên & Đặt cọc):** Phiên đấu giá chuyển sang `ACTIVE`. Người tham gia phải nộp tiền đặt cọc (ví dụ: 1.000.000 VNĐ) vào tài khoản ký quỹ (`ESCROW_LOCKED`).
- **Bước 2 (Đặt giá & Chống bắn tỉa — Anti-sniping):**
  - Mọi bước giá phải tuân thủ nghiêm ngặt quy tắc bước giá tối thiểu (`minIncrement`).
  - Quy tắc `BR-BID-02`: Nếu có lệnh đặt giá hợp lệ xuất hiện trong vòng 10 phút cuối cùng trước giờ kết thúc, thời gian kết thúc của phiên tự động gia hạn thêm 3 phút (tối đa không quá 30 phút so với giờ ban đầu).
- **Bước 3 (Mua ngay — Buy Now):** Nếu Người mua chọn Mua ngay, phiên đấu giá kết thúc lập tức với giá mua ngay.
- **Bước 4 (Đóng phiên & Hoàn cọc):**
  - Người trả giá cao nhất được xác định là Người thắng cuộc (`WINNER`). Tiền cọc được giữ lại để đối trừ vào tiền thanh toán đơn hàng.
  - Tất cả những người thua cuộc được tự động hoàn cọc 100% về ví khả dụng ngay khi đóng phiên.
- **Bước 5 (Người thắng không thanh toán — Winner Default `BR-AUC-04`):**
  - Người thắng có 48 giờ để thanh toán đơn hàng thắng cuộc.
  - Sau 48 giờ không thanh toán:
    - Tiền cọc bị tịch thu toàn bộ (Tỷ lệ phân bổ: 70% bồi thường cho Người bán, 30% nộp vào quỹ vận hành sàn).
    - Người thắng bị phạt trừ 20 điểm uy tín (`reputationScore -= 20`).
    - Tuyệt đối KHÔNG tự động chuyển quyền thắng cuộc cho người về nhì (tránh rủi ro thông đồng ép giá).

### 2.5. Luồng 5: Đổi Trả, Kiểm Định Hàng Trả & Quyết Định Hoàn Tiền (Return & Dispute Flow)
- **Bước 1 (Gửi khiếu nại):** Trong vòng 7 ngày kể từ khi nhận hàng (`DELIVERED`), Người mua có quyền tạo yêu cầu hoàn trả (`ReturnRequest`) kèm lý do (`DEFECTIVE`, `MISDESCRIPTION`, ...) và tối thiểu 3 ảnh bằng chứng.
- **Bước 2 (Đóng băng giải ngân):** Hệ thống lập tức chuyển `PayoutRecord` tương ứng sang trạng thái `DISPUTE_LOCKED`.
- **Bước 3 (Giao trả hàng):**
  - Hàng bán trực tiếp / Ký gửi Online $\rightarrow$ Trả về cho Người bán.
  - Hàng Ký gửi Premium $\rightarrow$ Trả về Kho trung tâm Akatsuki.
- **Bước 4 (Kiểm định hiện vật trả về):** Người nhận hàng (Người bán hoặc Nhân viên Kho) kiểm tra tình trạng hiện vật và ghi nhận biên bản kiểm định:
  - `POST /api/v1/seller/orders/{orderId}/returns/{returnId}/confirm?passed=true` (hoặc `/staff/operations/...`)
  - Ghi nhận `inspectionPassed = true/false`, tên người kiểm định và thời điểm kiểm tra.
- **Bước 5 (Thực hiện hoàn tiền):** Nhân viên Tài chính kiểm tra biên bản kiểm định đạt yêu cầu và bấm xác nhận hoàn tiền:
  - `POST /api/v1/staff/finance/orders/{orderId}/returns/{returnId}/refund`
  - Sinh bản ghi `RefundRecord`, cập nhật trạng thái đơn hàng sang `CANCELLED` (hoặc `REFUNDED`), trừ doanh thu tương ứng trong Payout, và hoàn trả tiền vào tài khoản Người mua.
