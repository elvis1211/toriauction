# NEXUS — MASTER BUSINESS SPECIFICATION

> **Phiên bản:** 0.4 · **Ngày cập nhật:** 2026-11-03  
> **Phạm vi:** Marketplace Việt Nam — bán trực tiếp (Fixed-price) và ký gửi đấu giá (Auction)  
> **Mục đích:** Nguồn yêu cầu nghiệp vụ thống nhất để BA, Dev, QA, UI/UX và AI Agent phân tích, triển khai và kiểm thử.  
> **Trạng thái:** Tài liệu thiết kế nghiệp vụ; **không xác nhận** các chức năng đã được hiện thực trong code.

## HƯỚNG DẪN SỬ DỤNG FILE CHO DỰ ÁN

1. Đọc **Phần A — Quyết định có hiệu lực** trước khi lập task hoặc viết code. Phần A có **ưu tiên cao hơn** mọi nội dung lịch sử trích từ v0.3 ở Phần B.
2. Các mục có nhãn **[CHỐT]** là yêu cầu nghiệp vụ đã thống nhất; **[ĐỀ XUẤT]** là khuyến nghị chưa được phê duyệt; **[CHƯA CHỐT]** không được tự ý áp dụng thành policy.
3. P0 = cần ưu tiên giải quyết để tránh sai trạng thái hoặc sai tiền/tồn kho; **không đồng nghĩa** mọi yêu cầu trong P0 đã được code.
4. Tên enum, API, database field, timeout kỹ thuật không được khẳng định là hiện trạng code nếu chưa kiểm tra repository.
5. Tài liệu chỉ dựa trên các cuộc thảo luận nghiệp vụ Nexus và tài liệu đặc tả v0.3; không sử dụng tài liệu dự án khác làm nguồn.

---

# PHẦN A — QUYẾT ĐỊNH NGHIỆP VỤ CÓ HIỆU LỰC (OVERRIDES)

## A1. Decision Register — P0 cập nhật 2026-11-03

| ID | Quyết định | Trạng thái | Priority | Tác động |
| --- | --- | --- | --- | --- |
| DEC-P0-01 | Seller được tự xác nhận đơn bán trực tiếp trong 30 phút; nếu chưa phản hồi, Nexus tự xác nhận sau 30 phút | **[CHỐT]** | P0 | Order state, scheduler, audit, thông báo |
| DEC-P0-02 | VNPAY Checkout giữ stock **15 phút** cho **Buyer + Order/Checkout**; retry cùng reservation, không gia hạn | **[CHỐT]** | P0 | Stock, Checkout, Payment Attempts, concurrency |
| DEC-P0-03 | Refund VNPAY sandbox được **mô phỏng bằng Refund Record**, không chuyển hoàn tiền ngân hàng thật | **[CHỐT]** | P0 | Refund state, history, audit, QA |

### A1.1 BR-ORDER-CONFIRM — Seller xác nhận và auto-confirm 30 phút [CHỐT]

- **Trigger:** Order bán trực tiếp được tạo hợp lệ; đối với VNPAY, chỉ bắt đầu xử lý đơn sau khi xác nhận thanh toán thành công; đối với COD, theo thời điểm đơn COD được chấp nhận.
- **Manual path:** Seller có thể nhấn **Xác nhận đơn** trong vòng 30 phút kể từ thời điểm đơn chuyển sang chờ Seller xác nhận.
- **Automatic path:** Nếu sau đúng 30 phút Order vẫn chờ Seller xác nhận, hệ thống tự chuyển sang `CONFIRMED`.
- **Guards:** Không auto-confirm đơn đã bị từ chối/hủy, đã được xác nhận, hoặc có yêu cầu hủy đang chờ xử lý; kiểm tra trạng thái mới nhất trong cùng transaction để tránh race.
- **Audit:** `confirmed_by=SELLER` hoặc `confirmed_by=SYSTEM`, `confirmed_at`, lịch sử trạng thái và thông báo.
- **Hậu quả:** Auto-confirm **không** có nghĩa Seller đã đóng gói hay GHN đã nhận hàng; SLA bàn giao hàng vẫn được áp dụng riêng.
- **Cần làm rõ khi code [ĐỀ XUẤT]:** Có cho Seller chủ động từ chối trong cửa sổ 30 phút không (quy trình Seller từ chối hiện có được giữ); cách tính chính xác 30 phút theo trạng thái `AWAITING_SELLER`, không tính từ lúc bắt đầu redirect VNPAY.

### A1.2 BR-RES — Reservation Stock 15 phút cho VNPAY [CHỐT]

| Rule ID | Nội dung bắt buộc |
| --- | --- |
| BR-RES-01 | Khi Buyer bắt đầu checkout thanh toán VNPAY, tạo một Stock Reservation 15 phút. |
| BR-RES-02 | Reservation gắn với `buyer_id`, `order_id`/`checkout_id`, item và quantity; không chỉ gắn với account. |
| BR-RES-03 | `available_stock` giảm trong lúc reservation `ACTIVE`; Buyer khác không được mua phần đã giữ. |
| BR-RES-04 | Buyer sở hữu Reservation hợp lệ có quyền **retry thanh toán trên cùng Order** dù `available_stock=0`. |
| BR-RES-05 | Retry tạo `PaymentAttempt` mới (hoặc equivalent) nhưng **không reset `expires_at`**. |
| BR-RES-06 | Khi payment được xác nhận thành công hợp lệ, lượng hàng giữ được chuyển sang phục vụ đơn đã thanh toán, không trả về available. |
| BR-RES-07 | Khi hết 15 phút và chưa có thanh toán thành công, kiểm tra các attempt chưa rõ kết quả trước khi giải phóng; không hoàn tiền hoặc bán vượt tồn do callback trễ. |
| BR-RES-08 | Khi reservation đã hết hạn, Buyer phải kiểm tra tồn kho và tạo reservation mới nếu còn hàng; không tự lấy lại stock của Buyer khác. |
| BR-RES-09 | Callback thanh toán, retry, release reservation và ghi nhận Order/Payment phải idempotent và nhất quán khi chạy đồng thời. |

**Minh họa stock:** `total=1, reserved=1, available=0`: Buyer A đang sở hữu reservation vẫn retry được; Buyer B không thể mua.

**Luồng chuẩn:**

```mermaid
flowchart TD
    A[Buyer chọn thanh toán VNPAY] --> B{Stock available đủ?}
    B -- Không --> X[Thông báo hết hàng]
    B -- Có --> C[Tạo Order + Reservation 15 phút]
    C --> D[Khởi tạo Payment Attempt]
    D --> E{Kết quả VNPAY đã xác thực?}
    E -- Thành công --> F[Ghi Payment PAID và giữ hàng cho Order]
    E -- Thất bại --> G{Reservation còn hạn?}
    G -- Có --> H[Cho Retry trên cùng Order]
    H --> D
    G -- Không --> I[Kiểm tra attempt chưa rõ trạng thái]
    E -- Chưa rõ --> I
    I --> J{Có thanh toán thành công hợp lệ?}
    J -- Có --> F
    J -- Không --> K[Hết hạn và giải phóng Reservation]
    K --> L[Muốn mua lại phải kiểm tra Stock mới]
```

**Các mốc thử nghiệm:** 09:00 giữ hàng đến 09:15; 09:03 attempt lỗi; 09:05 retry trên cùng Order; 09:07 thành công => stock vẫn dành cho Order. Retry lúc 09:16 phải kiểm tra stock lại.

**Lưu ý kỹ thuật [ĐỀ XUẤT]:** Để tránh payment thành công trễ khi stock đã được bán lại, cần thiết kế trạng thái `PAYMENT_PENDING_VERIFICATION`/đối soát kết quả attempt trước khi release và quy tắc xử lý thanh toán thành công đến sau expiry. Không tự giả định VNPAY trả kết quả tức thì.

### A1.3 BR-REFUND — Refund Record mô phỏng [CHỐT]

- Áp dụng cho VNPAY **sandbox/demo**, không gọi API hoàn tiền ngân hàng thật.
- Khi một đơn prepaid bị hủy hợp lệ hoặc Return & Refund được duyệt và hoàn tất điều kiện trả hàng, tạo Refund Record gắn Order và Payment gốc.
- Record ghi tối thiểu `refund_id`, `order_id`, `payment_id`, `amount`, `reason`, `status`, `created_at`, `completed_at`, `processed_by`, `idempotency_key` (hoặc unique reference tương đương).
- Phân biệt `REFUND_PENDING` / `REFUNDED_SIMULATED` / `REFUND_FAILED` (tên enum chỉ là **[ĐỀ XUẤT]**); giao diện phải ghi rõ đây là **hoàn tiền mô phỏng** khi cần.
- Chỉ chuyển `REFUNDED_SIMULATED` khi nghiệp vụ đã đủ điều kiện; **không** tạo nhiều refund thành công cho cùng khoản tiền.
- Với COD chưa thu tiền: không phát sinh refund tiền prepaid. Với COD đã thu và được duyệt hoàn, cần record mô phỏng hoàn tiền phù hợp, **không tự nhận đã chuyển khoản thật**.
- Refund tiền mua hàng khác với **hoàn cọc đấu giá vào Available Balance**: hai cơ chế phải được phân biệt rõ trong ledger.

### A1.4 Acceptance Criteria P0 mới

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-P0-01 | Đơn chờ Seller, chưa quá 30 phút | Seller xác nhận | Order chuyển `CONFIRMED`, actor=SELLER |
| AC-P0-02 | Đơn chờ Seller đúng 30 phút, không có yêu cầu hủy | Scheduler chạy | Order `CONFIRMED`, actor=SYSTEM, chỉ một lần |
| AC-P0-03 | Đơn đã bị hủy/từ chối | Scheduler chạy trễ | Không auto-confirm |
| AC-P0-04 | Stock cuối cùng đã được Buyer A reserve | Buyer B checkout | Buyer B bị chặn do không còn available |
| AC-P0-05 | Buyer A có reservation active, available=0 | VNPAY attempt đầu thất bại, Buyer A retry | Cho retry cùng Order/Reservation |
| AC-P0-06 | Reservation của Buyer A còn 3 phút | Buyer A retry | Expiry không thay đổi |
| AC-P0-07 | Reservation hết 15 phút, không payment thành công | Job expire chạy | Giải phóng hàng đúng một lần |
| AC-P0-08 | Callback VNPAY thành công đến trùng | Backend xử lý nhiều lần | Payment/Order chỉ được ghi thành công một lần |
| AC-P0-09 | Payment attempt đang chưa rõ kết quả | Đến thời điểm expiry | Không release mù quáng gây overselling |
| AC-P0-10 | Đơn prepaid được duyệt hủy | Hệ thống xử lý refund | Có Refund Record mô phỏng, không gọi hoàn tiền thật |
| AC-P0-11 | Cùng một refund request được xử lý lại | Retry / event trùng | Không tạo refund thành công trùng |
| AC-P0-12 | COD chưa thu tiền bị hủy | Hệ thống xử lý | Không ghi nhận refund tiền đã thu |

## A2. Các chính sách đã chốt khác — tóm tắt chuẩn

