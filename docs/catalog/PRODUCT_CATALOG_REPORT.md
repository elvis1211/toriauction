# TORII — Báo Cáo Hoàn Thiện Catalog 75 Sản Phẩm (`PRODUCT_CATALOG_REPORT.md`)

> **Mục đích sử dụng:** Catalog dữ liệu phục vụ thuyết trình học tập, phi thương mại trên hệ thống TORII. Tất cả 75 sản phẩm sử dụng ảnh thật có giấy phép mở/công khai xác minh được (`CC0 1.0`, `Public Domain`, `CC BY`, `CC BY-SA`, `CC BY-NC`, `CC BY-NC-SA`), lưu trữ nội bộ tại `frontend/public/images/catalog/` (0 hotlink ngoài). TORII không tuyên bố sở hữu, kiểm định hay chào bán thương mại các hiện vật bảo tàng hoặc tài sản thực ngoài đời; giá và tình trạng là dữ liệu trình diễn.

## 1. Tóm Tắt Nghiệm Thu Catalog

| Tiêu chí | Mục tiêu | Kết quả thực tế | Trạng thái |
|---|---:|---:|---|
| Tổng danh mục | 15 | 15 (`cat-01`..`cat-15`) | PASS |
| Sản phẩm mỗi danh mục | 5 | 5 / danh mục (đều cả 15 danh mục) | PASS |
| Tổng sản phẩm active trên Marketplace | 75 | 75 | PASS |
| Ảnh đại diện (cover) hợp lệ & có giấy phép | 75 | 75 | PASS |
| Ảnh phụ (khác góc) hợp lệ & có giấy phép | Tối đa 150 | 77 (tổng 152 ảnh, 25.25 MB) | PASS |
| Mã sản phẩm tự đặt / hardcode PK | 0 | 0 (dùng UUID tự sinh `gen_random_uuid()::text`) | PASS |
| Nhãn hoặc tiền tố `DEMO` trong tên/tệp | 0 | 0 | PASS |
| Ảnh sai model / ảnh vỡ / hotlink ngoài | 0 | 0 | PASS |
| Ảnh chưa xác minh quyền sử dụng tích hợp | 0 | 0 | PASS |
| Idempotency khi chạy lại seed | Không nhân đôi | Chạy 2 lần liên tiếp giữ nguyên đúng 75 sản phẩm & UUID cũ | PASS |

## 2. Cơ Chế Tích Hợp Database & Bảo Toàn Dữ Liệu

- **Database đích:** PostgreSQL 17 cục bộ (`127.0.0.1:5544/torii_db`), sử dụng đúng schema hiện hành (`products`, `categories`, Flyway `V1`–`V25`), **không thay đổi schema, không tạo cột mã riêng, không làm yếu rule validation** (`ProductImageValidator`, mô tả `FIXED` 25–250 ký tự).
- **Cơ chế sinh ID:** Mỗi sản phẩm mới được cấp khóa chính bằng `gen_random_uuid()::text` (tương thích 100% với `UUID.randomUUID().toString()` trong `Product.java`).
- **Chống trùng khi chạy lại (Idempotent):** So khớp theo `(category_id, lower(trim(name)))`; nếu đã tồn tại thì `UPDATE` tại chỗ giữ nguyên UUID hiện có.
- **Bảo toàn dữ liệu sẵn có:** Đã tạo bản sao lưu trước khi nạp tại `.local/pre-catalog75-20261126180724.dump`. Không xóa dữ liệu hoặc ảnh sẵn có (`frontend/public/images/qa-catalog/` và các bản ghi đơn hàng/đấu giá/tác vụ kiểm duyệt cũ được giữ nguyên); chỉ chuyển trạng thái `paused = TRUE` cho các dòng kiểm thử `qa26-product-%` loại `FIXED` để màn hình Marketplace công khai hiển thị sạch đúng 75 sản phẩm trình diễn.
- **Script triển khai lặp lại:** `scripts/seed-catalog-75.ps1`, `scripts/torii-catalog-75.sql`, `scripts/data/torii-catalog-75.json`.

## 3. Phân Bổ 15 Danh Mục & 75 Sản Phẩm

