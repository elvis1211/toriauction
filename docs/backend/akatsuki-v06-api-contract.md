# AKATSUKI v0.6 — ĐẶC TẢ HỢP ĐỒNG API TOÀN DIỆN (FULL API CONTRACT SPECIFICATION)

**Dự án**: Nexus-Personal-Lab (Akatsuki Business Specification v0.6)  
**Phiên bản API**: `v1`  
**Ngày ban hành**: 11/11/2026  
**Định dạng dữ liệu**: JSON (`Content-Type: application/json; charset=UTF-8`)  
**Cơ chế xác thực**: Stateless Bearer JWT (`Authorization: Bearer <access_token>`) & HttpOnly Cookie (`nexus_refresh_token`)  
**Chuẩn đóng gói**:
- Thành công: `ApiResponse<T>` (`success: true`, `data: T`, `message: string`, `timestamp: ISO-8601`, `correlationId: UUID`)
- Lỗi: `ErrorResponse` (`status: int`, `code: string`, `message: string`, `details: list`, `timestamp: ISO-8601`, `correlationId: UUID`)

---

## 1. PHÂN HỆ XÁC THỰC & NGƯỜI DÙNG (AUTH & USER MANAGEMENT)

| Method | Endpoint | Quyền hạn (Security) | Payload (Request Body) | Phản hồi (Response Body) | Mã lỗi chính | Business Rule tham chiếu |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | `{ fullName, email, password, phoneNumber? }` | `ApiResponse<String>` | `400 INVALID_REQUEST_PAYLOAD`<br>`409 USER_ALREADY_EXISTS` | BR-ACC-01 (Đăng ký tài khoản Buyer, sinh OTP 6 số ngẫu nhiên) |
| `POST` | `/api/v1/auth/verify-otp` | Public | `{ email, otpCode }` | `ApiResponse<String>` | `400 OTP_INVALID_OR_EXPIRED`<br>`400 MAX_OTP_ATTEMPTS_EXCEEDED` | BR-ACC-01 (Xác minh OTP kích hoạt tài khoản) |
| `POST` | `/api/v1/auth/resend-otp` | Public | `{ email }` | `ApiResponse<String>` | `429 OTP_COOLDOWN_ACTIVE` | BR-ACC-01 (Gửi lại OTP có cooldown 60s) |
| `POST` | `/api/v1/auth/login` | Public | `{ email, password }` | `ApiResponse<AuthResponse>` + `Set-Cookie` | `401 INVALID_CREDENTIALS`<br>`403 ACCOUNT_NOT_VERIFIED`<br>`403 ACCOUNT_INACTIVE` | BR-ACC-01 (Đăng nhập, cấp JWT 15m & Refresh Token Cookie 7d) |
| `POST` | `/api/v1/auth/refresh` | Public (với Cookie) | Trình duyệt gửi Cookie `nexus_refresh_token` | `ApiResponse<AuthResponse>` + `Set-Cookie` | `401 UNAUTHORIZED`<br>`401 TOKEN_REUSE_DETECTED` | Token Rotation & Breach Detection |
| `POST` | `/api/v1/auth/logout` | Authenticated | Trình duyệt gửi Cookie | `ApiResponse<String>` + `Set-Cookie (Max-Age=0)` | `401 UNAUTHORIZED` | Hủy session và thu hồi token tức thời |
| `GET` | `/api/v1/users/me` | Authenticated | Không | `ApiResponse<UserProfileDTO>` | `401 UNAUTHORIZED` | Lấy thông tin cá nhân và quyền hạn |
| `PATCH` | `/api/v1/users/{id}/active` | `hasRole('ADMIN')` | `{ active: boolean }` | `ApiResponse<String>` | `403 ACCESS_DENIED`<br>`404 RESOURCE_NOT_FOUND` | Khóa/Mở khóa tài khoản, thu hồi mọi phiên làm việc |

---

## 2. PHÂN HỆ HÀNG ĐỢI CHUNG & QUẢN LÝ TASK (STAFF SHARED TASK QUEUE)