| Domain | Business policy [CHỐT] |
| --- | --- |
| Account | Đăng ký cần email OTP xác minh trước kích hoạt/đăng nhập. |
| Seller | Phải đủ điều kiện xác minh danh tính trước khi được bán; eKYC là phương án đề xuất, chưa khẳng định tích hợp. |
| Inventory | Hai luồng hàng bán trực tiếp và hàng ký gửi đấu giá tách biệt; mọi sản phẩm cần moderation. |
| Fixed-price Item | Bắt buộc ảnh, tên, danh mục, quantity, mô tả; brand tùy chọn; condition tùy trường hợp. Mức ký tự min/max chưa chốt. |
| Auction Consignment Item | Bắt buộc ảnh, mô tả và tình trạng; Staff thẩm định. |
| Stock | Seller có quyền pause bán khi hàng thực tế không còn, kể cả đã bán ở nền tảng khác; không hủy các đơn đã giữ hợp lệ. |
| Fixed-price payment | VNPAY sandbox/demo hoặc COD qua GHN. |
| Shipping | Seller bàn giao hàng cho GHN: cảnh báo ở 48 giờ, tối đa 72 giờ; tạo mã vận đơn không được coi là GHN đã nhận. |
| Buyer cancellation | Buyer có thể yêu cầu hủy trước khi GHN nhận; Seller duyệt/từ chối; duyệt thì hoàn đủ prepaid, không phạt uy tín hai bên. |
| Return & Refund | Trong 7 ngày sau GHN giao thành công, chỉ vì sai hàng, sai mô tả/tình trạng đáng kể, hư hỏng, thiếu hàng/phụ kiện đã cam kết; cần lý do và ảnh; Staff duyệt thủ công. |
| Settlement | Giữ tiền 7 ngày sau GHN giao thành công; tranh chấp đang xử lý chặn giải ngân. |
| Auction | MVP một Event = một Lot; Manual Bid; Reserve Price bắt buộc; Buy Now tùy chọn và phải xác nhận riêng. |
| Deposit | 10% Starting Price/Lot, cả bid và Buy Now; thua được hoàn về Available Balance, chống hoàn trùng. |
| Bid increment | Bước tối thiểu 5% Starting Price; làm tròn theo mệnh giá 1.000/10.000 VND như đặc tả chi tiết. |
| Anti-sniping | Bid hợp lệ trong 10 phút cuối kéo dài 3 phút; lặp lại theo các bid hợp lệ. |
| Auction close | Dưới Reserve => UNSOLD, hoàn tất cả cọc; Buy Now hợp lệ => đóng ngay tại giá Buy Now. |
| Winner payment | Winner có 24 giờ thanh toán phần còn lại, cọc được khấu trừ. |
| Winner default | Nếu do lỗi Buyer: mất cọc, -20 uy tín; 70% cọc cho Seller, 30% Nexus; không áp dụng phạt do lỗi hệ thống/nhà cung cấp. |
| Reputation | Buyer/Seller có điểm riêng bắt đầu 100; giao dịch thành công +2, hủy sai -10, vi phạm nặng -30, Seller không giao nghiêm trọng -20. |

## A3. Ranh giới nghiệp vụ và thuật ngữ bắt buộc

- **Order Status** không phải **Payment Status**; **Shipment Status** không phải **Settlement Status**; **Return Request Status** không phải **Order Status**.
- `DELIVERED` chỉ có nghĩa GHN giao thành công; `COMPLETED` chỉ khi đã đủ điều kiện hậu mãi; `SETTLED` là trạng thái giải ngân.
- `available_stock=0` có thể do đang reserve, **không đồng nghĩa** hàng đã bán hết vật lý.
- `payment_attempt` là một lần thử thanh toán; một Order có thể có nhiều attempts, nhưng chỉ có một kết quả thanh toán hợp lệ được chấp nhận cho khoản phải thu.
- **Đã chốt về nghiệp vụ** không có nghĩa **đã được code**.

---

# PHẦN B — NỘI DUNG ĐẶC TẢ TỔNG THỂ TỪ V0.3 (GIỮ NGUYÊN ĐỂ TRA CỨU)

> **Cảnh báo phiên bản:** Phần B được chuyển từ tài liệu v0.3, có thể chứa những ghi chú cũ như “auto-confirm 30 phút chưa chốt”, “stock reservation chưa chốt”, hoặc “refund API chưa chốt”. **Mọi chỗ mâu thuẫn đều bị thay thế bởi Phần A.** Các số thứ tự, UC ID, bảng trạng thái trong phần B phản ánh bản gốc; khi triển khai ưu tiên BR và AC tại Phần A.

NEXUS

ĐẶC TẢ NGHIỆP VỤ TỔNG THỂ

Business Analysis Specification · Phiên bản 0.2 · 02/11/2026

Nền tảng Marketplace: Bán trực tiếp (Fixed-price) & Đấu giá (Auction)

Tài liệu độc lập được biên soạn từ các quyết định và trao đổi nghiệp vụ trực tiếp với chủ dự án; không lấy nội dung từ tài liệu dự án khác.

PHẠM VI: YÊU CẦU NGHIỆP VỤ / KHÔNG PHẢI XÁC NHẬN TÍNH NĂNG ĐÃ CODE

## Kiểm soát phiên bản

| Phiên bản | Ngày | Nội dung |
| --- | --- | --- |
| 0.2 | 02/11/2026 | Đặc tả chi tiết các nghiệp vụ đã thống nhất; phân tách quyết định và đề xuất; bổ sung Use Cases, State Transitions, Acceptance Criteria, Traceability, Open Questions. |

## Quy ước đọc

| Nhãn | Ý nghĩa |
| --- | --- |
| ĐÃ CHỐT | Quy tắc đã được người dùng lựa chọn hoặc xác nhận rõ. |
| ĐỀ XUẤT | Quy tắc hợp lý cho MVP nhưng chưa được xác nhận cuối cùng. |
| CẦN CHỐT | Có nhiều phương án hoặc điều kiện chưa được quyết định. |
| NGOÀI MVP | Chưa yêu cầu triển khai ở phạm vi hiện tại. |

Lưu ý: Các trạng thái kỹ thuật, tên bảng và cách triển khai API trong tài liệu là thiết kế tham khảo. Các nghiệp vụ đã chốt không tự động chứng minh chức năng tương ứng đã tồn tại trong mã nguồn.

## Mục lục nội dung

01. Tổng quan & phạm vi

02. Actor & phân quyền

03. Đăng ký, xác minh email và Seller onboarding

04. Danh mục, kho hàng & tạo sản phẩm

05. Kiểm duyệt & quản lý niêm yết

06. Bán trực tiếp: Listing, Checkout, Order

07. Thanh toán: VNPAY Demo, COD, Wallet

08. Giao hàng GHN & Seller fulfillment

09. Hủy đơn hàng

10. Return & Refund, 7 ngày giữ tiền

11. Đấu giá: Event, Lot, thẩm định

12. Manual Bid, Reserve, Buy Now & Anti-sniping

13. Cọc, người thắng & thanh toán đấu giá

14. Reputation & thông báo

15. State Machines & Invariants

16. Use Cases chi tiết

17. Acceptance Criteria & kiểm thử

18. Ma trận truy vết nghiệp vụ

19. Open Questions, rủi ro & ngoài phạm vi

20. Checklist bàn giao BA

## 01. Tổng quan & phạm vi

Nexus là marketplace dành cho người mua và người bán, hỗ trợ hai cơ chế giao dịch: niêm yết giá cố định (Fixed-price) và đấu giá theo thời gian (Timed Auction). Nền tảng có Staff/CSKH kiểm duyệt và xử lý tình huống nghiệp vụ. Mục tiêu là MVP sinh viên có luồng nhất quán, có thể code và kiểm thử, không mô phỏng toàn bộ vận hành thương mại thực tế.

| Phạm vi | Trong MVP | Ngoài MVP / chưa chốt |
| --- | --- | --- |
| Fixed-price | Đăng bán, checkout, COD/VNPAY demo, xác nhận đơn, GHN, hủy, đổi trả, giải ngân mô phỏng | Khuyến mại phức tạp, chia nhiều đợt thanh toán |
| Auction | Manual Bid, cọc, reserve, Buy Now, anti-sniping, kết quả thắng/thua | Auto/Proxy Bid; nhiều Lot trong một Event |
| Account | Đăng ký, OTP email, xác minh danh tính Seller theo quy trình | Kết nối eKYC thương mại đầy đủ nếu nhóm chưa tích hợp |
| Operations | Moderation, CSKH xử lý yêu cầu, lịch sử, uy tín | Đối soát ngân hàng/pháp lý/vận hành tài chính thực |

## 02. Actor & phân quyền

| Actor | Trách nhiệm / quyền chính |
| --- | --- |
| Guest | Xem thông tin công khai; đăng ký tài khoản. |
| Buyer | Đặt hàng; thanh toán VNPAY/COD; tham gia đấu giá; gửi hủy đơn, trả hàng/hoàn tiền; theo dõi lịch sử. |
| Seller | Xác minh danh tính; thêm và quản lý kho; đăng bán; gửi hàng đấu giá; xác nhận/hủy đơn; giao GHN; theo dõi thu nhập. |
| Staff / Moderator | Duyệt sản phẩm; thẩm định, thiết lập thông tin đấu giá; duyệt hoặc từ chối yêu cầu nghiệp vụ được phân quyền. |
| CSKH | Xem xét Return & Refund, tranh chấp và chứng cứ; ra quyết định thủ công trong MVP. |
| Admin | Quản lý người dùng, vai trò, cấu hình và giám sát hệ thống theo quyền được cấp. |
| Hệ thống | OTP, timer, tự động xác nhận, đóng đấu giá, giữ/hoàn cọc, cập nhật trạng thái. |
| GHN / VNPAY | Dịch vụ bên ngoài: vận chuyển và thanh toán demo. |

Ranh giới Staff/Admin/CSKH cụ thể chưa được phê duyệt đầy đủ: không mặc định tất cả Staff có thể thay đổi tiền, điểm uy tín hay kết quả đấu giá.

## 03. Đăng ký, xác minh email và Seller onboarding

### 3.1 Email OTP khi đăng ký

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| AUTH-01 | Đăng ký tài khoản yêu cầu xác minh email bằng OTP trước khi kích hoạt sử dụng chức năng chính. | Đã chốt |
| AUTH-02 | OTP chỉ được xác thực thành công một lần. | Đã chốt |
| AUTH-03 | Email đã xác minh không được đăng ký thành tài khoản thứ hai. | Đã chốt |
| AUTH-04 | OTP 6 chữ số, hiệu lực 5 phút. | ĐỀ XUẤT |
| AUTH-05 | Gửi lại OTP sau 60 giây; OTP cũ vô hiệu khi cấp mã mới. | ĐỀ XUẤT |
| AUTH-06 | Sai OTP 5 lần phải yêu cầu mã mới. | ĐỀ XUẤT |

Luồng: Guest nhập dữ liệu → hệ thống kiểm tra email trùng → tạo đăng ký chưa xác minh → gửi OTP → người dùng nhập OTP → kiểm tra hợp lệ/hết hạn → kích hoạt. Trạng thái xác minh email phải độc lập với trạng thái khóa tài khoản.

### 3.2 Seller onboarding

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| SELL-ON-01 | Người dùng chỉ được sử dụng chức năng Seller sau khi xác minh danh tính thành công. | Đã chốt |
| SELL-ON-02 | Bất kỳ người dùng đủ điều kiện xác minh danh tính đều có thể trở thành Seller; không mặc định cần duyệt thủ công từng tài khoản. | Đã chốt |
| SELL-ON-03 | Hình thức eKYC tự động, kiểm tra trùng danh tính và số lần thử lại là phương án thiết kế; mức tích hợp thực tế cần xác nhận. | CẦN CHỐT |

Luồng dự kiến: Register → Verify Email → Identity Verification → Seller Service Granted. Thất bại: thông báo và cho phép thử lại hoặc chuyển xử lý ngoại lệ theo phạm vi MVP.

## 04. Danh mục, kho hàng & tạo sản phẩm

### 4.1 Phân luồng kho

Seller có thể thêm hàng vào kho bán trực tiếp hoặc hàng ký gửi đấu giá. Hai luồng được quản lý riêng, không tự động chuyển đổi qua lại. Không được dùng cùng một đơn vị tồn kho để đồng thời thực hiện hai giao dịch.

| Thuộc tính | Kho bán trực tiếp | Hàng ký gửi đấu giá |
| --- | --- | --- |
| Hình ảnh | Bước đầu tiên: thêm ảnh sản phẩm | Bước đầu tiên: thêm ảnh sản phẩm |
| Tên | Bắt buộc | Bắt buộc |
| Danh mục | Chọn danh mục hệ thống | Chọn danh mục hệ thống |
| Brand | Không bắt buộc | Theo mẫu đăng ký |
| Số lượng | Bắt buộc | Thường 1 đối với hàng có định danh riêng |
| Mô tả | Bắt buộc; có giới hạn ký tự min/max cần chốt | Bắt buộc |
| Condition | Có thể không bắt buộc với hàng mới/đồng nhất; cần khi bán hàng cũ có tình trạng cụ thể | Bắt buộc |
| Kiểm duyệt | Bắt buộc trước khi bán | Bắt buộc trước khi lên đấu giá |

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| INV-01 | Sản phẩm mới tạo phải ở trạng thái chờ kiểm duyệt, chưa công khai giao dịch. | Đã chốt |
| INV-02 | Danh mục do hệ thống quản lý; Seller lựa chọn từ danh mục có sẵn. | Đã chốt |
| INV-03 | Brand có thể để trống đối với hàng bán trực tiếp. | Đã chốt |
| INV-04 | Không cho phép bán vượt Available Stock. | Đã chốt |
| INV-05 | Khi có đơn giữ hàng, lượng Reserved không còn là Available. | Đã chốt |
| INV-06 | Giới hạn số ký tự tối thiểu/tối đa cho mô tả bán trực tiếp cần xác định con số cụ thể. | CẦN CHỐT |
| INV-07 | Serial number tùy chọn; nếu nhập serial, quantity mặc định 1 và phải kiểm tra trường hợp trùng phù hợp. | ĐỀ XUẤT |
| INV-08 | Tăng số lượng tồn của sản phẩm đang bán: Seller được cập nhật trực tiếp hay phải duyệt lại? | CẦN CHỐT |

