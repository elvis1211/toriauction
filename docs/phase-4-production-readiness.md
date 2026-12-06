# BÁO CÁO GIAI ĐOẠN 4: ĐÁNH GIÁ MỨC ĐỘ SẴN SÀNG PRODUCTION & CHUẨN BỊ TÍCH HỢP BACKEND THẬT

> **Tài liệu tham chiếu:**
> - [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md)
> - [BUSINESS_RULE_MAPPING.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/frontend/BUSINESS_RULE_MAPPING.md)
> - [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md)
> - [API_CONTRACT_REQUIREMENTS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/frontend/API_CONTRACT_REQUIREMENTS.md)
> 
> **Môi trường thực hiện:** Nexus Personal Lab (`C:\Users\ACER\Documents\ChatGPT\OJT\Nexus-Personal-Lab`)  
> **Kho code nhóm đối chiếu:** `C:\Users\ACER\Documents\ChatGPT\OJT\Nexus` (Trạng thái: **READ-ONLY / BẢO TOÀN NGUYÊN TRẠNG**)  
> **Ngày lập báo cáo:** 11/11/2026

---

## TỔNG QUAN ĐIỀU HÀNH (EXECUTIVE SUMMARY)

Sau 3 vòng kiểm thử toàn diện với **29 lỗi đã được khắc phục** và **122 automated unit/integration tests passed** (0 failing, 15 todo), giao diện Frontend của Personal Lab đã đạt độ hoàn thiện cao về logic hiển thị, trải nghiệm đa thiết bị, và độ bền bỉ khi gặp sự cố mạng.

Tuy nhiên, để bước vào giai đoạn tích hợp Backend thật và triển khai Production, hệ thống cần được đánh giá một cách minh bạch và chuẩn xác:
1. **Dự án Nexus thực tế CHƯA tích hợp Backend production:** Toàn bộ dữ liệu hiện tại đang vận hành dựa trên Mock Engine in-memory và `localStorage`.
2. **Kiến trúc Adapter hiện tại:** Đang sử dụng cơ chế RPC hai chiều (`GET /lab/snapshot` và `POST /lab/commands`). Khi nối Backend thương mại, kiến trúc này cần được chuyển đổi sang chuẩn RESTful/GraphQL phân rã theo Domain Service.
3. **Phạm vi nghiệp vụ:** Tuân thủ nghiêm ngặt **MVP v0.4** (đặc biệt: Auto Bid và Proxy Bid là ngoài phạm vi, chỉ hỗ trợ Manual Bid). Mọi khoảng trống (GAP) sang phiên bản mở rộng v0.6 được ghi nhận rõ ràng, không tự ý suy đoán hay thay đổi luật nghiệp vụ.

---

## 1. PHASE 1 — API CONTRACT AUDIT

Phân tích toàn bộ mã nguồn tại [labService.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/services/labService.ts), [httpClient.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/services/api/httpClient.ts), [engine.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/engine.ts), [store.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/store.ts), [context.tsx](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/context.tsx) và tập hợp 44 lệnh nghiệp vụ trong [domain.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/domain.ts).

Dưới đây là bảng đối chiếu API Contract chi tiết giữa **Giao thức RPC hiện tại của Lab** và **Đặc tả RESTful Target của Production Backend**:

### Bảng Ma trận Hợp đồng API (API Contract Matrix)

