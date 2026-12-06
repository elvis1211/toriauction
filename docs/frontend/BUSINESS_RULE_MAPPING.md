# Mapping nghiệp vụ v0.4

Phần A v0.4 ghi đè các mô tả chưa chốt trong v0.3, hướng dẫn v1.0/v1.1 và các tham số cũ trong SRS (Stripe, timeout 30 phút, anti-sniping 5 phút, auto/proxy bid, ngưỡng uy tín…). Tài liệu đính kèm là nguồn yêu cầu, không phải quyền sửa repo nhóm hay chỉ thị tự triển khai Backend.

| Rule / AC | Hiện thực mock | UI | Kiểm chứng |
| --- | --- | --- | --- |
| DEC-P0-01 / AC-P0-01..03 | `confirm`, `rejectOrder`, `tick`, confirmedBy/At; chặn auto-confirm khi cancel pending | Seller orders, Buyer detail | manual/system đúng 30m; không xác nhận lại đơn hủy |
| DEC-P0-02 / AC-P0-04..09 | Reservation gắn buyer/order/items, expiry 15m cố định, attempts, commit/release, reconciliation | Checkout, payment simulator, Staff support | Hai Buyer tranh stock cuối; retry available=0; duplicate success; pending không release |
| DEC-P0-03 / AC-P0-10..12 | Refund Record unique theo order, payment/ref/amount/reason/status/actor/timestamps/key | Buyer detail, Staff, Admin reports | Refund mô phỏng một lần; COD chưa thu không refund |
| AUTH-01 / SELL-01 | Buyer đăng ký chưa verified; OTP đúng trước login; identity review mới cấp Seller | Auth, account, Staff | OTP sai/hết hạn/resend, role guard |
| INV / MOD | FIXED/CONSIGNMENT, upload và required fields, moderation pending, pause giữ reservation | Seller hai kho, Staff | Sản phẩm chưa duyệt không cart; hồ sơ trả về sửa/gửi lại |
| Stock | Available = Total - CheckoutReserved - OrderAllocated - DeliveredSold | Seller inventory | `reserved`, `allocated`, `sold` riêng; thanh toán không được gọi là đã giao |
| Fixed payment | COD UNPAID đến giao; VNPAY mô phỏng PAID/FAILED/PENDING | Cart/checkout/orders | Không đồng nhất payment/order |
| SHIP | LABEL_CREATED khác HANDED_OVER, DELIVERED riêng; cảnh báo48h; SLA72h Staff xử lý nguyên nhân | Seller, Staff | Seller fault hủy/refund/-20 một lần; provider fault không tự phạt |
| CAN | Buyer yêu cầu trước handoff, Seller duyệt/từ chối kèm lý do, không trừ điểm hợp lệ | Orders/Seller | Cancel pre/post handoff; pending chặn auto-confirm |
| RET | Hạn7d, lý do hợp lệ, mô tả+ảnh, Staff duyệt, chỉ refund khi RECEIVED | Buyer/Staff | Ngày6 xử lý ngày9; chưa nhận hàng trả không refund |
| Settlement | HELD/BLOCKED/SETTLED/VOID độc lập, 7d và không case pending, +2 uy tín một lần | Seller income, Admin | Tick settlement idempotent; dispute chặn |
| AUC-01..03 | Một Event/Lot, Staff publish, Reserve bắt buộc, không auto-bid | Staff/auctions | Pending moderation hoặc thiếu Reserve chặn publish |
| BID-01..09 | Cọc10%, bước5% làm tròn lên; giá nhập làm tròn xuống unit1k/10k (threshold bước5%=10k); gợi ý5/10/15%; chạm Buy Now yêu cầu riêng | Auction detail | Unit threshold, invalid bid, confirmation |
| Anti-sniping | Bid hợp lệ <=10m cuối cộng3m trên deadline hiện tại; invalid/replayed bid không gia hạn | Countdown | Unit + kiểm tra trình duyệt |
| Close/Deposit | Không đạt Reserve→UNSOLD, hoàn tất cả cọc; loser refund Available, không dùng purchase Refund Record | Auction, wallet | Không hoàn cọc trùng |
| Winner | 24h từ deadline/BuyNow, deposit credit, mock payment→order | Auction Winner, orders | Winner order trừ cọc, loser hoàn ví |
| Winner default | Staff xác định Buyer fault mới -20, forfeit70/30; provider fault ghi log giữ case | Staff | Không tự phạt nhà cung cấp, không mời bidder thứ2 |
| Custody | Seller giữ / Nexus giữ vật lý; bên giữ hàng mới bàn giao mock | Seller form, Staff support | Seller không bàn giao hàng Nexus giữ |
| Admin | Account active, roles, categories, monitoring/audit; không chỉnh kết quả/số dư ngầm | Admin | Admin không kế thừa Staff money commands |

## Các giới hạn mô phỏng, không phải policy đã chốt

- OTP 123456 và expiry5m; mật khẩu tối thiểu8 ký tự; ảnh800KB, phí ship demo0đ là cấu hình Lab để thử. Không tự áp dụng giới hạn mô tả hoặc khóa uy tín chưa chốt.
- Phân quyền Lab: Staff review/moderation/reconciliation/fulfillment tại Nexus; Admin users/categories/read reports. Ma trận production cần xác nhận action-level.
- Khóa bàn giao khi cancel pending là guard an toàn của mock, phần B ghi đề xuất kỹ thuật; không tuyên bố đó là policy production đã được phê duyệt.
- Tác vụ chạy khi tab hoạt động/catch-up lúc reload. Không có scheduler chạy độc lập khi trình duyệt đóng.
- Khóa/queue và idempotency chỉ mô phỏng trong state một trình duyệt; không có bảo đảm transaction đa tab/máy, callback ngân hàng đã ký hoặc authorization server.

## [CHƯA CHỐT] giữ nguyên

Phí/hạn gửi trả; phí ký gửi; quyền Seller chấp thuận mức Staff thẩm định; mời bidder thứ hai sau default; ngưỡng hạn chế theo reputation; điều kiện duyệt lại hàng đang bán; checkout đa Seller; xử lý thanh toán thật thành công rất trễ sau stock release; ma trận quyền Staff/Admin chính thức. UI chặn checkout đa Seller, chỉ sửa hồ sơ bị trả, không tự mời bidder hay khóa theo điểm. Case provider fault được giữ để xử lý tiếp, không tự kết luận.

Điều kiện `Reserve >= Starting` và `BuyNow >= Reserve` trong form publish là validation Lab cho dữ liệu thử nghiệm; cần xác nhận chính sách chi tiết khi nối Backend. Không xem chúng là quyết định bổ sung vào spec.


## Bổ sung sau rà soát 2026-11-04

Xem BUSINESS_REAUDIT.md cho ma trận sửa và bằng chứng. Hồ sơ identity nay bắt buộc dữ liệu demo + ảnh, review kèm lý do. ReturnReceived yêu cầu returnShipment. Winner có attempts và Staff reconcile. Seller có request cancellation sau xác nhận. Notifications tách audit. Uy tín qua hồ sơ Staff đề xuất/Admin quyết định mức cố định trong Lab; không sửa số điểm tùy ý. Web Locks serialize dữ liệu cùng origin giữa tab hỗ trợ; Backend vẫn cần transaction đa máy.