### 4.2 Tồn kho và điều chỉnh trạng thái

Phân biệt: Available (có thể mua), Checkout Reserved (giữ tạm khi thanh toán), Order Reserved (đã gắn đơn), Sold (đã bán). Các trạng thái Out of Stock và Paused khác nhau: Out of Stock là không còn hàng khả dụng; Paused là Seller chủ động tạm ngừng bán. Seller bán trên nhiều nền tảng nên tồn kho Nexus không mặc nhiên phản ánh toàn bộ hàng thực tế.

Nếu Seller phát hiện hết hàng ở nơi khác, phải có cách tạm dừng bán và xử lý đơn đã phát sinh; không được tự động khôi phục Available khi hàng thực tế không tồn tại.

## 05. Kiểm duyệt & quản lý niêm yết

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| MOD-01 | Tất cả sản phẩm mới phải được kiểm duyệt trước khi hiển thị chính thức cho Buyer. | Đã chốt |
| MOD-02 | Staff có thể phê duyệt, từ chối hoặc yêu cầu Seller sửa thông tin. | Đã chốt |
| MOD-03 | Sản phẩm bị từ chối/yêu cầu chỉnh sửa cần hiển thị lý do cho Seller. | Đã chốt |
| MOD-04 | Sửa thông tin trọng yếu của sản phẩm đã duyệt có bắt buộc kiểm duyệt lại hay không? | CẦN CHỐT |
| MOD-05 | Quyền xóa sản phẩm có đơn đang xử lý: chỉ nên ẩn/khóa niêm yết, không xóa lịch sử giao dịch. | ĐỀ XUẤT |

Đối với hàng đấu giá: Staff/Moderator tham gia thẩm định giá và thiết lập lịch; Seller không tự quyết định toàn bộ thông số phiên đấu giá. Phân biệt duyệt sản phẩm với duyệt lịch đấu giá.

## 06. Bán trực tiếp: Listing, Checkout, Order

### 6.1 Nguyên tắc

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| FP-01 | Nexus hỗ trợ Fixed-price song song Auction. | Đã chốt |
| FP-02 | Buyer chọn một trong hai phương thức: VNPAY demo hoặc COD. | Đã chốt |
| FP-03 | VNPAY thanh toán khi Checkout; COD thanh toán khi nhận hàng. | Đã chốt |
| FP-04 | Seller xác nhận hoặc từ chối đơn; lý do từ chối cần được lưu và thông báo. | Đã chốt |
| FP-05 | Hệ thống tự xác nhận sau 30 phút nếu Seller không phản hồi là phương án đang thảo luận, chưa chốt cuối. | CẦN CHỐT |
| FP-06 | Giữ tạm stock trước khi hoàn tất thanh toán VNPAY để tránh hai Buyer cùng mua đơn vị cuối. | ĐỀ XUẤT |

### 6.2 Tình huống vận hành

- Đơn VNPAY: chỉ chuyển sang chờ Seller xác nhận khi kết quả thanh toán đã được xác thực.

- Đơn COD: tạo đơn và giữ hàng mà chưa có tiền thanh toán; không được đánh dấu Paid tại bước đặt hàng.

- Seller từ chối do hết hàng: hủy đơn, thông báo lý do; hoàn tiền nếu đã trả trước; kiểm tra trạng thái tồn kho thực tế.

- Tự xác nhận sau 30 phút (nếu chốt): đồng hồ 48/72 giờ bàn giao tính từ thời điểm xác nhận, kể cả xác nhận tự động.

## 07. Thanh toán: VNPAY Demo, COD, Wallet

| Cơ chế | Luồng chính | Điều cần bảo đảm |
| --- | --- | --- |
| VNPAY Sandbox | Buyer chọn VNPAY → thanh toán demo → thành công/thất bại → cập nhật Payment | Không đánh dấu Paid trước khi xác thực; không tạo thanh toán trùng |
| COD qua GHN | Buyer chọn COD → Seller gửi hàng → GHN thu tiền khi giao | Chưa thu tiền thì Payment chưa Paid |
| Nexus Wallet | Số dư khả dụng, tiền cọc đấu giá, tiền hoàn cọc | Không cộng/trừ cọc hai lần; ghi nhận lịch sử |
| Refund mô phỏng | Đơn hủy/return hợp lệ → cập nhật trạng thái hoàn tiền demo | Không tuyên bố chuyển tiền ngân hàng thực tế |

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| PAY-01 | VNPAY chỉ dùng cho kiểm thử/demo; không yêu cầu đối soát ngân hàng thực tế. | Đã chốt |
| PAY-02 | COD là phương thức thanh toán của Fixed-price thông qua GHN. | Đã chốt |
| PAY-03 | Payment Status được quản lý riêng với Order Status. | Đã chốt |
| PAY-04 | Không ghi nhận giao dịch thanh toán thành công hai lần do callback trùng. | Đã chốt |
| PAY-05 | Hình thức hoàn tiền demo: cập nhật ví Nexus, trạng thái Refund, hay mô phỏng trả về nguồn thanh toán cần thống nhất cho UI và test. | CẦN CHỐT |

## 08. Giao hàng GHN & Seller fulfillment

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| SHIP-01 | Nexus tích hợp GHN API để tạo và theo dõi vận đơn. | Đã chốt |
| SHIP-02 | Seller có 48 giờ thông thường để bàn giao hàng; tối đa 72 giờ. | Đã chốt |
| SHIP-03 | Chỉ tính là đã bàn giao khi GHN thực sự xác nhận nhận hàng, không chỉ khi tạo vận đơn. | Đã chốt |
| SHIP-04 | Quá 48 giờ: cảnh báo Seller và có thể áp dụng xử lý uy tín nhẹ; quá 72 giờ không bàn giao: hủy đơn, hoàn Buyer nếu đã thanh toán, xử lý vi phạm Seller. | Đã chốt |
| SHIP-05 | Đối với hàng ký gửi trực tiếp đã ở kho Nexus, Nexus chịu trách nhiệm bàn giao thay Seller. | Đã chốt |

Điểm bắt đầu thời hạn: Fixed-price từ lúc đơn được xác nhận; Auction từ khi người thắng thanh toán thành công. Thời gian tính liên tục (72 giờ tổng cộng, không phải 48 + 72). Lỗi vận chuyển sau khi GHN đã nhận đúng hạn không tự động quy cho Seller.

## 09. Hủy đơn hàng

### 9.1 Buyer cancellation

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| CAN-01 | Buyer có thể gửi yêu cầu hủy kèm lý do trước khi GHN nhận hàng. | Đã chốt |
| CAN-02 | Seller xem xét và có quyền đồng ý hoặc từ chối theo lý do và tình trạng chuẩn bị. | Đã chốt |
| CAN-03 | Khi Seller chấp nhận yêu cầu hợp lệ, hủy đơn và không trừ điểm uy tín Buyer/Seller. | Đã chốt |
| CAN-04 | Nếu Buyer đã thanh toán Online, hoàn đủ 100% số tiền đã thanh toán; COD chưa thu không cần hoàn. | Đã chốt |
| CAN-05 | Sau khi GHN xác nhận đã nhận hàng, không cho hủy theo quy trình hủy đơn thông thường. | Đã chốt |
| CAN-06 | Trong thời gian chờ Seller quyết định hủy, tạm chặn xác nhận bàn giao hàng trên Nexus để tránh xung đột. | ĐỀ XUẤT |

### 9.2 Seller cancellation

Seller có thể chủ động đề nghị/hủy đơn trước khi GHN nhận hàng trong giai đoạn chuẩn bị; phải có lý do và thông báo Buyer. Nếu lỗi Seller (hết hàng do quản lý sai, không thể giao) có thể áp dụng trừ điểm uy tín theo chính sách. Không phạt khi lỗi hệ thống hoặc bất khả kháng đã xác minh.

Mức -10 cho Seller hủy không chính đáng đã được thảo luận trong khung Reputation, nhưng điều kiện áp dụng chính xác cho từng lý do vẫn cần chuẩn hóa.

## 10. Return & Refund, 7 ngày giữ tiền

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| RET-01 | Buyer có 7 ngày kể từ lúc GHN xác nhận giao thành công để gửi Return & Refund Request. | Đã chốt |
| RET-02 | Chỉ tiếp nhận các lý do hợp lệ: sai hàng, sai mô tả/tình trạng, hư hỏng/lỗi khi nhận, thiếu sản phẩm hoặc phụ kiện đã cam kết. | Đã chốt |
| RET-03 | Không chấp nhận trả hàng chỉ vì Buyer đổi ý, đặt nhầm hoặc không còn thích sản phẩm. | Đã chốt |
| RET-04 | Lỗi đã mô tả rõ trước khi mua không mặc nhiên được coi là sai mô tả. | Đã chốt |
| RET-05 | Buyer cung cấp lý do, mô tả và bằng chứng. | Đã chốt |
| RET-06 | Staff/CSKH xem xét thủ công và chấp nhận hoặc từ chối kèm lý do. | Đã chốt |
| RET-07 | Yêu cầu hợp lệ đang xử lý làm tạm dừng giải ngân Seller, kể cả khi đã qua ngày thứ 7. | Đã chốt |
| RET-08 | Yêu cầu được chấp nhận: Buyer gửi trả hàng, xác nhận hàng trả về, sau đó hoàn tiền. | Đã chốt |
| RET-09 | Hết 7 ngày không có yêu cầu đang xử lý: đơn đủ điều kiện hoàn tất và giải ngân Seller. | Đã chốt |
| RET-10 | Chính sách áp dụng cho cả VNPAY và COD. | Đã chốt |
| RET-11 | Ai chịu phí vận chuyển trả hàng và thời hạn Buyer phải gửi trả sau khi duyệt: Staff xử lý thủ công hoặc cần chốt một quy tắc đơn giản. | CẦN CHỐT |

Ví dụ: GHN giao ngày 01/11 10:00 → thời hạn 7 ngày kết thúc 08/11 10:00. Buyer mở yêu cầu ngày 07/11; Staff xử lý ngày 10/11: tiền vẫn bị giữ vì yêu cầu được gửi đúng hạn.

## 11. Đấu giá: Event, Lot, thẩm định

MVP: 01 Auction Event = 01 Auction Lot. Cấu trúc dữ liệu có thể giữ khả năng mở rộng nhiều Lot sau này nhưng không bắt buộc giao diện/luồng multi-Lot hiện tại.

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| AUC-01 | Nexus chỉ hỗ trợ đấu giá theo thời gian với Manual Bid; không có Auto/Proxy Bid. | Đã chốt |
| AUC-02 | Reserve Price là bắt buộc. | Đã chốt |
| AUC-03 | Buy Now Price là tùy chọn. | Đã chốt |
| AUC-04 | Staff/Moderator thẩm định và thiết lập giá khởi điểm, bước giá, lịch bắt đầu/kết thúc; Seller đề xuất giá mong muốn. | Đã chốt |
| AUC-05 | Seller cần xác nhận lại mức giá cuối do Staff thiết lập trước khi công khai phiên là phương án đã bàn, cần chốt mức bắt buộc. | CẦN CHỐT |
| AUC-06 | Có hai hình thức: thẩm định online (Seller giữ hàng) và ký gửi trực tiếp (Nexus nhận hàng, có thể gắn nhãn xác minh). | ĐÃ CHỐT |
| AUC-07 | Phí ký gửi trực tiếp và cách thu chưa được thống nhất. | CẦN CHỐT |

Phiên không đạt Reserve Price khi đóng: kết quả Unsold (không phải Cancelled); hoàn cọc tất cả người tham gia. Auction bị hủy vì lý do khác phải phân biệt với Unsold.

## 12. Manual Bid, Reserve, Buy Now & Anti-sniping