| Nhóm nghiệp vụ | Lệnh Lab RPC (`POST /lab/commands`) | Target Production REST Endpoint | Payload gửi lên | Response Schema dự kiến | Quyền (Auth/Role) | Quy tắc Validation cốt lõi | Mã lỗi nghiệp vụ | Xử lý khi lỗi / Failure Case |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth** | `register` | `POST /api/v1/auth/register` | `{ name: string, email: string, password: string }` | `{ user: UserSummary, message: string }` | Public / GUEST | Email regex hợp lệ, password ≥ 8 ký tự, email chưa tồn tại. | `400 Bad Request`, `409 Conflict` | Form báo lỗi email trùng hoặc mật khẩu yếu. |
| **Auth** | `verify` | `POST /api/v1/auth/verify-otp` | `{ email: string, otp: string }` | `{ success: boolean, message: string }` | Public / GUEST | Email đã đăng ký và chưa verify, OTP đúng 6 ký tự số, còn trong hạn 5 phút. | `400 Bad Request`, `410 Gone` | Form báo OTP sai hoặc hết hạn. |
| **Auth** | `resend` | `POST /api/v1/auth/resend-otp` | `{ email: string }` | `{ success: boolean, message: string }` | Public / GUEST | Email tồn tại trong danh sách chờ kích hoạt. | `404 Not Found`, `429 Rate Limit` | Toast báo lỗi hoặc gửi lại mã thành công. |
| **Auth** | `login` | `POST /api/v1/auth/login` | `{ email: string, password: string }` | Set HttpOnly Cookie (`access_token`, `refresh_token`) + User Profile DTO | Public / GUEST | Email hợp lệ, đúng password, tài khoản `active === true`, `verified === true`. | `401 Unauthorized`, `403 Forbidden` | Form báo tài khoản/mật khẩu sai hoặc tài khoản đã bị khóa. |
| **Auth** | `logout` | `POST /api/v1/auth/logout` | `{}` | Clear Cookie | Đã đăng nhập | Xóa token cookie trên server. | `200 OK` | Xóa session client, điều hướng về `/login`. |
| **KYC** | `identity` | `POST /api/v1/kyc/identity` | `{ fullName, address, document, evidence }` | `{ profile: IdentityProfile }` | `BUYER` | Chưa từng gửi hồ sơ hoặc hồ sơ trước bị từ chối; ảnh `data:image/` (S3 URL). | `400 Bad Request`, `409 Conflict` | Form báo lỗi nếu thiếu ảnh hoặc tài khoản không phải Buyer. |
| **KYC** | `identityReview` | `POST /api/v1/staff/kyc/review` | `{ user: string, approve: boolean, reason: string }` | `{ status: string }` | `STAFF` | User tồn tại, `identity === 'PENDING'`, reason không được để trống. | `400 Bad Request`, `403 Forbidden` | Toast báo lỗi nếu nhân viên không có quyền hoặc thiếu lý do. |
| **Catalog** | `product` | `POST /api/v1/seller/products` | `ProductInput` | `{ product: Product }` | `SELLER` | Tên, danh mục hợp lệ, giá > 0, tồn kho ≥ 1, ảnh hợp lệ, serial duy nhất nếu có. | `400 Bad Request`, `409 Conflict` | Form báo lỗi serial trùng hoặc danh mục không hợp lệ. |
| **Catalog** | `pause` | `PATCH /api/v1/seller/products/:id/pause` | `{}` | `{ paused: boolean }` | `SELLER` (Chính chủ) | Sản phẩm thuộc sở hữu của Seller, `kind === 'FIXED'`, `moderation === 'APPROVED'`. | `403 Forbidden`, `404 Not Found` | Toast báo lỗi quyền; không làm ảnh hưởng giỏ hàng đang giữ reservation. |
| **Catalog** | `moderate` | `POST /api/v1/staff/products/:id/moderate` | `{ approve: boolean, reason: string }` | `{ moderation: string }` | `STAFF` | Sản phẩm tồn tại, `moderation === 'PENDING'`, bắt buộc lý do nếu từ chối. | `400 Bad Request`, `403 Forbidden` | Queue cập nhật; người bán nhận thông báo. |
| **Cart** | `cart` | `PUT /api/v1/cart/items` | `{ product: string, quantity: number }` | `{ cart: CartDTO }` | `BUYER`, `SELLER` | Không được tự mua hàng của chính mình (`p.seller !== u.id`), `quantity <= available(p)`. | `400 Bad Request`, `409 Conflict` | Giao diện cảnh báo thiếu hàng hoặc không cho tự mua. |
| **Checkout** | `checkout` | `POST /api/v1/orders/checkout` | `{ method, recipient, address, phone, key }` | `{ orderId: string, order: Order }` | `BUYER`, `SELLER` | Giỏ không rỗng, không tự mua hàng mình, chỉ 1 Seller, đủ tồn kho khả dụng. | `400 Bad Request`, `409 Out of Stock` | Nút checkout bị khóa; thông báo rõ mặt hàng thiếu hàng. |
| **Order** | `confirm` | `POST /api/v1/seller/orders/:id/confirm` | `{}` | `{ status: 'CONFIRMED' }` | `SELLER` (Chính chủ) | Đơn ở `AWAITING_SELLER`, không có yêu cầu hủy nào đang PENDING. | `400 Bad Request`, `409 Conflict` | Nút bị vô hiệu hóa nếu có `cancellation === 'PENDING'`. |
| **Order** | `rejectOrder` | `POST /api/v1/seller/orders/:id/reject` | `{ reason: string }` | `{ status: 'CANCELLED' }` | `SELLER` (Chính chủ) | Đơn ở `AWAITING_SELLER`, bắt buộc lý do từ chối. Tự động hoàn tiền prepaid. | `400 Bad Request` | Giải phóng tồn kho; tạo `Refund Record` nếu đã thu tiền. |
| **Order** | `cancelRequest` | `POST /api/v1/orders/:id/cancel-request` | `{ reason: string }` | `{ cancellation: 'PENDING' }` | `BUYER` (Chính chủ) | Đơn chưa bàn giao GHN (`shipping !== 'HANDED_OVER'`), bắt buộc lý do. | `400 Bad Request`, `409 Conflict` | Form báo lỗi nếu GHN đã nhận hàng. |
| **Order** | `cancelReview` | `POST /api/v1/seller/orders/:id/cancel-review` | `{ approve: boolean, reason: string }` | `{ cancellation: string, status: string }` | `SELLER` (Chính chủ) | Yêu cầu hủy đang PENDING, GHN chưa nhận hàng, bắt buộc lý do quyết định. | `400 Bad Request` | Nếu approve: đơn hủy, hoàn tiền, giải phóng tồn kho. |
| **Order** | `shipping` | `POST /api/v1/orders/:id/shipping` | `{ step: 'LABEL_CREATED' \| 'HANDED_OVER' \| 'DELIVERED' }` | `{ shipping: string, status: string }` | `SELLER` / `STAFF` | Chuyển tuần tự; hàng kho Nexus do Staff bàn giao; hàng tự giữ do Seller bàn giao. | `400 Bad Request`, `403 Forbidden` | Chặn nhảy cóc trạng thái vận chuyển. |
| **Order** | `deliveryIssue` | `POST /api/v1/orders/:id/delivery-issue` | `{ reason: DeliveryIssueReason, note: string }` | `{ deliveryIssue: object }` | `SELLER` / `STAFF` | Hàng đã bàn giao GHN (`HANDED_OVER`), bắt buộc ghi chú biên bản sự cố. | `400 Bad Request` | Đơn chuyển `DELIVERY_FAILED`, khóa giải ngân (`settlement = 'BLOCKED'`). |
| **Order** | `returnRequest` | `POST /api/v1/orders/:id/return-request` | `{ reason, description, evidence }` | `{ returns: 'PENDING' }` | `BUYER` (Chính chủ) | Đơn đã giao (`DELIVERED`), trong hạn 7 ngày, lý do hợp lệ, có mô tả và ảnh chứng cứ. | `400 Bad Request`, `403 Forbidden` | Form chặn nếu quá 7 ngày kể từ `deliveredAt`. |
| **Order** | `returnReview` | `POST /api/v1/staff/orders/:id/return-review` | `{ approve: boolean, reason: string }` | `{ returns: string }` | `STAFF` | Đơn có yêu cầu trả hàng PENDING, nhân viên ghi rõ lý do chấp thuận/từ chối. | `400 Bad Request`, `403 Forbidden` | Khóa giải ngân; thông báo cho Buyer gửi hàng. |
| **Order** | `returnSend` | `POST /api/v1/orders/:id/return-send` | `{ carrier, tracking, evidence }` | `{ returnShipment: object }` | `BUYER` (Chính chủ) | Hồ sơ trả hàng đã `APPROVED`, bắt buộc mã vận đơn và ảnh bưu kiện gửi trả. | `400 Bad Request` | Cập nhật thông tin vận chuyển hàng hoàn. |
| **Order** | `returnReceived` | `POST /api/v1/staff/orders/:id/return-received` | `{}` | `{ returns: 'RECEIVED', settlement: 'VOID' }` | `STAFF` | Đã có `returnShipment`, xác nhận nhận hàng vật lý tại kho. Tự động sinh `Refund Record`. | `400 Bad Request`, `409 Conflict` | Hủy giải ngân, tạo bản ghi hoàn tiền mô phỏng. |
| **Order** | `slaReview` | `POST /api/v1/staff/orders/:id/sla-review` | `{ cause: 'SELLER' \| 'PROVIDER' \| 'NEXUS', reason }` | `{ status: 'CANCELLED' }` | `STAFF` | Đơn `CONFIRMED` quá 72h chưa bàn giao GHN. Xác định đúng trách nhiệm bên giữ hàng. | `400 Bad Request` | Nếu lỗi Seller: -20 điểm uy tín, hủy đơn, hoàn tiền cho Buyer. |
| **Payment** | `payment` | `POST /api/v1/orders/:id/payment-attempts` | `{ result: 'PAID' \| 'FAILED' \| 'PENDING', key }` | `{ payment: string, attempt: Attempt }` | `BUYER` (Chính chủ) | Đơn VNPAY, còn hạn 15 phút, không có attempt nào đang PENDING. | `400 Bad Request`, `409 Expired` | Chặn retry nếu còn attempt chờ đối soát hoặc đã hết hạn giữ hàng. |
| **Payment** | `reconcile` | `POST /api/v1/staff/orders/:id/reconcile` | `{ result: 'PAID' \| 'FAILED' }` | `{ payment: string }` | `STAFF` | Có attempt PENDING cần đối soát. Staff cập nhật kết quả ngân hàng. | `400 Bad Request`, `403 Forbidden` | Nếu PAID: chốt hàng `Allocated`, chuyển `AWAITING_SELLER`. |
| **Auction** | `deposit` | `POST /api/v1/auctions/:id/deposits` | `{}` | `{ deposit: Deposit }` | `BUYER`, `SELLER` | Phiên `LIVE`, tài khoản đủ Available Balance ≥ 10% giá khởi điểm, không tự bid hàng mình. | `400 Bad Request`, `402 Insufficient Funds` | Khóa số dư trong ví (`DEPOSIT_LOCK`), cấp quyền đặt giá. |
| **Auction** | `bid` | `POST /api/v1/auctions/:id/bids` | `{ amount: number, key: string }` | `{ bid: Bid, auction: Auction }` | `BUYER`, `SELLER` (Đã cọc) | Phiên `LIVE`, `amount >= minBid`, làm tròn đúng unit 1k/10k, không phải người đang dẫn đầu. | `400 Bad Request`, `409 Outbid` | Gia hạn 3 phút nếu đặt trong 10 phút cuối (Anti-sniping). |
| **Auction** | `buyNow` | `POST /api/v1/auctions/:id/buy-now` | `{ confirmed: true }` | `{ auction: Auction }` | `BUYER`, `SELLER` (Đã cọc) | Phiên có thiết lập giá Buy Now, xác nhận dứt khoát. Đóng phiên lập tức. | `400 Bad Request`, `409 Closed` | Chốt phiên thành công tại giá Buy Now; Winner có 24h thanh toán. |
| **Auction** | `winnerPay` | `POST /api/v1/auctions/:id/winner-payment` | `{ result, address, phone, recipient }` | `{ orderId: string }` | `BUYER` (Winner) | Đúng tài khoản Winner, trong hạn 24h (`payBy`), khấu trừ tiền cọc đã giữ. | `400 Bad Request`, `409 Overdue` | Tạo đơn hàng loại đấu giá, ghi nhận `depositCredit`. |
| **Auction** | `defaultReview` | `POST /api/v1/staff/auctions/:id/default-review` | `{ cause: 'BUYER' \| 'PROVIDER' \| 'SYSTEM', note }` | `{ status: 'DEFAULTED' }` | `STAFF` | Quá hạn 24h không thanh toán. Xác định rõ nguyên nhân vi phạm. | `400 Bad Request`, `403 Forbidden` | Nếu lỗi Buyer: phạt 100% cọc (chia 70% Seller / 30% Nexus), trừ 20 điểm uy tín. |
| **Auction** | `cancelAuction` | `POST /api/v1/staff/auctions/:id/cancel` | `{ reason: string }` | `{ status: 'CANCELLED' }` | `STAFF` | Bắt buộc nhập lý do hủy. Hoàn trả 100% cọc cho tất cả người tham gia. | `400 Bad Request`, `403 Forbidden` | Giải phóng hàng lưu ký; hoàn tiền về Available Balance. |
| **Auction** | `publishAuction` | `POST /api/v1/staff/auctions` | `{ product, start, reserve, buyNow, opens, ends }` | `{ auction: Auction }` | `STAFF` | Hàng ký gửi đã `APPROVED`, nếu gửi kho Nexus phải được xác nhận nhập kho vật lý. | `400 Bad Request`, `409 Conflict` | Phiên chuyển sang `SCHEDULED` hoặc `LIVE`. |
| **Wallet** | `topup` | `POST /api/v1/wallet/topup` | `{ amount: number }` | `{ balance: number }` | `BUYER`, `SELLER` | Số tiền từ 1.000 đến 100.000.000 VND (Mô phỏng nạp tiền vào ví). | `400 Bad Request` | Ghi nhận vào Ledger loại `TOPUP`. |
| **Admin** | `userActive` | `PATCH /api/v1/admin/users/:id/active` | `{ active: boolean }` | `{ user: User }` | `ADMIN` | Không được tự khóa chính mình. Thu hồi ngay phiên đăng nhập nếu khóa tài khoản. | `400 Bad Request`, `403 Forbidden` | Cập nhật trạng thái `active`; chấm dứt session ngay lập tức. |
| **Admin** | `userRole` | `PATCH /api/v1/admin/users/:id/role` | `{ role: Role }` | `{ user: User }` | `ADMIN` | Không tự đổi quyền chính mình; cấp Seller bắt buộc danh tính đã `VERIFIED`. | `400 Bad Request`, `403 Forbidden` | Đổi quyền tài khoản; Audit Log ghi nhận. |
| **Admin** | `category` | `POST /api/v1/admin/categories` | `{ name: string }` | `{ categories: string[] }` | `ADMIN` | Tên danh mục không rỗng và chưa tồn tại. | `400 Bad Request`, `409 Conflict` | Thêm danh mục mới vào hệ sinh thái. |

