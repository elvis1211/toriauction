# Kế hoạch triển khai theo phase

| Phase | Đầu ra | Điều kiện kiểm chứng |
| --- | --- | --- |
| 0 | Baseline Git/hash, đọc starter/spec/docs, audit source/asset | Không ghi Nexus cũ; path sibling rõ ràng |
| 1 | package/config mới, typed domain/mock/real, shared reuse, store riêng | Typecheck, chạy 5174 không Backend |
| 2 | Shell/design system/landing/auth/onboarding, Kage landing (`kage-nexus.html`) & canonical reference (`kage.html`) | CTA hoạt động, OTP/role guard, responsive; renderer Kage xác minh đầy đủ nguồn và assets (`VERIFIED_ORIGINAL_ASSET_READY`) |
| 3 | Marketplace/cart/checkout/order/cancel/return | VNPAY 15m/retry/attempts, COD, refund mô phỏng |
| 4 | Auction/bid/deposit/wallet/Winner | Step 5%, anti-sniping, Reserve, BuyNow, 24h, ledger idempotency, vòng đời tồn kho ký gửi |
| 5 | Seller/Staff/Admin | Two inventory, moderation, custody verification, confirmation 30m, shipping, SLA 48h/72h, return/settlement, account/category/audit |
| 6 | Unit/business/UI smoke/mobile/lint/build/safety | Báo cáo kết quả thực; phân biệt phần chưa kiểm chứng |

Thứ tự thực hiện theo các lát chạy được; không dùng hàng loạt ComingSoon pages. Mỗi phase sử dụng cùng domain state để dữ liệu xuyên vai trò.