### 12.1 Quy tắc đặt giá

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| BID-01 | Buyer phải có tiền cọc tham gia Lot trước khi đặt Manual Bid hoặc Buy Now. | Đã chốt |
| BID-02 | Bước tăng giá tối thiểu = 5% Starting Price. | Đã chốt |
| BID-03 | UI hỗ trợ lựa chọn tăng 5%, 10%, 15% và nhập số tiền tùy chỉnh; số tiền cuối phải đáp ứng Minimum Valid Bid. | Đã chốt |
| BID-04 | Nếu bước tăng 5% nhỏ hơn 10.000đ: dùng đơn vị làm tròn 1.000đ; nếu từ 10.000đ trở lên: dùng đơn vị 10.000đ. | Đã chốt |
| BID-05 | Minimum Valid Bid phải làm tròn lên; số tiền Buyer nhập được làm tròn xuống theo đơn vị tương ứng. | Đã chốt |
| BID-06 | Chỉ Bid hợp lệ trong khoảng thời gian Lot đang Live mới được ghi nhận. | Đã chốt |
| BID-07 | Trong 10 phút cuối, mỗi Bid hợp lệ cộng thêm 3 phút vào thời điểm kết thúc hiện tại (anti-sniping). | Đã chốt |
| BID-08 | Buy Now được chấp nhận sẽ đóng Lot ngay; giá mua chính xác bằng Buy Now Price. | Đã chốt |
| BID-09 | Bid nhập đạt/vượt Buy Now Price phải hiển thị xác nhận Buy Now thay vì ghi nhận Bid vượt ngưỡng. | Đã chốt |
| BID-10 | Nếu nhiều Buyer Buy Now đồng thời, chỉ giao dịch được hệ thống chấp nhận đầu tiên thành công; mở hộp xác nhận không giữ quyền mua. | Đã chốt |

Ví dụ bước giá: Starting Price 150.000đ → 5% = 7.500đ → Minimum Increment 8.000đ. Starting Price 350.000đ → 5% = 17.500đ → Minimum Increment 20.000đ.

### 12.2 Quy tắc đóng Lot

- Kết thúc thời gian và Highest Valid Bid ≥ Reserve Price: xác định Winner.

- Kết thúc thời gian nhưng không đạt Reserve Price: Unsold; hoàn toàn bộ cọc.

- Buy Now hợp lệ: đóng Lot tức thời, xác định Buyer mua ở đúng Buy Now Price.

- Các thao tác đặt giá và Buy Now phải được kiểm tra tại server để không tạo hai người thắng.

## 13. Cọc, người thắng & thanh toán đấu giá

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| DEP-01 | Participation Deposit = 10% Starting Price, áp dụng cho Bid và Buy Now. | Đã chốt |
| DEP-02 | Buyer thua được hoàn cọc về Available Balance trong Nexus Wallet ngay khi Lot kết thúc. | Đã chốt |
| DEP-03 | Nếu Unsold, hoàn cọc cho tất cả Buyer đã tham gia. | Đã chốt |
| DEP-04 | Tiền cọc Winner được khấu trừ vào số tiền cần thanh toán. | Đã chốt |
| DEP-05 | Winner có 24 giờ để thanh toán phần còn lại. | Đã chốt |
| DEP-06 | Nếu Winner không thanh toán do lỗi của mình: mất toàn bộ cọc, bị cảnh báo và trừ 20 Reputation Points. | Đã chốt |
| DEP-07 | Cọc bị tịch thu chia 70% bồi thường Seller và 30% cho Nexus. | Đã chốt |
| DEP-08 | Không tịch thu cọc nếu lỗi thanh toán thuộc Nexus hoặc nhà cung cấp thanh toán. | Đã chốt |
| DEP-09 | Hoàn cọc/khấu trừ/tịch thu phải chống thực hiện trùng. | Đã chốt |
| DEP-10 | Sau khi Winner không thanh toán: có mời người Bid thứ hai hay đóng Lot thất bại? | CẦN CHỐT |

Ví dụ: Starting Price 2.000.000đ → cọc 200.000đ. Winner mua giá 2.700.000đ → cần trả thêm 2.500.000đ trong 24 giờ. Nếu Winner vi phạm và mất cọc: Seller 140.000đ, Nexus 60.000đ (mô phỏng nghiệp vụ).

## 14. Reputation & thông báo

| ID | Business Rule | Phân loại |
| --- | --- | --- |
| REP-01 | Buyer và Seller có Reputation Score riêng, khởi điểm 100 điểm mỗi vai trò. | Đã chốt |
| REP-02 | Giao dịch thành công: +2 điểm theo vai trò tương ứng. | Đã chốt |
| REP-03 | Hủy giao dịch không chính đáng: -10 điểm. | Đã chốt |
| REP-04 | Winner không thanh toán đúng hạn do lỗi Buyer: -20 điểm. | Đã chốt |
| REP-05 | Vi phạm nghiêm trọng: -30 điểm. | Đã chốt |
| REP-06 | Seller không bàn giao hàng nghiêm trọng: có thể -20 điểm. | Đã chốt |
| REP-07 | Phải lưu lý do, sự kiện, thời điểm và lịch sử thay đổi điểm. | Đã chốt |
| REP-08 | Ngưỡng điểm dẫn đến cảnh báo, hạn chế Bid/đăng bán hoặc khóa tài khoản chưa chốt. | CẦN CHỐT |

Thông báo Seller: kết quả kiểm duyệt, thay đổi Bid cao nhất, Auction bắt đầu/kết thúc, đơn hàng và yêu cầu hủy, giao hàng, yêu cầu trả hàng, thay đổi điểm uy tín. Tách Notifications (cần chú ý) khỏi Activity History (nhật ký hành động). Dashboard chỉ thể hiện số liệu tổng quan, không thay thế màn hình quản lý chi tiết.

## 15. State Machines & Invariants

### 15.1 Fixed-price Order (đề xuất kỹ thuật)

| From | Event / điều kiện | To | Ghi chú |
| --- | --- | --- | --- |
| CHECKOUT | VNPAY success / COD placed | PENDING_CONFIRMATION | VNPAY fail không được vào trạng thái này |
| PENDING_CONFIRMATION | Seller confirm hoặc auto-confirm nếu chốt | PREPARING | Bắt đầu đồng hồ bàn giao |
| PENDING_CONFIRMATION | Seller reject / Buyer cancellation approved | CANCELLED | Hoàn tiền nếu prepaid |
| PREPARING | GHN carrier accepted | SHIPPING | Phải không có hủy đang được chấp nhận |
| PREPARING | Cancellation approved / timeout 72h | CANCELLED | Cập nhật Refund nếu đã thanh toán |
| SHIPPING | GHN delivered | DELIVERED | Bắt đầu 7 ngày |
| DELIVERED | 7 ngày qua, không tranh chấp mở | COMPLETED | Cho phép settlement |
| DELIVERED | Return request opened in window | DELIVERED + RETURN_PENDING | Hold payout |
| RETURN_PENDING | Staff approves + item returned | RETURNED_REFUNDED | Hoàn tiền |
| RETURN_PENDING | Staff rejects | DELIVERED / COMPLETED | Tùy thời điểm và điều kiện payout |

### 15.2 Payment / Refund (tách biệt Order)

| Nhóm | Trạng thái gợi ý | Ý nghĩa |
| --- | --- | --- |
| Payment | UNPAID / PENDING / PAID / HELD / SETTLED | COD khác VNPAY; SETTLED là tiền đã giải ngân |
| Refund | NONE / REFUND_PENDING / REFUNDED / REFUND_FAILED | CANCELLED không tự đồng nghĩa REFUNDED |
| Return Request | PENDING_REVIEW / APPROVED / REJECTED / RETURNING / RETURNED | Yêu cầu riêng với Order |
| Auction Lot | DRAFT / UPCOMING / LIVE / ENDED / UNSOLD / CANCELLED | Kết thúc có winner cần payment 24h; trạng thái cụ thể cần mapping |

### 15.3 Business invariants

- Một đơn vị hàng không được cùng lúc bán cho hai Buyer.

- Một Lot chỉ có tối đa một Winner hợp lệ tại một thời điểm.

- Một khoản cọc không thể đồng thời ở trạng thái Held và Refunded/Forfeited.

- Đơn COD không được xem là Paid chỉ vì Seller xác nhận.

- Return Request hợp lệ đang mở ngăn giải ngân.

- Không có quyền hủy đơn thông thường sau khi GHN đã xác nhận nhận hàng.

- Unsold khác Cancelled; DELIVERED khác COMPLETED; COMPLETED khác SETTLED.

## 16. Use Cases chi tiết

### UC-01 — Đăng ký và xác minh OTP

| Thuộc tính | Đặc tả |
| --- | --- |
| Actor | Guest, Email Service |
| Preconditions | Email chưa xác minh bởi tài khoản khác |
| Trigger | Guest gửi biểu mẫu đăng ký |
| Postconditions | Tài khoản có email verified; có nhật ký sự kiện. |

#### Main Flow

1. Kiểm tra dữ liệu và email trùng.

1. Tạo đăng ký chưa kích hoạt; phát OTP qua email.

1. Guest nhập OTP; hệ thống kiểm tra hiệu lực.

1. Đúng OTP: đánh dấu email đã xác minh, kích hoạt tài khoản.

#### Alternative / Exception Flow

- OTP sai/hết hạn: thông báo, không kích hoạt.

- Gửi lại OTP: vô hiệu mã cũ nếu áp dụng cấu hình đề xuất.

#### Acceptance Criteria

- Given OTP hợp lệ, When xác minh, Then tài khoản được kích hoạt.

- Given OTP hết hạn, When xác minh, Then báo lỗi và không kích hoạt.

### UC-02 — Seller thêm sản phẩm và gửi kiểm duyệt

| Thuộc tính | Đặc tả |
| --- | --- |
| Actor | Seller, Staff |
| Preconditions | Seller có quyền bán; dữ liệu hợp lệ |
| Trigger | Seller chọn thêm hàng vào kho bán hoặc hàng ký gửi |
| Postconditions | Item chỉ công khai khi duyệt thành công. |

#### Main Flow

1. Seller chọn loại kho, tải ảnh trước.

1. Nhập trường bắt buộc theo từng loại.

1. Gửi yêu cầu; item ở Pending Moderation.

1. Staff duyệt/từ chối/yêu cầu sửa, gửi thông báo.

#### Alternative / Exception Flow

- Thiếu mô tả hoặc condition bắt buộc: không gửi được.

- Item bị từ chối: Seller xem lý do và chỉnh sửa theo quyền.

#### Acceptance Criteria

- Given item pending, When Buyer tìm kiếm, Then không thể mua.

- Given staff approve, When listing hợp lệ, Then item có thể công khai.

### UC-03 — Đặt đơn Fixed-price bằng VNPAY

| Thuộc tính | Đặc tả |
| --- | --- |
| Actor | Buyer, Seller, VNPAY demo |
| Preconditions | Item được duyệt; có hàng Available |
| Trigger | Buyer chọn Checkout VNPAY |
| Postconditions | Order có Payment PAID/HELD; stock reserved. |

#### Main Flow

1. Kiểm tra tồn kho và tạo phiên checkout.

1. Giữ tạm số lượng phù hợp.

1. Buyer thanh toán VNPAY demo.

1. Backend xác thực thành công và tạo/cập nhật Order chờ Seller.

1. Seller nhận thông báo xác nhận.

#### Alternative / Exception Flow

- Thanh toán thất bại/hủy: không chuyển Paid; giải phóng stock.

- Callback trùng: không tạo đơn/thanh toán trùng.

#### Acceptance Criteria

- Given payment failed, Then Order không ở PENDING_CONFIRMATION đã thanh toán.

- Given callback duplicated, Then chỉ ghi một lần.

### UC-04 — Đặt đơn COD

| Thuộc tính | Đặc tả |
| --- | --- |
| Actor | Buyer, Seller, GHN |
| Preconditions | Item có hàng; địa chỉ nhận hợp lệ |
| Trigger | Buyer chọn COD |
| Postconditions | COD Order có trạng thái Order và Payment độc lập. |

#### Main Flow

1. Kiểm tra Available Stock.

1. Tạo Order và giữ số lượng.

1. Payment UNPAID; Seller nhận đơn.

1. Sau xác nhận, tạo vận đơn GHN; GHN thu tiền khi giao.

#### Alternative / Exception Flow

- Seller từ chối: hủy đơn, không refund vì chưa thu COD.

- Buyer không nhận hàng: cập nhật giao hàng thất bại và xử lý theo quy định.

#### Acceptance Criteria

- Given COD placed, Then Payment vẫn UNPAID.

### UC-05 — Buyer yêu cầu hủy trước khi GHN nhận hàng

| Thuộc tính | Đặc tả |
| --- | --- |
| Actor | Buyer, Seller |
| Preconditions | GHN chưa xác nhận nhận hàng |
| Trigger | Buyer nhập lý do và gửi yêu cầu |
| Postconditions | Order hủy hoặc tiếp tục hợp lệ, có lịch sử quyết định. |

#### Main Flow