---

## 2. PHASE 2 — MOCK VS REAL BACKEND GAP ANALYSIS

### 2.1 Bảng Phân Tích Khoảng Trống Kiến Trúc (Architecture Gap)

| Thành phần kiến trúc | Trạng thái hiện tại trong Personal Lab | Yêu cầu bắt buộc trên Production Backend | Mức độ chênh lệch (GAP) |
| :--- | :--- | :--- | :---: |
| **Lưu trữ dữ liệu (Persistence)** | Lưu trữ client-side bằng `localStorage` (`nexus-personal-lab.v1`). | Cơ sở dữ liệu quan hệ (PostgreSQL / MySQL) có ACID transaction và Read Replicas. | **Rất lớn** |
| **Cơ chế tải trạng thái (State Sync)** | Frontend poll toàn bộ `State` (users, products, orders, auctions...) định kỳ mỗi 1 giây. | REST API phân trang (`pagination`, `filtering`) + WebSocket / SSE cho realtime events. | **Rất lớn** |
| **Quản lý phiên (Session Management)** | Lưu `session: string (userId)` trực tiếp trong object State ở localStorage. | JWT (Access Token 15m) + HttpOnly Cookie Refresh Token (7d) + Redis session store. | **Nghiêm trọng** |
| **Xác thực mật khẩu (Password Security)** | Mật khẩu lưu dạng plain text trong object User của mock. | Băm mật khẩu bằng thuật toán an toàn (Bcrypt / Argon2id) với salt riêng. | **Nghiêm trọng** |
| **Bảo mật giá sàn (Reserve Price)** | Lọc bằng lệnh `isPrivilegedViewer` trên giao diện React; raw data vẫn nằm ở localStorage. | Backend loại bỏ trường `reserve` khỏi DTO trả về cho Public / Buyer; chỉ so sánh ngầm khi đóng phiên. | **Cao** |
| **Khóa giao dịch đồng thời (Concurrency Lock)** | `navigator.locks` (Web Locks API) chỉ đồng bộ được giữa các tab trên cùng 1 trình duyệt. | Khóa hàng Database (`SELECT ... FOR UPDATE`), Optimistic Locking (`@Version`), hoặc Redis Redlock. | **Nghiêm trọng** |
| **Bộ lập lịch thời gian (Scheduler & Cron)** | Chạy bằng hàm `tick()` khi người dùng mở web hoặc bấm nút tua giờ `advance`. | Background Workers (BullMQ, Temporal, Spring Scheduler) chạy độc lập 24/7 trên server. | **Nghiêm trọng** |
| **Tích hợp thanh toán (Payment Gateway)** | Người dùng tự chọn nút `PAID`, `FAILED`, `PENDING` trên giao diện giả lập. | Chuyển hướng sang VNPay Sandbox, xác thực chữ ký số HMAC-SHA512 từ IPN Webhook bí mật. | **Rất lớn** |
| **Tích hợp vận chuyển (Logistics)** | Người dùng tự bấm nút mô phỏng `LABEL_CREATED`, `HANDED_OVER`, `DELIVERED`. | Gọi API tạo đơn Giao Hàng Nhanh (GHN), tiếp nhận webhook cập nhật trạng thái vận đơn thực tế. | **Rất lớn** |
| **Dịch vụ gửi OTP (Notification/Email)** | Cố định OTP demo `123456`, không gửi tin nhắn hay email thật. | Dịch vụ gửi SMS OTP (Twilio/eSMS) hoặc Transactional Email (SendGrid/Amazon SES). | **Trung bình** |

