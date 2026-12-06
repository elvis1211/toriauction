# Ranh giới tích hợp Backend tương lai

Hiện tại mock-first; `.env` mới đặt `VITE_USE_MOCK_API=true`. Không endpoint nào của Nexus cũ cần hoạt động. `LabApi` có cùng chữ ký cho mock/real; UI không import engine hoặc fetch trực tiếp.

## Contract tạm của Lab adapter

| Method | Route tương đối với VITE_API_BASE_URL | Request | Response |
| --- | --- | --- | --- |
| GET | /lab/snapshot | Session cookie được Backend xác thực | State projection phù hợp quyền |
| POST | /lab/commands | Command discriminated union từ domain.ts | `{state, result?: string}` |
| — | reset | Chỉ mock | Không có reset Backend |

Đây là **contract đề xuất cho adapter Lab**, không phải API hiện có của Nexus nhóm. Khi nối Backend, thay real adapter bằng endpoint miền tương ứng (auth/catalog/cart/checkout/order/auction/deposit/wallet/moderation/admin) và mapping DTO mà không thay UI. Không gửi toàn bộ database cho mỗi client; State phải là projection đã lọc quyền, mật khẩu/OTP được bỏ (các field này chỉ tùy chọn cho seed mock).

## Backend bắt buộc đảm bảo

1. Authentication/OTP/reset/session thật; hash mật khẩu trên server, HttpOnly cookie hoặc cơ chế đã review. Snapshot không bao giờ trả password/OTP, session tùy ý hoặc danh sách người dùng trái quyền. Role guard trình duyệt chỉ là UX.
2. Transaction/locking stock: buyer + order/checkout + product + quantity + fixed expiresAt; owner retry được dùng reservation hiện có khi available=0. Không gia hạn khi retry. Hỗ trợ order idempotency keys ổn định khi mất kết nối.
3. VNPAY attempt reference, amount/currency/owner validation, ký callback, idempotent transition. Không cho client tự gửi PAID, shipping-delivered hoặc advance-clock trong production; các Command đó chỉ là thao tác simulator của mock.
4. Đối soát attempts chưa rõ trước release; callback đến sau stock release phải theo policy bù trừ được chốt. Không tự bán lại hàng hoặc ghi refund/paid hai lần.
5. Scheduler server: confirm30m với guard cancel pending/cancelled; expiry15m; auction close; payby24h; SLA48/72h; settlement7d. Thời gian server là nguồn sự thật. Close catch-up của mock dùng deadline phiên để không kéo dài hạn Winner vì mở tab muộn.
6. Refund unique theo payment/order/request, amount, reason, status, actor, timestamps, idempotencyKey; chỉ mô phỏng VNPAY sandbox. Deposit refund là ledger riêng.
7. Bid transaction một Winner, manual only, step/rounding, anti-sniping trên current deadline; deposit balance lock. Explicit Buy Now confirmation token; replay không gia hạn hoặc đóng lần nữa.
8. Shipping provider mapping: label/handoff/delivery tách rời; source event đã xác thực; identity seller và custody Nexus phù hợp. Return đầy đủ description/images/decision và điều kiện received trước refund.
9. Settlement atomic với dispute/refund. Record đã refund không được settled. Reputation event có unique reference, provenance nguyên nhân; lỗi nhà cung cấp không phạt Buyer/Seller.
10. Action permissions Staff/Admin phải được thống nhất trước production. Audit actor/time/reference/old-new state bất biến, notification liên quan được Backend tạo. Không log secrets/OTP.
11. Upload lưu object storage với type/size/content validation; mock data URL dưới800KB chỉ dùng Lab. Schema version/migration, DTO validation, pagination/filter, failure/loading states, observability và tests integration.

## Failure cases cần contract rõ

HTTP401 hết session,403 sai owner/action,404 không thấy,409 stock/status conflict,422 validation; payment UNKNOWN cần giữ attempt để reconciliation; callback success sau expiry đã release cần quyết định nghiệp vụ. Real adapter sẽ dùng ApiError/request tái sử dụng, UI hiển thị thông báo và không tự chuyển thành công khi API lỗi.

Không có claim về concurrency đa tab/máy, authorization thật, immutable audit hoặc chuyển tiền thực trong bản frontend này. Mock transaction clone và queue chỉ phục vụ kiểm thử trên một state trình duyệt.


## Contracts bổ sung sau audit

Command identity mang fullName/address/document/evidence; identityReview bắt buộc reason. sellerCancel và sellerCancelReview xử lý request/decision. returnSend lưu carrier/tracking/evidence trước returnReceived. winnerPay nhận result mock; winnerReconcile dành Staff xác minh PENDING. notificationRead chỉ cho recipient. reputationCase dành Staff đề xuất theo order/role/evidence; reputationReview dành Admin quyết định một lần. Đây là permission matrix Lab cần chốt trước production. API thật phải lưu chứng cứ riêng có ACL, xác minh callback provider và khóa transaction; không tin payload result từ client.