1. Nexus ghi nhận yêu cầu hủy.

1. Seller xem lý do và chấp nhận/từ chối.

1. Nếu chấp nhận: hủy đơn, không trừ uy tín hai bên.

1. Nếu VNPAY prepaid: thực hiện refund demo 100%.

#### Alternative / Exception Flow

- Seller từ chối: thông báo lý do và tiếp tục đơn.

- GHN đã nhận hàng: không cho gửi yêu cầu hủy thông thường.

#### Acceptance Criteria

- Given Seller accepts, Then both reputations unchanged.

- Given GHN accepted parcel, Then cancellation request unavailable.

### UC-06 — Return & Refund trong 7 ngày

| Thuộc tính | Đặc tả |
| --- | --- |
| Actor | Buyer, CSKH, Seller |
| Preconditions | GHN delivered; chưa quá 7 ngày |
| Trigger | Buyer chọn trả hàng và hoàn tiền |
| Postconditions | Refund hoặc tiếp tục hoàn tất và payout. |

#### Main Flow

1. Buyer chọn lý do hợp lệ, cung cấp ảnh.

1. Nexus ghi nhận request và hold payout.

1. Staff/CSKH duyệt hoặc từ chối.

1. Nếu duyệt: Buyer gửi hàng trả; xác nhận hàng về; refund.

#### Alternative / Exception Flow

- Buyer đổi ý: từ chối theo chính sách.

- Hết 7 ngày: không nhận yêu cầu mới.

- Staff xử lý sau ngày thứ 7: request đúng hạn vẫn được giải quyết.

#### Acceptance Criteria

- Given request submitted day 6, Then payout remains held on day 8.

- Given change-of-mind only, Then reject.

### UC-07 — Tham gia đấu giá bằng Manual Bid

| Thuộc tính | Đặc tả |
| --- | --- |
| Actor | Buyer, Auction Service |
| Preconditions | Lot LIVE; Buyer đã nộp cọc |
| Trigger | Buyer nhập Bid |
| Postconditions | Lịch sử Bid hợp lệ và deadline nhất quán. |

#### Main Flow

1. Tính Minimum Valid Bid từ Starting Price và Highest Bid.

1. Kiểm tra số tiền và thời gian server.

1. Ghi Bid hợp lệ; cập nhật Highest Bid.

1. Nếu trong 10 phút cuối, cộng 3 phút vào deadline hiện tại.

#### Alternative / Exception Flow

- Bid không hợp lệ: từ chối, không sửa Highest Bid.

- Giá chạm Buy Now: yêu cầu xác nhận mua ngay.

#### Acceptance Criteria

- Given valid bid in last 10m, Then deadline extends 3m.

- Given bid below minimum, Then reject.

### UC-08 — Buy Now và chốt Lot

| Thuộc tính | Đặc tả |
| --- | --- |
| Actor | Buyer, Auction Service |
| Preconditions | Lot LIVE; Buy Now Price được cấu hình; Buyer đã cọc |
| Trigger | Buyer xác nhận Buy Now |
| Postconditions | Một Winner, một giá Buy Now. |

#### Main Flow

1. Kiểm tra Lot vẫn LIVE.

1. Khóa thao tác chốt Lot ở backend.

1. Chấp nhận giao dịch đầu tiên và đóng Lot.

1. Ghi Winner và giá bằng đúng Buy Now Price.

#### Alternative / Exception Flow

- Lot đã được Buyer khác mua: thông báo hết hiệu lực.

- Chưa có cọc: yêu cầu tham gia/cọc trước.

#### Acceptance Criteria

- Given two simultaneous buyers, Then exactly one succeeds.

### UC-09 — Winner thanh toán Auction

| Thuộc tính | Đặc tả |
| --- | --- |
| Actor | Winner, Wallet, Payment Demo |
| Preconditions | Lot đã có Winner, chưa quá 24h |
| Trigger | Winner thanh toán |
| Postconditions | Payment và cọc được ghi đúng một lần. |

#### Main Flow

1. Tính phải trả = Winning Price - Deposit.

1. Winner thanh toán phần còn lại.

1. Đánh dấu thanh toán thành công và kích hoạt fulfillment.

#### Alternative / Exception Flow

- Quá 24h do lỗi Winner: tịch thu cọc, -20 điểm, chia 70/30.

- Lỗi nền tảng: không phạt tự động.

#### Acceptance Criteria

- Given winner unpaid after 24h due to buyer, Then deposit forfeited once.

## 17. Acceptance Criteria & kiểm thử

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-AUTH-01 | Email chưa xác minh | Người dùng đăng nhập chức năng chính | Hệ thống yêu cầu xác minh email |
| AC-INV-01 | Available = 1 | Hai Buyer Checkout đồng thời | Tối đa một Buyer giữ thành công đơn vị hàng |
| AC-FP-01 | Buyer COD đặt hàng | Seller chưa xác nhận | Payment chưa Paid |
| AC-CAN-01 | GHN chưa nhận, Seller chấp nhận hủy | Buyer đã trả VNPAY | Order Cancelled, Refund 100% demo, không trừ uy tín |
| AC-RET-01 | Đã giao 6 ngày | Buyer gửi khiếu nại hợp lệ | Hold payout, Staff có thể xử lý sau ngày 7 |
| AC-RET-02 | Buyer chỉ đổi ý | Gửi Return Request | Từ chối theo chính sách |
| AC-AUC-01 | Lot kết thúc, không đạt Reserve | Hệ thống chốt | Unsold, hoàn cọc tất cả |
| AC-BID-01 | Bid hợp lệ còn 9 phút | Server ghi Bid | Deadline cộng 3 phút |
| AC-BUY-01 | Hai Buy Now đồng thời | Server xử lý | Chỉ một Winner |
| AC-DEP-01 | Winner không trả trong 24h do lỗi mình | Hệ thống xử lý | Forfeit 100% deposit, chia 70/30, -20 điểm |

## 18. Ma trận truy vết nghiệp vụ

| Epic / Feature | Business Rules | Use Cases | Acceptance Criteria |
| --- | --- | --- | --- |
| Registration / OTP | AUTH | UC-01 | AC-AUTH-01 |
| Seller & Inventory | SELL-ON, INV, MOD | UC-02 | AC-INV-01 |
| Fixed-price Checkout | FP, PAY | UC-03, UC-04 | AC-FP-01 |
| Cancellation | CAN | UC-05 | AC-CAN-01 |
| Return & Refund | RET | UC-06 | AC-RET-01, AC-RET-02 |
| Auction Bid / Buy Now | AUC, BID | UC-07, UC-08 | AC-AUC-01, AC-BID-01, AC-BUY-01 |
| Auction Payment / Deposit | DEP, REP | UC-09 | AC-DEP-01 |
| GHN Fulfillment | SHIP | UC-03, UC-04, UC-06 | Bổ sung test theo tracking |

## 19. Open Questions, rủi ro & ngoài phạm vi

| Mã | Câu hỏi cần chốt | Mức ưu tiên |
| --- | --- | --- |
| OQ-01 | Seller tự xác nhận hay auto-confirm sau 30 phút? | P0 |
| OQ-02 | Giữ tạm stock ở Checkout VNPAY bao lâu? | P0 |
| OQ-03 | Refund demo thể hiện qua Wallet hay Payment record? | P0 |
| OQ-04 | Seller phải xác nhận giá thẩm định đấu giá trước khi lên lịch? | P1 |
| OQ-05 | Winner không thanh toán: đóng Lot hay mời người Bid kế tiếp? | P1 |
| OQ-06 | Thời hạn gửi trả hàng sau khi Staff duyệt và phí trả hàng? | P1 |
| OQ-07 | Ngưỡng Reputation hạn chế Buyer/Seller? | P1 |
| OQ-08 | Mô tả sản phẩm bán trực tiếp giới hạn min/max bao nhiêu ký tự? | P1 |
| OQ-09 | Sửa sản phẩm đã duyệt / bổ sung tồn kho có duyệt lại? | P1 |
| OQ-10 | Mô phỏng eKYC Seller hay tích hợp dịch vụ thực? | P1 |
| OQ-11 | Phí ký gửi trực tiếp, nhãn xác minh và trách nhiệm vận chuyển chi tiết? | P2 |

### Ngoài phạm vi MVP

- Auto Bid / Proxy Bid; Auction Event chứa nhiều Lot.

- Đối soát ngân hàng VNPAY, COD thực tế và hoàn tiền ngân hàng thực.

- Tự động phân xử tranh chấp bằng thuật toán.

- Hệ thống chống gian lận nâng cao, phát hiện nhiều tài khoản theo hành vi.

- Các cơ chế phí, thuế, hợp đồng thương mại ngoài nhu cầu demo.

## 20. Checklist bàn giao BA

☐ Mọi Business Rule đã chốt có ID, mô tả rõ Actor/Trigger/Condition/Outcome.

☐ Các đề xuất chưa chốt không được viết thành hành vi bắt buộc trong User Story.

☐ Order, Payment, Shipment, Return Request, Auction Lot và Deposit có State Machine riêng.

☐ Các sự kiện GHN/VNPAY demo không gây cập nhật trạng thái trùng.

☐ Mọi quyết định của Staff/Seller liên quan hủy/duyệt có lý do và lịch sử.

☐ Use Case có Main Flow, Alternative Flow, Exception Flow và Acceptance Criteria.

☐ Developer/Tester có thể kiểm thử không cần suy đoán các điều kiện chuyển trạng thái.

☐ Tài liệu được nhóm review và phê duyệt trước khi gắn nhãn Baseline chính thức.

KẾT THÚC — Nexus Business Analysis Specification v0.2

## PHẦN MỞ RỘNG — ĐẶC TẢ NGHIỆP VỤ TỔNG THỂ CHI TIẾT

Phần này mở rộng tài liệu v0.2 thành một Business Analysis Master Specification: tích hợp BRD, Business Rules, Use Case, State Transitions, Exception Handling, Data Dictionary, Non-functional Requirements, Traceability và Decision Log. Tất cả nội dung thuộc thiết kế nghiệp vụ Nexus do chủ dự án xây dựng qua thảo luận. Các đề xuất không được xem là yêu cầu đã chốt.

## 21. Business Context & Value Chain

| Giai đoạn | Buyer | Seller | Staff/CSKH | Hệ thống |
| --- | --- | --- | --- | --- |
| Onboarding | Đăng ký, xác minh email | Xác minh điều kiện bán | Xử lý ngoại lệ nếu có | Quản lý OTP, quyền |
| Catalog | Xem sản phẩm đã duyệt | Tạo hàng theo kho | Kiểm duyệt nội dung | Lưu hồ sơ, lịch sử |
| Commerce | Checkout, thanh toán | Xác nhận, đóng gói | Hỗ trợ ngoại lệ | Giữ tồn, tạo đơn, ghi tiền |
| Auction | Cọc, bid, Buy Now | Gửi hàng/đề xuất giá | Thẩm định, lên lịch | Xác định Winner, hoàn cọc |
| Fulfillment | Theo dõi GHN | Bàn giao GHN | Hỗ trợ khiếu nại | Đồng bộ tracking |
| After-sales | Hủy, trả hàng | Phản hồi, nhận hoàn | Xét duyệt tranh chấp | Giữ tiền, hoàn/giải ngân |

## 22. Business Capabilities & Scope Boundary

| Capability | In Scope MVP | Future / Không tự suy diễn |
| --- | --- | --- |
| Account | Email OTP, quyền Buyer/Seller, trạng thái tài khoản | SSO, social login |
| Catalog | Hai luồng sản phẩm, duyệt, kho, pause | Chuyển đổi kho tự động |
| Fixed-price | Checkout COD/VNPAY demo, order, GHN | Đối soát tiền thật |
| Auction | Một Event một Lot, manual bid, reserve, buy now | Proxy bid, multi-lot |
| After-sales | Buyer cancellation, Staff return/refund, 7-day hold | Tự xử tranh chấp bằng AI |
| Finance | Ví/cọc hoàn về available, ghi nhận payment/refund demo | Hệ thống ví điện tử được cấp phép |
| Reporting | Dashboard Seller và lịch sử, thông báo | BI dự báo nâng cao |

## 23. Quy trình liên vai trò — End-to-End

### 23.1 Fixed-price — từ niêm yết đến giải ngân

Bước 01 → Seller tạo hàng trong kho bán trực tiếp; nhập ảnh, danh mục, tên, số lượng, mô tả và condition nếu cần.

Bước 02 → Staff kiểm duyệt, duyệt hoặc trả hồ sơ; Buyer chỉ đặt được sản phẩm đủ điều kiện.