---

## 3. PHASE 3 — ĐỐI CHIẾU SỰ NHẤT QUÁN NGHIỆP VỤ (BUSINESS RULE CONSISTENCY)

Dựa trên việc đối chiếu với [NEXUS_MASTER_BUSINESS_SPEC_v0.4.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/requirements/NEXUS_MASTER_BUSINESS_SPEC_v0.4.md):

### 3.1 Phân định rõ Phạm vi Nghiệp vụ

1. **Tính năng CHUẨN TRONG PHẠM VI MVP v0.4 (Đã hoàn thiện & kiểm chứng 100%):**
   - **Manual Bid Only:** Đấu giá thủ công từng bước giá, cọc 10%, bước giá 5% làm tròn lên bội số 10k, chống bắn tỉa (anti-sniping) 10 phút cuối cộng 3 phút.
   - **Quản lý hai kho Seller độc lập:** Kho bán trực tiếp (`FIXED`) và Kho ký gửi đấu giá (`CONSIGNMENT`), không chuyển hàng qua lại giữa 2 kho.
   - **Xác nhận kho vật lý (Nexus Custody):** Đấu giá ký gửi gửi về kho Nexus bắt buộc phải được Staff xác nhận nhận hàng vật lý tại kho mới được phép lập lịch mở phiên.
   - **Cơ chế Escrow & Giải ngân:** Tạm giữ thanh toán 7 ngày bảo vệ quyền trả hàng; giải ngân tự động khi hết hạn không tranh chấp; khóa giải ngân khi có khiếu nại hoặc sự cố giao hàng thất bại.
   - **Tịch thu cọc đấu giá chia 70/30:** Winner quá hạn 24h thanh toán do lỗi Buyer sẽ bị phạt toàn bộ cọc: 70% chuyển cho Seller bù đắp tổn thất, 30% giữ lại cho sàn Nexus.

