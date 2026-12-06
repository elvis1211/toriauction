# Kage / Nexus — tích hợp renderer thật và font tiếng Việt

## Nguồn xác minh

Người dùng cung cấp trang `https://threeui.com/landing-pages/kage-landing-page`. DOM của trang công khai chỉ ra iframe `/landing-pages/kage.html`. Từ chính HTML đó, xác định đúng hai dependency tương đối: `secret-pathways-assets/fonts.css` và `secret-pathways-assets/three.min.js`.

HTML tải từ site khớp **toàn bộ nội dung** bản người dùng gửi sau chuẩn hóa newline. Hash bytes bản site `da0df3a0f9245e369d1c25e452fbc959aaaee21cb98b08115027c4a040c9531c`; canonical do người dùng cung cấp vẫn `a02fb514b62be60051d526ca30a328f76efad5ef538be1818783d72ff24f8852`. Không lấy Three.js ngẫu nhiên từ CDN.

Runtime chính xác: Three.js r149,608.081 bytes, SHA-256 `8a5f7249903b54d30f79f708699d2fed2d6a1d0741a4cd41377d1f01bb5a2271`. Fonts.css gốc SHA-256 `16b7c4c484f659486d09e44d1a415508e2d229765da0f3be78966a22cf2a73bb`. Toàn bộ14 WebP và7 font gốc đã tải theo đúng URL trong source/CSS. Manifest chứa URL,file,bytes,hash từng tài nguyên. Source/canonical được giữ; không thêm audio.

## Cấu trúc thay đổi

- `/`: iframe host lazy-loaded `KageLanding.tsx`, toàn màn hình, không đặt header/footer xanh cũ đè lên cinematic scene.
- `public/landing-pages/kage-nexus.html`: bản phái sinh riêng; `build_kage_nexus.py` tạo từ canonical, không sửa source gốc.
- Giữ toàn bộ renderer/shader/geometry, camera/scroll choreography, mưa/lá/sương/ánh sáng, multi-pass, grain/vignette, card cloth/pointer, mobile menu và các chương gốc.
- Chỉ các chuỗi wordmark/font/rail accessibility labels đổi trong script renderer: KAGE→NEXUS, font Wordmark→Nexus Wordmark, tên rail tiếng Việt. Integrity test so sánh toàn bộ script sau đúng các phép thay được liệt kê.
- Nội dung HTML sang Nexus, CTA Marketplace/Auction/Login/Register hoạt động, bộ sưu tập/các chương vẫn cuộn và tương tác như source. Diff copy chi tiết trong `kage-adaptation-copy.json`.
- URL ảnh/CSS/font trong adaptation được local hóa; canonical vẫn byte-exact (vẫn giữ URL source gốc để đối chiếu).
- `nexus-adaptation.css` chỉnh typography/dấu tiếng Việt, khoảng chữ/line-height, CTA và header account. Không vẽ lại 3D bằng CSS hoặc shader gần giống.
- `nexus-bridge.js` là lớp ranh giới host: chuyển route qua postMessage, báo ready/fallback/context-loss; không đổi thuật toán renderer.
- `/landing-fallback`: giao diện đơn giản trước đây, dùng khi thiết bị không hỗ trợ WebGL. `/kage-reference`: kiểm kê và preview canonical ở development.

## Typography

Be Vietnam Pro300/400/500/600/700, self-host WOFF2, có OFL. FontTools đọc cmap từ **font thực**: đủ toàn bộ U+1EA0..U+1EF9 cùng Ă/Â/Ê/Ô/Ơ/Ư/Đ hoa-thường và N/E/X/U/S. Báo cáo/hash file tại `vietnamese-font-audit.json`. Dùng font đồng nhất cho body/headings/forms toàn ứng dụng; bỏ serif italic không nhất quán ở fallback/auth. Wordmark canvas dùng alias600 cùng family đầy đủ glyph, không dùng subset cũ chỉ dành cho KAGE.

## Sandbox / lifecycle

Iframe `sandbox="allow-scripts"`, không `allow-same-origin`, không quyền top navigation/popups/forms. Parent kiểm tra đúng `event.source`, opaque origin`null`, channel ngẫu nhiên và allowlist route. Renderer không truy cập state/localStorage của Lab. CORS chỉ cho tài nguyên công khai: dev/preview đã cấu hình, `_headers` cho hosting tương thích; hosting khác cần rule tương đương.

Khi đổi route, iframe được unmount, listener message của host được gỡ. Bridge có pagehide cleanup: observer disconnect, geometry/material/texture dispose, renderer.dispose và forceContextLoss; document iframe bị hủy cùng RAF/listener riêng. Source gốc đã pause/resume theo visibility và honor reduced-motion. Context-loss/restored gửi status cho host để hiển thị đường vào giao diện đọc được.

## Kiểm thử thực

- Mở cả trang ThreeUI tham chiếu và Nexus; screenshot thấy cùng cảnh đền, cổng đỏ, trăng đỏ, sương/lá, chữ lớn và bố cục cinematic. Nexus có copy/wordmark mới.
- Desktop renderer hoạt động; lượt console được kiểm tra không có error/warn.
- CTA “Vào Marketplace” trong iframe chuyển parent sang `/products`; routeunmount bỏ iframe, UI tiếp tục chạy.
- Marketplace computed body/heading font là Be Vietnam Pro, `document.fonts.check` với mẫu tiếng Việt=true.
- Mobile390×844: header/menu hiển thị, title/dấu Việt đọc được, CTA không tràn, nav đến Bộ sưu tập đóng menu/cuộn đúng chương; foreground và card scene gốc hoạt động.
- Mobile document clientWidth375 và scrollWidth375; canvas chính backing487×1055 tại kích thước viewport đã thử, không tràn ngang.
- 52/52 Vitest tests đạt, gồm4 tests mới bảo toàn renderer/asset/font/routes. Typecheck/lint/build và safety script chạy trong Lab.

Chưa benchmark GPU lâu dài, leak memory bằng profiler, thiết bị cảm ứng vật lý hoặc ép context loss/reduced-motion trong browser. Các handler/fallback có source nhưng không tuyên bố các thử nghiệm vật lý đó đã hoàn thành. Production hosting khác Vite cần xác minh CORS theo hướng dẫn trước deploy.

## Tái tạo

Build thường không cần network: assets đã có, `npm run build`. Nếu sửa copy: chỉnh generator rồi `python scripts/build_kage_nexus.py`, chạy tests. Nếu cần tải lại từ nguồn đã xác minh: `fetch_kage_runtime.py`→`prepare_vietnamese_fonts.py` (FontTools/Brotli trong cache Python Lab)→`build_kage_nexus.py`. Không format hoặc sửa canonical/renderer generated bằng tay.


## Điều chỉnh sau màn mở đầu Torii

Theo yêu cầu người dùng, bản phái sinh Nexus không thêm nhóm `WORLD.torii` vào scene landing nữa. Builder giữ trong source để diff và tham chiếu; generator áp dụng đúng một thay đổi ở chỗ thêm nhóm vào scene. Cổng mở đầu cũng ẩn sau khi camera vượt qua z=-0.5. Renderer còn lại và hai bản Kage canonical giữ nguyên. Đã kiểm tra lại vào cổng → landing không có Torii, 57 tests và production build đạt.