Bước 03 → Buyer đặt hàng; hệ thống xác nhận còn hàng và giữ số lượng theo nguyên tắc chống overselling.

Bước 04 → Buyer chọn VNPAY sandbox (thanh toán trước) hoặc COD (trả khi nhận).

Bước 05 → Seller xác nhận đơn hoặc từ chối có lý do; nếu từ chối đơn trả trước thì xử lý hoàn tiền demo.

Bước 06 → Seller chuẩn bị hàng, tạo vận đơn và bàn giao thực tế cho GHN trong khung thời gian.

Bước 07 → GHN cập nhật tracking, giao thành công; Nexus bắt đầu 7 ngày tiếp nhận hậu mãi.

Bước 08 → Nếu không có khiếu nại đang xử lý sau 7 ngày: đơn đủ điều kiện hoàn tất và giải ngân Seller.

### 23.2 Auction — từ ký gửi đến kết thúc Lot

Bước 01 → Seller tạo hồ sơ hàng ký gửi đấu giá, bắt buộc mô tả và tình trạng.

Bước 02 → Staff duyệt, thẩm định, định giá và lên lịch; Reserve Price bắt buộc.

Bước 03 → Lot mở đấu; Buyer cọc 10% Starting Price trước khi bid hoặc Buy Now.

Bước 04 → Buyer đặt Manual Bid; backend kiểm tra minimum increment và làm tròn mệnh giá.

Bước 05 → Bid hợp lệ trong 10 phút cuối kéo dài deadline thêm 3 phút; Buy Now hợp lệ đóng Lot ngay.

Bước 06 → Khi kết thúc: nếu không đạt Reserve, Lot Unsold và hoàn toàn bộ cọc.

Bước 07 → Nếu có Winner: hoàn cọc cho Buyer thua, Winner có 24 giờ thanh toán phần còn lại.

Bước 08 → Đã thanh toán: tạo luồng fulfillment; không thanh toán do lỗi Winner: tịch thu cọc và trừ uy tín.

### 23.3 Buyer Cancellation — trước bàn giao

Bước 01 → Buyer gửi yêu cầu hủy có lý do khi GHN chưa nhận hàng.

Bước 02 → Hệ thống ghi nhận yêu cầu chờ Seller xem xét.

Bước 03 → Seller chấp thuận hoặc từ chối kèm lý do.

Bước 04 → Chấp thuận: hủy đơn, hoàn đầy đủ tiền prepaid; COD chưa thu không hoàn; không trừ uy tín hai bên.

Bước 05 → Từ chối: đơn tiếp tục xử lý; nếu GHN đã nhận thì không dùng luồng hủy thông thường.

### 23.4 Return & Refund — sau giao hàng

Bước 01 → GHN xác nhận giao thành công, bắt đầu cửa sổ 7 ngày.

Bước 02 → Buyer gửi lý do hợp lệ và bằng chứng ảnh trước hết hạn.

Bước 03 → Hệ thống ghi nhận yêu cầu và tạm dừng giải ngân.

Bước 04 → Staff đánh giá, chấp thuận hoặc từ chối có lý do.

Bước 05 → Nếu chấp thuận: Buyer trả hàng; xác nhận hàng trả về; thực hiện hoàn tiền demo.

Bước 06 → Nếu từ chối: thông báo Buyer; giải ngân tiếp tục khi đủ điều kiện.

## 24. Business Rules Master Register — chi tiết

| ID | Quy tắc | Trạng thái | Domain | Validation / Invariant | Use Case |
| --- | --- | --- | --- | --- | --- |
| AUTH-01 | Email OTP là điều kiện kích hoạt tài khoản | Đã chốt | Account | OTP xác minh thành công mới active | UC-01 |
| AUTH-02 | OTP mới làm mã cũ mất hiệu lực; dùng một lần | Đề xuất | Account | Không cho reuse | UC-01 |
| SELL-01 | Seller phải qua xác minh điều kiện bán | Đã chốt | Seller | Chưa verified không tạo listing | UC-02 |
| INV-01 | Hai kho bán trực tiếp/ký gửi đấu giá riêng | Đã chốt | Inventory | Không chuyển hàng qua lại | UC-02 |
| INV-02 | Mọi sản phẩm mới cần duyệt | Đã chốt | Moderation | Pending không cho mua/bid | UC-03 |
| INV-03 | Mô tả hàng bán trực tiếp bắt buộc | Đã chốt | Inventory | Thiếu mô tả: reject form | UC-02 |
| INV-04 | Hàng ký gửi bắt buộc mô tả và condition | Đã chốt | Inventory | Thiếu condition: reject form | UC-02 |
| INV-05 | Serial nếu có thì quantity = 1 | Đã chốt | Inventory | Không nhập quantity >1 cho một serial | UC-02 |
| INV-06 | Available Stock không được âm | Đã chốt | Inventory | Chống bán vượt tồn | UC-04 |
| INV-07 | Seller được pause bán khi hàng thực tế không còn | Đã chốt | Inventory | Buyer không checkout khi pause | UC-13 |
| MOD-01 | Staff duyệt hoặc trả hồ sơ kèm lý do | Đã chốt | Moderation | Log quyết định | UC-03 |
| FIX-01 | Bán trực tiếp hỗ trợ COD và VNPAY sandbox | Đã chốt | Checkout | Phân biệt tiền đã thu | UC-04/05 |
| FIX-02 | Seller xác nhận/từ chối đơn | Đã chốt | Order | Không chuyển giao khi từ chối | UC-04/05 |
| FIX-03 | Tự xác nhận đơn sau 30 phút | Chưa chốt | Order | Không coi là quy tắc chính thức | UC-04/05 |
| CAN-01 | Buyer yêu cầu hủy trước khi GHN nhận hàng | Đã chốt | Cancellation | Sau handoff thì reject | UC-06 |
| CAN-02 | Seller phê duyệt hủy hợp lệ: hai bên không mất điểm | Đã chốt | Cancellation | Điểm uy tín giữ nguyên | UC-06 |
| CAN-03 | Hủy prepaid hoàn đủ; COD chưa thu không hoàn | Đã chốt | Cancellation | Không hoàn trùng | UC-06 |
| SHIP-01 | Handoff chỉ tính khi GHN nhận thực tế | Đã chốt | Shipping | Waybill created != handed over | UC-11 |
| SHIP-02 | Cảnh báo 48 giờ, tối đa 72 giờ bàn giao | Đã chốt | Shipping | Quá hạn xử lý hủy/hoàn | UC-11 |
| RET-01 | Yêu cầu hậu mãi trong 7 ngày sau delivered | Đã chốt | Returns | Tính từ timestamp GHN | UC-07 |
| RET-02 | Chỉ trả vì lỗi hàng/sai mô tả/thiếu hàng | Đã chốt | Returns | Không nhận đổi ý | UC-07 |
| RET-03 | Staff duyệt thủ công; cần ảnh và lý do | Đã chốt | Returns | Lưu chứng cứ | UC-07 |
| RET-04 | Yêu cầu pending chặn settlement | Đã chốt | Returns | Không giải ngân khi dispute mở | UC-12 |
| PAY-01 | Giữ tiền 7 ngày sau delivered | Đã chốt | Settlement | Settlement theo payment status | UC-12 |
| PAY-02 | Order status khác Payment status | Đề xuất | Data | Không đánh đồng canceled/refunded | UC-12 |
| AUC-01 | Một Event một Lot trong MVP | Đã chốt | Auction | Thiết kế có thể mở rộng | UC-08 |
| AUC-02 | Chỉ Manual Bid | Đã chốt | Auction | Không tự bid | UC-09 |
| AUC-03 | Reserve bắt buộc; Buy Now tùy chọn | Đã chốt | Auction | No reserve -> không publish | UC-08 |
| AUC-04 | Cọc = 10% Starting Price | Đã chốt | Auction | Cọc trước Bid/Buy Now | UC-09 |
| AUC-05 | Minimum increment = 5% Starting Price | Đã chốt | Auction | Kiểm tra server | UC-09 |
| AUC-06 | Increment làm tròn 1.000/10.000 VND | Đã chốt | Auction | 5% <10k: 1k, ngược lại 10k | UC-09 |
| AUC-07 | Bid trong 10 phút cuối +3 phút deadline | Đã chốt | Auction | Không giới hạn số lần đã chốt | UC-09 |
| AUC-08 | Buy Now hợp lệ chốt Lot ngay | Đã chốt | Auction | Cần xác nhận explicit | UC-10 |
| AUC-09 | Không đạt reserve -> UNSOLD | Đã chốt | Auction | Hoàn cọc tất cả | UC-10 |
| AUC-10 | Winner có 24 giờ thanh toán | Đã chốt | Auction | Trừ cọc vào tổng tiền | UC-10 |
| AUC-11 | Loser hoàn cọc vào Available Balance | Đã chốt | Wallet | Refund idempotent | UC-10 |
| AUC-12 | Winner default do lỗi cá nhân mất cọc, -20 | Đã chốt | Auction | 70% Seller, 30% Nexus | UC-10 |
| REP-01 | Buyer/Seller reputation riêng khởi đầu 100 | Đã chốt | Reputation | Không dùng chung điểm | UC-12 |
| REP-02 | Thành công +2, hủy sai -10, nặng -30 | Đã chốt | Reputation | Log lý do | UC-12 |
| REP-03 | Seller không bàn giao nghiêm trọng -20 | Đã chốt | Reputation | Cần xác định lỗi | UC-11 |

## 25. Detailed Data Dictionary

| Entity | Trường nghiệp vụ tối thiểu | Ràng buộc / Ghi chú |
| --- | --- | --- |
| Account | account_id, email, email_verified, account_status | Không đồng nhất xác minh email với xác minh Seller |
| SellerVerification | seller_id, verification_status, verified_at | Trạng thái eKYC phụ thuộc giải pháp tích hợp |
| Item | item_id, seller_id, item_type, name, description, condition | item_type xác định kho cố định hoặc ký gửi |
| ItemImage | image_id, item_id, sort_order | Có ảnh đại diện và ảnh bổ sung |
| Inventory | item_id, total, available, reserved, sold | available >= 0; reserved >= 0 |
| ModerationRequest | request_id, item_id, decision, reason, reviewer_id | Không được xóa lý do trả hồ sơ |
| FixedListing | listing_id, item_id, unit_price, listing_status | Pause không đồng nghĩa stock = 0 |
| AuctionEvent | event_id, schedule, status | MVP: đúng một Lot |
| AuctionLot | lot_id, event_id, starting_price, reserve_price, buy_now_price | reserve_price bắt buộc; buy_now_price optional |
| Bid | bid_id, lot_id, bidder_id, amount, placed_at | Bất biến amount hợp lệ tại thời điểm đặt |
| AuctionDeposit | deposit_id, lot_id, buyer_id, amount, status | Cọc một Buyer một Lot, chống hoàn trùng |
| Order | order_id, buyer_id, seller_id, source_type, order_status | source_type fixed-price hoặc auction |
| OrderLine | order_line_id, order_id, item_id, qty, price | Đảm bảo số lượng không vượt stock |
| Payment | payment_id, order_id, method, amount, payment_status | COD vs VNPAY sandbox |
| WalletLedger | entry_id, buyer_id, ref_type, amount, entry_type | Bút toán bất biến, idempotency key |
| Shipment | shipment_id, order_id, ghn_code, status, handed_over_at, delivered_at | Waybill created không đồng nghĩa handed over |
| CancellationRequest | request_id, order_id, reason, status, seller_decision | Chỉ trước GHN nhận |
| ReturnRequest | request_id, order_id, reason, evidence, status | Tính cửa sổ 7 ngày từ delivered_at |
| Settlement | settlement_id, order_id, amount, settlement_status | Không settled khi return pending |
| ReputationEvent | event_id, account_id, role_type, delta, reason | Buyer/Seller score tách biệt |
| AuditLog | log_id, actor_id, entity_type, entity_id, action, created_at | Lưu ai làm gì, lúc nào |

## 26. State Transition Specifications