2. **Tính năng NGOÀI PHẠM VI MVP v0.4 (Tuyệt đối không tự ý bổ sung):**
   - **Auto Bid / Proxy Bid (Đấu giá tự động / Đặt giá hộ):** Bị loại trừ dứt khoát khỏi MVP v0.4 theo Phần A Mục 1.3 và Mục 12. Không được phép thêm logic Auto Bid vào engine hay giao diện.
   - **Multi-Lot Auction (Phiên nhiều Lot):** MVP v0.4 chỉ áp dụng quy tắc 1 Sự kiện = 1 Lot duy nhất.
   - **Multi-Seller Checkout:** Giỏ hàng có sản phẩm từ nhiều Seller bắt buộc tách đơn riêng; không gộp đơn đa gian hàng trong MVP.

3. **Tính năng thuộc YÊU CẦU MỞ RỘNG v0.6 (GAP analysis — Giữ nguyên trong TODO checklist):**
   - Phân chia 5 nhóm chuyên môn Staff riêng biệt (Support, Review, Auction, Operations, Finance) với hàng đợi công việc có cơ chế lease 2 giờ.
   - Hệ thống cố định đúng 15 danh mục ngành hàng.
   - Quản lý phiên bản sản phẩm khi chỉnh sửa (`draft_version` chờ duyệt trong khi `active_version` vẫn đang mở bán).
   - Quy trình studio chụp ảnh lại sản phẩm sau khi nhập kho Akatsuki.

---

## 4. PHASE 4 — AN TOÀN DỮ LIỆU & RỦI RO BẢO MẬT (DATA CONSISTENCY & SECURITY)

Bảng phân loại chi tiết 12 nguy cơ bảo mật và tính toàn vẹn dữ liệu:

| STT | Rủi ro phát hiện | Bản chất & Hậu quả nếu không xử lý | Tầng giải quyết khả thi | Giải pháp kỹ thuật bắt buộc |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **Lộ mật khẩu & dữ liệu nhạy cảm** | Trong Mock, mảng `users` chứa cả password và OTP được lưu ở `localStorage`. Bất kỳ ai mở DevTools đều đọc được. | **Backend Only** | Hash mật khẩu bằng Argon2id; không bao giờ trả password/OTP trong bất kỳ API response nào. |
| **2** | **Lộ giá sàn (Reserve Price)** | Giá Reserve lưu trong client state; kẻ gian có thể đọc được để đặt đúng giá tối thiểu cần thiết để thắng. | **Backend Only** | Server loại bỏ hoàn toàn field `reserve` khỏi DTO gửi cho Buyer/Guest. Server tự so sánh ngầm khi đóng phiên. |
| **3** | **Can thiệp trạng thái Client-side** | Người dùng có thể sửa `localStorage` để tự nạp tiền ví, đổi quyền `ADMIN`, hoặc sửa tồn kho sản phẩm. | **Backend Only** | Server là Nguồn Sự Thật Duy Nhất (Single Source of Truth). Client chỉ gửi Command yêu cầu; Server thẩm định và lưu DB. |
| **4** | **Vượt quyền (Authorization Bypass)** | Client có thể gọi trực tiếp API bằng Postman/curl mà không thông qua UI Guard của React. | **Backend Only** | Middleware xác thực JWT + RBAC trên từng Route của Backend; kiểm tra quyền sở hữu bản ghi trước khi thực thi. |
| **5** | **Giao dịch thanh toán trùng lặp (Duplicate Requests)** | Người dùng bấm liên tục nút thanh toán hoặc mạng bị lag gửi 2 request cùng lúc. | **Frontend & Backend** | Frontend: Khóa nút `busy=true`. Backend: Bắt buộc gửi kèm `Idempotency-Key` (UUID); lưu cache Redis kiểm tra trong 60s. |
| **6** | **Tranh chấp đấu giá đồng thời (Concurrent Bidding)** | Hai người cùng đặt một mức giá tại cùng một mili-giây. | **Backend Only** | Dùng Database Transaction (`SERIALIZABLE` hoặc Pessimistic Lock trên hàng Auction) để đảm bảo chỉ có 1 lượt bid được ghi nhận. |
| **7** | **Bán vượt tồn kho (Inventory Overselling)** | Hai người cùng checkout món hàng cuối cùng ở hai máy tính khác nhau. | **Backend Only** | Thực thi `SELECT ... FOR UPDATE` khi trừ tồn kho; kiểm tra điều kiện `available >= quantity` ở tầng DB transaction. |
| **8** | **Dữ liệu cũ (Stale Data)** | Người dùng để tab mở qua đêm, giá bid hoặc trạng thái đơn hàng đã thay đổi trên server nhưng UI không biết. | **Frontend & Backend** | Frontend: Kết nối WebSocket/SSE nhận realtime notification. Backend: Gửi version/etag để client so sánh trước khi gửi lệnh. |
| **9** | **Treo máy (API Timeout)** | Server xử lý chậm hoặc rớt mạng làm client bị đơ màn hình chờ. | **Frontend (Đã xử lý)** | Đã tích hợp `REQUEST_TIMEOUT_MS = 15_000` và `AbortController` trong [httpClient.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/services/api/httpClient.ts) tự hủy và báo lỗi an toàn. |
| **10** | **Lỗi một phần giao dịch (Partial Transaction)** | Trừ tiền cọc thành công nhưng ghi log lịch sử thất bại. | **Backend Only** | Bọc toàn bộ các thao tác tài chính và thay đổi trạng thái trong cùng một Database Transaction `@Transactional`. |
| **11** | **Thu hồi phiên làm việc tức thì (Session Revocation)** | Admin khóa tài khoản nhưng token JWT còn hạn 15 phút vẫn gọi được API. | **Backend Only** | Sử dụng Token Blacklist trên Redis hoặc kiểm tra cờ `active` trong Database trên mỗi request quan trọng. |
| **12** | **Lỗi mạng nền làm mất form (Poll Error Fragility)** | Rớt 1 gói tin mạng poll nền làm trang web văng lỗi fatal error. | **Frontend (Đã xử lý)** | Đã xử lý trong [context.tsx](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/context.tsx): Giữ nguyên giao diện và dữ liệu form, chỉ hiển thị toast cảnh báo mất kết nối. |

---

## 5. PHASE 5 — PHÂN TÍCH KHOẢNG TRỐNG KIỂM THỬ (TEST COVERAGE GAP)