| Method | Endpoint | Quyền hạn (Security) | Payload (Request Body) | Phản hồi (Response Body) | Mã lỗi chính | Business Rule tham chiếu |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/staff/tasks/queue` | `hasAnyRole('STAFF','ADMIN')` | Query: `group` (SUPPORT, REVIEW, AUCTION, OPERATIONS, FINANCE), `page`, `size` | `ApiResponse<Page<StaffTaskDTO>>` | `403 ACCESS_DENIED` | BR-TSK-01 (Xem hàng đợi nhiệm vụ PENDING theo nhóm chuyên môn) |
| `GET` | `/api/v1/staff/tasks/my-active` | `hasAnyRole('STAFF','ADMIN')` | Không | `ApiResponse<List<StaffTaskDTO>>` | `403 ACCESS_DENIED` | V06-TASK-02 (Xem nhiệm vụ đang xử lý của cá nhân) |
| `POST` | `/api/v1/staff/tasks/{id}/claim` | `hasAnyRole('STAFF','ADMIN')` | Không | `ApiResponse<TaskClaimResponseDTO>` | `409 TASK_ALREADY_CLAIMED`<br>`400 CONCURRENT_TASK_LIMIT_EXCEEDED`<br>`403 ACCESS_DENIED` | BR-TSK-01, V06-TASK-01 (Tiếp nhận nhiệm vụ, chống double-claim, cấp lease 120 phút) |
| `POST` | `/api/v1/staff/tasks/{id}/release` | `hasAnyRole('STAFF','ADMIN')` | `{ reason?: string }` | `ApiResponse<String>` | `403 ACCESS_DENIED`<br>`404 RESOURCE_NOT_FOUND` | BR-TSK-01 (Trả nhiệm vụ về hàng đợi, chuyển status RELEASED) |
| `POST` | `/api/v1/staff/tasks/{id}/resolve` | `hasAnyRole('STAFF','ADMIN')` | `{ action: string, note: string }` | `ApiResponse<StaffTaskDTO>` | `400 TASK_LEASE_EXPIRED`<br>`403 ACCESS_DENIED` | BR-TSK-02 (Hoàn tất task, chặn submit khi lease hết hạn) |
| `POST` | `/api/v1/staff/tasks/{id}/reassign` | `hasRole('ADMIN')` | `{ targetUserId: string, reason: string }` | `ApiResponse<String>` | `403 ACCESS_DENIED`<br>`404 RESOURCE_NOT_FOUND` | Điều phối chuyển giao nhiệm vụ, lưu audit history |

---

## 3. PHÂN HỆ SẢN PHẨM, KHO VÀ REVISION (CATALOG, INVENTORY & REVISIONS)

| Method | Endpoint | Quyền hạn (Security) | Payload (Request Body) | Phản hồi (Response Body) | Mã lỗi chính | Business Rule tham chiếu |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/catalog/categories` | Public | Không | `ApiResponse<List<CategoryDTO>>` | Không | BR-CAT-01 (Danh sách 15 danh mục hệ thống chuẩn v0.6) |
| `GET` | `/api/v1/catalog/products` | Public | Query: `category`, `search`, `page`, `size` | `ApiResponse<Page<ProductDTO>>` | Không | Chỉ trả về sản phẩm `FIXED` đã `APPROVED` và không `PAUSED` |
| `POST` | `/api/v1/seller/products` | `hasRole('SELLER')` | `{ name, categoryId, kind, description, images (3-10), price, conditionGrade, serialNumber? }` | `ApiResponse<ProductDTO>` | `400 INVALID_REQUEST_PAYLOAD`<br>`403 ACCESS_DENIED` | BR-INV-01, BR-ITM-01 (Tạo sản phẩm vào Kho Bày Bán hoặc Kho Ký Gửi) |
| `POST` | `/api/v1/seller/products/{id}/revisions` | `hasRole('SELLER')` | `{ name, description, images, price, conditionGrade }` | `ApiResponse<ProductRevisionDTO>` | `400 INVALID_REQUEST_PAYLOAD`<br>`404 RESOURCE_NOT_FOUND` | BR-REV-01 (Tạo bản sửa đổi quan trọng, chờ REVIEW duyệt riêng) |
| `PATCH` | `/api/v1/seller/products/{id}/pause` | `hasRole('SELLER')` | `{ paused: boolean }` | `ApiResponse<ProductDTO>` | `404 RESOURCE_NOT_FOUND` | BR-ITM-01 (Tạm dừng bán mà không ảnh hưởng đơn đang xử lý) |

---

## 4. PHÂN HỆ KÝ GỬI & ĐỀ XUẤT ĐẤU GIÁ (ONLINE & PREMIUM CONSIGNMENT)