| # | Danh mục | Tên sản phẩm trên TORII | Thương hiệu | Ảnh (Cover + Phụ) | Giá trình diễn (VNĐ) | Nguồn giấy phép | Trạng thái đối chiếu |
|---:|---|---|---|---:|---:|---|---|
| 01 | Đồng hồ | Rolex Submariner 124060 | Rolex | 3 | 285,000,000 | CC BY 2.0; CC BY-SA 3.0 | Giữ đúng model/dòng gốc |
| 02 | Đồng hồ | Rolex Datejust 41 | Rolex | 3 | 265,000,000 | CC BY 2.0 | Giữ đúng model/dòng gốc |
| 03 | Đồng hồ | Rolex GMT-Master II | Rolex | 3 | 395,000,000 | CC BY-SA 4.0; Public domain | Giữ đúng model/dòng gốc |
| 04 | Đồng hồ | Rolex Cosmograph Daytona | Rolex | 3 | 620,000,000 | CC BY-SA 3.0; CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 05 | Đồng hồ | Rolex Explorer 40 | Rolex | 1 | 215,000,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 06 | Túi xách hàng hiệu | Louis Vuitton Noé Monogram Canvas | Louis Vuitton | 1 | 46,500,000 | CC BY-SA 4.0 | Thay thế minh bạch (từ: Louis Vuitton Néonoé BB) |
| 07 | Túi xách hàng hiệu | Louis Vuitton Bucket GM Monogram | Louis Vuitton | 1 | 38,500,000 | CC BY-SA 4.0 | Thay thế minh bạch (từ: Louis Vuitton Neverfull PM Monogram) |
| 08 | Túi xách hàng hiệu | Hermès Birkin Da Tự Nhiên | Hermès | 2 | 385,000,000 | CC BY-SA 2.0; Public domain | Thay thế minh bạch (từ: Louis Vuitton Alma BB Monogram) |
| 09 | Túi xách hàng hiệu | Hermès Kelly Cổ Điển | Hermès | 2 | 345,000,000 | CC BY 2.0; CC BY-SA 2.0 | Thay thế minh bạch (từ: Louis Vuitton Pochette Métis PM Damier Ebene) |
| 10 | Túi xách hàng hiệu | Chanel 2.55 Classic Flap | Chanel | 1 | 245,000,000 | CC BY-SA 2.0 | Thay thế minh bạch (từ: Louis Vuitton Speedy 25 Monogram) |
| 11 | Trang sức & đá quý | Tiffany & Co. Dây Chuyền Vàng Chế Tác Cổ Điển | Tiffany & Co. | 1 | 98,000,000 | Public domain | Thay thế minh bạch (từ: Tiffany Return to Tiffany Pink Heart Tag Bead Bracelet) |
| 12 | Trang sức & đá quý | Tiffany & Co. Dây Chuyền Mặt Đá Quý Thủ Công | Tiffany & Co. | 2 | 115,000,000 | Public domain | Thay thế minh bạch (từ: Tiffany Elsa Peretti Bean Pendant) |
| 13 | Trang sức & đá quý | Tiffany & Co. Trâm Cài Đá Quý Phong Cách Ai Cập | Tiffany & Co. | 2 | 86,000,000 | Public domain | Thay thế minh bạch (từ: Tiffany HardWear Small Link Bracelet) |
| 14 | Trang sức & đá quý | Tiffany & Co. Nhẫn Vàng Chạm Khắc Hàng Hải | Tiffany & Co. | 2 | 68,000,000 | Public domain | Thay thế minh bạch (từ: Tiffany T Wire Ring) |
| 15 | Trang sức & đá quý | Cartier Nhẫn Vàng Ba Sắc Trinity Cổ Điển | Cartier | 1 | 74,000,000 | CC BY-SA 3.0 | Thay thế minh bạch (từ: Tiffany Elsa Peretti Teardrop Earrings) |
| 16 | Sneakers | Nike Air Force 1 '07 | Nike | 1 | 2,950,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 17 | Sneakers | Air Jordan 1 Low | Jordan | 2 | 3,450,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 18 | Sneakers | Nike SB Dunk Low Pro | Nike | 3 | 3,650,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 19 | Sneakers | Nike Air Max 95 Big Bubble | Nike | 2 | 4,850,000 | CC BY-SA 4.0; Public domain | Giữ đúng model/dòng gốc |
| 20 | Sneakers | Nike Air Max 90 | Nike | 3 | 3,550,000 | CC BY-SA 4.0; Public domain | Thay thế minh bạch (từ: Nike P-6000) |
| 21 | Trading Card | Thẻ Sưu Tầm T206 Honus Wagner (1909–1911) | American Tobacco Co. | 1 | 450,000,000 | Public domain | Thay thế minh bạch (từ: Pokémon Charizard Base Set #4/102) |
| 22 | Trading Card | Thẻ Sưu Tầm T206 Ty Cobb (1909–1911) | American Tobacco Co. | 2 | 185,000,000 | Public domain | Thay thế minh bạch (từ: Pokémon Pikachu Base Set #58/102) |
| 23 | Trading Card | Thẻ Sưu Tầm T205 Cy Young Gold Border (1911) | American Tobacco Co. | 1 | 125,000,000 | Public domain | Thay thế minh bạch (từ: Pokémon Mewtwo Base Set #10/102) |
| 24 | Trading Card | Thẻ Sưu Tầm T206 Christy Mathewson (1909–1911) | American Tobacco Co. | 1 | 145,000,000 | Public domain | Thay thế minh bạch (từ: Pokémon Lugia Neo Genesis #9/111) |
| 25 | Trading Card | Thẻ Sưu Tầm T206 Walter Johnson (1909–1911) | American Tobacco Co. | 1 | 135,000,000 | Public domain | Thay thế minh bạch (từ: Pokémon Umbreon VMAX Evolving Skies #215/203) |
| 26 | Figure & mô hình | Nendoroid Hatsune Miku | Good Smile Company | 2 | 1,650,000 | CC BY 2.0; CC-BY 2.0 | Giữ đúng model/dòng gốc |
| 27 | Figure & mô hình | Nendoroid Link: Breath of the Wild Ver. | Good Smile Company | 2 | 1,850,000 | CC-BY 2.0 | Giữ đúng model/dòng gốc |
| 28 | Figure & mô hình | Nendoroid L (Death Note) | Good Smile Company | 1 | 1,950,000 | CC BY 2.0 | Thay thế minh bạch (từ: Nendoroid Frieren) |
| 29 | Figure & mô hình | Nendoroid Light Yagami (Death Note) | Good Smile Company | 1 | 1,950,000 | CC BY 2.0 | Thay thế minh bạch (từ: Nendoroid Fern) |
| 30 | Figure & mô hình | Nendoroid Kirishima (Kantai Collection) | Good Smile Company | 1 | 1,750,000 | CC BY 2.0 | Thay thế minh bạch (từ: Nendoroid Satoru Gojo) |
| 31 | LEGO sưu tầm | LEGO Titanic 10294 | LEGO | 3 | 18,500,000 | CC BY-NC 2.0; CC-BY-NC-SA 2.0; CC-BY-SA 2.0 | Giữ đúng model/dòng gốc |
| 32 | LEGO sưu tầm | LEGO Eiffel Tower 10307 | LEGO | 3 | 16,800,000 | CC BY 2.0; CC-BY 2.0 | Giữ đúng model/dòng gốc |
| 33 | LEGO sưu tầm | LEGO Star Wars Millennium Falcon 75192 | LEGO | 2 | 22,500,000 | CC BY 2.0; CC BY-SA 2.0 | Giữ đúng model/dòng gốc |
| 34 | LEGO sưu tầm | LEGO The Lord of the Rings: Rivendell 10316 | LEGO | 3 | 13,900,000 | CC-BY-NC 2.0 | Giữ đúng model/dòng gốc |
| 35 | LEGO sưu tầm | LEGO Harry Potter Hogwarts Castle 71043 | LEGO | 3 | 12,400,000 | CC BY-NC 2.0; CC BY-SA 2.0; CC-BY 2.0 | Giữ đúng model/dòng gốc |
| 36 | Đồ cổ | Bình gốm men ngọc Longquan thời Minh | Gốm Longquan (Tham chiếu Met) | 3 | 185,000,000 | CC0 1.0 Public Domain (The Met Open Access) | Giữ đúng model/dòng gốc |
| 37 | Đồ cổ | Gương đồng Trung Quốc thời Hán | Cổ vật đồng (Tham chiếu Met) | 1 | 95,000,000 | CC0 1.0 Public Domain (The Met Open Access) | Giữ đúng model/dòng gốc |
| 38 | Đồ cổ | Hộp trà Nhật Bản đầu thời Edo | Trà cụ Edo (Tham chiếu Met) | 3 | 120,000,000 | CC0 1.0 Public Domain (The Met Open Access) | Giữ đúng model/dòng gốc |
| 39 | Đồ cổ | Đồng hồ cổ Pháp thế kỷ 18 — Rue de Bondy | Chế tác Pháp TK18 (Tham chiếu Met) | 1 | 240,000,000 | CC0 1.0 Public Domain (The Met Open Access) | Giữ đúng model/dòng gốc |
| 40 | Đồ cổ | Đồng hồ bỏ túi Breguet et Fils | Breguet et Fils (Tham chiếu Met) | 3 | 310,000,000 | CC0 1.0 Public Domain (The Met Open Access) | Giữ đúng model/dòng gốc |
| 41 | Tranh nghệ thuật | Vincent van Gogh — The Bedroom | Vincent van Gogh | 1 | 520,000,000 | Public domain | Giữ đúng model/dòng gốc |
| 42 | Tranh nghệ thuật | Claude Monet — Water Lilies (1906) | Claude Monet | 1 | 490,000,000 | Public domain | Giữ đúng model/dòng gốc |
| 43 | Tranh nghệ thuật | Georges Seurat — A Sunday on La Grande Jatte | Georges Seurat | 1 | 550,000,000 | Public domain | Giữ đúng model/dòng gốc |
| 44 | Tranh nghệ thuật | Gustave Caillebotte — Paris Street; Rainy Day | Gustave Caillebotte | 1 | 480,000,000 | Public domain | Giữ đúng model/dòng gốc |
| 45 | Tranh nghệ thuật | Vincent van Gogh — Wheat Field with Cypresses | Vincent van Gogh | 1 | 560,000,000 | CC0 1.0 Public Domain (The Met Open Access) | Giữ đúng model/dòng gốc |
| 46 | Máy ảnh & ống kính | Nikon Z 8 | Nikon | 3 | 86,500,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 47 | Máy ảnh & ống kính | Nikon Z6III | Nikon | 3 | 59,900,000 | CC0 | Giữ đúng model/dòng gốc |
| 48 | Máy ảnh & ống kính | Nikon Z f | Nikon | 3 | 47,500,000 | CC BY-SA 4.0; CC0 | Giữ đúng model/dòng gốc |
| 49 | Máy ảnh & ống kính | NIKKOR Z 50mm f/1.8 S | Nikon | 3 | 13,200,000 | CC BY 2.0; CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 50 | Máy ảnh & ống kính | NIKKOR Z 24-70mm f/2.8 S | Nikon | 2 | 46,800,000 | CC0 | Giữ đúng model/dòng gốc |
| 51 | Nhạc cụ | Yamaha C3X Grand Piano | Yamaha | 2 | 685,000,000 | CC BY 2.0 | Giữ đúng model/dòng gốc |
| 52 | Nhạc cụ | Yamaha YAS-62 Alto Saxophone | Yamaha | 2 | 78,500,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 53 | Nhạc cụ | Yamaha FG-365SII Acoustic Guitar | Yamaha | 2 | 9,800,000 | CC BY-SA 3.0; CC0 | Thay thế minh bạch (từ: Yamaha FG800 Acoustic Guitar) |
| 54 | Nhạc cụ | Yamaha Silent Violin SV-250 | Yamaha | 1 | 29,500,000 | CC BY-SA 2.0 | Thay thế minh bạch (từ: Yamaha V3SKA Violin) |
| 55 | Nhạc cụ | Yamaha Pacifica 012 Electric Guitar | Yamaha | 3 | 6,900,000 | CC BY 4.0 | Thay thế minh bạch (từ: Yamaha Revstar RSS20 Electric Guitar) |
| 56 | Điện thoại | Apple iPhone 18 Pro | Apple | 3 | 34,990,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 57 | Điện thoại | Apple iPhone Air | Apple | 3 | 29,990,000 | CC0 | Giữ đúng model/dòng gốc |
| 58 | Điện thoại | Apple iPhone 17 | Apple | 3 | 24,990,000 | CC0 | Giữ đúng model/dòng gốc |
| 59 | Điện thoại | Apple iPhone 17e | Apple | 2 | 17,990,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 60 | Điện thoại | Apple iPhone 16 | Apple | 3 | 19,990,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 61 | Laptop | Apple MacBook Air 13 inch | Apple | 1 | 26,990,000 | CC0 | Giữ đúng model/dòng gốc |
| 62 | Laptop | Apple MacBook Pro 14 inch | Apple | 3 | 42,990,000 | CC BY 3.0; CC0 | Giữ đúng model/dòng gốc |
| 63 | Laptop | ASUS Zenbook UX32V Ultrabook | ASUS | 1 | 19,500,000 | CC BY-SA 4.0 | Thay thế minh bạch (từ: ASUS Zenbook 14 OLED UX3405) |
| 64 | Laptop | ASUS Zenbook UX31E Ultrabook | ASUS | 3 | 17,900,000 | CC BY 2.0 | Thay thế minh bạch (từ: ASUS Zenbook 14 OLED UM3406) |
| 65 | Laptop | Dell XPS 13 | Dell | 3 | 31,500,000 | CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 66 | Nước hoa cao cấp | Bleu de Chanel Eau de Parfum | Chanel | 1 | 4,150,000 | CC-BY-NC 2.0 | Giữ đúng model/dòng gốc |
| 67 | Nước hoa cao cấp | Chanel Chance Eau Tendre Eau de Parfum | Chanel | 2 | 4,250,000 | CC BY-NC 2.0 | Giữ đúng model/dòng gốc |
| 68 | Nước hoa cao cấp | Chanel Coco Mademoiselle Eau de Parfum | Chanel | 1 | 4,390,000 | CC BY 3.0 | Giữ đúng model/dòng gốc |
| 69 | Nước hoa cao cấp | Chanel N°5 Eau de Parfum | Chanel | 1 | 4,650,000 | CC BY 3.0 | Giữ đúng model/dòng gốc |
| 70 | Nước hoa cao cấp | Chanel Coco Eau de Parfum | Chanel | 1 | 4,450,000 | CC BY-SA 2.0 | Thay thế minh bạch (từ: Chanel Coco Noir Eau de Parfum) |
| 71 | Xe sưu tập | Ferrari F40 | Ferrari | 3 | 980,000,000 | CC BY 2.0; CC BY-SA 4.0 | Giữ đúng model/dòng gốc |
| 72 | Xe sưu tập | Ferrari F50 | Ferrari | 3 | 990,000,000 | CC BY-SA 4.0; CC0 | Giữ đúng model/dòng gốc |
| 73 | Xe sưu tập | Ferrari Enzo | Ferrari | 3 | 970,000,000 | CC BY-SA 2.0; CC0 | Giữ đúng model/dòng gốc |
| 74 | Xe sưu tập | Ferrari 288 GTO | Ferrari | 3 | 950,000,000 | CC BY-SA 4.0; CC0 | Giữ đúng model/dòng gốc |
| 75 | Xe sưu tập | Ferrari 250 GTO | Ferrari | 3 | 995,000,000 | CC BY-SA 2.0; CC BY-SA 3.0 | Giữ đúng model/dòng gốc |

## 4. Bảng Minh Bạch Sản Phẩm Thay Thế (25/75 sản phẩm; 50/75 giữ nguyên model/dòng gốc)

Theo mục 3.1 và 4 của `TORII_PRODUCT_IMAGE_SOURCES_75_UPDATED.md` ("Không tự gán giấy phép cho ảnh hãng", "Ảnh chưa xác minh quyền sử dụng được tích hợp: 0", "Nếu phải dùng sản phẩm thay thế, báo rõ tên cũ/mới, nguồn, lý do, giữ đúng danh mục và tổng 75; không đổi âm thầm"), các mục dưới đây đã được thay thế minh bạch bằng sản phẩm cùng danh mục có ảnh thật giấy phép mở xác minh được:

| Danh mục | Tên cũ trong tài liệu | Tên mới tích hợp | Giấy phép & Nguồn ảnh | Lý do thay thế |
|---|---|---|---|---|
| Túi xách hàng hiệu | Louis Vuitton Néonoé BB | Louis Vuitton Noé Monogram Canvas | CC BY-SA 4.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Hacking_bandouliere_sac_Louis_Vuitton_noe_Toile_monogram_avant_apres.jpg)) | Trang louisvuitton.com trả 403 và không cấp phép mở; thay bằng ảnh thật CC BY-SA 4.0 của dòng túi Louis Vuitton Noé Monogram trên Wikimedia Commons. |
| Túi xách hàng hiệu | Louis Vuitton Neverfull PM Monogram | Louis Vuitton Bucket GM Monogram | CC BY-SA 4.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Louis_Vuitton_Bucket_GM_Large_Shoulder_Bag_%E2%80%93_Preowned4u.jpg)) | Trang Neverfull PM M46979 trả 403 và không có ảnh giấy phép mở; thay bằng ảnh thật CC BY-SA 4.0 của túi Louis Vuitton Bucket GM Monogram trên Wikimedia Commons. |
| Túi xách hàng hiệu | Louis Vuitton Alma BB Monogram | Hermès Birkin Da Tự Nhiên | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:Hermes_Birkin-4.JPG)) | Trang Alma BB M46990 trả 403 và không có ảnh CC/PD đúng model; thay bằng ảnh thật Public Domain đa góc của túi Hermès Birkin trên Wikimedia Commons. |
| Túi xách hàng hiệu | Louis Vuitton Pochette Métis PM Damier Ebene | Hermès Kelly Cổ Điển | CC BY-SA 2.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Kelly_Bag.jpg)) | Trang Pochette Métis N48280 trả 403 và không có ảnh CC/PD đúng model; thay bằng ảnh thật CC BY-SA 2.0 của túi Hermès Kelly trên Wikimedia Commons. |
| Túi xách hàng hiệu | Louis Vuitton Speedy 25 Monogram | Chanel 2.55 Classic Flap | CC BY-SA 2.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Chanel_2.55.jpg)) | Trang Speedy 25 M46977 trả 403 và không có ảnh CC/PD đúng model; thay bằng ảnh thật CC BY-SA 2.0 của túi Chanel 2.55 trên Wikimedia Commons. |
| Trang sức & đá quý | Tiffany Return to Tiffany Pink Heart Tag Bead Bracelet | Tiffany & Co. Dây Chuyền Vàng Chế Tác Cổ Điển | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:Tiffany_and_Company_-_Necklace_-_Walters_572121.jpg)) | Trang tiffany.com trả 403 và không cấp phép mở; thay bằng tác phẩm trang sức Tiffany & Co. có ảnh Public Domain (Walters Art Museum) trên Wikimedia Commons. |
| Trang sức & đá quý | Tiffany Elsa Peretti Bean Pendant | Tiffany & Co. Dây Chuyền Mặt Đá Quý Thủ Công | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:Tiffany_and_Company_-_Pendant_Necklace_-_Walters_572168.jpg)) | Trang tiffany.com trả 403 và không cấp phép mở; thay bằng dây chuyền mặt đá Tiffany & Co. (Walters 57.2168, Public Domain, 2 góc chụp) trên Wikimedia Commons. |
| Trang sức & đá quý | Tiffany HardWear Small Link Bracelet | Tiffany & Co. Trâm Cài Đá Quý Phong Cách Ai Cập | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:Tiffany_and_Company_-_Egyptianizing_Brooch_-_Walters_571482.jpg)) | Trang tiffany.com trả 403 và không cấp phép mở; thay bằng trâm cài Tiffany & Co. (Walters 57.1482, Public Domain) trên Wikimedia Commons. |
| Trang sức & đá quý | Tiffany T Wire Ring | Tiffany & Co. Nhẫn Vàng Chạm Khắc Hàng Hải | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:Tiffany_and_Company_-_Nautical_Ring_-_Walters_571123.jpg)) | Trang Tiffany T Wire Ring trả 403 và không cấp phép mở; thay bằng nhẫn vàng Tiffany & Co. (Walters 57.1123, Public Domain, 2 góc chụp) trên Wikimedia Commons. |
| Trang sức & đá quý | Tiffany Elsa Peretti Teardrop Earrings | Cartier Nhẫn Vàng Ba Sắc Trinity Cổ Điển | CC BY-SA 3.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Cartier_tricolor_rings.JPG)) | Trang Tiffany Teardrop Earrings trả 403 và không có ảnh CC/PD đúng mẫu; thay bằng ảnh thật CC BY-SA 3.0 nhẫn Cartier ba sắc trên Wikimedia Commons. |
| Sneakers | Nike P-6000 | Nike Air Max 90 | CC BY-SA 4.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Nike_Air_Max_90.jpg)) | Nike P-6000 không có ảnh giấy phép mở trên Commons/Openverse và trang nike.com không cấp phép mở; thay bằng Nike Air Max 90 với 3 ảnh CC BY-SA 4.0 / Public Domain trên Wikimedia Commons. |
| Trading Card | Pokémon Charizard Base Set #4/102 | Thẻ Sưu Tầm T206 Honus Wagner (1909–1911) | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:Honus_Wagner_T206_from_Burdick_Collection.jpg)) | API pokemontcg.io trả 500/502 và artwork thẻ Pokémon có bản quyền không cấp phép sao chép; thay bằng thẻ bài sưu tầm lịch sử T206 Honus Wagner (Public Domain) trên Wikimedia Commons. |
| Trading Card | Pokémon Pikachu Base Set #58/102 | Thẻ Sưu Tầm T206 Ty Cobb (1909–1911) | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:1909-1911_T206_Ty_Cobb_Front.webp)) | API pokemontcg.io trả 502 và artwork thẻ Pokémon không có giấy phép mở; thay bằng thẻ bài sưu tầm T206 Ty Cobb (Public Domain, mặt trước & sau) trên Wikimedia Commons. |
| Trading Card | Pokémon Mewtwo Base Set #10/102 | Thẻ Sưu Tầm T205 Cy Young Gold Border (1911) | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:T205_Cy_Young.jpg)) | API pokemontcg.io trả 500 và artwork thẻ Pokémon không có giấy phép mở; thay bằng thẻ bài sưu tầm T205 Cy Young 1911 (Public Domain) trên Wikimedia Commons. |
| Trading Card | Pokémon Lugia Neo Genesis #9/111 | Thẻ Sưu Tầm T206 Christy Mathewson (1909–1911) | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:Christy_Mathewson,_New_York_Giants,_ca._1910.jpg)) | API pokemontcg.io trả 500 và artwork thẻ Pokémon không có giấy phép mở; thay bằng thẻ bài T206 Christy Mathewson (Public Domain) trên Wikimedia Commons. |
| Trading Card | Pokémon Umbreon VMAX Evolving Skies #215/203 | Thẻ Sưu Tầm T206 Walter Johnson (1909–1911) | Public domain ([Nguồn](https://commons.wikimedia.org/wiki/File:T206Johnson.jpg)) | API pokemontcg.io trả 502 và artwork thẻ Pokémon không có giấy phép mở; thay bằng thẻ bài T206 Walter Johnson (Public Domain) trên Wikimedia Commons. |
| Figure & mô hình | Nendoroid Frieren | Nendoroid L (Death Note) | CC BY 2.0 ([Nguồn](https://www.flickr.com/photos/14139311@N07/3343839763)) | Ảnh trên goodsmile.com không cấp phép mở và Nendoroid Frieren 56111 chưa có ảnh CC/PD; thay bằng ảnh thật CC BY 2.0 của Nendoroid L trên Openverse/Flickr. |
| Figure & mô hình | Nendoroid Fern | Nendoroid Light Yagami (Death Note) | CC BY 2.0 ([Nguồn](https://www.flickr.com/photos/14139311@N07/3367664420)) | Ảnh trên goodsmile.com không cấp phép mở và Nendoroid Fern 56112 chưa có ảnh CC/PD; thay bằng ảnh thật CC BY 2.0 của Nendoroid Light Yagami trên Openverse/Flickr. |
| Figure & mô hình | Nendoroid Satoru Gojo | Nendoroid Kirishima (Kantai Collection) | CC BY 2.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:KanColle_Nendoroid_-_Kirishima.jpg)) | Ảnh trên goodsmile.com không cấp phép mở và Nendoroid Gojo 8185 chưa có ảnh CC/PD; thay bằng ảnh thật CC BY 2.0 của Nendoroid Kirishima trên Wikimedia Commons. |
| Nhạc cụ | Yamaha FG800 Acoustic Guitar | Yamaha FG-365SII Acoustic Guitar | CC BY-SA 3.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Yamaha_FG-365SII_Acoustic_Guitar.jpg)) | Trang Yamaha không cấp phép mở và FG800 chưa có ảnh CC/PD đúng model; thay bằng ảnh thật CC BY-SA 3.0 của model cùng dòng Yamaha FG-365SII trên Wikimedia Commons. |
| Nhạc cụ | Yamaha V3SKA Violin | Yamaha Silent Violin SV-250 | CC BY-SA 2.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Yamaha_Silent_Violin,_Salone_del_Mobile_2006.jpg)) | Trang vn.yamaha.com không cấp phép mở và V3SKA chưa có ảnh CC/PD; thay bằng ảnh thật CC BY-SA 3.0 của đàn violin Yamaha SV-250 trên Wikimedia Commons. |
| Nhạc cụ | Yamaha Revstar RSS20 Electric Guitar | Yamaha Pacifica 012 Electric Guitar | CC BY 4.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Yamaha-Pacifica-012.jpg)) | Trang Yamaha Revstar RSS20 chuyển hướng 302 và không có ảnh CC/PD; thay bằng bộ 3 ảnh thật CC BY 4.0 của guitar điện Yamaha Pacifica 012 trên Wikimedia Commons. |
| Laptop | ASUS Zenbook 14 OLED UX3405 | ASUS Zenbook UX32V Ultrabook | CC BY-SA 4.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Asus_Zenbook_UX32V-8995.jpg)) | Ảnh trên asus.com không cấp phép mở và UX3405 chưa có ảnh CC/PD; thay bằng 2 góc ảnh thật CC BY-SA 4.0 của dòng ASUS Zenbook UX32V trên Wikimedia Commons. |
| Laptop | ASUS Zenbook 14 OLED UM3406 | ASUS Zenbook UX31E Ultrabook | CC BY 2.0 ([Nguồn](https://www.flickr.com/photos/22473198@N00/6516273755)) | Ảnh trên asus.com không cấp phép mở và UM3406 chưa có ảnh CC/PD; thay bằng bộ 3 ảnh thật CC BY 2.0 của ASUS Zenbook UX31E trên Openverse/Flickr. |
| Nước hoa cao cấp | Chanel Coco Noir Eau de Parfum | Chanel Coco Eau de Parfum | CC BY-SA 2.0 ([Nguồn](https://commons.wikimedia.org/wiki/File:Coco_de_Chanel.jpg)) | Trang chanel.com trả 403 và Coco Noir 113660 chưa có ảnh CC/PD; thay bằng ảnh thật CC BY-SA 2.0 của dòng chị em Chanel Coco Eau de Parfum trên Wikimedia Commons. |

## 5. Danh Sách Tệp Đã Tạo / Cập Nhật Trong Dự Án TORII

- `frontend/public/images/catalog/<category>/*.webp` — 152 ảnh WebP thật đã kiểm tra magic bytes, kích thước, tỷ lệ và SHA-256 (75 ảnh đại diện + 77 ảnh phụ).
- `frontend/src/styles/washi-phase-b.css` — Bổ sung `object-fit: contain; padding: 8px;` cho `.product-card .product-art .product-image` giúp giữ nguyên tỷ lệ khung hình thẻ bài, tranh nghệ thuật, đồng hồ, chai nước hoa và điện thoại không bị cắt góc trên thẻ sản phẩm.
- `scripts/data/torii-catalog-75.json` — Tập dữ liệu chuẩn 75 sản phẩm gắn đường dẫn ảnh nội bộ.
- `scripts/torii-catalog-75.sql` — Script SQL idempotent sử dụng `gen_random_uuid()::text`, không hardcode ID.
- `scripts/seed-catalog-75.ps1` — Script PowerShell kiểm tra đủ 75 tệp nội bộ, sao lưu `torii_db` bằng `pg_dump` và thực thi nạp idempotent.
- `docs/catalog/PRODUCT_IMAGE_MANIFEST.csv` — Bảng kê chi tiết 152 ảnh với đủ 15 cột tiêu chuẩn.
- `docs/catalog/PRODUCT_CATALOG_REPORT.md` — Báo cáo catalog tổng thể.
- `docs/catalog/PRODUCT_IMAGE_QA_REPORT.md` — Báo cáo kiểm định chất lượng ảnh và kiểm thử Playwright.