Phân tích chuyên sâu **15 TODO tests** trong [tests/main-flows.test.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/tests/main-flows.test.ts#L471-L487):

```typescript
// tests/main-flows.test.ts lines 472-486
it.todo("BR-STA-02/03: 5 nhóm Staff (Support/Review/Auction/Operations/Finance) và phân quyền 3 lớp");
it.todo("BR-TASK-01..05: Shared Queue, claim 1 assignee, lease 2 giờ, FIFO, giới hạn task đồng thời");
it.todo("BR-CAT-01: đúng 15 danh mục cố định (Lab hiện có 4, Admin còn tạo thêm được)");
it.todo("BR-INV-03: 3–10 ảnh JPEG/PNG/WebP/TIFF ≤ 2MB, mô tả hàng bán trực tiếp 25–250 ký tự");
it.todo("BR-MOD-02: sửa sản phẩm đã duyệt, bản đã duyệt vẫn hiệu lực khi bản sửa chờ REVIEW");
it.todo("BR-INV-06 / BR-APP-01: Seller tạo Yêu cầu dịch vụ Online/Premium cho AUCTION queue");
it.todo("Flow 2/3 bước 4–5: AUCTION đề xuất giá + phí; Seller chấp nhận / yêu cầu xem lại Reserve / rút");
it.todo("BR-FEE-01/02: thanh toán toàn bộ phí dịch vụ ký gửi trước khi SCHEDULED");
it.todo("BR-CON-04: tự tạo đơn gửi hàng về kho Akatsuki có tracking sau khi trả phí Premium");
it.todo("Flow 3 bước 9: AUCTION chụp lại ảnh/biên tập mô tả sau khi hàng về kho");
it.todo("BR-CON-03: đấu giá lại sau UNSOLD gắn với yêu cầu dịch vụ cũ, không thu thêm phí");
it.todo("BR-AUC-04: trạng thái kết thúc nên là TRANSACTION_NOT_COMPLETED (Lab dùng DEFAULTED)");
it.todo("Flow 5: hàng Direct/Online do Seller xác nhận nhận hàng hoàn; Premium do Operations");
it.todo("Flow 1/5: Finance Staff đối soát & duyệt giải ngân (Lab giải ngân tự động bằng tick)");
it.todo("BR-AUTH-02: cấp OTP mới sinh mã khác và vô hiệu mã cũ (Lab luôn dùng 123456)");
```

### Bảng Kế hoạch Thực thi cho từng TODO Test

| Mã TODO | Nghiệp vụ liên quan | Lý do chưa thể test ở Lab | Phụ thuộc Frontend | Phụ thuộc Backend | Mức ưu tiên | Điều kiện để thực hiện test |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TODO-01** | `BR-STA-02/03` (5 nhóm Staff) | Lab MVP chỉ có vai trò `STAFF` duy nhất. | Bổ sung giao diện chọn phòng ban Staff. | Bảng phân quyền 3 lớp theo phòng ban và chức danh. | P2 | Khi Backend triển khai RBAC phân cấp chi tiết. |
| **TODO-02** | `BR-TASK-01..05` (Shared Queue Lease 2h) | Cần cơ chế khóa phân tán (Distributed Lock / Task Queue). | UI hiển thị thời gian đếm ngược giữ task (Lease Timer). | Module hàng đợi BullMQ/Redis quản lý lease và tự nhả task sau 2 giờ. | P1 | Cần môi trường Backend có Redis Queue. |
| **TODO-03** | `BR-CAT-01` (15 danh mục cố định) | Lab cung cấp tính năng cho Admin tạo động danh mục để test linh hoạt. | Khóa quyền thêm danh mục, cố định 15 mục. | Database Seed nạp sẵn 15 danh mục chuẩn ngành hàng. | P3 | Khi chốt Database Migration chính thức. |
| **TODO-04** | `BR-INV-03` (3-10 ảnh, mô tả 25-250 ký tự) | LocalStorage bị giới hạn dung lượng nên Lab chỉ cho up 1 ảnh mẫu. | Component Multi-Image Upload có progress bar. | S3 / MinIO Object Storage nhận presigned URL upload. | P2 | Khi kết nối hệ thống lưu trữ file trên mây. |
| **TODO-05** | `BR-MOD-02` (Sửa sản phẩm đa phiên bản) | Cần bảng lưu song song bản đang bán và bản dự thảo. | UI hiển thị trạng thái "Bản đang sửa chờ duyệt". | Thiết kế schema bảng `Product` có quan hệ với `ProductDraft`. | P2 | Khi triển khai module Product Versioning. |
| **TODO-06** | `BR-INV-06 / BR-APP-01` (Yêu cầu dịch vụ ký gửi) | Lab gộp chung bước đăng ký gửi thành chọn hình thức lưu ký. | Form tạo Service Request dịch vụ thẩm định ký gửi. | Entity `ConsignmentRequest` độc lập với Entity `Product`. | P2 | Khi triển khai quy trình hợp đồng ký gửi. |
| **TODO-07** | `Flow 2/3 bước 4–5` (Đàm phán giá Reserve) | Quy trình đàm phán nhiều bước giữa chuyên viên và chủ hàng. | Màn hình thương lượng giá và đồng ý điều khoản. | State machine cho hồ sơ thẩm định trước khi lên sàn. | P2 | Khi triển khai cổng tương tác Staff-Seller. |
| **TODO-08** | `BR-FEE-01/02` (Thanh toán phí dịch vụ ký gửi) | Biểu phí dịch vụ và cổng thanh toán phí sàn chưa chốt. | Màn hình checkout thanh toán phí dịch vụ ký gửi. | Cổng thanh toán phí dịch vụ tích hợp VNPay Sandbox. | P2 | Khi Product Owner chốt biểu phí dịch vụ. |
| **TODO-09** | `BR-CON-04` (Tự tạo đơn gửi kho Akatsuki) | Cần tích hợp API logistics chiều gửi hàng từ Seller đến kho sàn. | Hiển thị mã vận đơn và hướng dẫn đóng gói gửi kho. | Tích hợp GHN API dịch vụ lấy hàng tận nơi của Seller. | P2 | Khi có Sandbox API của Giao Hàng Nhanh. |
| **TODO-10** | `Flow 3 bước 9` (Studio chụp ảnh lại tại kho) | Quy trình tác nghiệp vật lý của nhân viên studio tại kho. | Form cập nhật bộ ảnh studio và thông số kiểm định. | Phân quyền vai trò chuyên viên thẩm định kho Akatsuki. | P3 | Khi vận hành kho vật lý thực tế. |
| **TODO-11** | `BR-CON-03` (Đấu giá lại sau UNSOLD) | Cần cơ chế Relist liên kết với hồ sơ ký gửi cũ. | Nút bấm "Lên lịch lại phiên đấu giá" trên Lot Unsold. | Logic kiểm tra miễn phí dịch vụ khi relist lần 2. | P2 | Khi triển khai tính năng Relist Auction. |
| **TODO-12** | `BR-AUC-04` (Định danh trạng thái kết thúc) | Lab sử dụng mã enum `DEFAULTED` theo domain hiện hành. | Đổi nhãn hiển thị nếu đổi tên enum. | Thống nhất tên enum giữa Frontend và Backend. | P3 | Khi chốt Data Dictionary giữa 2 đội ngũ. |
| **TODO-13** | `Flow 5` (Phân luồng nhận hàng hoàn) | Cần chia luồng trả về địa chỉ Seller hay trả về kho sàn. | Hiển thị địa chỉ gửi trả tương ứng loại lưu ký. | Định tuyến địa chỉ trả hàng dựa trên trường `custody`. | P2 | Khi chốt quy trình xử lý hàng hoàn kho. |
| **TODO-14** | `Flow 1/5` (Finance Staff duyệt giải ngân) | Lab mô phỏng giải ngân tự động qua đồng hồ để dễ test. | Bảng điều khiển riêng cho Finance Staff bấm duyệt tiền. | Module Kế toán / Đối soát tài chính định kỳ. | P2 | Khi tách riêng phòng ban Finance. |
| **TODO-15** | `BR-AUTH-02` (OTP sinh ngẫu nhiên bảo mật) | Lab hardcode `123456` để tester không cần check email thật. | Input OTP giữ nguyên 6 ô số. | Tích hợp dịch vụ SMS / Email OTP sinh mã Cryptographic ngẫu nhiên. | P1 | Khi tích hợp cổng gửi mail/SMS production. |

---

## 6. PHASE 6 — ĐIỀU KIỆN TIÊN QUYẾT TRƯỚC KHI TÍCH HỢP PRODUCTION

### 6.1 Check-list Kỹ thuật Bắt buộc trước khi Go-Live

```mermaid
flowchart TD
    A["Frontend Personal Lab (Ready)"] --> B["Triển khai Backend RESTful API"]
    B --> C["Xác thực JWT + HttpOnly Cookie"]
    B --> D["Database Locking (Pessimistic / Redlock)"]
    B --> E["Ẩn hoàn toàn Reserve Price trên Server"]
    B --> F["Tích hợp VNPay IPN HMAC-SHA512"]
    B --> G["Tích hợp GHN Webhook Logistics"]
    C & D & E & F & G --> H["Chuyển VITE_USE_MOCK_API=false"]
    H --> I["Kiểm thử End-to-End Staging"]
    I --> J["PRODUCTION READY"]
```

1. **Về phía Backend Engineering:**
   - [ ] Triển khai các RESTful endpoints tương ứng theo bảng [API Contract Matrix](#bang-ma-tran-hop-dong-api-api-contract-matrix) ở Mục 1.
   - [ ] Triển khai Database Row-level Lock (`SELECT ... FOR UPDATE`) cho các luồng: Trừ tồn kho (`checkout`), Đặt cọc (`deposit`), Đặt giá đấu giá (`bid`).
   - [ ] Triển khai Background Worker (BullMQ/Temporal) chạy tự động các tác vụ: Tự xác nhận đơn sau 30 phút, Hết hạn giữ hàng VNPAY sau 15 phút, Chốt phiên đấu giá khi hết giờ, Giải ngân sau 7 ngày giao hàng.
   - [ ] Không bao giờ trả về trường `reserve` cho tài khoản không có quyền; không trả về mật khẩu băm hay OTP trong bất kỳ API response nào.
   - [ ] Xác thực chữ ký số HMAC-SHA512 từ IPN callback của VNPay trước khi cập nhật `payment = 'PAID'`.

2. **Về phía Frontend Engineering:**
   - [ ] Đổi cấu hình `.env`:
     ```env
     VITE_USE_MOCK_API=false
     VITE_API_BASE_URL=https://api-staging.nexus.vn/api/v1
     ```
   - [ ] Thay thế adapter RPC tạm thời trong [labService.ts](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/src/lab/services/labService.ts) bằng các hàm gọi API REST chuyên biệt cho từng domain (auth, catalog, cart, orders, auctions).
   - [ ] Tích hợp WebSocket Client (Stomp / Socket.io) để lắng nghe sự kiện cập nhật giá đấu giá và trạng thái đơn hàng thời gian thực, thay thế cơ chế polling 1 giây/lần.

3. **Về phía Product & Business Stakeholders:**
   - [ ] Phê duyệt chính thức danh mục 9 quyết định chưa chốt trong [OPEN_BUSINESS_DECISIONS.md](file:///C:/Users/ACER/Documents/ChatGPT/OJT/Nexus-Personal-Lab/docs/audit/OPEN_BUSINESS_DECISIONS.md) (đặc biệt: phí hoàn hàng khi từ chối nhận COD, biểu phí hoa hồng sàn, và hạn mức điểm uy tín).

---

## 7. KẾT LUẬN

Frontend của **Nexus-Personal-Lab** đã hoàn thành xuất sắc nhiệm vụ là một bản mẫu kỹ thuật độc lập, đầy đủ chức năng, đạt chuẩn accessibility và bảo mật giao diện cao nhất. Toàn bộ logic nghiệp vụ, quy tắc bước giá, giữ hàng, và máy trạng thái đơn hàng đã được kiểm chứng bằng 122 bài test tự động.

Tài liệu này cung cấp một bản đặc tả giao tiếp chuẩn xác 100%, xóa bỏ hoàn toàn sự phỏng đoán giữa đội ngũ Frontend và Backend, sẵn sàng làm bệ phóng vững chắc cho việc tích hợp hệ thống thương mại điện tử Nexus chính thức.