| Method | Endpoint | Quyền hạn (Security) | Payload (Request Body) | Phản hồi (Response Body) | Mã lỗi chính | Business Rule tham chiếu |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/consignment/requests` | `hasRole('SELLER')` | `{ productId, serviceType: "ONLINE" \| "PREMIUM", targetPrice, notes? }` | `ApiResponse<ConsignmentRequestDTO>` | `400 PRODUCT_NOT_APPROVED`<br>`409 CONSIGNMENT_ALREADY_EXISTS` | BR-CON-01 (Tiền điều kiện: Sản phẩm phải qua REVIEW duyệt trước khi gửi AUCTION) |
| `POST` | `/api/v1/staff/auctions/proposals` | `hasAuthority('CONSIGNMENT_APPRAISE')` | `{ consignmentRequestId, marketValuation, startingPrice, reservePrice, buyNowPrice?, serviceFee, appraiserNotes }` | `ApiResponse<AppraisalProposalDTO>` | `400 INVALID_REQUEST_PAYLOAD`<br>`403 ACCESS_DENIED` | BR-CON-02 (Auction Staff lập đề xuất giá phiên có version) |
| `POST` | `/api/v1/seller/consignment/proposals/{id}/respond` | `hasRole('SELLER')` | `{ accepted: boolean, feedback?: string }` | `ApiResponse<String>` | `400 PROPOSAL_EXPIRED`<br>`403 ACCESS_DENIED` | BR-CON-02 (Seller chấp thuận hoặc yêu cầu xem xét lại Reserve) |
| `POST` | `/api/v1/consignment/{id}/pay-fee` | `hasRole('SELLER')` | `{ paymentMethod: "WALLET" \| "VNPAY_SANDBOX" }` | `ApiResponse<ServiceFeePaymentDTO>` | `402 INSUFFICIENT_AVAILABLE_BALANCE`<br>`400 INVALID_REQUEST_PAYLOAD` | BR-CON-03 (Bắt buộc thanh toán toàn bộ phí ký gửi trước khi lên lịch) |
| `POST` | `/api/v1/staff/auctions/{id}/schedule` | `hasAuthority('AUCTION_SCHEDULE_MANAGE')` | `{ opensAt, endsAt }` | `ApiResponse<AuctionDTO>` | `400 FEE_NOT_PAID`<br>`403 ACCESS_DENIED` | BR-CON-03 (Hoàn thiện cấu hình và lên lịch phiên SCHEDULED) |
| `POST` | `/api/v1/seller/auctions/{id}/relist` | `hasRole('SELLER')` | `{ targetPrice? }` | `ApiResponse<ConsignmentRequestDTO>` | `400 AUCTION_NOT_UNSOLD` | BR-CON-04 (Phiên UNSOLD cho phép đấu giá lại KHÔNG thu thêm phí ký gửi) |

---

## 5. PHÂN HỆ KHO VẬT LÝ AKATSUKI (OPERATIONS & PHYSICAL WAREHOUSE)

| Method | Endpoint | Quyền hạn (Security) | Payload (Request Body) | Phản hồi (Response Body) | Mã lỗi chính | Business Rule tham chiếu |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/operations/warehouse/receipts` | `hasAuthority('WAREHOUSE_RECEIVE')` | `{ consignmentRequestId, conditionGrade, conditionNotes, accessoriesNotes, photoEvidenceUrls }` | `ApiResponse<WarehouseReceiptDTO>` | `400 INVALID_REQUEST_PAYLOAD`<br>`403 ACCESS_DENIED` | BR-PRM-02 (Operations nhận hàng Premium, kiểm tra thực tế, lập biên bản nhập kho) |
| `POST` | `/api/v1/operations/warehouse/movements` | `hasAnyAuthority('WAREHOUSE_RELEASE_TO_BUYER','WAREHOUSE_RELEASE_TO_SELLER')` | `{ productId, movementType, referenceId, trackingNumber, carrier, notes }` | `ApiResponse<WarehouseMovementDTO>` | `400 ORDER_NOT_SETTLED`<br>`403 ACCESS_DENIED` | BR-PRM-02, BR-OPS-03 (Xuất kho giao Buyer hoặc xuất trả Seller) |

---

## 6. PHÂN HỆ ĐẤU GIÁ & ĐẶT GIÁ (AUCTIONS & BIDDING ENGINE)

