# TORII — Báo Cáo Kiểm Định Chất Lượng Ảnh & Trình Duyệt (`PRODUCT_IMAGE_QA_REPORT.md`)

## 1. Kết Quả Khảo Sát 75 Đường Dẫn Nguồn Ban Đầu

Đã thực hiện truy vấn kiểm tra thực tế toàn bộ 75 URL nguồn liệt kê trong `D:\TORII_PRODUCT_IMAGE_SOURCES_75_UPDATED.md` (không vượt 403/CAPTCHA/hạn chế truy cập):

| Mã HTTP | Số lượng URL | Ghi chú kỹ thuật & bản quyền |
|---|---:|---|
| HTTP 200 | 39 | Trang bảo tàng The Met (6/6 `isPublicDomain=true` CC0) và các trang hãng công khai (Nikon, Nike, Good Smile, Yamaha, Apple, ASUS, Dell, Ferrari — ảnh thương mại không cấp phép mở, chỉ dùng đối chiếu thông số). |
| HTTP 403 | 29 | Rolex (5), Louis Vuitton (5), Tiffany (5), LEGO (5), Chanel (5) chặn bot/WAF; 4 trang HTML Art Institute of Chicago trả 403 nhưng **AIC API (`api.artic.edu/api/v1/artworks/<built-in function id>`) trả 200 với `is_public_domain=true`**. |
| HTTP 500 / 502 | 5 | 5 endpoint cũ `api.pokemontcg.io/v2/cards/...` ngừng hoạt động (deprecated) và artwork thẻ bài Pokémon không có giấy phép sao chép mở. |
| HTTP 302 / 429 | 2 | Yamaha Revstar (302), trang tìm kiếm Wikimedia MediaSearch (429 khi không gọi qua MediaWiki API). |

## 2. Kết Quả Tải, Xác Minh Nhị Phân & Lưu Trữ Nội Bộ

- **Tổng số ảnh đã tải & xác minh:** **152 / 152** (`75/75` ảnh cover + `77` ảnh phụ, `0` thất bại).
- **Kiểm tra nhị phân bắt buộc trên từng tệp:** HTTP 200, loại bỏ HTML/JSON, kiểm tra magic bytes đầu vào (JPEG/PNG/WebP), kiểm tra giải mã hoàn chỉnh bằng Pillow (`Image.verify()`), chuẩn hóa EXIF (`exif_transpose`), giữ nguyên tỷ lệ khung hình, thu nhỏ tối đa cạnh dài `1400px` (không phóng to ảnh nhỏ), mã hóa WebP hợp lệ (`RIFF....WEBP`), dung lượng mọi ảnh đều `< 2 MB` (phù hợp `ProductImageValidator.MAX_IMAGE_SIZE_BYTES`), xuất mã băm SHA-256 đầy đủ trong `PRODUCT_IMAGE_MANIFEST.csv`.
- **Quyền sử dụng ảnh đã tích hợp:** **100% ảnh tích hợp có giấy phép mở xác minh được** (`CC0 1.0`, `Public Domain`, `CC BY 2.0/3.0/4.0`, `CC BY-SA 2.0/3.0/4.0`, `CC BY-NC 2.0`, `CC BY-NC-SA 2.0` — 0 ảnh `-ND`, 0 ảnh hãng chưa cấp phép).

## 3. Kiểm Duyệt Trực Quan Bằng Mắt (Visual QA — 5 Contact Sheets)

Toàn bộ 75 sản phẩm đã được xuất thành 5 bảng liên hệ (`contact_sheet_1..5.png`) và kiểm tra trực quan từng khung hình trước khi nạp database. Các lỗi thực tế phát hiện và đã xử lý dứt điểm trước khi phát hành:

1. **Yamaha C3X Grand Piano (#51):** Phát hiện ảnh phụ `Yamaha C3 black.jpg` từ Commons thực chất là xe tay ga Yamaha C3 (không phải đàn piano) và ảnh bìa cũ có chữ chèn -> đã loại bỏ hoàn toàn, thay bằng 2 góc chụp thật đàn đại dương cầm Yamaha trong phòng thu.
2. **LEGO Titanic 10294 (#31):** Phát hiện ảnh đầu `Heart of the Ocean` là mặt dây chuyền LEGO, không phải thân tàu Titanic -> đã đưa ảnh thân tàu LEGO Titanic thật lên làm ảnh cover, giữ ảnh khoang động cơ và mũi tàu làm ảnh phụ.
3. **ASUS Zenbook UX32V (#63):** Phát hiện ảnh #1 là tem thông số mặt đáy máy -> đã loại bỏ và đưa ảnh nắp nhôm máy hoàn chỉnh lên làm ảnh cover.
4. **Hermès Birkin (#08):** Phát hiện 3 file Commons cũ là 3 bản crop của cùng 1 bức ảnh -> đã loại bỏ bản trùng crop, giữ 2 ảnh thật hoàn toàn khác nhau.
5. **Rolex Explorer (#05), Cartier Trinity Ring (#15), Nike Air Force 1 (#16), Nendoroid Miku (#26), Chanel N°5 (#69):** Loại bỏ các ảnh phụ lệch model (Explorer II, vòng tay Cartier, AF1 vẽ tay, collage hộp, biển hiệu cửa hàng) để đảm bảo 100% ảnh phụ đúng vật phẩm.
6. **Apple iPhone 18 Pro (#56) & iPhone 16 (#60):** Đưa ảnh chụp máy thật (thay vì hộp/màn hình cài đặt) lên làm ảnh đại diện.
7. **Georges Seurat — A Sunday on La Grande Jatte (#43):** File gốc 325 MB vượt giới hạn bộ nhớ đệm -> chuyển sang bản scan Public Domain 3000×2016 px từ Commons, giải mã sạch `1400×941 px` (498 KB).

## 4. Kết Quả Kiểm Chứng Trình Duyệt Thực Tế Bằng Playwright

Chạy trên stack thực `Spring Boot 8184 + Vite 5184 + PostgreSQL 5544/torii_db` với chế độ **chặn 100% request ra ngoài `127.0.0.1` / `localhost`** (`page.route` abort):

| Hạng mục kiểm thử | Kết quả | Chi tiết |
|---|---|---|
| Tổng sản phẩm active Marketplace (`/products`) | **PASS (75/75)** | Đủ 75 sản phẩm, 100% UUID v4 chuẩn database (`uuidIdCheckPassed=True`), 0 nhãn `DEMO` (`noDemoPrefixPassed=True`). |
| Lọc từng danh mục (15/15 danh mục) | **PASS (15/15 × 5)** | Mỗi danh mục hiển thị đúng 5 sản phẩm, `75/75` ảnh thẻ sản phẩm tải `complete=true, naturalWidth>0`. |
| Tìm kiếm từ khóa (`/products?q=...`) | **PASS** | `Rolex: 5`, `Ferrari: 5`, `Nikon: 5`, `iPhone 18: 1`, `Van Gogh: 2`, `T206: 4`, `LEGO: 5`. |
| Chi tiết toàn bộ 75 sản phẩm & gallery ảnh phụ | **PASS (75/75 trang, 152 lượt ảnh)** | Đã bấm kiểm tra từng thumbnail ảnh phụ trên tất cả 75 trang `/products/:id`; **0 ảnh vỡ**, **0 ảnh cover trùng lặp**. |
| Chặn mạng ngoài (Zero Hotlink Check) | **PASS (0 ảnh ngoài)** | `0` request ảnh ra internet ngoài (các request bị chặn chỉ gồm `103` lần tải Google Fonts stylesheet trong `index.html`); **0** request nội bộ lỗi 4xx/5xx (`failedLocalRequests=0`). |
| Sàn Đấu Giá & Chi Tiết Phiên (`/auctions`) | **PASS** | Hiển thị `12` phiên, ảnh chi tiết phiên tải hợp lệ không 404. |
| Kênh Người Bán (`/seller` — `seller03`) | **PASS** | `24/24` ảnh kho hàng tải thành công, sản phẩm mới (`Rolex Submariner 124060`, `Rolex Datejust 41`, …) hiển thị rõ ở đầu kho. |
| Kênh Nhân Viên Kiểm Duyệt (`/staff` — `review01`) | **PASS** | Trang `Trung tâm Kiểm duyệt Sản phẩm & Định danh KYC` hoạt động bình thường, `0` ảnh vỡ. |
| Giao diện Mobile (`375×812`) | **PASS** | `marketplaceOverflowX=False`, `detailOverflowX=False`; ảnh tranh & thẻ bài giữ trọn tỷ lệ không bị cắt góc. |

## 5. Kết Quả Từng Sản Phẩm (75/75)

| # | Danh mục | Sản phẩm | Số ảnh | Cover (px / KB) | Trạng thái |
|---:|---|---|---:|---|---|
| 01 | Đồng hồ | Rolex Submariner 124060 | 3 | 1024×768 (121 KB) | VERIFIED |
| 02 | Đồng hồ | Rolex Datejust 41 | 3 | 1400×1050 (135 KB) | VERIFIED |
| 03 | Đồng hồ | Rolex GMT-Master II | 3 | 1050×1400 (174 KB) | VERIFIED |
| 04 | Đồng hồ | Rolex Cosmograph Daytona | 3 | 1130×1400 (344 KB) | VERIFIED |
| 05 | Đồng hồ | Rolex Explorer 40 | 1 | 900×900 (56 KB) | VERIFIED |
| 06 | Túi xách hàng hiệu | Louis Vuitton Noé Monogram Canvas | 1 | 1400×1115 (174 KB) | VERIFIED |
| 07 | Túi xách hàng hiệu | Louis Vuitton Bucket GM Monogram | 1 | 750×1000 (148 KB) | VERIFIED |
| 08 | Túi xách hàng hiệu | Hermès Birkin Da Tự Nhiên | 2 | 1400×1400 (131 KB) | VERIFIED |
| 09 | Túi xách hàng hiệu | Hermès Kelly Cổ Điển | 2 | 1300×1400 (277 KB) | VERIFIED |
| 10 | Túi xách hàng hiệu | Chanel 2.55 Classic Flap | 1 | 932×1400 (123 KB) | VERIFIED |
| 11 | Trang sức & đá quý | Tiffany & Co. Dây Chuyền Vàng Chế Tác Cổ Điển | 1 | 1216×1400 (182 KB) | VERIFIED |
| 12 | Trang sức & đá quý | Tiffany & Co. Dây Chuyền Mặt Đá Quý Thủ Công | 2 | 1126×1400 (499 KB) | VERIFIED |
| 13 | Trang sức & đá quý | Tiffany & Co. Trâm Cài Đá Quý Phong Cách Ai Cập | 2 | 1400×1346 (220 KB) | VERIFIED |
| 14 | Trang sức & đá quý | Tiffany & Co. Nhẫn Vàng Chạm Khắc Hàng Hải | 2 | 1289×1400 (68 KB) | VERIFIED |
| 15 | Trang sức & đá quý | Cartier Nhẫn Vàng Ba Sắc Trinity Cổ Điển | 1 | 800×1200 (154 KB) | VERIFIED |
| 16 | Sneakers | Nike Air Force 1 '07 | 1 | 1400×1050 (281 KB) | VERIFIED |
| 17 | Sneakers | Air Jordan 1 Low | 2 | 1400×933 (130 KB) | VERIFIED |
| 18 | Sneakers | Nike SB Dunk Low Pro | 3 | 1400×921 (87 KB) | VERIFIED |
| 19 | Sneakers | Nike Air Max 95 Big Bubble | 2 | 1400×1050 (160 KB) | VERIFIED |
| 20 | Sneakers | Nike Air Max 90 | 3 | 1400×1050 (182 KB) | VERIFIED |
| 21 | Trading Card | Thẻ Sưu Tầm T206 Honus Wagner (1909–1911) | 1 | 782×1400 (274 KB) | VERIFIED |
| 22 | Trading Card | Thẻ Sưu Tầm T206 Ty Cobb (1909–1911) | 2 | 591×1000 (130 KB) | VERIFIED |
| 23 | Trading Card | Thẻ Sưu Tầm T205 Cy Young Gold Border (1911) | 1 | 791×1400 (298 KB) | VERIFIED |
| 24 | Trading Card | Thẻ Sưu Tầm T206 Christy Mathewson (1909–1911) | 1 | 775×1400 (340 KB) | VERIFIED |
| 25 | Trading Card | Thẻ Sưu Tầm T206 Walter Johnson (1909–1911) | 1 | 774×1400 (231 KB) | VERIFIED |
| 26 | Figure & mô hình | Nendoroid Hatsune Miku | 2 | 1024×1024 (52 KB) | VERIFIED |
| 27 | Figure & mô hình | Nendoroid Link: Breath of the Wild Ver. | 2 | 678×1024 (67 KB) | VERIFIED |
| 28 | Figure & mô hình | Nendoroid L (Death Note) | 1 | 1024×768 (68 KB) | VERIFIED |
| 29 | Figure & mô hình | Nendoroid Light Yagami (Death Note) | 1 | 768×1024 (50 KB) | VERIFIED |
| 30 | Figure & mô hình | Nendoroid Kirishima (Kantai Collection) | 1 | 1400×933 (106 KB) | VERIFIED |
| 31 | LEGO sưu tầm | LEGO Titanic 10294 | 3 | 1024×768 (164 KB) | VERIFIED |
| 32 | LEGO sưu tầm | LEGO Eiffel Tower 10307 | 3 | 768×1024 (173 KB) | VERIFIED |
| 33 | LEGO sưu tầm | LEGO Star Wars Millennium Falcon 75192 | 2 | 1024×681 (227 KB) | VERIFIED |
| 34 | LEGO sưu tầm | LEGO The Lord of the Rings: Rivendell 10316 | 3 | 1024×768 (330 KB) | VERIFIED |
| 35 | LEGO sưu tầm | LEGO Harry Potter Hogwarts Castle 71043 | 3 | 1024×667 (184 KB) | VERIFIED |
| 36 | Đồ cổ | Bình gốm men ngọc Longquan thời Minh | 3 | 943×1400 (33 KB) | VERIFIED |
| 37 | Đồ cổ | Gương đồng Trung Quốc thời Hán | 1 | 1400×1349 (317 KB) | VERIFIED |
| 38 | Đồ cổ | Hộp trà Nhật Bản đầu thời Edo | 3 | 1050×1400 (38 KB) | VERIFIED |
| 39 | Đồ cổ | Đồng hồ cổ Pháp thế kỷ 18 — Rue de Bondy | 1 | 680×337 (38 KB) | VERIFIED |
| 40 | Đồ cổ | Đồng hồ bỏ túi Breguet et Fils | 3 | 1022×1372 (142 KB) | VERIFIED |
| 41 | Tranh nghệ thuật | Vincent van Gogh — The Bedroom | 1 | 1400×1085 (458 KB) | VERIFIED |
| 42 | Tranh nghệ thuật | Claude Monet — Water Lilies (1906) | 1 | 1400×1347 (683 KB) | VERIFIED |
| 43 | Tranh nghệ thuật | Georges Seurat — A Sunday on La Grande Jatte | 1 | 1400×941 (498 KB) | VERIFIED |
| 44 | Tranh nghệ thuật | Gustave Caillebotte — Paris Street; Rainy Day | 1 | 1400×1060 (171 KB) | VERIFIED |
| 45 | Tranh nghệ thuật | Vincent van Gogh — Wheat Field with Cypresses | 1 | 1400×1114 (550 KB) | VERIFIED |
| 46 | Máy ảnh & ống kính | Nikon Z 8 | 3 | 1400×1265 (205 KB) | VERIFIED |
| 47 | Máy ảnh & ống kính | Nikon Z6III | 3 | 1361×1400 (156 KB) | VERIFIED |
| 48 | Máy ảnh & ống kính | Nikon Z f | 3 | 1400×1217 (183 KB) | VERIFIED |
| 49 | Máy ảnh & ống kính | NIKKOR Z 50mm f/1.8 S | 3 | 1003×1400 (125 KB) | VERIFIED |
| 50 | Máy ảnh & ống kính | NIKKOR Z 24-70mm f/2.8 S | 2 | 1400×1012 (65 KB) | VERIFIED |
| 51 | Nhạc cụ | Yamaha C3X Grand Piano | 2 | 1400×1050 (267 KB) | VERIFIED |
| 52 | Nhạc cụ | Yamaha YAS-62 Alto Saxophone | 2 | 1400×1050 (141 KB) | VERIFIED |
| 53 | Nhạc cụ | Yamaha FG-365SII Acoustic Guitar | 2 | 928×1400 (158 KB) | VERIFIED |
| 54 | Nhạc cụ | Yamaha Silent Violin SV-250 | 1 | 960×1280 (128 KB) | VERIFIED |
| 55 | Nhạc cụ | Yamaha Pacifica 012 Electric Guitar | 3 | 1054×1400 (435 KB) | VERIFIED |
| 56 | Điện thoại | Apple iPhone 18 Pro | 3 | 1050×1400 (124 KB) | VERIFIED |
| 57 | Điện thoại | Apple iPhone Air | 3 | 933×1400 (35 KB) | VERIFIED |
| 58 | Điện thoại | Apple iPhone 17 | 3 | 933×1400 (23 KB) | VERIFIED |
| 59 | Điện thoại | Apple iPhone 17e | 2 | 1050×1400 (36 KB) | VERIFIED |
| 60 | Điện thoại | Apple iPhone 16 | 3 | 788×1400 (50 KB) | VERIFIED |
| 61 | Laptop | Apple MacBook Air 13 inch | 1 | 1400×1050 (314 KB) | VERIFIED |
| 62 | Laptop | Apple MacBook Pro 14 inch | 3 | 1400×1050 (306 KB) | VERIFIED |
| 63 | Laptop | ASUS Zenbook UX32V Ultrabook | 1 | 1400×788 (25 KB) | VERIFIED |
| 64 | Laptop | ASUS Zenbook UX31E Ultrabook | 3 | 1024×779 (57 KB) | VERIFIED |
| 65 | Laptop | Dell XPS 13 | 3 | 1400×1339 (191 KB) | VERIFIED |
| 66 | Nước hoa cao cấp | Bleu de Chanel Eau de Parfum | 1 | 1024×762 (111 KB) | VERIFIED |
| 67 | Nước hoa cao cấp | Chanel Chance Eau Tendre Eau de Parfum | 2 | 1024×683 (30 KB) | VERIFIED |
| 68 | Nước hoa cao cấp | Chanel Coco Mademoiselle Eau de Parfum | 1 | 1400×1177 (109 KB) | VERIFIED |
| 69 | Nước hoa cao cấp | Chanel N°5 Eau de Parfum | 1 | 671×999 (137 KB) | VERIFIED |
| 70 | Nước hoa cao cấp | Chanel Coco Eau de Parfum | 1 | 1339×1400 (297 KB) | VERIFIED |
| 71 | Xe sưu tập | Ferrari F40 | 3 | 1400×787 (189 KB) | VERIFIED |
| 72 | Xe sưu tập | Ferrari F50 | 3 | 1400×566 (151 KB) | VERIFIED |
| 73 | Xe sưu tập | Ferrari Enzo | 3 | 1400×947 (135 KB) | VERIFIED |
| 74 | Xe sưu tập | Ferrari 288 GTO | 3 | 1400×603 (176 KB) | VERIFIED |
| 75 | Xe sưu tập | Ferrari 250 GTO | 3 | 1400×1050 (252 KB) | VERIFIED |

## 6. Kết Quả Kiểm Thử Tự Động (Frontend & Backend) & Bảo Toàn Môi Trường

| Bộ kiểm thử | Lệnh thực thi | Kết quả |
|---|---|---|
| Frontend TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** (exit 0) |
| Frontend Unit & Integration | `npm test` (`vitest run`) | **PASS** — 26/26 tệp, **230 passed**, 2 todo, 0 failed |
| Frontend Production Build | `npm run build` (`tsc -b && vite build`) | **PASS** — build sạch trong 6.66s, đủ **152/152** ảnh WebP trong `frontend/dist/images/catalog/` |
| Backend JUnit Suite | `mvn test` | **PASS** — **167/167** tests run, 0 failures, 0 errors, 0 skipped (`BUILD SUCCESS`) |
| Idempotency Seed Check | Chạy `scripts/seed-catalog-75.ps1` 2 lần liên tiếp | **PASS** — Lần 1 & lần 2 đều giữ đúng **75** sản phẩm active (`5/danh mục × 15 danh mục`), giữ nguyên UUID, 0 bản ghi trùng |
| Bảo toàn dữ liệu & repo READ-ONLY | Backup `.local/pre-catalog75-20261126180724.dump`; không xóa ảnh/dữ liệu cũ; `C:\Users\ACER\Documents\ChatGPT\OJT\Nexus` không bị tác động | **PASS** |
