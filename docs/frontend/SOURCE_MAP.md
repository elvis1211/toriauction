# Source map Personal Lab

| File | Trách nhiệm | Route / kiểm chứng |
| --- | --- | --- |
| src/main.tsx | Bootstrap React root có teardown khi HMR | Không tạo root trùng |
| src/App.tsx | Router, providers, lazy Kage host và guards | Tất cả deep links |
| src/lab/Shell.tsx | Header/footer, menu mobile, role guard, công cụ Lab | `/`, `/seller`, `/staff`, `/admin` |
| src/lab/SafetyBoundary.tsx | Fallback lỗi render, cuộn về đầu trang | Điều hướng và recovery |
| src/lab/context.tsx | Hydrate store, polling/catch-up, mutation busy/error/toast | Reload/session |
| src/lab/store.ts | Context và hooks chia sẻ, tách khỏi Provider để HMR ổn định | useLab/useUser |
| src/lab/confirm.ts | Dialog xác nhận nội bộ, focus/cancel/cleanup | Cọc, reset, hủy, refund, thay quyền |
| src/lab/domain.ts | Types riêng từng trạng thái, Command union, stock/bid/balance selectors | Typecheck và unit tests |
| src/lab/engine.ts | Mock state machine, transaction clone, guards, audit, scheduler | tests/engine.test.ts, operations.test.ts |
| src/lab/seed.ts | Dữ liệu demo không dùng secrets hoặc Backend | Reset Lab |
| src/lab/services/labService.ts | LabApi, serial queue một tab, localStorage riêng, HTTP adapter | Mock mode flag |
| src/lab/ui.tsx | Badge, cards, dialog, countdown, upload, format | Design system |
| src/lab/pages/Discovery.tsx | Landing fallback, catalog, detail, hướng dẫn | `/`, `/products`, `/products/:id`, `/auctions`, `/about` |
| src/lab/pages/Auth.tsx | Login, register, OTP, profile, onboarding | `/login`, `/register`, `/verify-otp`, `/account` |
| src/lab/pages/Commerce.tsx | Cart, checkout, orders, cancel/return | `/cart`, `/checkout`, `/orders`, `/orders/:id` |
| src/lab/pages/Auctions.tsx | Bid/deposit/Buy Now/Winner, wallet/ledger | `/auctions/:id`, `/wallet` |
| src/lab/pages/Operations.tsx | Seller, Staff/CSKH, Admin, audit | `/seller`, `/staff`, `/admin` |
| src/lab/pages/KageReference.tsx | Kiểm kê và dev preview iframe canonical | `/kage-reference` |
| src/lab/pages/KageLanding.tsx | Host cinematic opaque sandbox, route bridge và fallback | `/` |
| public/landing-pages/kage-nexus.html | Nexus adaptation, giữ renderer Kage | Trang chủ mới |
| public/landing-pages/nexus-adaptation.css, nexus-bridge.js | Typography tiếng Việt, CTA, host/lifecycle boundary | Không sửa shader |
| public/fonts/be-vietnam-pro/* | Font local đã kiểm tra glyph, OFL | Toàn ứng dụng |
| src/lab/styles.css | Tokens green/lime/paper, responsive 560/800/1150px, reduced-motion | Desktop/mobile/keyboard |
| scripts/audit_sources.py | Chỉ đọc nguồn cũ, kiểm tra hash/Git, ghi báo cáo trong Lab | `python scripts/audit_sources.py` |

Không có import ngoài thư mục Lab. `.git` độc lập, không remote. Không cần Backend hoặc node_modules của Nexus cũ để chạy.
