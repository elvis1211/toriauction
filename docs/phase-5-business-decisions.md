# BÁO CÁO GIAI ĐOẠN 5: ĐÁNH GIÁ QUYẾT ĐỊNH NGHIỆP VỤ & ĐÓNG BĂNG HỢP ĐỒNG API
## (PHASE 5 — BUSINESS DECISION AUDIT & API CONTRACT FREEZE PREPARATION)

> **Tài liệu tham chiếu chuẩn:**
> - [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) (Phần A — Quyết định có hiệu lực cao nhất)
> - [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md)
> - [BUSINESS_GAP_REPORT.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/BUSINESS_GAP_REPORT.md)
> - [phase-4-production-readiness.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/phase-4-production-readiness.md)
> - Mã nguồn thực tế: [domain.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/domain.ts), [engine.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/engine.ts), [labService.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/services/labService.ts)
>
> **Môi trường thực hiện:** Nexus Personal Lab (`C:\Users\ACER\Documents\ChatGPT\OJT\Nexus-Personal-Lab`)  
> **Kho code nhóm đối chiếu:** `C:\Users\ACER\Documents\ChatGPT\OJT\Nexus` (**READ-ONLY / BẢO TOÀN NGUYÊN TRẠNG**)  
> **Ngày lập báo cáo:** 11/11/2026

---

## TỔNG QUAN ĐIỀU HÀNH (EXECUTIVE SUMMARY)

Giai đoạn 5 là bước bản lề nhằm **làm sạch và đóng băng toàn bộ các quy tắc nghiệp vụ (Business Rules Freeze)** trước khi chuyển giao thiết kế sang OpenAPI 3.0 và tiến hành triển khai Backend thương mại.

Trong quá trình phát triển Frontend và mô phỏng giao dịch tại Personal Lab (Phases 1–4), 29 lỗi kỹ thuật giao diện đã được khắc phục và 122 bài test tự động đã hoàn thành xuất sắc. Tuy nhiên, qua đối chiếu sâu với tài liệu đặc tả nghiệp vụ tổng thể [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md), hệ thống ghi nhận **9 quyết định nghiệp vụ mở (`[CHƯA CHỐT]` / `[ĐỀ XUẤT]`)** cùng một số khoảng trống trạng thái (State Gaps) có nguy cơ gây tắc nghẽn hoặc sai lệch dữ liệu nếu Backend triển khai độc lập mà không có sự phê duyệt chính thức từ Product Owner (PO).

Báo cáo này cung cấp:
1. **Phân tích toàn diện 9 quyết định nghiệp vụ còn mở:** Bao gồm căn cứ pháp lý spec, đánh giá tác động 4 bên (Buyer/Seller/Staff/Admin), ảnh hưởng kỹ thuật (Frontend/Backend/DB/API), đề xuất ít nhất 2 phương án khả thi kèm ưu/nhược/rủi ro và khuyến nghị kỹ thuật của Agent (được phân định minh bạch, chờ PO phê duyệt).
2. **Bản đồ phân định ranh giới MVP v0.4 và v0.6:** Khẳng định phạm vi MVP đã phê duyệt; loại bỏ dứt khoát các tính năng nằm ngoài phạm vi như **Auto Bid / Proxy Bid**; phân loại danh sách tính năng mở rộng v0.6 (15 danh mục cố định, 5 nhóm Staff, sản phẩm đa phiên bản draft, studio ảnh kho Akatsuki).
3. **Phân tích khoảng trống 12 luồng nghiệp vụ cốt lõi (Business Flow Gap Analysis):** Chỉ ra các trạng thái thiếu, chuyển trạng thái không hợp lệ, luồng cụt và các trường hợp ngoại lệ chưa có cơ chế xử lý.
4. **Ma trận mức độ ưu tiên & Kế hoạch ra quyết định (Priority & Decision Matrix):** Xếp hạng P0, P1, P2, P3 để phân định rõ việc nào bắt buộc PO chốt trước khi freeze API Contract MVP v0.4 và việc nào có thể trì hoãn sang v0.6.

---

## PHẦN 1: PHÂN TÍCH CHUYÊN SÂU 9 QUYẾT ĐỊNH NGHIỆP VỤ CÒN MỞ (OPEN BUSINESS DECISIONS)

> [!IMPORTANT]
> **Nguyên tắc bắt buộc:** Các phương án và khuyến nghị dưới đây là phân tích kỹ thuật độc lập từ vai trò Senior Frontend & Systems Engineer. Tuyệt đối **không tự ý xem các khuyến nghị này là quyết định thay thế Product Owner**. Mọi quyết định đều mang trạng thái `Pending PO Approval` hoặc `Deferred to v0.6`.

```mermaid
flowchart TD
    OD01["OD-01: Multi-role RBAC (Buyer & Seller)"] --> P0_Decisions
    OD02["OD-02: Reserve Price Visibility"] --> P1_Decisions
    OD03["OD-03: Failed Delivery & COD Return Policy"] --> P0_Decisions
    OD04["OD-04: Winner Default Grace Period"] --> P1_Decisions
    OD05["OD-05: Multi-seller Checkout"] --> P1_Decisions
    OD06["OD-06: Product Edit & Re-moderation"] --> P1_Decisions
    OD07["OD-07: Reputation Penalty Thresholds"] --> P2_Decisions
    OD08["OD-08: Real Refund & Payout Withdrawal"] --> P0_Decisions
    OD09["OD-09: Platform Commission Fee Rate"] --> P1_Decisions

    subgraph P0_Decisions["Nhóm Quyết định P0 (Bắt buộc chốt cho MVP)"]
        OD01
        OD03
        OD08
    end

    subgraph P1_Decisions["Nhóm Quyết định P1 (Định hình API Contract)"]
        OD02
        OD04
        OD05
        OD06
        OD09
    end

    subgraph P2_Decisions["Nhóm Quyết định P2 (Vận hành & Hậu kiểm)"]
        OD07
    end
```

---

### QUYẾT ĐỊNH OD-01: Mô hình Đa Vai Trò (Multi-role RBAC) giữa Buyer và Seller

- **Mã định danh:** `OD-01` (Tương ứng `P1-01` trong Business Gap Report).
- **Trích dẫn Business Rule:** [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) Phần A Mục 2.2, Mục 10; [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) Dòng 12.
- **Điểm thiếu hụt / Mâu thuẫn nghiệp vụ:**
  Tài liệu SRS ban đầu và tài liệu v0.3 định nghĩa trường `role: Role` dạng chuỗi đơn (`"BUYER" | "SELLER" | "STAFF" | "ADMIN"`). Tuy nhiên, trên sàn TMĐT thực tế, một người bán (`SELLER`) bản chất vẫn là một người tiêu dùng (`BUYER`) có nhu cầu mua hàng và tham gia đấu giá trên sản phẩm của các Seller khác. Nếu Backend áp dụng RBAC cứng nhắc (`role === "BUYER"` mới cho mua hàng), Seller sẽ bị tước đoạt hoàn toàn quyền mua sắm. Ngược lại, nếu cấp quyền mở, hệ thống đối mặt nguy cơ nghiêm trọng: Seller tự mua hàng của chính mình để đẩy doanh số ảo hoặc tự đặt giá đấu giá (Shill Bidding) để kích giá Lot của mình lên cao.
- **Đánh giá tác động 4 Actor:**
  - **Buyer:** Khi hoàn tất xác thực danh tính KYC để trở thành Seller, tài khoản không được phép bị mất giỏ hàng, lịch sử đơn mua hoặc quyền đấu giá các vật phẩm yêu thích.
  - **Seller:** Được phép mua hàng tự do trên toàn sàn nhưng bị chặn tuyệt đối quyền tự giao dịch trên Lot/sản phẩm do chính mình đăng bán (`p.seller !== u.id`).
  - **Staff / Admin:** Bị cấm tuyệt đối tham gia giao dịch thương mại (mua, bán, đặt cọc, bid đấu giá) để triệt tiêu mọi nguy cơ xung đột lợi ích nội bộ (Conflict of Interest).
- **Ảnh hưởng kỹ thuật:**
  - **Frontend:** Các component Navigation Menu, Account Switcher (chế độ "Mua sắm" vs "Kênh người bán"), các Route Guards kiểm tra quyền truy cập.
  - **Backend:** Cơ chế phân quyền Middleware/Annotations `@PreAuthorize` hoặc `@RolesAllowed` trên từng API endpoint; cấu trúc Claims trong JWT Access Token.
  - **Database & DTO:** Bảng `users` (dùng cột `role` varchar đơn hay bảng quan hệ nhiều-nhiều `user_roles`); DTO trả về danh sách quyền của người dùng.