| Đối tượng | Từ | Đến | Trigger | Guard |
| --- | --- | --- | --- | --- |
| Product moderation | DRAFT | PENDING | Seller gửi hồ sơ | Đủ trường bắt buộc |
| Product moderation | PENDING | APPROVED | Staff duyệt | Đủ tiêu chí kiểm duyệt |
| Product moderation | PENDING | RETURNED | Staff trả hồ sơ | Có lý do |
| Fixed listing | ACTIVE | PAUSED | Seller tạm dừng | Buyer không được checkout |
| Fixed listing | PAUSED | ACTIVE | Seller mở bán | Đủ điều kiện và available >0 |
| Order | CREATED | AWAITING_SELLER | Checkout hợp lệ | Phương thức payment được xác định |
| Order | AWAITING_SELLER | PREPARING | Seller xác nhận | Không có hủy được duyệt |
| Order | PREPARING | HANDED_OVER | GHN nhận hàng | Có timestamp thực tế |
| Order | HANDED_OVER | DELIVERED | GHN xác nhận giao | Có delivered_at |
| Order | DELIVERED | COMPLETED | Hết 7 ngày | Không return pending |
| Order | AWAITING_SELLER/PREPARING | CANCELLED | Hủy được duyệt | Chưa GHN handoff |
| Return | REQUESTED | UNDER_REVIEW | Staff nhận xử lý | Trong 7 ngày, có bằng chứng |
| Return | UNDER_REVIEW | APPROVED/REJECTED | Staff quyết định | Có lý do |
| Return | APPROVED | RETURNED_REFUNDED | Đã nhận hàng trả và hoàn tiền | Không hoàn trùng |
| Auction Lot | SCHEDULED | LIVE | Đến giờ mở | Đã duyệt |
| Auction Lot | LIVE | UNSOLD | Hết giờ và dưới reserve | Hoàn toàn bộ cọc |
| Auction Lot | LIVE | AWAITING_WINNER_PAYMENT | Đạt reserve, đóng lot | Có Winner |
| Auction Lot | LIVE | CLOSED_BY_BUY_NOW | Buy Now confirmed | First successful transaction wins |
| Payment | UNPAID | PAID | VNPAY callback hợp lệ/COD thu | Không ghi nhận hai lần |
| Settlement | HELD | SETTLED | Đủ điều kiện 7 ngày | Không return pending |

Lưu ý: Tên trạng thái ở bảng là bộ từ vựng chuẩn hóa đề xuất cho BA; Developer cần đối chiếu enum thực tế trước khi code. Business invariant có hiệu lực ngay cả khi tên trạng thái trong DB khác.

## 27. Exception & Race Condition Matrix

| Mã | Tình huống | Hành vi mong đợi | Mức |
| --- | --- | --- | --- |
| EX-01 | Hai Buyer mua đơn vị hàng cuối cùng | Chỉ một giao dịch reserve thành công, giao dịch còn lại báo hết hàng | Bắt buộc |
| EX-02 | VNPAY callback/IPN đến hai lần | Payment chỉ ghi PAID một lần; không tạo order trùng | Bắt buộc |
| EX-03 | Buyer hủy đúng lúc GHN nhận hàng | Đảm bảo thứ tự sự kiện; không chấp thuận hủy sau handoff | Đề xuất khóa xử lý |
| EX-04 | Buyer gửi Return ngày 7, Staff duyệt ngày 10 | Giữ tiền đến khi case kết thúc | Bắt buộc |
| EX-05 | Hai Buyer Buy Now đồng thời | Chỉ một giao dịch thành công; loser không được tạo đơn thắng | Bắt buộc |
| EX-06 | Bid đúng sát deadline | So thời điểm backend ghi nhận, không dựa vào đồng hồ client | Đề xuất kỹ thuật |
| EX-07 | Refund được gọi lại | Không cộng Available Balance hai lần | Bắt buộc |
| EX-08 | Winner thanh toán lúc timer 24h hết | Thực hiện một quyết định trạng thái nguyên tử | Bắt buộc |
| EX-09 | GHN trả trạng thái không theo thứ tự | Không hồi quy DELIVERED về trạng thái trước | Đề xuất kỹ thuật |
| EX-10 | Seller pause hàng khi Buyer checkout | Giữ hàng đã được reserve hợp lệ; không nhận đơn mới sau pause | Đề xuất |
| EX-11 | Lỗi nhà cung cấp thanh toán | Không tự phạt Winner nếu không phải lỗi Buyer | Bắt buộc |
| EX-12 | Lot không đạt Reserve dù có bid | Unsold và hoàn cọc tất cả | Bắt buộc |

## 28. Use Case mở rộng — các luồng chưa đặc tả đầy đủ

### UC-10 — Seller tạm ngừng và mở bán trở lại

| Thuộc tính | Đặc tả |
| --- | --- |
| Primary Actor | Seller |
| Preconditions | Listing đã được duyệt; Seller sở hữu Listing |
| Postconditions | Listing không nhận đơn mới khi Paused. |

#### Main Success Scenario

1. Mở kho bán trực tiếp và chọn listing.

2. Chọn Tạm ngừng bán và ghi nhận lý do.

3. Hệ thống chuyển Listing sang Paused và chặn checkout mới.

4. Khi đủ hàng, Seller chọn Tiếp tục bán.

5. Hệ thống kiểm tra điều kiện trước khi chuyển Active.

#### Alternative & Exception Flows

- Đang có order đã reserve: không hủy đơn hiện hữu tự động.

- Stock available = 0: không cho đặt mới.

- [MỞ] Có cần duyệt lại khi cập nhật thông tin/quantity hay không.

#### Acceptance Criteria (Given–When–Then)

- Given listing paused, When Buyer checkout, Then bị chặn.

- Given listing resumed đủ điều kiện, When Buyer mở, Then có thể mua.

### UC-11 — GHN handoff và quá hạn

| Thuộc tính | Đặc tả |
| --- | --- |
| Primary Actor | Seller, Nexus, GHN |
| Preconditions | Đơn đã được Seller xác nhận |
| Postconditions | Đơn handed over hoặc hủy đúng chính sách. |

#### Main Success Scenario

1. Seller chuẩn bị và tạo vận đơn.

2. GHN xác nhận đã nhận hàng thực tế.

3. Hệ thống ghi handed_over_at.

4. GHN cập nhật trạng thái giao.

#### Alternative & Exception Flows

- Quá 48h chưa handoff: cảnh báo.

- Quá 72h: hủy/hoàn tiền và xử lý uy tín Seller.

- Hàng ký gửi vật lý tại Nexus: Nexus chịu trách nhiệm handoff.

#### Acceptance Criteria (Given–When–Then)

- Given chỉ có mã vận đơn, Then không được coi đã handoff.

- Given quá 72h không handoff do Seller, Then xử lý vi phạm.

### UC-12 — Giải ngân sau thời gian giữ tiền

| Thuộc tính | Đặc tả |
| --- | --- |
| Primary Actor | Nexus, Staff |
| Preconditions | GHN xác nhận giao thành công |
| Postconditions | Settlement đúng số tiền và đúng điều kiện. |

#### Main Success Scenario

1. Bắt đầu đếm 7 ngày.

2. Kiểm tra Return Request còn mở.

3. Nếu không có tranh chấp và hết hạn, xác nhận đơn đủ điều kiện Completed.

4. Chuyển Payment/Settlement sang trạng thái settled theo mô phỏng.

5. Cập nhật lịch sử và thông báo.

#### Alternative & Exception Flows

- Return pending: tiếp tục giữ tiền.

- Return approved: xử lý trả hàng/hoàn tiền, không settled.

- Trùng event: không giải ngân lần hai.

#### Acceptance Criteria (Given–When–Then)

- Given return pending, Then không settled.

- Given 7 ngày hết và không dispute, Then được settled.

### UC-13 — Staff thẩm định và lên lịch đấu giá

| Thuộc tính | Đặc tả |
| --- | --- |
| Primary Actor | Staff, Seller |
| Preconditions | Hồ sơ hàng ký gửi được gửi |
| Postconditions | Lot Scheduled đủ điều kiện. |

#### Main Success Scenario

1. Staff xem thông tin và tình trạng.

2. Thẩm định và đưa ra Starting Price, Reserve Price, increment, Buy Now nếu phù hợp.

3. Thiết lập lịch mở/kết thúc phù hợp thời gian kiểm duyệt.

4. Kiểm tra dữ liệu hợp lệ, công bố Lot.

#### Alternative & Exception Flows

- Không có Reserve: không công bố.

- Seller phản hồi giá đề xuất: [MỞ] cần chốt quyền xác nhận.

- Hồ sơ không đạt: trả về có lý do.

#### Acceptance Criteria (Given–When–Then)

- Given Reserve null, Then publish bị chặn.

- Given đã công bố, Then Buyer thấy thời gian mở.

### UC-14 — Buyer sử dụng Buy Now

| Thuộc tính | Đặc tả |
| --- | --- |
| Primary Actor | Buyer |
| Preconditions | Lot đang LIVE và có Buy Now |
| Postconditions | Lot đóng hợp lệ tại Buy Now Price. |

#### Main Success Scenario

1. Buyer có cọc hợp lệ cho Lot.

2. Chọn Buy Now và xem đúng Buy Now Price.

3. Xác nhận mua rõ ràng.

4. Backend kiểm tra Lot còn LIVE và xử lý transaction nguyên tử.

5. Nếu thành công: đóng Lot ngay, xác lập Winner, hoàn cọc người thua.

#### Alternative & Exception Flows

- Hai xác nhận đồng thời: chỉ một thắng.

- Lot đã đóng: không mua được.

- Buyer chưa cọc: yêu cầu cọc trước.

#### Acceptance Criteria (Given–When–Then)

- Given bid chạm Buy Now, Then không tự đóng nếu chưa xác nhận Buy Now.

- Given concurrent buy now, Then chỉ một winner.

### UC-15 — Staff xử lý yêu cầu trả hàng

| Thuộc tính | Đặc tả |
| --- | --- |
| Primary Actor | Staff/CSKH |
| Preconditions | Có Return Request trong thời hạn |
| Postconditions | Case approved/refunded hoặc rejected có lịch sử. |

#### Main Success Scenario

1. Xem đơn, delivered_at, lý do, ảnh bằng chứng.

2. Xác định có thuộc lý do được chấp nhận không.

3. Duyệt hoặc từ chối kèm lý do.

4. Nếu duyệt, hướng dẫn trả hàng và chờ xác nhận hàng về.

5. Hoàn tiền demo khi điều kiện trả hàng hoàn tất.

#### Alternative & Exception Flows

- Buyer đổi ý: từ chối.

- Yêu cầu gửi ngày 6, duyệt ngày 10: vẫn hợp lệ.

- Phí hoàn hàng chưa chốt: Staff xử lý theo chính sách sau khi xác nhận.

#### Acceptance Criteria (Given–When–Then)

- Given return pending, Then giữ tiền.

- Given hàng chưa được xác nhận trả về, Then chưa refund.

## 29. Acceptance Criteria — bộ kiểm thử theo miền nghiệp vụ

| AC ID | Domain | Given/When | Then |
| --- | --- | --- | --- |
| AC-01 | Account | OTP hợp lệ | Account verified và OTP không tái sử dụng |
| AC-02 | Seller | Chưa xác minh quyền bán | Không được đăng hàng |
| AC-03 | Inventory | Thiếu mô tả fixed-price | Không submit moderation |
| AC-04 | Inventory | Thiếu condition ký gửi | Không submit moderation |
| AC-05 | Inventory | Hai Buyer checkout stock cuối | Không oversell |
| AC-06 | Moderation | Staff trả hồ sơ | Có reason và thông báo |
| AC-07 | Fixed-price | VNPAY thất bại | Không ghi PAID |
| AC-08 | Fixed-price | COD đặt hàng | Payment unpaid trước giao |
| AC-09 | Cancellation | Buyer yêu cầu trước handoff, Seller duyệt | Cancel, refund prepaid, reputation không đổi |
| AC-10 | Cancellation | Buyer yêu cầu sau handoff | Từ chối luồng cancel |
| AC-11 | Shipping | Có waybill chưa handoff | Không ghi HANDED_OVER |
| AC-12 | Shipping | Seller không bàn giao quá 72h | Hủy/hoàn tiền và xử lý lỗi Seller |
| AC-13 | Return | Đổi ý sau giao | Không đủ điều kiện return |
| AC-14 | Return | Gửi trong ngày thứ 7 | Tiếp nhận và hold tiền |
| AC-15 | Return | Staff duyệt, hàng chưa trả | Chưa hoàn tiền |
| AC-16 | Auction | Reserve không có | Không publish |
| AC-17 | Auction | Bid dưới minimum | Reject không cập nhật giá |
| AC-18 | Auction | Bid trong 10 phút cuối | Deadline +3 phút |
| AC-19 | Auction | Lot dưới reserve | Unsold và refund cọc |
| AC-20 | Auction | Buy Now được xác nhận | Đóng Lot đúng giá Buy Now |
| AC-21 | Auction | Winner không thanh toán do lỗi cá nhân | Forfeit, -20, 70/30 |
| AC-22 | Wallet | Refund event trùng | Available chỉ tăng một lần |
| AC-23 | Settlement | Delivered 7 ngày, không dispute | Cho settled |
| AC-24 | Settlement | Dispute đang xử lý | Chặn settled |
| AC-25 | Reputation | Hủy theo Buyer được duyệt | Không trừ Buyer/Seller |

