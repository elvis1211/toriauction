# Ma trận reuse / refactor

Các đường dẫn nguồn trong bảng tương đối với `Nexus/frontend`; đích tương đối với `Nexus-Personal-Lab`.

| Phân loại | Source | Target | Thực hiện |
| --- | --- | --- | --- |
| REUSE | src/utils/format.ts | src/utils/format.ts | Sao chép; formatter VND dùng trong toàn UI; định dạng lại source |
| REUSE | src/hooks/useNow.ts | src/hooks/useNow.ts | Hook thời gian có cleanup, giữ trong bộ shared hooks |
| REFACTOR | src/components/common/ProductImage.tsx | src/components/common/ProductImage.tsx | Sao chép xử lý ảnh lỗi; thay Tailwind class bằng `.product-image`, dùng trong catalog/detail |
| REUSE | src/services/api/httpClient.ts | src/services/api/httpClient.ts | Sao chép request/parse lỗi/refresh; real adapter sử dụng, mock không gọi HTTP |
| REUSE | src/services/apiError.ts | src/services/apiError.ts | Sao chép typed error và thông báo |
| REUSE | src/services/config.ts | src/services/config.ts | Giữ flag adapter; cấu hình .env hoàn toàn mới, base `/api/lab/v1` |
| REUSE | src/assets/guest/*.jpg | public/images/*.jpg | Bốn ảnh sản phẩm cục bộ, không import sang source cũ |
| REUSE | public/cart-watch.svg, cart-ring.svg | public/cart-watch.svg, cart-ring.svg | Tài nguyên minh họa và chứng cứ kiểm thử |
| REFACTOR | src/services/*Service.ts | src/lab/services/labService.ts | Giữ pattern typed mock/real adapters, thay state bằng store Lab riêng |
| REFACTOR | router.tsx, RoleHomeRoutes.tsx | src/main.tsx, src/lab/Shell.tsx | React Router và guards, thêm role Staff/Admin, public catalog, protected ownership |
| REBUILD | pages/HomePage, GuestHomePage, layout/* | src/lab/pages/Discovery.tsx, Shell.tsx, styles.css | Landing Nexus fallback (`/landing-fallback`), design system thống nhất, responsive |
| REBUILD | pages/Login/Register/VerifyOtp | src/lab/pages/Auth.tsx | Form Việt, OTP/đăng ký cùng store Lab, tài khoản demo |
| REBUILD | CartPage, PaymentPage, BuyerWalletPage | Commerce.tsx, Auctions.tsx, engine.ts | Loại dependency Backend cũ; giữ stock, attempts, cọc, refund và wallet nhất quán |
| REBUILD | seller pages/components | Operations.tsx | Hai kho, moderation, Seller xác nhận/fulfillment, Staff định giá/lịch/xác nhận kho |
| MISSING → IMPLEMENTED | Không có route Staff/Admin/Order đầy đủ | Operations.tsx, Commerce.tsx, domain.ts, engine.ts | Workspaces, đơn, hậu mãi, audit, quản trị |
| OBSOLETE FOR LAB | autoBidService, api/autoBidApi, mock-api/autoBidMock | Không sao chép | Manual Bid theo v0.4 |
| REUSE BYTE-EXACT | Starter references/kage-original/kage.html | references/kage-original/kage.html và public/landing-pages/kage.html | Hash SHA-256 trùng khớp; toàn bộ assets local trong `secret-pathways-assets/` đã xác minh (`VERIFIED_ORIGINAL_ASSET_READY`); bản Nexus adaptation tách riêng tại `public/landing-pages/kage-nexus.html` |

Không sao chép pages cũ nguyên trạng vì chúng kéo theo auth/state, CSS Tailwind, mocks cũ và các assumptions chưa đúng v0.4. Chi tiết đối chiếu source-to-feature ở `SOURCE_MAP.md` và chỉ mục JSON toàn source.