- **Các phương án khả thi:**
  - **Phương án 1 (Kế thừa quyền phân cấp — Hierarchical Single Role):**  
    Giữ nguyên trường `role: Role` dạng chuỗi đơn (`BUYER`, `SELLER`, `STAFF`, `ADMIN`). Thiết lập quy tắc kế thừa quyền: Vai trò `SELLER` tự động kế thừa 100% quyền của `BUYER`. Tầng nghiệp vụ kiểm tra thêm điều kiện chặn tự giao dịch: `ensure(product.seller !== user.id)`.
    - *Ưu điểm:* Tương thích 100% với DTO hiện tại của Lab và không cần thay đổi cấu trúc bảng cơ sở dữ liệu.
    - *Nhược điểm:* Kém linh hoạt nếu sau này một tài khoản bị thu hồi quyền Seller (bị phạt) nhưng vẫn muốn cho mua hàng, hoặc khi mở rộng thêm các vai trò đối tác (Shipper, Thẩm định viên bên thứ ba).
    - *Rủi ro:* Thấp trong ngắn hạn, tăng nợ kỹ thuật khi mở rộng RBAC phức tạp.
  - **Phương án 2 (Mảng vai trò đa chiều — Roles Array / Claims-based RBAC):**  
    Thay đổi trường `role: Role` thành `roles: Role[]` (hoặc bảng quan hệ `user_roles`). Khi đăng ký, tài khoản có `roles = ["BUYER"]`. Khi Staff duyệt KYC thành công, hệ thống append thêm vai trò thành `roles = ["BUYER", "SELLER"]`. Payload JWT chứa `roles: ["BUYER", "SELLER"]`.
    - *Ưu điểm:* Chuẩn kiến trúc bảo mật doanh nghiệp hiện đại, linh hoạt phân quyền mịn, dễ dàng thêm/bớt vai trò độc lập mà không ảnh hưởng vai trò khác.
    - *Nhược điểm:* Phải điều chỉnh cấu trúc bảng Database, User DTO và JWT serialization; Frontend phải cập nhật hàm kiểm tra quyền từ so sánh bằng sang `user.roles.includes(...)`.
    - *Rủi ro:* Cần thống nhất sớm trước khi chốt hợp đồng API.
- **Khuyến nghị của Agent:** Đề xuất lựa chọn **Phương án 2** cho kiến trúc đích Production (bảng `user_roles`, JWT `roles: string[]`). Trong giai đoạn chuyển tiếp MVP, Backend có thể trả về đồng thời cả `role: "SELLER"` (primary role) và `roles: ["BUYER", "SELLER"]` để đảm bảo tương thích ngược hoàn hảo.
- **Trạng thái quyết định:** `Pending PO Approval` (Mức độ ưu tiên: **P0**).

---

### QUYẾT ĐỊNH OD-02: Chính sách Công Bố Công Khai Giá Sàn (Reserve Price Visibility)

- **Mã định danh:** `OD-02` (Tương ứng `P1-05` trong Business Gap Report).
- **Trích dẫn Business Rule:** [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) Phần A Mục 5.2, Mục 10; [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) Dòng 13.
- **Điểm thiếu hụt / Mâu thuẫn nghiệp vụ:**
  Tài liệu SRS cũ từng mô tả hiển thị giá sàn cho người mua. Tuy nhiên, trong đấu giá chuyên nghiệp (đặc biệt là đồ cổ, tác phẩm nghệ thuật và hàng sưu tầm cao cấp), việc công khai chính xác con số Reserve Price sẽ triệt tiêu tâm lý cạnh tranh trả giá và biến phiên đấu giá thành giao dịch bán trực tiếp với giá tối thiểu. Spec v0.4 khẳng định cần bảo vệ mức giá sàn nhưng chưa chốt: Đối với Buyer và Khách vãng lai, hệ thống nên hiển thị nhãn trạng thái **"Đã đạt giá sàn / Chưa đạt giá sàn" (Reserve Met / Reserve Not Met)** hay **ẩn hoàn toàn 100% không để lại bất kỳ dấu vết nào**?
- **Đánh giá tác động 4 Actor:**
  - **Buyer / Guest:** Nếu biết con số cụ thể, chỉ canh me đặt đúng con số đó. Nếu thấy nhãn "Chưa đạt giá sàn", bidder có động lực nâng giá tiếp để đạt điều kiện thắng Lot. Nếu giấu hoàn toàn, bidder có thể hụt hẫng khi kết thúc phiên bị báo UNSOLD dù là người trả cao nhất.
  - **Seller:** Bảo toàn mức kỳ vọng doanh thu tối thiểu, không bị lộ "giá đáy" với cộng đồng người mua.
  - **Staff / Admin:** Bắt buộc phải nhìn thấy con số cụ thể kèm biên bản thẩm định để duyệt lên sàn và đối soát.
- **Ảnh hưởng kỹ thuật:**
  - **Frontend:** Component `AuctionDetail`, `BidHistory`, danh sách sản phẩm đấu giá.
  - **Backend:** Cơ chế phân tách DTO (DTO Projection): Public Auction DTO tuyệt đối không được chứa thuộc tính `reserve: number`.
  - **Database & DTO:** Bảng `auctions.reserve_price` (DECIMAL, bắt buộc).