| Method | Endpoint | Quyền hạn (Security) | Payload (Request Body) | Phản hồi (Response Body) | Mã lỗi chính | Business Rule tham chiếu |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/auctions/{id}/deposit` | `hasRole('BUYER')` | Không | `ApiResponse<DepositDTO>` | `402 INSUFFICIENT_AVAILABLE_BALANCE`<br>`400 ALREADY_DEPOSITED` | BR-DEP-01 (Khóa cọc 10% Starting Price để tham gia đấu giá) |
| `POST` | `/api/v1/auctions/{id}/bids` | `hasRole('BUYER')` | `{ amount, idempotencyKey }` | `ApiResponse<BidDTO>` | `400 BID_AMOUNT_BELOW_MINIMUM`<br>`400 BID_UNIT_STEP_MISMATCH`<br>`403 SHILL_BIDDING_FORBIDDEN`<br>`409 HIGHEST_BIDDER_CANNOT_OUTBID_SELF` | BR-AUC-01, BR-BID-01, BR-BID-02 (Manual bid duy nhất, anti-sniping +3 phút nếu trong 10 phút cuối) |
| `POST` | `/api/v1/auctions/{id}/buy-now` | `hasRole('BUYER')` | `{ idempotencyKey }` | `ApiResponse<AuctionDTO>` | `400 BUY_NOW_UNAVAILABLE`<br>`403 SHILL_BIDDING_FORBIDDEN` | BR-BID-03 (Buy Now hợp lệ lập tức kết thúc phiên dứt điểm) |
| `POST` | `/api/v1/auctions/{id}/settle` | `hasRole('BUYER')` | `{ paymentMethod, shippingAddress, recipientPhone }` | `ApiResponse<OrderDTO>` | `400 NOT_WINNER`<br>`409 WINNER_PAYMENT_DEADLINE_EXPIRED` | BR-AUC-03 (Winner có 24h thanh toán phần tiền còn lại) |
| `POST` | `/api/v1/staff/auctions/{id}/cancel` | `hasAuthority('AUCTION_CANCEL')` | `{ reason: string, evidenceUrl: string }` | `ApiResponse<String>` | `403 ACCESS_DENIED`<br>`400 INVALID_REQUEST_PAYLOAD` | BR-STA-03, V06-STA-04 (Hủy phiên vi phạm, bắt buộc lý do/bằng chứng) |

---

## 7. PHÂN HỆ ĐƠN HÀNG, ĐỔI TRẢ & TÀI CHÍNH (ORDERS, RETURNS & FINANCE)

| Method | Endpoint | Quyền hạn (Security) | Payload (Request Body) | Phản hồi (Response Body) | Mã lỗi chính | Business Rule tham chiếu |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/orders/checkout` | `hasRole('BUYER')` | `{ items, paymentMethod: "VNPAY" \| "COD", shippingAddress, recipientPhone, key }` | `ApiResponse<OrderDTO>` | `409 OUT_OF_STOCK`<br>`403 SELF_PURCHASE_FORBIDDEN` | BR-ORD-01 (VNPAY giữ tồn kho 15 phút, COD chờ Seller duyệt) |
| `POST` | `/api/v1/seller/orders/{id}/confirm` | `hasRole('SELLER')` | Không | `ApiResponse<OrderDTO>` | `400 ORDER_ALREADY_CONFIRMED`<br>`403 NOT_ORDER_SELLER` | BR-ORD-02 (Seller xác nhận trong 30 phút, sau 30 phút Auto-Confirm) |
| `POST` | `/api/v1/orders/{id}/return` | `hasRole('BUYER')` | `{ reason, description, evidenceUrls }` | `ApiResponse<ReturnRecordDTO>` | `400 RETURN_WINDOW_EXPIRED`<br>`400 INVALID_RETURN_REASON` | BR-RET-01, BR-RET-02 (Cửa sổ khiếu nại 7 ngày tính từ lúc DELIVERED) |
| `POST` | `/api/v1/finance/payouts/{id}/approve` | `hasAuthority('PAYOUT_APPROVE')` | `{ notes?: string }` | `ApiResponse<PayoutRecordDTO>` | `400 PAYOUT_HOLD_ACTIVE`<br>`409 DISPUTE_LOCKED`<br>`403 ACCESS_DENIED` | BR-FIN-01, BR-FIN-02 (Giữ tiền 7 ngày; mở dispute lập tức đóng băng giải ngân) |
| `POST` | `/api/v1/finance/reconcile-cod` | `hasAuthority('PAYMENT_RECONCILE')` | `{ orderId, collectedAmount, bankTransferRef }` | `ApiResponse<ReconciliationRecordDTO>` | `400 DISCREPANCY_DETECTED`<br>`403 ACCESS_DENIED` | BR-FIN-02 (Bắt buộc đối soát tiền thu hộ COD trước khi giải ngân) |