## 30. Authorization Matrix — đề xuất kiểm soát quyền

| Hành động | Buyer | Seller | Staff/CSKH | Admin |
| --- | --- | --- | --- | --- |
| Đăng ký/OTP | Có | Có | Không | Không |
| Tạo sản phẩm | Không | Có | Không | Không |
| Duyệt sản phẩm | Không | Không | Theo quyền | Theo quyền |
| Tạo Lot/định giá | Không | Đề xuất | Theo quyền | Theo quyền |
| Manual Bid | Có | Nếu đủ điều kiện Buyer | Không mặc định | Không mặc định |
| Xác nhận đơn | Không | Đơn của mình | Không mặc định | Theo quyền |
| Yêu cầu hủy | Đơn của mình | Không | Hỗ trợ | Theo quyền |
| Duyệt hủy Buyer | Không | Đơn của mình | Hỗ trợ | Theo quyền |
| Yêu cầu Return | Đơn của mình | Không | Không | Không |
| Duyệt Return | Không | Không | Theo quyền | Theo quyền |
| Quản lý danh mục | Không | Không | Theo quyền | Theo quyền |
| Quản lý role | Không | Không | Không | Theo quyền |

Ma trận này là baseline phân tích, chưa khẳng định mapping quyền đã có trong ứng dụng. Các thao tác của Staff/Admin phải có audit log.

## 31. Non-functional Requirements & Control Checklist

| Mã | Yêu cầu | Cách kiểm chứng đề xuất |
| --- | --- | --- |
| NFR-01 | Bảo toàn tính nhất quán stock và payment khi concurrent requests | Test hai checkout stock cuối |
| NFR-02 | Idempotency cho callback thanh toán, refund và settlement | Replay callback/event |
| NFR-03 | Thời gian backend là nguồn xác định bid/deadline | Test client clock sai |
| NFR-04 | Audit log cho moderation, refund, score, settlement | Kiểm tra actor, timestamp, old/new status |
| NFR-05 | Không lộ OTP, token và thông tin nhạy cảm trong log | Kiểm tra logging |
| NFR-06 | Mọi thay đổi trạng thái phải kiểm tra quyền sở hữu và vai trò | Test unauthorized access |
| NFR-07 | Giao diện tiếng Việt và thông báo lỗi có thể hiểu | UX review |
| NFR-08 | Lỗi dịch vụ GHN/VNPAY không được tạo trạng thái thành công giả | Failure injection demo |

## 32. Traceability — BR → UC → AC

| Business Rule | Use Case | Acceptance Criteria |
| --- | --- | --- |
| AUTH-01 | UC-01 | AC-01 |
| SELL-01 | UC-02 | AC-02 |
| INV-03/04 | UC-02 | AC-03/04 |
| INV-06 | UC-04/05 | AC-05 |
| MOD-01 | UC-03 | AC-06 |
| FIX-01 | UC-04/05 | AC-07/08 |
| CAN-01/02/03 | UC-06 | AC-09/10 |
| SHIP-01/02 | UC-11 | AC-11/12 |
| RET-01/02/03 | UC-07/15 | AC-13/14/15 |
| AUC-03 | UC-08/13 | AC-16 |
| AUC-05/06/07 | UC-09 | AC-17/18 |
| AUC-09/10/11/12 | UC-10/14 | AC-19/20/21/22 |
| PAY-01/RET-04 | UC-12 | AC-23/24 |
| REP-01/02 | UC-06/12 | AC-25 |

## 33. Open Questions & Decision Log

| ID | Câu hỏi | Ảnh hưởng | Khuyến nghị |
| --- | --- | --- | --- |
| OQ-01 | Có tự xác nhận Seller sau 30 phút không? | Order SLA, state transition | Chưa bật tự động cho đến khi chốt |
| OQ-02 | Mô tả sản phẩm tối thiểu/tối đa bao nhiêu ký tự? | Form validation | Chốt theo loại hàng |
| OQ-03 | Sửa giá/quantity sản phẩm đang bán cần duyệt lại? | Moderation, inventory | Phân biệt sửa nội dung và stock |
| OQ-04 | Ai chịu phí trả hàng và deadline gửi trả? | Return/Refund | Staff quyết định thủ công MVP |
| OQ-05 | Seller có quyền từ chối phương án giá Staff thẩm định? | Auction publish | Cần xác nhận trách nhiệm |
| OQ-06 | Winner default: đóng Lot hay mời bidder thứ 2? | Auction lifecycle | Đóng Lot trong MVP nếu chưa chốt |
| OQ-07 | Điểm uy tín bao nhiêu thì hạn chế quyền? | Account restrictions | Không khóa tự động khi chưa chốt |
| OQ-08 | Ký gửi vật lý tính phí dịch vụ thế nào? | Seller payout | Cần mô hình phí minh bạch |
| OQ-09 | Phân quyền cụ thể Staff và Admin? | Authorization | Duyệt theo action-level |
| OQ-10 | Giới hạn số lần anti-sniping? | Auction timing | Hiện chưa có cap |
| OQ-11 | Đơn có nhiều Seller xử lý tách order như thế nào? | Checkout/shipping | MVP có thể tách order theo Seller |
| OQ-12 | GHN không nhận COD/đối soát demo xử lý ra sao? | Payment | Không giả lập là tiền thật |

## 34. Business Glossary

| Thuật ngữ | Định nghĩa |
| --- | --- |
| Business Rule | Quy tắc điều chỉnh hành vi nghiệp vụ |
| Event | Phiên/khung đấu giá; MVP gắn một Lot |
| Lot | Đơn vị sản phẩm/hàng đấu giá |
| Reserve Price | Giá tối thiểu cần đạt để Lot bán thành công |
| Starting Price | Giá khởi điểm để tính cọc và bước giá |
| Buy Now | Giá mua ngay tùy chọn, cần xác nhận riêng |
| Manual Bid | Buyer chủ động nhập giá, không tự động đặt giá |
| Anti-sniping | Gia hạn deadline khi có bid hợp lệ phút cuối |
| Available Stock | Số lượng có thể bán |
| Reserved Stock | Số lượng đã giữ cho checkout/đơn |
| GHN Handoff | Thời điểm GHN xác nhận đã nhận hàng thực tế |
| Return & Refund | Yêu cầu trả hàng/hoàn tiền do lỗi hợp lệ |
| Settlement | Ghi nhận giải ngân tiền cho Seller |
| Reputation | Điểm uy tín tách Buyer và Seller |

## 35. BA Handover & Review Checklist

- Mỗi rule có ID và nhãn Đã chốt/Đề xuất/Chưa chốt.

- Mỗi Use Case có actor, precondition, main flow, exception, postcondition, AC.

- Mỗi trạng thái có trigger, guard, quyền thực hiện và ảnh hưởng payment/stock.

- Không trộn trạng thái Order, Payment, Shipping, Return và Settlement.

- Các tình huống cạnh tranh (concurrency) và retry được kiểm thử.

- Mọi quyết định thay đổi quy tắc cập nhật đồng thời BRC, UC, AC và UI.

- Không tuyên bố tính năng đã code xong nếu chưa kiểm tra trực tiếp ứng dụng.

---

# PHẦN C — HƯỚNG DẪN CHUYỂN THÀNH TASK TRIỂN KHAI

## C1. Workstreams và thứ tự phụ thuộc đề xuất

| Thứ tự | Workstream | Deliverable / kiểm chứng | Dependency |
| --- | --- | --- | --- |
| 1 | Account + OTP + Role | Đăng ký xác minh, Buyer/Seller permissions | None |
| 2 | Catalog + Moderation | Tạo hai loại hàng, duyệt, audit | Account |
| 3 | Inventory + Stock Reservation | Available/Reserved/Sold; giữ 15 phút; chống oversell | Catalog |
| 4 | Fixed-price Order + Seller Confirmation | Order state, manual/auto confirm 30 phút | Inventory |
| 5 | VNPAY sandbox + COD | Attempts, callback, retry, payment state | Order, Reservation |
| 6 | GHN shipping | Waybill, handoff thực tế, tracking, SLA | Order |
| 7 | Cancellation + Refund Record | Approval, simulated refund, audit | Payment, GHN |
| 8 | Return & Refund + Settlement | 7-day policy, hold payout, dispute handling | GHN, Refund |
| 9 | Auction Lot + Bid Engine | Appraisal, reserve, increment, anti-sniping, Buy Now | Account, Catalog |
| 10 | Deposit + Winner + Auction Fulfillment | Cọc, hoàn cọc, winner 24h, reputation | Auction, Payment, GHN |
| 11 | Dashboard + Notifications + Reports | Theo dõi trạng thái chính xác theo role | All domains |

> Thứ tự trên là **[ĐỀ XUẤT]** để chia task; không có nghĩa mọi hạng mục phải làm tuần tự tuyệt đối.

## C2. Definition of Ready cho mỗi Feature

- [ ] Business Rule ID, trạng thái [CHỐT]/[ĐỀ XUẤT]/[CHƯA CHỐT].
- [ ] Actor và quyền thao tác.
- [ ] Preconditions, Main Flow, Alternative/Exception Flows.
- [ ] Input, output, validation, error messages.
- [ ] State transition, trigger, guard, audit log.
- [ ] AC (Given–When–Then) và dữ liệu test.
- [ ] Đã xác định tác động lên Stock, Payment, Shipping, Refund, Settlement và Reputation (nếu có).
- [ ] Không mâu thuẫn với các P0 override ở Phần A.

## C3. Definition of Done cho nghiệp vụ P0

- [ ] Seller xác nhận thủ công hoặc hệ thống auto-confirm đúng 30 phút, không chạy hai lần.
- [ ] Reservation có `expires_at` cố định 15 phút, thuộc đúng Buyer/Order.
- [ ] Retry VNPAY không bị chặn do `available_stock=0` của chính reservation hợp lệ.
- [ ] Hai Buyer checkout cùng sản phẩm cuối không thể cùng thành công.
- [ ] VNPAY success/failure/timeout/callback duplicate được xử lý nhất quán.
- [ ] Refund Record được tạo đúng một lần, chỉ mô phỏng, không gọi hoàn tiền thật.
- [ ] Cancel/Return không khiến tiền vừa được refund vừa được settled.
- [ ] Có test automated hoặc kịch bản kiểm thử tái lập được cho từng AC-P0.

## C4. Open Decisions cần giữ nguyên [CHƯA CHỐT]

1. Số ký tự tối thiểu/tối đa cho mô tả từng loại sản phẩm.
2. Điều kiện phải duyệt lại khi Seller sửa giá, số lượng, mô tả của hàng đang bán.
3. Phí vận chuyển hàng hoàn, thời hạn Buyer gửi trả, trách nhiệm phí.
4. Seller có quyền từ chối giá thẩm định của Staff như thế nào.
5. Có mời bidder thứ hai khi Winner không thanh toán hay không.
6. Ngưỡng reputation dẫn đến hạn chế tài khoản.
7. Phí dịch vụ cho hàng ký gửi vật lý.
8. Ma trận quyền chi tiết giữa Staff và Admin.
9. Quy tắc đa Seller trong cùng giỏ hàng/checkout.
10. Chính sách xử lý payment success rất trễ sau reservation expiry (cần thống nhất luồng bù trừ khi tích hợp sandbox).

## C5. Cách yêu cầu AI Agent xử lý từng Feature

```text
Hãy đọc NEXUS_MASTER_BUSINESS_SPEC_v0.4.md, đặc biệt Phần A (override).
Nhiệm vụ: [feature / BR ID].
1. Kiểm tra mã nguồn thực tế và báo cáo những gì ĐÃ CÓ / CHƯA CÓ / SAI NGHIỆP VỤ.
2. Nêu impacted entities, endpoints, state transitions và UI.
3. Không tự triển khai policy [CHƯA CHỐT]. Hỏi trước nếu thiếu quyết định.
4. Đề xuất task theo Backend / Frontend / Database / QA, kèm Acceptance Criteria.
5. Chỉ sửa code sau khi phạm vi được xác nhận; không phá luồng bán trực tiếp và đấu giá hiện có.
```

---

**Kết thúc tài liệu.** Mọi thay đổi tiếp theo cần cập nhật Decision Register, Business Rules, State Transitions và Acceptance Criteria tương ứng.