- **Các phương án khả thi:**
  - **Phương án 1 (Chỉ báo trạng thái nhị phân — Reserve Met Indicator, Ẩn số tiền):**  
    Backend không bao giờ trả về số tiền `reserve` trong Public API của Buyer/Guest. Thay vào đó, API chỉ trả về cờ boolean: `reserveMet: boolean` (tính toán realtime trên server: `currentHighestBid >= reserve`). Giao diện hiển thị huy hiệu:  
    - Nếu chưa đạt: `<Badge variant="warning">Chưa đạt giá sàn</Badge>` (kèm tooltip: *"Chưa đủ điều kiện chốt bán"*).  
    - Nếu đã đạt: `<Badge variant="success">Đã đạt giá sàn</Badge>` (kèm tooltip: *"Vật phẩm chắc chắn sẽ được bán cho người trả giá cao nhất"*).  
    Chỉ có Seller sở hữu Lot và Staff/Admin mới xem được con số cụ thể.
    - *Ưu điểm:* Kích thích tâm lý đấu giá quyết liệt, minh bạch về khả năng chốt bán của Lot, đúng chuẩn của các sàn đấu giá quốc tế lớn (eBay, Sotheby's, Yahoo Auctions).
    - *Nhược điểm:* Bidder vẫn biết được thời điểm vừa vượt qua giá sàn.
    - *Rủi ro:* Cực kỳ thấp, an toàn về mặt trải nghiệm người dùng.
  - **Phương án 2 (Bí mật tuyệt đối — Zero Knowledge):**  
    Buyer và Guest hoàn toàn không có bất kỳ thông tin nào về việc Lot có giá sàn hay không, và giá sàn đã đạt hay chưa. Chỉ khi phiên đấu giá kết thúc: nếu giá cao nhất $<$ Reserve thì thông báo trạng thái `UNSOLD`.
    - *Ưu điểm:* Bảo mật 100% chiến lược giá của người bán.
    - *Nhược điểm:* Trải nghiệm khách hàng rất tiêu cực. Người mua tham gia trả giá nhiều ngày, hào hứng vì dẫn đầu, nhưng khi hết giờ lại nhận kết quả không mua được hàng mà không hiểu lý do.
    - *Rủi ro:* Giảm sút số lượng người tham gia đấu giá trên nền tảng.
- **Khuyến nghị của Agent:** Đề xuất lựa chọn **Phương án 1** (Ẩn số tiền cụ thể trong Public DTO, chỉ công bố chỉ báo `reserveMet: boolean`).
- **Trạng thái quyết định:** `Pending PO Approval` (Mức độ ưu tiên: **P1**).

---

### QUYẾT ĐỊNH OD-03: Xử lý Tài Chính, Phí Vận Chuyển Chiều Về & Chế Tài khi Giao Hàng Thất Bại / Khách Từ Chối Nhận COD

- **Mã định danh:** `OD-03` (Tương ứng `P1-03` trong Business Gap Report).
- **Trích dẫn Business Rule:** [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) Phần A Mục 4.6, 6.2 & Mục 10; [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) Dòng 14.
- **Điểm thiếu hụt / Mâu thuẫn nghiệp vụ:**
  Khi đơn hàng đã bàn giao cho Giao Hàng Nhanh (`HANDED_OVER`), GHN đi phát hàng nhưng phát sinh sự cố: Khách từ chối nhận (`BUYER_REFUSED`), hàng hoàn về người gửi (`RETURNED_TO_SENDER`), hàng thất lạc hư hỏng (`LOST_IN_TRANSIT`), hoặc lỗi vận hành nhà vận chuyển (`CARRIER_FAILED`). Spec v0.4 chưa chốt:
  1. Ai sẽ chịu chi phí vận chuyển 2 chiều của GHN khi khách bùng đơn COD?
  2. Có tự động trừ điểm uy tín của Buyer khi bị báo `BUYER_REFUSED` hay không? (Nguy cơ shipper bấm gian lận).
  3. Quy trình bồi thường thiệt hại cho Seller khi hàng giá trị cao bị mất hoặc vỡ nát trong quá trình vận chuyển.
- **Đánh giá tác động 4 Actor:**
  - **Buyer:** Nếu bị trừ điểm tự động khi shipper chưa hề liên hệ giao hàng, Buyer sẽ bức xúc và rời bỏ sàn. Ngược lại, nếu không có chế tài, Buyer sẽ đặt COD vô tội vạ rồi từ chối nhận hàng.
  - **Seller:** Mất công đóng gói, hàng bị giam giữ lưu kho trên đường đi, có nguy cơ phải tự móc tiền túi trả cước chiều về cho bưu cục GHN.
  - **Staff:** Đóng vai trò trọng tài đối soát bằng chứng cuộc gọi của shipper và phản ánh của Buyer trước khi xử phạt.
  - **Admin:** Cần ngân sách rủi ro logistics để trợ giá hoặc chính sách bảo hiểm hàng hóa.
- **Ảnh hưởng kỹ thuật:**
  - **Frontend:** Màn hình đơn hàng của Seller và Staff cần hiển thị thông tin sự cố `deliveryIssue`, biên bản GHN và trạng thái giải ngân bị khóa (`settlement = "BLOCKED"`).
  - **Backend:** Bảng `delivery_issues` và webhook tiếp nhận sự kiện từ GHN (`/api/v1/logistics/ghn/webhook`).
  - **Database & DTO:** Bổ sung trường `delivery_issue_reason`, `carrier_fault_evidence`, `shipping_fee_borne_by: "BUYER" | "SELLER" | "PLATFORM" | "CARRIER"`.
- **Các phương án khả thi:**
  - **Phương án 1 (Sàn Bảo Lãnh Phí Vận Chuyển Giai Đoạn MVP + Hậu Kiểm Trừ Điểm):**  
    - Về tài chính: Sàn Nexus ký hợp đồng trực tiếp với GHN và đứng ra thanh toán toàn bộ cước phí vận chuyển hai chiều trong giai đoạn thử nghiệm MVP để bảo vệ Seller. Tiền hàng đơn COD giữ nguyên `payment = "UNPAID"`, giải ngân chuyển `settlement = "VOID"`. Hàng hoàn về kho Seller/Nexus.  
    - Về chế tài: Khi GHN báo `BUYER_REFUSED`, hệ thống tạo một `reputationCase` cảnh báo nhưng **chưa trừ điểm ngay**. Đội ngũ Staff Support có 48h để liên hệ xác minh với Buyer. Nếu xác nhận Buyer cố tình bùng hàng: Trừ 20 điểm uy tín Buyer (`BUYER_FAULT`), đồng thời tước quyền mua hàng COD của tài khoản này (chuyển sang chỉ được mua qua VNPAY trả trước). Nếu do lỗi shipper: Ghi nhận `CARRIER_FAILED` và khiếu nại bưu cục GHN.
    - *Ưu điểm:* Tránh tối đa việc trừ điểm oan cho khách hàng chân chính; bảo vệ uy tín nền tảng và quyền lợi người bán hàng độc bản.
    - *Nhược điểm:* Sàn phải trích ngân sách chi trả cước vận chuyển chiều về (ước tính 30.000đ – 50.000đ/đơn bùng).
    - *Rủi ro:* Cần nhân sự Staff đối soát xác minh.
  - **Phương án 2 (Seller Tự Chịu Phí Vận Chuyển Chiều Về như Sàn Truyền Thống):**  
    Seller tự chịu tiền cước phát sinh khi giao hàng thất bại. Buyer bị hệ thống tự động trừ ngay 20 điểm uy tín khi bưu tá quét mã `BUYER_REFUSED`.
    - *Ưu điểm:* Sàn không tốn ngân sách hỗ trợ vận chuyển.
    - *Nhược điểm:* Tỷ lệ khiếu nại sai lệch điểm uy tín tăng vọt; Seller e ngại không dám kích hoạt hình thức COD cho các sản phẩm có giá trị cao.
    - *Rủi ro:* Cao về mặt trải nghiệm và tranh chấp người dùng.
- **Khuyến nghị của Agent:** Đề xuất lựa chọn **Phương án 1** (Sàn bảo lãnh phí vận chuyển giai đoạn đầu, Staff xác minh trước khi trừ điểm và khóa COD).
- **Trạng thái quyết định:** `Pending PO Approval` (Mức độ ưu tiên: **P0**).

---

### QUYẾT ĐỊNH OD-04: Hướng Xử Lý Khi Winner Quá Hạn 24h nhưng Lỗi Thuộc Về Cổng Thanh Toán / Hệ Thống (Provider / System / Unresolved)

- **Mã định danh:** `OD-04` (Tương ứng `P1-06` trong Business Gap Report).
- **Trích dẫn Business Rule:** [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) Phần A Mục 5.3, Mục 10; [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) Dòng 15.
- **Điểm thiếu hụt / Mâu thuẫn nghiệp vụ:**
  Spec v0.4 quy định Winner có thời hạn 24 giờ kể từ khi phiên kết thúc để thanh toán đơn hàng đấu giá. Hết 24h, Staff thực hiện lệnh `defaultReview`. Spec quy định rõ:
  - Nếu lỗi do `BUYER`: Tịch thu 100% cọc (chia 70% cho Seller, 30% cho sàn), trừ 20 điểm uy tín, phiên chuyển `DEFAULTED`.
  - Nếu lỗi do `PROVIDER` (cổng VNPay lỗi, bảo trì) hoặc `SYSTEM` (hệ thống gián đoạn) hoặc `UNRESOLVED` (đang chờ tra soát ngân hàng): Không phạt cọc, không trừ điểm uy tín.  
  Tuy nhiên, spec **hoàn toàn chưa quy định bước tiếp theo sau đó là gì**: Gia hạn thêm bao nhiêu giờ? Có mở lại nút thanh toán cho Winner không? Hay phải hủy phiên đấu giá lập tức?
- **Đánh giá tác động 4 Actor:**
  - **Winner (Buyer):** Rất muốn mua vật phẩm và đã cọc tiền nhưng gặp sự cố kỹ thuật phía ngân hàng; cần có cơ hội hoàn tất thanh toán mà không bị tước quyền thắng.
  - **Seller:** Cần sự minh bạch về thời gian chờ đợi; không muốn phiên đấu giá thành công bị hủy bỏ vô cớ.
  - **Staff:** Cần một công cụ tác nghiệp rõ ràng để cấp quyền gia hạn (Grace Period) hoặc đóng phiên có biên bản giải trình.
- **Ảnh hưởng kỹ thuật:**
  - **Frontend:** Countdown thanh toán của Winner cần hiển thị mốc thời gian gia hạn mới; nút thanh toán `Thanh toán ngay` phải được kích hoạt lại.
  - **Backend:** Cập nhật trường `auction.payBy` và phát sự kiện `AUCTION_PAYMENT_EXTENDED`.
  - **Database & DTO:** Lưu vết `default_cause`, `grace_period_hours`, `reopened_at`.
- **Các phương án khả thi:**
  - **Phương án 1 (Gia Hạn 24 Giờ Ân Hạn — 24-Hour Grace Period từ khi Xử lý xong Sự cố):**  
    Khi Staff xác định nguyên nhân là `PROVIDER`, `SYSTEM` hoặc kết quả tra soát thành công từ ngân hàng, hệ thống tự động gia hạn thêm 24 giờ:
    $$\text{auction.payBy} = \text{now} + 24 \times \text{HOUR}$$
    Hệ thống phát thông báo khẩn cấp đến Winner qua SMS/Email/App, mở lại form thanh toán. Nếu sau 24h gia hạn mới mà Winner vẫn không thanh toán (lúc này lỗi thuộc về Buyer), hệ thống sẽ tiến hành phạt cọc theo quy trình chuẩn.
    - *Ưu điểm:* Đảm bảo tính nhân văn và công bằng tối đa cho người mua gặp sự cố khách quan; bảo vệ thành quả đấu giá cho người bán.
    - *Nhược điểm:* Seller phải chờ thêm tối đa 24 giờ.
    - *Rủi ro:* Rất thấp.
  - **Phương án 2 (Hủy Phiên Đấu Giá Lập Tức, Hoàn Cọc 100%):**  
    Chuyển ngay trạng thái phiên thành `CANCELLED`, hoàn trả 100% tiền cọc cho Winner và giải phóng hàng hóa về kho Seller để lập lịch đấu giá lại từ đầu.
    - *Ưu điểm:* Xử lý nhanh, không kéo dài trạng thái chờ của đơn hàng.
    - *Nhược điểm:* Gây bức xúc cực lớn cho cả Winner (mất vật phẩm yêu thích) và Seller (mất giao dịch thành công ở mức giá tốt); sàn phải tổ chức đấu giá lại từ đầu gây lãng phí chi phí vận hành.
    - *Rủi ro:* Khiếu nại dịch vụ từ khách hàng cao cấp.
- **Khuyến nghị của Agent:** Đề xuất lựa chọn **Phương án 1** (Cấp Grace Period 24 giờ có kiểm soát của Staff).
- **Trạng thái quyết định:** `Pending PO Approval` (Mức độ ưu tiên: **P1**).

---

### QUYẾT ĐỊNH OD-05: Checkout Giỏ Hàng Chứa Sản Phẩm của Nhiều Seller Cùng Lúc (Multi-seller Checkout)

- **Mã định danh:** `OD-05`.
- **Trích dẫn Business Rule:** [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) Phần A Mục 4.2 & Mục 7.4; [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) Dòng 16.
- **Điểm thiếu hụt / Mâu thuẫn nghiệp vụ:**
  Một người mua thêm 3 sản phẩm vào giỏ hàng: 2 sản phẩm từ Seller A và 1 sản phẩm từ Seller B. Khi bấm "Thanh toán", tài liệu v0.4 Mục 7.4 ghi nhận: *"Chưa chốt quy tắc đa Seller trong cùng giỏ hàng/checkout; UI chặn checkout đa Seller"*. Nếu cho phép thanh toán gộp, hệ thống phải giải quyết:
  1. Mỗi Seller ở một tỉnh/thành phố khác nhau, đơn vị vận chuyển GHN phải tạo bao nhiêu vận đơn lấy hàng?
  2. Cách phân bổ phí vận chuyển và mã giảm giá toàn sàn (nếu có)?
  3. Khi thanh toán VNPAY thất bại hoặc khách yêu cầu hủy 1 món hàng của Seller A thì đơn hàng của Seller B xử lý ra sao?
- **Đánh giá tác động 4 Actor:**
  - **Buyer:** Trải nghiệm mua sắm có thể bị gián đoạn nếu giỏ hàng buộc phải thanh toán lắt nhắt từng món.
  - **Seller:** Mỗi Seller nhận một đơn hàng độc lập, có mã đơn riêng để in phiếu gửi hàng và bàn giao cho bưu tá GHN tại kho của mình.
  - **Staff / Kế toán:** Đối soát doanh thu và giải ngân độc lập theo từng đơn hàng của từng Seller.
- **Ảnh hưởng kỹ thuật:**
  - **Frontend:** Trang Cart cần nhóm sản phẩm theo từng gian hàng (Group by Seller); có checkbox chọn từng gian hàng để checkout riêng biệt.
  - **Backend:** Bảng `orders` hiện tại chỉ hỗ trợ trường `seller: string` đơn lẻ (1 đơn = 1 Seller duy nhất). Nếu hỗ trợ multi-seller gộp, cần tạo kiến trúc Đơn hàng cha (`OrderGroup` / `ParentOrder`) chứa nhiều Đơn hàng con (`SubOrder`).
- **Các phương án khả thi:**
  - **Phương án 1 (Giữ Chuẩn MVP v0.4: Nhóm theo Seller, Checkout từng Gian Hàng Độc Lập):**  
    Trên giao diện giỏ hàng, hệ thống tự động phân nhóm sản phẩm theo từng Seller. Người mua tick chọn gian hàng muốn mua và bấm nút *"Thanh toán cho người bán này"*. Mỗi lần checkout chỉ tạo 1 đơn hàng duy nhất cho 1 Seller duy nhất. Nếu giỏ hàng có nhiều Seller, giao diện hiển thị thông báo hướng dẫn: *"Vui lòng thanh toán riêng từng người bán để đảm bảo tính chính xác về vận chuyển và bảo hiểm hàng hóa"*.
    - *Ưu điểm:* Cực kỳ an toàn, cấu trúc dữ liệu đơn giản, không phát sinh lỗi phân tán giao dịch hoặc sự cố tính cước GHN đa điểm lấy hàng. Hoàn toàn phù hợp quy mô MVP.
    - *Nhược điểm:* Buyer phải thực hiện thao tác checkout nhiều lần nếu mua đồ ở nhiều shop khác nhau.
    - *Rủi ro:* Bằng không (Zero technical risk).
  - **Phương án 2 (Đơn hàng Cha - Con: Multi-order Split Transaction):**  
    Cho phép bấm 1 nút thanh toán duy nhất cho toàn bộ giỏ hàng. Backend tự động bóc tách thành N đơn hàng con. Nếu chọn VNPAY, gửi 1 yêu cầu thanh toán tổng sang VNPay; khi IPN báo thành công, kích hoạt đồng loạt N đơn con.
    - *Ưu điểm:* Trải nghiệm mua sắm mượt mà giống các sàn TMĐT khổng lồ (Shopee, Lazada).
    - *Nhược điểm:* Độ phức tạp kiến trúc tăng gấp 3 lần; rủi ro lỗi thanh toán một phần (Partial Payment Failure) cực kỳ khó xử lý trong MVP.
    - *Rủi ro:* Rất cao, dễ gây trễ tiến độ tích hợp Backend.
- **Khuyến nghị của Agent:** Đề xuất lựa chọn **Phương án 1** cho phạm vi MVP v0.4. Đưa Phương án 2 vào lộ trình nghiên cứu của phiên bản v0.6.
- **Trạng thái quyết định:** `Pending PO Approval` (Mức độ ưu tiên: **P1**).

---

### QUYẾT ĐỊNH OD-06: Chỉnh Sửa Thông Tin Sản Phẩm Đang Mở Bán Công Khai (Product Modification & Re-moderation)

- **Mã định danh:** `OD-06`.
- **Trích dẫn Business Rule:** [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) Phần A Mục 3.3 & Mục 10; [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) Dòng 17.
- **Điểm thiếu hụt / Mâu thuẫn nghiệp vụ:**
  Sản phẩm bán trực tiếp (`FIXED`) đã được Staff phê duyệt (`moderation = "APPROVED"`) và đang mở bán trên sàn. Người bán có nhu cầu chỉnh sửa thông tin (tiêu đề, giá bán, tồn kho, ảnh mô tả). Nếu cho phép Seller tự do sửa: Nguy cơ Seller tráo đổi ruột sản phẩm từ hàng xịn sang hàng nhái sau khi đã được duyệt. Ngược lại, nếu mỗi lần sửa dù chỉ 1 lỗi chính tả mà sản phẩm bị giật về `moderation = "PENDING"` và biến mất khỏi sàn thì Seller sẽ bị gián đoạn kinh doanh nghiêm trọng.
- **Đánh giá tác động 4 Actor:**
  - **Buyer:** Được bảo vệ tuyệt đối không bị mua nhầm sản phẩm đã bị tráo đổi nội dung sau thẩm định.
  - **Seller:** Cần sự linh hoạt khi cập nhật số lượng tồn kho hoặc chỉnh sửa mô tả chi tiết mà không bị mất doanh số.
  - **Staff:** Bị quá tải nếu hệ thống đẩy toàn bộ các lượt sửa đổi nhỏ vào hàng đợi duyệt duyệt lại.
- **Ảnh hưởng kỹ thuật:**
  - **Frontend:** Form chỉnh sửa sản phẩm hiển thị nhãn cảnh báo rõ ràng đối với các trường nhạy cảm.
  - **Backend:** Phân luồng validation: trường nào được cập nhật ngay, trường nào phải chuyển trạng thái.
  - **Database & DTO:** Bảng `products` (hoặc bảng phụ `product_drafts` cho v0.6).
- **Các phương án khả thi:**
  - **Phương án 1 (Phân loại Thuộc tính — Quick Edit vs Re-moderation Trigger):**  
    Chia thuộc tính sản phẩm làm 2 nhóm rõ rệt:  
    - *Nhóm 1 (Cho phép sửa ngay không cần duyệt lại):* Số lượng tồn kho khả dụng (`stock`), trạng thái tạm ngưng bán (`paused: true/false`). Cập nhật có ghi Audit Log.  
    - *Nhóm 2 (Bắt buộc duyệt lại):* Tiêu đề, danh mục, hình ảnh, tình trạng hàng, giá bán, số serial. Khi Seller sửa bất kỳ trường nào trong Nhóm 2, sản phẩm tự động chuyển về `moderation = "PENDING"`, tạm ẩn khỏi danh mục tìm kiếm công khai cho đến khi Staff xem xét duyệt lại.
    - *Ưu điểm:* Đơn giản, an toàn tuyệt đối, triệt tiêu nguy cơ tráo hàng, không cần thay đổi kiến trúc cơ sở dữ liệu hiện tại.
    - *Nhược điểm:* Sản phẩm bị tạm dừng bán trong thời gian chờ duyệt lại nếu Seller sửa giá hoặc ảnh.
    - *Rủi ro:* Thấp.
  - **Phương án 2 (Đa Phiên Bản Song Song — Dual Versioning / Shadow Draft, Chuẩn v0.6):**  
    Bản gốc đang mở bán (`active_version`) vẫn tiếp tục hoạt động bình thường trên sàn. Nội dung chỉnh sửa của Seller được lưu vào bản dự thảo (`draft_version`). Staff duyệt bản dự thảo xong thì hệ thống mới ghi đè vào bản chính.
    - *Ưu điểm:* Không làm gián đoạn việc bán hàng của Seller.
    - *Nhược điểm:* Phức tạp về mặt kỹ thuật (phải quản lý 2 bản ghi song song, đồng bộ tồn kho giữa 2 phiên bản). Thuộc phạm vi mở rộng v0.6 (`BR-MOD-02` / `TODO-05`).
    - *Rủi ro:* Tăng thời gian phát triển trong giai đoạn MVP.
- **Khuyến nghị của Agent:** Đề xuất áp dụng **Phương án 1** cho phạm vi MVP v0.4 (Tách nhóm trường sửa nhanh và trường duyệt lại). Chuyển Phương án 2 sang backlog nâng cấp v0.6.
- **Trạng thái quyết định:** `Pending PO Approval` (Mức độ ưu tiên: **P1**).

---

### QUYẾT ĐỊNH OD-07: Ngưỡng Điểm Uy Tín Tự Động Khóa Tài Khoản hoặc Hạn Chế Quyền (Reputation Thresholds)

- **Mã định danh:** `OD-07`.
- **Trích dẫn Business Rule:** [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) Phần A Mục 8.3 & Mục 10; [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) Dòng 18.
- **Điểm thiếu hụt / Mâu thuẫn nghiệp vụ:**
  Quy tắc tính điểm đã được chốt công thức: Điểm khởi tạo = 100; hoàn tất giao dịch hợp lệ = `+2`; bàn giao GHN trễ quá 72h do lỗi Seller = `-20`; vi phạm không thanh toán thắng đấu giá do lỗi Buyer = `-20`; vi phạm nghiêm trọng = `-30`. Tuy nhiên, mốc điểm cụ thể để **tự động khóa tài khoản** hoặc **tự động tước một số quyền năng** (như cấm đấu giá, cấm mua COD) thì spec ghi nhận là `[CHƯA CHỐT]`. Nếu để bot tự động khóa tài khoản mà không có quy trình khiếu nại (Appeal), người dùng có thể bị khóa oan vì các lỗi khách quan.
- **Đánh giá tác động 4 Actor:**
  - **Buyer / Seller:** Được cảnh báo minh bạch về tình trạng tài khoản; biết rõ hành vi nào sẽ dẫn đến mất quyền mua/bán.
  - **Staff:** Có căn cứ để đề xuất hồ sơ xử lý vi phạm uy tín (`reputationCase`).
  - **Admin:** Giữ quyền tối cao trong việc ban hành quyết định khóa tài khoản vĩnh viễn (`userActive = false`).
- **Ảnh hưởng kỹ thuật:**
  - **Frontend:** Đồng hồ hiển thị điểm uy tín (Reputation Meter) kèm màu cảnh báo trực quan: Xanh lá ($\ge 80$), Vàng ($50 - 79$), Đỏ ($< 50$).
  - **Backend:** Middleware xác thực quyền thực thi các hành vi nhạy cảm (`deposit`, `checkout COD`, `product create`).
- **Các phương án khả thi:**
  - **Phương án 1 (Hạn chế Quyền theo Bậc Điểm Động + Khóa Vĩnh Viễn do Admin Duyệt):**  
    Thiết lập 3 ngưỡng chế tài bậc thang tự động:  
    1. *Mức Bình thường (Điểm $\ge 80$):* Toàn quyền sử dụng mọi tính năng.  
    2. *Mức Cảnh báo (Điểm từ $50$ đến $79$):* Tự động khóa phương thức thanh toán COD (bắt buộc thanh toán trả trước qua VNPAY); giới hạn số lượng tham gia tối đa 2 phiên đấu giá cùng lúc.  
    3. *Mức Nguy hiểm (Điểm $< 50$):* Tự động tước quyền đặt cọc đấu giá (`deposit`), tước quyền đăng bán sản phẩm mới (`product`). Hệ thống tự động tạo cảnh báo khẩn cấp gửi Admin để xem xét khóa toàn diện tài khoản (`active = false`).
    - *Ưu điểm:* Tính răn đe cực cao, bảo vệ sàn khỏi rủi ro bùng hàng và phá giá đấu giá mà không cần khóa vĩnh viễn tài khoản một cách đột ngột.
    - *Nhược điểm:* Cần cài đặt thêm các bộ lọc kiểm tra điểm trong Middleware backend.
    - *Rủi ro:* Rất thấp, đảm bảo tính công bằng.
  - **Phương án 2 (Không Hạn Chế Tự Động, Phụ Thuộc 100% vào Admin Thao Tác Thủ Công):**  
    Hệ thống chỉ cộng/trừ điểm và lưu log. Mọi việc khóa tài khoản hay hạn chế quyền đều do Admin vào bảng quản trị bấm thủ công từng trường hợp.
    - *Ưu điểm:* Không sợ bot khóa nhầm.
    - *Nhược điểm:* Quá tải nhân sự vận hành; phản ứng chậm với các tài khoản cố tình phá hoại sàn trong đêm hoặc cuối tuần.
    - *Rủi ro:* Cao về mặt an ninh giao dịch.
- **Khuyến nghị của Agent:** Đề xuất lựa chọn **Phương án 1** (Hạn chế quyền năng theo bậc thang điểm uy tín).
- **Trạng thái quyết định:** `Pending PO Approval` (Mức độ ưu tiên: **P2**).

---

### QUYẾT ĐỊNH OD-08: Cơ Chế Hoàn Tiền Thật Qua Cổng Thanh Toán & Rút Tiền Từ Ví Về Ngân Hàng (Real Refund & Bank Withdrawal)

- **Mã định danh:** `OD-08`.
- **Trích dẫn Business Rule:** [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) Phần A Mục 6.1, 6.4 & Mục 10; [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) Dòng 19.
- **Điểm thiếu hụt / Mâu thuẫn nghiệp vụ:**
  Trong môi trường Personal Lab, các giao dịch hoàn tiền đang được mô phỏng an toàn qua `Refund Record` (`REFUNDED_SIMULATED`), và số dư ví `Available Balance` chỉ dùng cho nạp tiền ảo và đặt cọc đấu giá. Khi bước vào Production tích hợp thật:
  1. Khi một đơn hàng VNPAY bị hủy hoặc trả hàng thành công, tiền sẽ hoàn về tài khoản VNPAY của khách thông qua API Refund tự động hay chuyển khoản thủ công?
  2. Người dùng có số dư trong ví sàn (tiền cọc đấu giá được giải phóng, tiền bồi thường 70% từ Winner bùng kèo) muốn rút về tài khoản ngân hàng thực tế thì quy trình phê duyệt và hạn mức tối thiểu ra sao?
- **Đánh giá tác động 4 Actor:**
  - **Buyer / Seller:** Cần nhận lại tiền thật vào tài khoản ngân hàng cá nhân một cách nhanh chóng và tin cậy.
  - **Staff Kế toán (Finance):** Chịu trách nhiệm pháp lý đối soát dòng tiền, xuất hóa đơn chứng từ và bảo đảm phòng chống rửa tiền (AML).
  - **Admin:** Giám sát hạn mức rút tiền tối đa trong ngày của toàn hệ thống.
- **Ảnh hưởng kỹ thuật:**
  - **Frontend:** Màn hình Quản lý Ví cần bổ sung tính năng *"Yêu cầu rút tiền"* (nhập Tên ngân hàng, Số tài khoản, Tên chủ tài khoản thụ hưởng, Số tiền cần rút).
  - **Backend:** Tích hợp API Refund của VNPay (`vnp_Command = refund`) và Module quản lý Lệnh rút tiền (`payout_requests`).
  - **Database & DTO:** Bảng `payout_requests` (id, user_id, amount, bank_code, account_no, account_name, status, approved_by, transaction_ref, created_at, completed_at).
- **Các phương án khả thi:**
  - **Phương án 1 (Tách Biệt Hoàn Đơn Hàng Tự Động & Rút Tiền Ví Qua Đối Soát Kế Toán Thủ Công):**  
    - *Hoàn tiền đơn hàng:* Đối với đơn trả trước qua VNPAY, hệ thống gọi API Hoàn tiền chính thức của VNPay (`Refund API`) để hoàn tiền trực tiếp về thẻ/ngân hàng gốc mà khách đã dùng để thanh toán.  
    - *Rút tiền từ ví nội bộ:* Người dùng tạo lệnh Yêu cầu rút tiền (`POST /api/v1/wallet/payout-requests`). Nhân viên Kế toán (Finance Staff) đối soát danh tính KYC và chuyển khoản thật định kỳ (qua Internet Banking doanh nghiệp hoặc cổng VietQR Payout 24/7) 1 lần mỗi ngày làm việc. Hạn mức rút tối thiểu: 100.000 VNĐ.
    - *Ưu điểm:* Đảm bảo kiểm soát dòng tiền tuyệt đối, tuân thủ nghiêm ngặt quy định tài chính ngân hàng, triệt tiêu nguy cơ bị hacker khai thác lỗ hổng rút tiền tự động.
    - *Nhược điểm:* Khách hàng rút tiền từ ví phải chờ đợi kế toán đối soát trong ngày làm việc (SLA từ 2h đến 24h).
    - *Rủi ro:* Rất thấp về mặt an toàn tài chính.
  - **Phương án 2 (Tự Động Hóa 100% Qua API Payout Chi Hộ):**  
    Tích hợp cổng chi hộ tự động (Napas 247 API). Người dùng bấm rút tiền là hệ thống tự động bắn tiền ngay lập tức trong 30 giây.
    - *Ưu điểm:* Trải nghiệm người dùng tuyệt hảo, tức thì.
    - *Nhược điểm:* Rủi ro an ninh mạng và gian lận ví cực kỳ lớn; đòi hỏi sàn phải ký quỹ hàng trăm triệu đồng tại ngân hàng; khó thu hồi tiền nếu có tranh chấp hoặc lỗi hệ thống.
    - *Rủi ro:* Cực kỳ cao trong giai đoạn mới ra mắt MVP.
- **Khuyến nghị của Agent:** Đề xuất lựa chọn **Phương án 1** (Hoàn tiền đơn hàng về nguồn thanh toán ban đầu; rút tiền ví qua quy trình duyệt kế toán có kiểm soát).
- **Trạng thái quyết định:** `Pending PO Approval` (Mức độ ưu tiên: **P0**).

---

### QUYẾT ĐỊNH OD-09: Tỷ Lệ Phí Hoa Hồng Sàn (Platform Commission Fee) khi Giải Ngân Cho Seller

- **Mã định danh:** `OD-09`.
- **Trích dẫn Business Rule:** [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md) Phần A Mục 6.2 & Mục 10; [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) Dòng 20.
- **Điểm thiếu hụt / Mâu thuẫn nghiệp vụ:**
  Sau khi đơn hàng giao thành công (`DELIVERED`) và hết thời hạn 7 ngày bảo vệ quyền trả hàng, hệ thống thực hiện giải ngân tiền bán hàng cho Seller. Trong Personal Lab hiện tại, giải ngân đang là 100% giá trị đơn hàng (`o.total`) vì chưa có thông số phí. Riêng tiền cọc phạt Winner bùng kèo thì đã chốt tỷ lệ 70% Seller / 30% Nexus. Câu hỏi: Sàn Nexus sẽ thu phí hoa hồng bao nhiêu % trên mỗi giao dịch bán trực tiếp và mỗi phiên đấu giá thành công? Phí này được cấu hình tĩnh hay động theo danh mục?
- **Đánh giá tác động 4 Actor:**
  - **Seller:** Định giá sản phẩm dựa trên chi phí hoa hồng sàn; cần biết chính xác số tiền thực nhận (Net Settlement) trước khi quyết định bán.
  - **Sàn Nexus:** Nguồn doanh thu kinh doanh cốt lõi để duy trì hạ tầng kỹ thuật và đội ngũ thẩm định.
  - **Frontend:** Màn hình Kênh Người Bán và báo cáo doanh thu phải tách bạch rõ: Tổng doanh số, Phí dịch vụ sàn, và Thực nhận về ví.
  - **Backend:** Công thức tính toán khi chuyển trạng thái giải ngân từ `HELD` sang `SETTLED`.
- **Ảnh hưởng kỹ thuật:**
  - **Database & DTO:** Trường `commission_rate`, `commission_amount`, `net_amount` trên bảng `settlements` và `orders`.
- **Các phương án khả thi:**
  - **Phương án 1 (Chính Sách Phí Cố Định Tiêu Chuẩn Ngành Đồ Sưu Tầm):**  
    Áp dụng mức phí minh bạch cố định cho toàn sàn trong giai đoạn MVP:  
    - Đơn hàng bán trực tiếp (`FIXED`): **5%** trên tổng giá trị hàng (`o.total`).  
    - Phiên đấu giá thành công (`AUCTION`): **8%** trên giá trúng đấu giá cuối cùng (`auction.finalPrice`).  
    - Công thức giải ngân tự động:
      $$\text{net\_amount} = \text{total} \times (1 - \text{commission\_rate})$$
      $$\text{platform\_fee} = \text{total} \times \text{commission\_rate}$$
    Hệ thống ghi nhận 2 dòng Ledger: Một dòng chuyển `net_amount` cho Seller và một dòng ghi nhận `platform_fee` vào tài khoản doanh thu sàn.
    - *Ưu điểm:* Đơn giản, minh bạch, dễ hiểu cho người bán, dễ lập trình và kiểm thử tự động.
    - *Nhược điểm:* Chưa linh hoạt điều chỉnh theo từng ngành hàng đặc thù.
    - *Rủi ro:* Thấp.
  - **Phương án 2 (Chương Trình Ưu Đãi Ra Mắt — 0% Phí Trong 3 Tháng Đầu):**  
    Miễn phí 100% phí hoa hồng sàn trong giai đoạn khai trương (0%), sau đó tăng dần lên 5%.
    - *Ưu điểm:* Thu hút cực mạnh số lượng lớn người bán và đồ sưu tầm quý hiếm tham gia mở gian hàng trên sàn.
    - *Nhược điểm:* Sàn không có nguồn thu trong giai đoạn đầu.
    - *Rủi ro:* Cần sự chấp thuận của Ban Giám đốc về chiến lược Marketing.
- **Khuyến nghị của Agent:** Đề xuất lựa chọn **Phương án 1** (Cố định 5% cho hàng Fixed và 8% cho Auction) làm logic chuẩn của Backend, kèm theo một cờ cấu hình `is_promo_zero_fee: boolean` để PO có thể linh hoạt bật khuyến mãi 0% khi ra mắt.
- **Trạng thái quyết định:** `Pending PO Approval` (Mức độ ưu tiên: **P1**).

---

## PHẦN 2: PHÂN BIỆT RANH GIỚI NGHIỆP VỤ MVP v0.4 VÀ YÊU CẦU MỞ RỘNG v0.6

Để bảo toàn tính nhất quán tuyệt đối cho dự án và ngăn ngừa hiện tượng phình to phạm vi (Scope Creep), bảng dưới đây phân loại chi tiết ranh giới giữa hai phiên bản:

### Bảng Đối Chiếu Ranh Giới Nghiệp Vụ

| Nhóm Nghiệp Vụ | Đặc Tả MVP v0.4 (ĐÃ PHÊ DUYỆT & BẮT BUỘC) | Đặc Tả Mở Rộng v0.6 (DEFERRED / CHƯA ĐƯỢC PHÊ DUYỆT) | Trạng Thái Kỹ Thuật Hiện Tại |
| :--- | :--- | :--- | :---: |
| **Đấu Giá Tự Động (Auto Bid)** | **TUYỆT ĐỐI KHÔNG CÓ.** Chỉ hỗ trợ Manual Bid (đặt giá thủ công). | **NGOÀI PHẠM VI.** Không được tự ý đưa vào hệ thống khi chưa có quyết định thay đổi spec chính thức. | **LOẠI BỎ TRIỆT ĐỂ** (Engine từ chối lệnh `autoBid`). |
| **Quy Mô Lot Đấu Giá** | **1 Event = 1 Lot duy nhất.** Mỗi phiên đấu giá chỉ gắn với đúng 1 sản phẩm ký gửi. | Đấu giá đa Lot (Multi-Lot Event, phiên gồm nhiều món đồ đấu giá nối tiếp nhau). | Tuân thủ 100% MVP v0.4. |
| **Cơ Chế Phân Vai Staff** | **1 vai trò `STAFF` duy nhất.** Đảm nhiệm toàn bộ các tác vụ: duyệt KYC, duyệt sản phẩm, vận hành đấu giá, duyệt trả hàng, đối soát. | **5 nhóm Staff chuyên môn hóa độc lập:** Support, Review, Auction, Operations, Finance với ma trận quyền 3 lớp (`BR-STA-02/03`). | MVP v0.4; ghi nhận khoảng trống sang v0.6 trong `TODO-01`. |
| **Quản Lý Hàng Đợi Tác Vụ** | Danh sách tác vụ hiển thị tập trung cho nhân viên Staff xử lý tuần tự. | **Shared Task Queue phân tán:** Cơ chế Claim 1 người xử lý, tự động nhả task (Lease 2 giờ), hàng đợi FIFO (`BR-TASK-01..05`). | MVP v0.4; ghi nhận khoảng trống sang v0.6 trong `TODO-02`. |
| **Danh Mục Ngành Hàng** | Cho phép Admin tạo danh mục linh hoạt (mặc định có 4 danh mục demo). | **Cố định đúng 15 danh mục chuẩn ngành hàng** theo cây phân cấp quốc tế (`BR-CAT-01`). | MVP v0.4; ghi nhận khoảng trống sang v0.6 trong `TODO-03`. |
| **Chỉnh Sửa Sản Phẩm Đã Duyệt** | Tách trường sửa ngay (tồn kho/pause) và trường đưa về duyệt lại (`PENDING`). | **Quản lý đa phiên bản sản phẩm:** Bản `active_version` vẫn bán, bản `draft_version` chờ duyệt (`BR-MOD-02`). | MVP v0.4; ghi nhận khoảng trống sang v0.6 trong `TODO-05`. |
| **Hồ Sơ Dịch Vụ Ký Gửi** | Đăng ký gửi hàng trực tiếp qua thuộc tính `kind = "CONSIGNMENT"` và `requestedCustody`. | Tách riêng Entity `ConsignmentRequest` với các gói dịch vụ Online / Premium (`BR-INV-06 / BR-APP-01`). | MVP v0.4; ghi nhận khoảng trống sang v0.6 trong `TODO-06`. |
| **Đấu Giá Lại Sau UNSOLD** | Phiên không đạt Reserve chuyển `UNSOLD`, hoàn cọc. Muốn bán tiếp phải lập lịch phiên mới. | **Cơ chế Relist tự động:** Giữ nguyên hồ sơ ký gửi cũ, miễn phí dịch vụ lần 2 (`BR-CON-03`). | MVP v0.4; ghi nhận khoảng trống sang v0.6 trong `TODO-11`. |
| **Định Danh Trạng Thái Kết Thúc** | Sử dụng mã enum `DEFAULTED` khi Winner quá hạn thanh toán do lỗi Buyer. | Đổi tên enum thành `TRANSACTION_NOT_COMPLETED` (`BR-AUC-04`). | Giữ `DEFAULTED` theo domain hiện hành; sẵn sàng đổi khi chốt Data Dictionary. |
| **Phân Luồng Nhận Hàng Hoàn** | Staff tiếp nhận hàng hoàn tại kho và xác nhận `returnReceived`. | Phân luồng: Hàng Direct/Online trả về địa chỉ Seller, hàng Premium trả về kho Akatsuki (`Flow 5`). | MVP v0.4; ghi nhận khoảng trống sang v0.6 trong `TODO-13`. |
| **Dịch Vụ Gửi Mã OTP** | Giả lập OTP demo (`123456`) để tester thao tác kiểm thử nhanh chóng. | Tích hợp dịch vụ SMS / Transactional Email sinh mã ngẫu nhiên bảo mật cao (`BR-AUTH-02`). | MVP v0.4; ghi nhận khoảng trống sang v0.6 trong `TODO-15`. |

---

## PHẦN 3: PHÂN TÍCH KHOẢNG TRỐNG 12 LUỒNG NGHIỆP VỤ CỐT LÕI (BUSINESS FLOW GAP ANALYSIS)

Dưới đây là kết quả rà soát chi tiết 12 luồng nghiệp vụ trên toàn bộ hệ thống nhằm phát hiện các trạng thái thiếu, chuyển trạng thái không hợp lệ, luồng cụt và các trường hợp biên chưa được định nghĩa:

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PENDING: Gửi duyệt hồ sơ
    PENDING --> APPROVED: Staff chấp thuận
    PENDING --> REJECTED: Staff từ chối (bắt buộc lý do)
    REJECTED --> DRAFT: Seller sửa lại hồ sơ
    APPROVED --> PAUSED: Seller tạm dừng bán
    PAUSED --> APPROVED: Seller mở bán lại
    APPROVED --> RESERVED: Buyer tạo đơn VNPAY (15m)
    RESERVED --> ALLOCATED: Thanh toán thành công / COD
    RESERVED --> APPROVED: Hết hạn 15m / Hủy đơn
    ALLOCATED --> SHIPPING: Seller/Staff bàn giao GHN
    SHIPPING --> DELIVERED: GHN phát hàng thành công
    SHIPPING --> DELIVERY_FAILED: Giao thất bại / Bùng COD
    DELIVERY_FAILED --> BLOCKED: Khóa giải ngân, chờ đối soát
    DELIVERED --> SETTLED: Sau 7 ngày không tranh chấp
    DELIVERED --> RETURN_PENDING: Buyer yêu cầu trả hàng
    RETURN_PENDING --> RETURN_APPROVED: Staff duyệt yêu cầu
    RETURN_PENDING --> SETTLED: Staff từ chối trả hàng
    RETURN_APPROVED --> RETURN_RECEIVED: Nhận hàng vật lý tại kho
    RETURN_RECEIVED --> REFUNDED: Tạo Refund Record, hủy giải ngân
```

### 1. Luồng Đăng ký & Xác thực (Registration & Authentication)
- **Trạng thái hiện tại:** `active: boolean`, `verified: boolean`, `otp?: string`, `otpExpires?: number`.
- **Khoảng trống phát hiện:**
  - *Thiếu cơ chế Rate-limit gửi lại OTP:* Chưa giới hạn số lần bấm `resend` trong 1 giờ, có nguy cơ bị spam API gửi mail gây tốn kém chi phí.
  - *Thiếu trạng thái khóa tạm thời (Locked Out):* Chưa có logic tự động khóa tài khoản 15 phút nếu người dùng nhập sai mật khẩu quá 5 lần liên tiếp.

### 2. Luồng Đăng Bán Sản Phẩm Trực Tiếp (Product Listing - Fixed Price)
- **Trạng thái hiện tại:** `moderation: "PENDING" | "APPROVED" | "REJECTED"`, `paused: boolean`.
- **Khoảng trống phát hiện:**
  - *Luồng sửa sản phẩm bị từ chối:* Khi sản phẩm bị `REJECTED`, Seller sửa lại thông tin và bấm lưu thì `domain.ts` chưa có lệnh `resubmit` riêng mà dùng chung lệnh `product`, cần làm rõ việc reset `note` từ chối của Staff.

### 3. Luồng Ký Gửi Đấu Giá & Xác Nhận Lưu Kho (Seller Consignment & Physical Intake)
- **Trạng thái hiện tại:** `requestedCustody: "SELLER" | "NEXUS"`, `custodyStatus: "NONE" | "REQUESTED" | "VERIFIED" | "REJECTED"`.
- **Khoảng trống phát hiện:**
  - *Luồng hàng bị từ chối nhập kho:* Khi Staff từ chối nhận hàng vật lý tại kho Akatsuki (`custodyVerify: approve = false`), hàng hóa sẽ được trả về địa chỉ Seller như thế nào? Chưa có trường lưu mã vận đơn chiều trả lại hàng từ chối nhập kho.

### 4. Luồng Đấu Giá & Đặt Giá Thủ Công (Auction & Manual Bidding)
- **Trạng thái hiện tại:** `status: "SCHEDULED" | "LIVE" | "SOLD" | "UNSOLD" | "DEFAULTED" | "CANCELLED"`.
- **Khoảng trống phát hiện:**
  - *Trường hợp không có bất kỳ ai đặt giá:* Khi phiên đấu giá kết thúc mà `bids.length === 0`, phiên tự động chuyển sang `UNSOLD`. Cần đảm bảo thông báo rõ ràng cho Seller là *"Không có lượt đặt giá"* thay vì hiển thị *"Không đạt giá sàn"*.

### 5. Luồng Đặt Cọc Đấu Giá (Deposit Management)
- **Trạng thái hiện tại:** `status: "LOCKED" | "RETURNED" | "APPLIED" | "FORFEITED"`.
- **Khoảng trống phát hiện:**
  - *Rút cọc khi đang diễn ra phiên:* Quy tắc đã chuẩn hóa: Một khi đã đặt cọc và phiên đang `LIVE`, người tham gia tuyệt đối không được rút cọc cho đến khi phiên kết thúc. Cần đảm bảo UI khóa hoàn toàn nút rút tiền của khoản cọc đang bị `LOCKED`.

### 6. Luồng Thanh Toán & Ký Quỹ (Payment & Escrow Settlement)
- **Trạng thái hiện tại:** `payment: "UNPAID" | "PENDING" | "FAILED" | "PAID"`, `settlement: "HELD" | "BLOCKED" | "SETTLED" | "VOID"`.
- **Khoảng trống phát hiện:**
  - *Thanh toán VNPAY thành công trễ (Late IPN Callback):* Đơn hàng đã hết hạn giữ hàng 15 phút và kho đã giải phóng cho người khác mua, nhưng 20 phút sau VNPay mới gửi IPN báo thanh toán thành công. Cần có quy tắc: Nếu hàng đã bị bán cho người khác, tự động tạo `Refund Record` hoàn tiền 100% cho Buyer kèm thông báo giải thích.

### 7. Luồng Giỏ Hàng & Đặt Hàng (Cart & Checkout)
- **Trạng thái hiện tại:** `carts: Record<userId, Record<productId, quantity>>`, `reservation: "ACTIVE" | "COMMITTED" | "EXPIRED"`.
- **Khoảng trống phát hiện:**
  - *Sản phẩm trong giỏ bị người khác mua mất hoặc bị Seller tạm dừng:* Khi mở giỏ hàng, nếu sản phẩm có `available === 0` hoặc `paused === true`, giao diện cần tự động vô hiệu hóa checkbox của sản phẩm đó và hiển thị thông báo rõ ràng: *"Sản phẩm hiện không khả dụng"*.

### 8. Luồng Quản Lý Vận Hành Đơn Hàng (Order State Machine)
- **Trạng thái hiện tại:** `OrderStatus` gồm 7 bước tuần tự từ `PAYMENT_PENDING` đến `COMPLETED` / `CANCELLED`.
- **Khoảng trống phát hiện:**
  - *Chuyển trạng thái khi hủy đơn:* Khi đơn hàng ở trạng thái `AWAITING_SELLER` bị hủy (do Seller từ chối hoặc Buyer yêu cầu), trạng thái đơn chuyển sang `CANCELLED`. Cần xác định rõ `settlement` phải lập tức chuyển sang `VOID` để ngăn chặn giải ngân ngầm.

### 9. Luồng Giao Hàng & Trả Hàng (Delivery, Return & Refund)
- **Trạng thái hiện tại:** `shipping: "LABEL_CREATED" | "HANDED_OVER" | "DELIVERED" | "DELIVERY_FAILED"`, `returns: "NONE" | "PENDING" | "APPROVED" | "REJECTED" | "RECEIVED"`.
- **Khoảng trống phát hiện:**
  - *Buyer không gửi trả hàng sau khi được duyệt:* Staff đã duyệt yêu cầu trả hàng (`returns = "APPROVED"`), nhưng quá 7 ngày Buyer không chịu nhập mã vận đơn gửi hàng hoàn (`returnSend`). Cần bổ sung cơ chế tự động hủy yêu cầu trả hàng quá hạn và mở khóa giải ngân cho Seller.

### 10. Luồng Xử Lý Sự Cố Giao Hàng & Bùng Hàng (Delivery Issues & SLA Breaches)
- **Trạng thái hiện tại:** `deliveryIssue: { reason, note, at }`, `slaWarnedAt`, `slaBreachedAt`.
- **Khoảng trống phát hiện:**
  - *Phân định bồi thường hàng thất lạc:* Khi GHN làm mất kiện hàng độc bản quý hiếm (`LOST_IN_TRANSIT`), cần bổ sung quy trình bồi thường theo giá trị khai giá bảo hiểm giữa GHN và sàn Nexus.

### 11. Luồng Tác Nghiệp Của Nhân Viên (Staff Operations)
- **Trạng thái hiện tại:** Các lệnh `moderate`, `identityReview`, `custodyVerify`, `returnReview`, `slaReview`, `defaultReview`.
- **Khoảng trống phát hiện:**
  - *Trách nhiệm giải trình (Audit Trail):* Mọi hành động của Staff bắt buộc phải ghi lại `staffId`, `timestamp`, `ip_address` và lý do phê duyệt/từ chối vào bảng `audit_logs` không thể tẩy xóa.

### 12. Luồng Quản Trị Hệ Thống Của Admin (Admin Operations)
- **Trạng thái hiện tại:** `userActive`, `userRole`, `category`.
- **Khoảng trống phát hiện:**
  - *Bảo vệ tài khoản Root Admin:* Cần có ràng buộc cứng: Không ai có quyền hạ role hoặc khóa tài khoản của Super Admin ban đầu để tránh trường hợp hệ thống bị khóa quyền kiểm soát hoàn toàn.

---

## PHẦN 4: MA TRẬN MỨC ĐỘ ƯU TIÊN & KẾ HOẠCH RA QUYẾT ĐỊNH (PRIORITY & DECISION MATRIX)

Bảng dưới đây tổng hợp mức độ ưu tiên của toàn bộ các vấn đề nghiệp vụ, phân định rõ ràng các hạng mục **Bắt buộc chốt trước khi Freeze API Contract MVP v0.4** và các hạng mục **Có thể trì hoãn sang v0.6**:

| Mã Vấn Đề | Tên Quyết Định Nghiệp Vụ | Mức Độ Ưu Tiên | Thuộc Phạm Vi | Tác Động Nếu Không Chốt Sớm | Trạng Thái Quyết Định |
| :---: | :--- | :---: | :---: | :--- | :---: |
| **OD-01** | Multi-role RBAC (Buyer & Seller) | **P0** | **MVP v0.4** | Sai lệch cấu trúc JWT Token, sai cấu trúc DTO User và vỡ Middleware phân quyền Backend. | `Pending PO Approval` |
| **OD-03** | Xử lý Giao hàng thất bại & Bùng đơn COD | **P0** | **MVP v0.4** | Bế tắc luồng tài chính logistics; tranh chấp phí hoàn hàng giữa sàn và người bán. | `Pending PO Approval` |
| **OD-08** | Cơ chế Hoàn tiền thật & Rút tiền Ví sàn | **P0** | **MVP v0.4** | Không thể kết nối cổng VNPay Sandbox và không thể giải phóng tiền cọc thật cho khách. | `Pending PO Approval` |
| **OD-02** | Công bố công khai mức giá sàn (Reserve) | **P1** | **MVP v0.4** | Sai lệch DTO Public Auction; ảnh hưởng trực tiếp đến động lực đấu giá của người mua. | `Pending PO Approval` |
| **OD-04** | Gia hạn ân hạn khi Winner gặp lỗi kỹ thuật | **P1** | **MVP v0.4** | Winner bị phạt oan tiền cọc hoặc phiên đấu giá thành công bị hủy bỏ vô lý. | `Pending PO Approval` |
| **OD-05** | Checkout giỏ hàng đa Seller | **P1** | **MVP v0.4** | Quyết định cấu trúc bảng `Order` (Đơn đơn lẻ hay Đơn cha - con). | `Pending PO Approval` |
| **OD-06** | Quy tắc sửa sản phẩm đang mở bán | **P1** | **MVP v0.4** | Nguy cơ tráo hàng sau kiểm duyệt hoặc gián đoạn hiển thị hàng hóa trên sàn. | `Pending PO Approval` |
| **OD-09** | Tỷ lệ phí hoa hồng sàn khi giải ngân | **P1** | **MVP v0.4** | Sai lệch công thức giải ngân tự động và bảng cân đối kế toán doanh thu sàn. | `Pending PO Approval` |
| **OD-07** | Ngưỡng điểm uy tín hạn chế quyền | **P2** | **MVP v0.4** | Chưa tự động hóa được việc chặn khách bùng hàng COD; cần Staff can thiệp thủ công. | `Pending PO Approval` |
| **TODO-01** | Phân chia 5 nhóm chuyên môn Staff | **P2** | **v0.6** | Không ảnh hưởng MVP v0.4 (MVP dùng 1 role `STAFF` duy nhất). | `Deferred to v0.6` |
| **TODO-02** | Shared Task Queue Lease 2 giờ | **P1** | **v0.6** | Cần cụm Redis/BullMQ phân tán; không chặn luồng giao diện cơ bản của Lab. | `Deferred to v0.6` |
| **TODO-03** | Cố định đúng 15 danh mục chuẩn | **P3** | **v0.6** | Admin có thể chủ động tạo đúng 15 danh mục trong Database Seed của Backend. | `Deferred to v0.6` |
| **TODO-04** | Upload 3–10 ảnh kèm giới hạn ký tự | **P2** | **v0.6** | Cần kết nối dịch vụ lưu trữ AWS S3 / MinIO Object Storage. | `Deferred to v0.6` |
| **TODO-05** | Đa phiên bản sản phẩm (Draft Version) | **P2** | **v0.6** | Triển khai sau khi đã vận hành ổn định luồng bán hàng đơn phiên bản. | `Deferred to v0.6` |
| **TODO-11** | Tự động Relist phiên UNSOLD miễn phí | **P2** | **v0.6** | Chưa có tính năng Relist; Seller có thể tạo lại Lot mới trong MVP. | `Deferred to v0.6` |
| **SCOPE-01**| Đấu giá tự động (Auto Bid / Proxy Bid) | **CẤM** | **Ngoài phạm vi** | Vi phạm nghiêm trọng phạm vi MVP v0.4; tuyệt đối không triển khai. | **REJECTED** |

---

## PHẦN 5: BẢNG KÝ DUYỆT CỦA PRODUCT OWNER (PO SIGN-OFF CHECKLIST)

Để tiến hành đóng băng hợp đồng API (API Contract Freeze) và tạo file đặc tả `openapi.yaml`, Product Owner vui lòng tick chọn và ký duyệt các nội dung sau:

- [ ] **Xác nhận Quyết định OD-01 (Multi-role RBAC):** Đồng ý áp dụng Phương án 2 (Bảng `user_roles`, JWT chứa `roles: Role[]`, Seller tự động có quyền Buyer trên sản phẩm của người khác, chặn tự mua hàng mình).
- [ ] **Xác nhận Quyết định OD-02 (Reserve Price):** Đồng ý áp dụng Phương án 1 (Ẩn số tiền cụ thể trong Public DTO, chỉ công bố chỉ báo boolean `reserveMet: boolean`).
- [ ] **Xác nhận Quyết định OD-03 (Phí Hoàn COD & Điểm):** Đồng ý áp dụng Phương án 1 (Sàn bảo lãnh phí hoàn trong giai đoạn MVP; Staff xác minh biên bản đối soát trước khi trừ điểm Buyer).
- [ ] **Xác nhận Quyết định OD-04 (Winner Grace Period):** Đồng ý áp dụng Phương án 1 (Cấp thêm 24 giờ ân hạn cho Winner khi nguyên nhân quá hạn do sự cố cổng thanh toán hoặc hệ thống).
- [ ] **Xác nhận Quyết định OD-05 (Multi-seller Cart):** Đồng ý áp dụng Phương án 1 (Giữ chuẩn MVP v0.4: Nhóm theo Seller trên giỏ hàng, checkout từng Seller độc lập).
- [ ] **Xác nhận Quyết định OD-06 (Sửa Sản Phẩm Đã Duyệt):** Đồng ý áp dụng Phương án 1 (Sửa tồn kho/tạm dừng cập nhật ngay; sửa tiêu đề/giá/ảnh đưa về `PENDING` duyệt lại).
- [ ] **Xác nhận Quyết định OD-07 (Ngưỡng Điểm Uy Tín):** Đồng ý áp dụng Phương án 1 (Hạn chế quyền theo bậc: $< 80$ cấm COD, $< 50$ cấm cọc đấu giá và đăng bài mới).
- [ ] **Xác nhận Quyết định OD-08 (Hoàn Tiền & Rút Ví):** Đồng ý áp dụng Phương án 1 (Hoàn tiền đơn hàng về tài khoản gốc qua VNPay Refund API; rút tiền ví qua quy trình duyệt kế toán định kỳ).
- [ ] **Xác nhận Quyết định OD-09 (Phí Sàn Giải Ngân):** Đồng ý áp dụng Phương án 1 (Khấu trừ cố định 5% cho đơn Fixed và 8% cho đơn Auction khi giải ngân).
- [ ] **Xác nhận Ranh giới v0.4:** Xác nhận Auto Bid và Proxy Bid là ngoài phạm vi dự án; hoãn 15 tính năng nâng cấp sang phiên bản v0.6.

> **Đại diện Product Owner:** ............................................................  
> **Ngày ký duyệt:** ...... / ...... / 2026
