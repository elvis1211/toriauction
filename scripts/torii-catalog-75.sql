-- =============================================================================
-- TORII 75-Product Real-Photo Presentation Catalog (Idempotent Seed)
-- 15 categories x 5 products = 75 products
-- Uses DB-generated UUID primary keys (gen_random_uuid()::text).
-- Deduplicates idempotently on (category_id, lower(trim(name))).
-- Non-destructive: preserves all existing rows; pauses legacy qa26 FIXED rows
-- so the public Marketplace cleanly showcases the 75 real-photo items.
-- =============================================================================
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL TIME ZONE 'UTC';
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Ensure legacy qa26 synthetic FIXED items are paused (not deleted) to avoid mixing cartoon drawings with real catalog
UPDATE products SET paused = TRUE, updated_at = NOW()
WHERE id LIKE 'qa26-product-%' AND kind = 'FIXED' AND paused = FALSE;

DO $$
DECLARE
    v_existing_id VARCHAR(36);
    v_base_ts TIMESTAMP := DATE_TRUNC('second', NOW());
BEGIN
    -- [01] Đồng hồ :: Rolex Submariner 124060
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-01'
       AND lower(trim(name)) = lower(trim('Rolex Submariner 124060'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Đồng hồ lặn Rolex Submariner vỏ thép Oystersteel, vành Cerachrom đen xoay đơn hướng, kim cọc dạ quang Chromalight và dây Oyster khóa an toàn. Dữ liệu trình diễn phi thương mại.',
               condition = 'LIKE_NEW',
               brand = 'Rolex',
               image_url = '/images/catalog/watches/rolex-submariner-124060-cover.webp',
               images = '["/images/catalog/watches/rolex-submariner-124060-cover.webp", "/images/catalog/watches/rolex-submariner-124060-2.webp", "/images/catalog/watches/rolex-submariner-124060-3.webp"]',
               price = 285000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-01',
            'Rolex Submariner 124060', 'Đồng hồ lặn Rolex Submariner vỏ thép Oystersteel, vành Cerachrom đen xoay đơn hướng, kim cọc dạ quang Chromalight và dây Oyster khóa an toàn. Dữ liệu trình diễn phi thương mại.', 'LIKE_NEW', 'Rolex',
            '/images/catalog/watches/rolex-submariner-124060-cover.webp', '["/images/catalog/watches/rolex-submariner-124060-cover.webp", "/images/catalog/watches/rolex-submariner-124060-2.webp", "/images/catalog/watches/rolex-submariner-124060-3.webp"]', 285000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (75 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [02] Đồng hồ :: Rolex Datejust 41
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-01'
       AND lower(trim(name)) = lower(trim('Rolex Datejust 41'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Đồng hồ Rolex Datejust kinh điển với vành khía đặc trưng, kính Cyclops phóng đại lịch ngày ở góc 3 giờ và bộ máy cơ tự động chuẩn Chronometer. Dữ liệu trình diễn phi thương mại.',
               condition = 'LIKE_NEW',
               brand = 'Rolex',
               image_url = '/images/catalog/watches/rolex-datejust-41-cover.webp',
               images = '["/images/catalog/watches/rolex-datejust-41-cover.webp", "/images/catalog/watches/rolex-datejust-41-2.webp", "/images/catalog/watches/rolex-datejust-41-3.webp"]',
               price = 265000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-01',
            'Rolex Datejust 41', 'Đồng hồ Rolex Datejust kinh điển với vành khía đặc trưng, kính Cyclops phóng đại lịch ngày ở góc 3 giờ và bộ máy cơ tự động chuẩn Chronometer. Dữ liệu trình diễn phi thương mại.', 'LIKE_NEW', 'Rolex',
            '/images/catalog/watches/rolex-datejust-41-cover.webp', '["/images/catalog/watches/rolex-datejust-41-cover.webp", "/images/catalog/watches/rolex-datejust-41-2.webp", "/images/catalog/watches/rolex-datejust-41-3.webp"]', 265000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (74 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [03] Đồng hồ :: Rolex GMT-Master II
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-01'
       AND lower(trim(name)) = lower(trim('Rolex GMT-Master II'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Đồng hồ Rolex GMT-Master II hỗ trợ theo dõi đồng thời hai múi giờ với kim GMT 24 giờ độc lập và vành xoay hai chiều đặc trưng của dòng du hành. Dữ liệu trình diễn phi thương mại.',
               condition = 'VERY_GOOD',
               brand = 'Rolex',
               image_url = '/images/catalog/watches/rolex-gmt-master-ii-cover.webp',
               images = '["/images/catalog/watches/rolex-gmt-master-ii-cover.webp", "/images/catalog/watches/rolex-gmt-master-ii-2.webp", "/images/catalog/watches/rolex-gmt-master-ii-3.webp"]',
               price = 395000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-01',
            'Rolex GMT-Master II', 'Đồng hồ Rolex GMT-Master II hỗ trợ theo dõi đồng thời hai múi giờ với kim GMT 24 giờ độc lập và vành xoay hai chiều đặc trưng của dòng du hành. Dữ liệu trình diễn phi thương mại.', 'VERY_GOOD', 'Rolex',
            '/images/catalog/watches/rolex-gmt-master-ii-cover.webp', '["/images/catalog/watches/rolex-gmt-master-ii-cover.webp", "/images/catalog/watches/rolex-gmt-master-ii-2.webp", "/images/catalog/watches/rolex-gmt-master-ii-3.webp"]', 395000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (73 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [04] Đồng hồ :: Rolex Cosmograph Daytona
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-01'
       AND lower(trim(name)) = lower(trim('Rolex Cosmograph Daytona'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Đồng hồ bấm giờ thể thao Rolex Cosmograph Daytona với thang đo tốc độ tachymeter trên vành bezel, ba mặt số phụ cân đối và bộ máy cơ chronograph chuẩn xác. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'Rolex',
               image_url = '/images/catalog/watches/rolex-cosmograph-daytona-cover.webp',
               images = '["/images/catalog/watches/rolex-cosmograph-daytona-cover.webp", "/images/catalog/watches/rolex-cosmograph-daytona-2.webp", "/images/catalog/watches/rolex-cosmograph-daytona-3.webp"]',
               price = 620000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-01',
            'Rolex Cosmograph Daytona', 'Đồng hồ bấm giờ thể thao Rolex Cosmograph Daytona với thang đo tốc độ tachymeter trên vành bezel, ba mặt số phụ cân đối và bộ máy cơ chronograph chuẩn xác. Dữ liệu trình diễn.', 'LIKE_NEW', 'Rolex',
            '/images/catalog/watches/rolex-cosmograph-daytona-cover.webp', '["/images/catalog/watches/rolex-cosmograph-daytona-cover.webp", "/images/catalog/watches/rolex-cosmograph-daytona-2.webp", "/images/catalog/watches/rolex-cosmograph-daytona-3.webp"]', 620000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (72 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [05] Đồng hồ :: Rolex Explorer 40
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-01'
       AND lower(trim(name)) = lower(trim('Rolex Explorer 40'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Đồng hồ thám hiểm Rolex Explorer thiết kế tối giản với mặt số đen dễ đọc, cọc số 3-6-9 đặc trưng, vỏ thép bền bỉ và khả năng chống nước 100m. Dữ liệu trình diễn phi thương mại.',
               condition = 'VERY_GOOD',
               brand = 'Rolex',
               image_url = '/images/catalog/watches/rolex-explorer-40-cover.webp',
               images = '["/images/catalog/watches/rolex-explorer-40-cover.webp"]',
               price = 215000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-01',
            'Rolex Explorer 40', 'Đồng hồ thám hiểm Rolex Explorer thiết kế tối giản với mặt số đen dễ đọc, cọc số 3-6-9 đặc trưng, vỏ thép bền bỉ và khả năng chống nước 100m. Dữ liệu trình diễn phi thương mại.', 'VERY_GOOD', 'Rolex',
            '/images/catalog/watches/rolex-explorer-40-cover.webp', '["/images/catalog/watches/rolex-explorer-40-cover.webp"]', 215000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (71 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [06] Túi xách hàng hiệu :: Louis Vuitton Noé Monogram Canvas
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-02'
       AND lower(trim(name)) = lower(trim('Louis Vuitton Noé Monogram Canvas'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Túi xách dáng bucket Louis Vuitton Noé chế tác từ chất liệu Monogram Canvas trứ danh kết hợp quai da Vachetta tự nhiên và miệng túi dây rút biểu tượng. Dữ liệu trình diễn.',
               condition = 'VERY_GOOD',
               brand = 'Louis Vuitton',
               image_url = '/images/catalog/designer-bags/louis-vuitton-noe-monogram-cover.webp',
               images = '["/images/catalog/designer-bags/louis-vuitton-noe-monogram-cover.webp"]',
               price = 46500000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-02',
            'Louis Vuitton Noé Monogram Canvas', 'Túi xách dáng bucket Louis Vuitton Noé chế tác từ chất liệu Monogram Canvas trứ danh kết hợp quai da Vachetta tự nhiên và miệng túi dây rút biểu tượng. Dữ liệu trình diễn.', 'VERY_GOOD', 'Louis Vuitton',
            '/images/catalog/designer-bags/louis-vuitton-noe-monogram-cover.webp', '["/images/catalog/designer-bags/louis-vuitton-noe-monogram-cover.webp"]', 46500000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (70 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [07] Túi xách hàng hiệu :: Louis Vuitton Bucket GM Monogram
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-02'
       AND lower(trim(name)) = lower(trim('Louis Vuitton Bucket GM Monogram'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Túi đeo vai Louis Vuitton Bucket GM họa tiết Monogram Canvas với hai quai da chỉnh độ dài, đáy gia cố chắc chắn và không gian chứa đồ rộng rãi. Dữ liệu trình diễn phi thương mại.',
               condition = 'GOOD',
               brand = 'Louis Vuitton',
               image_url = '/images/catalog/designer-bags/louis-vuitton-bucket-gm-monogram-cover.webp',
               images = '["/images/catalog/designer-bags/louis-vuitton-bucket-gm-monogram-cover.webp"]',
               price = 38500000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-02',
            'Louis Vuitton Bucket GM Monogram', 'Túi đeo vai Louis Vuitton Bucket GM họa tiết Monogram Canvas với hai quai da chỉnh độ dài, đáy gia cố chắc chắn và không gian chứa đồ rộng rãi. Dữ liệu trình diễn phi thương mại.', 'GOOD', 'Louis Vuitton',
            '/images/catalog/designer-bags/louis-vuitton-bucket-gm-monogram-cover.webp', '["/images/catalog/designer-bags/louis-vuitton-bucket-gm-monogram-cover.webp"]', 38500000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (69 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [08] Túi xách hàng hiệu :: Hermès Birkin Da Tự Nhiên
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-02'
       AND lower(trim(name)) = lower(trim('Hermès Birkin Da Tự Nhiên'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Túi xách biểu tượng Hermès Birkin hoàn thiện thủ công từ da cao cấp, khóa xoay kim loại đặc trưng và phom đứng sang trọng được giới sưu tầm săn đón. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'Hermès',
               image_url = '/images/catalog/designer-bags/hermes-birkin-classic-leather-cover.webp',
               images = '["/images/catalog/designer-bags/hermes-birkin-classic-leather-cover.webp", "/images/catalog/designer-bags/hermes-birkin-classic-leather-2.webp"]',
               price = 385000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-02',
            'Hermès Birkin Da Tự Nhiên', 'Túi xách biểu tượng Hermès Birkin hoàn thiện thủ công từ da cao cấp, khóa xoay kim loại đặc trưng và phom đứng sang trọng được giới sưu tầm săn đón. Dữ liệu trình diễn.', 'LIKE_NEW', 'Hermès',
            '/images/catalog/designer-bags/hermes-birkin-classic-leather-cover.webp', '["/images/catalog/designer-bags/hermes-birkin-classic-leather-cover.webp", "/images/catalog/designer-bags/hermes-birkin-classic-leather-2.webp"]', 385000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (68 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [09] Túi xách hàng hiệu :: Hermès Kelly Cổ Điển
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-02'
       AND lower(trim(name)) = lower(trim('Hermès Kelly Cổ Điển'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Túi xách Hermès Kelly dáng hình thang thanh lịch với quai xách đơn, nắp gập cài khóa đặc trưng và đường chỉ khâu tay tinh xảo theo chuẩn thủ công Pháp. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'Hermès',
               image_url = '/images/catalog/designer-bags/hermes-kelly-structured-bag-cover.webp',
               images = '["/images/catalog/designer-bags/hermes-kelly-structured-bag-cover.webp", "/images/catalog/designer-bags/hermes-kelly-structured-bag-2.webp"]',
               price = 345000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-02',
            'Hermès Kelly Cổ Điển', 'Túi xách Hermès Kelly dáng hình thang thanh lịch với quai xách đơn, nắp gập cài khóa đặc trưng và đường chỉ khâu tay tinh xảo theo chuẩn thủ công Pháp. Dữ liệu trình diễn.', 'LIKE_NEW', 'Hermès',
            '/images/catalog/designer-bags/hermes-kelly-structured-bag-cover.webp', '["/images/catalog/designer-bags/hermes-kelly-structured-bag-cover.webp", "/images/catalog/designer-bags/hermes-kelly-structured-bag-2.webp"]', 345000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (67 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [10] Túi xách hàng hiệu :: Chanel 2.55 Classic Flap
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-02'
       AND lower(trim(name)) = lower(trim('Chanel 2.55 Classic Flap'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Túi đeo vai Chanel 2.55 biểu tượng với họa tiết da chần trám kinh điển, khóa gập kim loại tinh tế và dây đeo xích thanh lịch phù hợp nhiều dịp trang trọng. Dữ liệu trình diễn.',
               condition = 'VERY_GOOD',
               brand = 'Chanel',
               image_url = '/images/catalog/designer-bags/chanel-255-classic-flap-cover.webp',
               images = '["/images/catalog/designer-bags/chanel-255-classic-flap-cover.webp"]',
               price = 245000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-02',
            'Chanel 2.55 Classic Flap', 'Túi đeo vai Chanel 2.55 biểu tượng với họa tiết da chần trám kinh điển, khóa gập kim loại tinh tế và dây đeo xích thanh lịch phù hợp nhiều dịp trang trọng. Dữ liệu trình diễn.', 'VERY_GOOD', 'Chanel',
            '/images/catalog/designer-bags/chanel-255-classic-flap-cover.webp', '["/images/catalog/designer-bags/chanel-255-classic-flap-cover.webp"]', 245000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (66 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [11] Trang sức & đá quý :: Tiffany & Co. Dây Chuyền Vàng Chế Tác Cổ Điển
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-03'
       AND lower(trim(name)) = lower(trim('Tiffany & Co. Dây Chuyền Vàng Chế Tác Cổ Điển'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu dây chuyền vàng chế tác tinh xảo của Tiffany & Co. thuộc bộ sưu tập bảo tàng Walters (Public Domain). Nội dung phục vụ trình diễn học tập, không bán hiện vật gốc.',
               condition = 'VERY_GOOD',
               brand = 'Tiffany & Co.',
               image_url = '/images/catalog/jewelry-gemstones/tiffany-gold-art-necklace-572121-cover.webp',
               images = '["/images/catalog/jewelry-gemstones/tiffany-gold-art-necklace-572121-cover.webp"]',
               price = 98000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-03',
            'Tiffany & Co. Dây Chuyền Vàng Chế Tác Cổ Điển', 'Ảnh tham chiếu dây chuyền vàng chế tác tinh xảo của Tiffany & Co. thuộc bộ sưu tập bảo tàng Walters (Public Domain). Nội dung phục vụ trình diễn học tập, không bán hiện vật gốc.', 'VERY_GOOD', 'Tiffany & Co.',
            '/images/catalog/jewelry-gemstones/tiffany-gold-art-necklace-572121-cover.webp', '["/images/catalog/jewelry-gemstones/tiffany-gold-art-necklace-572121-cover.webp"]', 98000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (65 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [12] Trang sức & đá quý :: Tiffany & Co. Dây Chuyền Mặt Đá Quý Thủ Công
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-03'
       AND lower(trim(name)) = lower(trim('Tiffany & Co. Dây Chuyền Mặt Đá Quý Thủ Công'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu dây chuyền mặt đá quý thủ công Tiffany & Co. (hồ sơ Walters 57.2168, Public Domain) với chi tiết chạm khắc cân đối. Phục vụ trình diễn, không bán hiện vật bảo tàng.',
               condition = 'VERY_GOOD',
               brand = 'Tiffany & Co.',
               image_url = '/images/catalog/jewelry-gemstones/tiffany-pendant-necklace-572168-cover.webp',
               images = '["/images/catalog/jewelry-gemstones/tiffany-pendant-necklace-572168-cover.webp", "/images/catalog/jewelry-gemstones/tiffany-pendant-necklace-572168-2.webp"]',
               price = 115000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-03',
            'Tiffany & Co. Dây Chuyền Mặt Đá Quý Thủ Công', 'Ảnh tham chiếu dây chuyền mặt đá quý thủ công Tiffany & Co. (hồ sơ Walters 57.2168, Public Domain) với chi tiết chạm khắc cân đối. Phục vụ trình diễn, không bán hiện vật bảo tàng.', 'VERY_GOOD', 'Tiffany & Co.',
            '/images/catalog/jewelry-gemstones/tiffany-pendant-necklace-572168-cover.webp', '["/images/catalog/jewelry-gemstones/tiffany-pendant-necklace-572168-cover.webp", "/images/catalog/jewelry-gemstones/tiffany-pendant-necklace-572168-2.webp"]', 115000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (64 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [13] Trang sức & đá quý :: Tiffany & Co. Trâm Cài Đá Quý Phong Cách Ai Cập
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-03'
       AND lower(trim(name)) = lower(trim('Tiffany & Co. Trâm Cài Đá Quý Phong Cách Ai Cập'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu trâm cài đá quý Tiffany & Co. mang cảm hứng nghệ thuật Ai Cập cổ đại (Walters 57.1482, Public Domain). Trưng bày phục vụ thuyết trình, không bán hiện vật gốc.',
               condition = 'VERY_GOOD',
               brand = 'Tiffany & Co.',
               image_url = '/images/catalog/jewelry-gemstones/tiffany-egyptianizing-brooch-571482-cover.webp',
               images = '["/images/catalog/jewelry-gemstones/tiffany-egyptianizing-brooch-571482-cover.webp", "/images/catalog/jewelry-gemstones/tiffany-egyptianizing-brooch-571482-2.webp"]',
               price = 86000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-03',
            'Tiffany & Co. Trâm Cài Đá Quý Phong Cách Ai Cập', 'Ảnh tham chiếu trâm cài đá quý Tiffany & Co. mang cảm hứng nghệ thuật Ai Cập cổ đại (Walters 57.1482, Public Domain). Trưng bày phục vụ thuyết trình, không bán hiện vật gốc.', 'VERY_GOOD', 'Tiffany & Co.',
            '/images/catalog/jewelry-gemstones/tiffany-egyptianizing-brooch-571482-cover.webp', '["/images/catalog/jewelry-gemstones/tiffany-egyptianizing-brooch-571482-cover.webp", "/images/catalog/jewelry-gemstones/tiffany-egyptianizing-brooch-571482-2.webp"]', 86000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (63 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [14] Trang sức & đá quý :: Tiffany & Co. Nhẫn Vàng Chạm Khắc Hàng Hải
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-03'
       AND lower(trim(name)) = lower(trim('Tiffany & Co. Nhẫn Vàng Chạm Khắc Hàng Hải'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu nhẫn vàng chạm khắc họa tiết hàng hải do Tiffany & Co. chế tác (Walters 57.1123, Public Domain) gồm góc chính diện và góc nghiêng. Chỉ dùng trình diễn phi thương mại.',
               condition = 'LIKE_NEW',
               brand = 'Tiffany & Co.',
               image_url = '/images/catalog/jewelry-gemstones/tiffany-nautical-gold-ring-571123-cover.webp',
               images = '["/images/catalog/jewelry-gemstones/tiffany-nautical-gold-ring-571123-cover.webp", "/images/catalog/jewelry-gemstones/tiffany-nautical-gold-ring-571123-2.webp"]',
               price = 68000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-03',
            'Tiffany & Co. Nhẫn Vàng Chạm Khắc Hàng Hải', 'Ảnh tham chiếu nhẫn vàng chạm khắc họa tiết hàng hải do Tiffany & Co. chế tác (Walters 57.1123, Public Domain) gồm góc chính diện và góc nghiêng. Chỉ dùng trình diễn phi thương mại.', 'LIKE_NEW', 'Tiffany & Co.',
            '/images/catalog/jewelry-gemstones/tiffany-nautical-gold-ring-571123-cover.webp', '["/images/catalog/jewelry-gemstones/tiffany-nautical-gold-ring-571123-cover.webp", "/images/catalog/jewelry-gemstones/tiffany-nautical-gold-ring-571123-2.webp"]', 68000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (62 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [15] Trang sức & đá quý :: Cartier Nhẫn Vàng Ba Sắc Trinity Cổ Điển
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-03'
       AND lower(trim(name)) = lower(trim('Cartier Nhẫn Vàng Ba Sắc Trinity Cổ Điển'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Nhẫn vàng ba sắc Cartier với ba vòng vàng đan xen hài hòa biểu trưng cho sự gắn kết, bề mặt đánh bóng gương chuẩn kim hoàn Pháp. Dữ liệu trình diễn học tập phi thương mại.',
               condition = 'LIKE_NEW',
               brand = 'Cartier',
               image_url = '/images/catalog/jewelry-gemstones/cartier-tricolor-gold-rings-cover.webp',
               images = '["/images/catalog/jewelry-gemstones/cartier-tricolor-gold-rings-cover.webp"]',
               price = 74000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-03',
            'Cartier Nhẫn Vàng Ba Sắc Trinity Cổ Điển', 'Nhẫn vàng ba sắc Cartier với ba vòng vàng đan xen hài hòa biểu trưng cho sự gắn kết, bề mặt đánh bóng gương chuẩn kim hoàn Pháp. Dữ liệu trình diễn học tập phi thương mại.', 'LIKE_NEW', 'Cartier',
            '/images/catalog/jewelry-gemstones/cartier-tricolor-gold-rings-cover.webp', '["/images/catalog/jewelry-gemstones/cartier-tricolor-gold-rings-cover.webp"]', 74000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (61 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [16] Sneakers :: Nike Air Force 1 '07
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-04'
       AND lower(trim(name)) = lower(trim('Nike Air Force 1 ''07'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller06',
               description = 'Giày thể thao biểu tượng Nike Air Force 1 ''07 phối trắng toàn bộ, thân da khâu nổi chắc chắn, mũi đục lỗ thoáng khí và đế cao su tích hợp đệm Nike Air êm ái. Dữ liệu trình diễn.',
               condition = 'NEW',
               brand = 'Nike',
               image_url = '/images/catalog/sneakers/nike-air-force-1-07-cover.webp',
               images = '["/images/catalog/sneakers/nike-air-force-1-07-cover.webp"]',
               price = 2950000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller06', 'cat-04',
            'Nike Air Force 1 ''07', 'Giày thể thao biểu tượng Nike Air Force 1 ''07 phối trắng toàn bộ, thân da khâu nổi chắc chắn, mũi đục lỗ thoáng khí và đế cao su tích hợp đệm Nike Air êm ái. Dữ liệu trình diễn.', 'NEW', 'Nike',
            '/images/catalog/sneakers/nike-air-force-1-07-cover.webp', '["/images/catalog/sneakers/nike-air-force-1-07-cover.webp"]', 2950000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (60 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [17] Sneakers :: Air Jordan 1 Low
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-04'
       AND lower(trim(name)) = lower(trim('Air Jordan 1 Low'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller06',
               description = 'Giày sneaker cổ thấp Air Jordan 1 Low lấy cảm hứng từ thiết kế bóng rổ năm 1985, thân da phối mảng màu tương phản, logo Wings gót giày và đệm Air-Sole đàn hồi. Dữ liệu trình diễn.',
               condition = 'NEW',
               brand = 'Jordan',
               image_url = '/images/catalog/sneakers/air-jordan-1-low-cover.webp',
               images = '["/images/catalog/sneakers/air-jordan-1-low-cover.webp", "/images/catalog/sneakers/air-jordan-1-low-2.webp"]',
               price = 3450000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller06', 'cat-04',
            'Air Jordan 1 Low', 'Giày sneaker cổ thấp Air Jordan 1 Low lấy cảm hứng từ thiết kế bóng rổ năm 1985, thân da phối mảng màu tương phản, logo Wings gót giày và đệm Air-Sole đàn hồi. Dữ liệu trình diễn.', 'NEW', 'Jordan',
            '/images/catalog/sneakers/air-jordan-1-low-cover.webp', '["/images/catalog/sneakers/air-jordan-1-low-cover.webp", "/images/catalog/sneakers/air-jordan-1-low-2.webp"]', 3450000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (59 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [18] Sneakers :: Nike SB Dunk Low Pro
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-04'
       AND lower(trim(name)) = lower(trim('Nike SB Dunk Low Pro'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller06',
               description = 'Giày trượt ván Nike SB Dunk Low Pro với lưỡi gà đệm dày, cổ giày ôm chân chắc chắn, đệm Zoom Air ở gót và đế cao su bám sàn ổn định. Dữ liệu trình diễn phi thương mại.',
               condition = 'NEW',
               brand = 'Nike',
               image_url = '/images/catalog/sneakers/nike-sb-dunk-low-pro-cover.webp',
               images = '["/images/catalog/sneakers/nike-sb-dunk-low-pro-cover.webp", "/images/catalog/sneakers/nike-sb-dunk-low-pro-2.webp", "/images/catalog/sneakers/nike-sb-dunk-low-pro-3.webp"]',
               price = 3650000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller06', 'cat-04',
            'Nike SB Dunk Low Pro', 'Giày trượt ván Nike SB Dunk Low Pro với lưỡi gà đệm dày, cổ giày ôm chân chắc chắn, đệm Zoom Air ở gót và đế cao su bám sàn ổn định. Dữ liệu trình diễn phi thương mại.', 'NEW', 'Nike',
            '/images/catalog/sneakers/nike-sb-dunk-low-pro-cover.webp', '["/images/catalog/sneakers/nike-sb-dunk-low-pro-cover.webp", "/images/catalog/sneakers/nike-sb-dunk-low-pro-2.webp", "/images/catalog/sneakers/nike-sb-dunk-low-pro-3.webp"]', 3650000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (58 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [19] Sneakers :: Nike Air Max 95 Big Bubble
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-04'
       AND lower(trim(name)) = lower(trim('Nike Air Max 95 Big Bubble'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller06',
               description = 'Giày chạy bộ cổ điển Nike Air Max 95 nổi bật với thân nhiều lớp lượn sóng lấy cảm hứng giải phẫu học và cửa sổ đệm khí Max Air lộ thiên cả mũi lẫn gót. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'Nike',
               image_url = '/images/catalog/sneakers/nike-air-max-95-cover.webp',
               images = '["/images/catalog/sneakers/nike-air-max-95-cover.webp", "/images/catalog/sneakers/nike-air-max-95-2.webp"]',
               price = 4850000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller06', 'cat-04',
            'Nike Air Max 95 Big Bubble', 'Giày chạy bộ cổ điển Nike Air Max 95 nổi bật với thân nhiều lớp lượn sóng lấy cảm hứng giải phẫu học và cửa sổ đệm khí Max Air lộ thiên cả mũi lẫn gót. Dữ liệu trình diễn.', 'LIKE_NEW', 'Nike',
            '/images/catalog/sneakers/nike-air-max-95-cover.webp', '["/images/catalog/sneakers/nike-air-max-95-cover.webp", "/images/catalog/sneakers/nike-air-max-95-2.webp"]', 4850000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (57 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [20] Sneakers :: Nike Air Max 90
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-04'
       AND lower(trim(name)) = lower(trim('Nike Air Max 90'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller06',
               description = 'Giày thể thao Nike Air Max 90 với cửa sổ đệm khí Max Air đặc trưng ở gót, mảng ốp TPU sắc nét và đế cao su rãnh Waffle bám đường linh hoạt cho di chuyển hằng ngày. Dữ liệu trình diễn.',
               condition = 'NEW',
               brand = 'Nike',
               image_url = '/images/catalog/sneakers/nike-air-max-90-cover.webp',
               images = '["/images/catalog/sneakers/nike-air-max-90-cover.webp", "/images/catalog/sneakers/nike-air-max-90-2.webp", "/images/catalog/sneakers/nike-air-max-90-3.webp"]',
               price = 3550000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller06', 'cat-04',
            'Nike Air Max 90', 'Giày thể thao Nike Air Max 90 với cửa sổ đệm khí Max Air đặc trưng ở gót, mảng ốp TPU sắc nét và đế cao su rãnh Waffle bám đường linh hoạt cho di chuyển hằng ngày. Dữ liệu trình diễn.', 'NEW', 'Nike',
            '/images/catalog/sneakers/nike-air-max-90-cover.webp', '["/images/catalog/sneakers/nike-air-max-90-cover.webp", "/images/catalog/sneakers/nike-air-max-90-2.webp", "/images/catalog/sneakers/nike-air-max-90-3.webp"]', 3550000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (56 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [21] Trading Card :: Thẻ Sưu Tầm T206 Honus Wagner (1909–1911)
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-05'
       AND lower(trim(name)) = lower(trim('Thẻ Sưu Tầm T206 Honus Wagner (1909–1911)'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Ảnh tham chiếu thẻ bài sưu tầm huyền thoại T206 Honus Wagner phát hành 1909–1911 thuộc bộ sưu tập Burdick (Public Domain). Trưng bày phục vụ thuyết trình, không bán hiện vật gốc.',
               condition = 'VERY_GOOD',
               brand = 'American Tobacco Co.',
               image_url = '/images/catalog/trading-cards/t206-honus-wagner-1909-cover.webp',
               images = '["/images/catalog/trading-cards/t206-honus-wagner-1909-cover.webp"]',
               price = 450000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-05',
            'Thẻ Sưu Tầm T206 Honus Wagner (1909–1911)', 'Ảnh tham chiếu thẻ bài sưu tầm huyền thoại T206 Honus Wagner phát hành 1909–1911 thuộc bộ sưu tập Burdick (Public Domain). Trưng bày phục vụ thuyết trình, không bán hiện vật gốc.', 'VERY_GOOD', 'American Tobacco Co.',
            '/images/catalog/trading-cards/t206-honus-wagner-1909-cover.webp', '["/images/catalog/trading-cards/t206-honus-wagner-1909-cover.webp"]', 450000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (55 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [22] Trading Card :: Thẻ Sưu Tầm T206 Ty Cobb (1909–1911)
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-05'
       AND lower(trim(name)) = lower(trim('Thẻ Sưu Tầm T206 Ty Cobb (1909–1911)'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Ảnh tham chiếu thẻ bài sưu tầm T206 Ty Cobb (1909–1911) đầy đủ mặt trước chân dung màu nền đỏ và mặt sau in nhãn cổ điển (Public Domain). Phục vụ trình diễn phi thương mại.',
               condition = 'VERY_GOOD',
               brand = 'American Tobacco Co.',
               image_url = '/images/catalog/trading-cards/t206-ty-cobb-1909-cover.webp',
               images = '["/images/catalog/trading-cards/t206-ty-cobb-1909-cover.webp", "/images/catalog/trading-cards/t206-ty-cobb-1909-2.webp"]',
               price = 185000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-05',
            'Thẻ Sưu Tầm T206 Ty Cobb (1909–1911)', 'Ảnh tham chiếu thẻ bài sưu tầm T206 Ty Cobb (1909–1911) đầy đủ mặt trước chân dung màu nền đỏ và mặt sau in nhãn cổ điển (Public Domain). Phục vụ trình diễn phi thương mại.', 'VERY_GOOD', 'American Tobacco Co.',
            '/images/catalog/trading-cards/t206-ty-cobb-1909-cover.webp', '["/images/catalog/trading-cards/t206-ty-cobb-1909-cover.webp", "/images/catalog/trading-cards/t206-ty-cobb-1909-2.webp"]', 185000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (54 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [23] Trading Card :: Thẻ Sưu Tầm T205 Cy Young Gold Border (1911)
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-05'
       AND lower(trim(name)) = lower(trim('Thẻ Sưu Tầm T205 Cy Young Gold Border (1911)'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Ảnh tham chiếu thẻ bài sưu tầm T205 Cy Young viền vàng năm 1911 in thạch bản màu đặc trưng của thời kỳ đầu lịch sử thẻ bài thể thao (Public Domain). Chỉ phục vụ thuyết trình.',
               condition = 'GOOD',
               brand = 'American Tobacco Co.',
               image_url = '/images/catalog/trading-cards/t205-cy-young-1911-cover.webp',
               images = '["/images/catalog/trading-cards/t205-cy-young-1911-cover.webp"]',
               price = 125000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-05',
            'Thẻ Sưu Tầm T205 Cy Young Gold Border (1911)', 'Ảnh tham chiếu thẻ bài sưu tầm T205 Cy Young viền vàng năm 1911 in thạch bản màu đặc trưng của thời kỳ đầu lịch sử thẻ bài thể thao (Public Domain). Chỉ phục vụ thuyết trình.', 'GOOD', 'American Tobacco Co.',
            '/images/catalog/trading-cards/t205-cy-young-1911-cover.webp', '["/images/catalog/trading-cards/t205-cy-young-1911-cover.webp"]', 125000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (53 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [24] Trading Card :: Thẻ Sưu Tầm T206 Christy Mathewson (1909–1911)
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-05'
       AND lower(trim(name)) = lower(trim('Thẻ Sưu Tầm T206 Christy Mathewson (1909–1911)'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Ảnh tham chiếu thẻ bài sưu tầm T206 Christy Mathewson đội New York Giants phát hành giai đoạn 1909–1911 (Public Domain). Dùng làm dữ liệu minh họa phi thương mại trên TORII.',
               condition = 'VERY_GOOD',
               brand = 'American Tobacco Co.',
               image_url = '/images/catalog/trading-cards/t206-christy-mathewson-1909-cover.webp',
               images = '["/images/catalog/trading-cards/t206-christy-mathewson-1909-cover.webp"]',
               price = 145000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-05',
            'Thẻ Sưu Tầm T206 Christy Mathewson (1909–1911)', 'Ảnh tham chiếu thẻ bài sưu tầm T206 Christy Mathewson đội New York Giants phát hành giai đoạn 1909–1911 (Public Domain). Dùng làm dữ liệu minh họa phi thương mại trên TORII.', 'VERY_GOOD', 'American Tobacco Co.',
            '/images/catalog/trading-cards/t206-christy-mathewson-1909-cover.webp', '["/images/catalog/trading-cards/t206-christy-mathewson-1909-cover.webp"]', 145000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (52 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [25] Trading Card :: Thẻ Sưu Tầm T206 Walter Johnson (1909–1911)
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-05'
       AND lower(trim(name)) = lower(trim('Thẻ Sưu Tầm T206 Walter Johnson (1909–1911)'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Ảnh tham chiếu thẻ bài sưu tầm cổ điển T206 Walter Johnson (1909–1911) với kỹ thuật in thạch bản màu thủ công (Public Domain). Trưng bày phục vụ thuyết trình phi thương mại.',
               condition = 'GOOD',
               brand = 'American Tobacco Co.',
               image_url = '/images/catalog/trading-cards/t206-walter-johnson-1909-cover.webp',
               images = '["/images/catalog/trading-cards/t206-walter-johnson-1909-cover.webp"]',
               price = 135000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-05',
            'Thẻ Sưu Tầm T206 Walter Johnson (1909–1911)', 'Ảnh tham chiếu thẻ bài sưu tầm cổ điển T206 Walter Johnson (1909–1911) với kỹ thuật in thạch bản màu thủ công (Public Domain). Trưng bày phục vụ thuyết trình phi thương mại.', 'GOOD', 'American Tobacco Co.',
            '/images/catalog/trading-cards/t206-walter-johnson-1909-cover.webp', '["/images/catalog/trading-cards/t206-walter-johnson-1909-cover.webp"]', 135000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (51 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [26] Figure & mô hình :: Nendoroid Hatsune Miku
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-06'
       AND lower(trim(name)) = lower(trim('Nendoroid Hatsune Miku'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Mô hình Nendoroid Hatsune Miku chính hãng Good Smile Company tỷ lệ chibi với khớp cử động linh hoạt, phụ kiện thay thế và đế trưng bày trong suốt. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'Good Smile Company',
               image_url = '/images/catalog/figures-models/nendoroid-hatsune-miku-cover.webp',
               images = '["/images/catalog/figures-models/nendoroid-hatsune-miku-cover.webp", "/images/catalog/figures-models/nendoroid-hatsune-miku-2.webp"]',
               price = 1650000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-06',
            'Nendoroid Hatsune Miku', 'Mô hình Nendoroid Hatsune Miku chính hãng Good Smile Company tỷ lệ chibi với khớp cử động linh hoạt, phụ kiện thay thế và đế trưng bày trong suốt. Dữ liệu trình diễn.', 'LIKE_NEW', 'Good Smile Company',
            '/images/catalog/figures-models/nendoroid-hatsune-miku-cover.webp', '["/images/catalog/figures-models/nendoroid-hatsune-miku-cover.webp", "/images/catalog/figures-models/nendoroid-hatsune-miku-2.webp"]', 1650000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (50 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [27] Figure & mô hình :: Nendoroid Link: Breath of the Wild Ver.
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-06'
       AND lower(trim(name)) = lower(trim('Nendoroid Link: Breath of the Wild Ver.'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Mô hình nhân vật Nendoroid Link của Good Smile Company tạo hình sắc nét, sơn mờ tinh tế cùng khớp xoay đa chiều và phụ kiện chiến đấu đi kèm. Dữ liệu trình diễn phi thương mại.',
               condition = 'LIKE_NEW',
               brand = 'Good Smile Company',
               image_url = '/images/catalog/figures-models/nendoroid-link-cover.webp',
               images = '["/images/catalog/figures-models/nendoroid-link-cover.webp", "/images/catalog/figures-models/nendoroid-link-2.webp"]',
               price = 1850000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-06',
            'Nendoroid Link: Breath of the Wild Ver.', 'Mô hình nhân vật Nendoroid Link của Good Smile Company tạo hình sắc nét, sơn mờ tinh tế cùng khớp xoay đa chiều và phụ kiện chiến đấu đi kèm. Dữ liệu trình diễn phi thương mại.', 'LIKE_NEW', 'Good Smile Company',
            '/images/catalog/figures-models/nendoroid-link-cover.webp', '["/images/catalog/figures-models/nendoroid-link-cover.webp", "/images/catalog/figures-models/nendoroid-link-2.webp"]', 1850000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (49 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [28] Figure & mô hình :: Nendoroid L (Death Note)
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-06'
       AND lower(trim(name)) = lower(trim('Nendoroid L (Death Note)'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Mô hình Nendoroid nhân vật thám tử L trong bộ Death Note do Good Smile Company sản xuất, hoàn thiện chi tiết dáng ngồi đặc trưng và biểu cảm chuẩn nguyên tác. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'Good Smile Company',
               image_url = '/images/catalog/figures-models/nendoroid-l-death-note-cover.webp',
               images = '["/images/catalog/figures-models/nendoroid-l-death-note-cover.webp"]',
               price = 1950000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-06',
            'Nendoroid L (Death Note)', 'Mô hình Nendoroid nhân vật thám tử L trong bộ Death Note do Good Smile Company sản xuất, hoàn thiện chi tiết dáng ngồi đặc trưng và biểu cảm chuẩn nguyên tác. Dữ liệu trình diễn.', 'LIKE_NEW', 'Good Smile Company',
            '/images/catalog/figures-models/nendoroid-l-death-note-cover.webp', '["/images/catalog/figures-models/nendoroid-l-death-note-cover.webp"]', 1950000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (48 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [29] Figure & mô hình :: Nendoroid Light Yagami (Death Note)
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-06'
       AND lower(trim(name)) = lower(trim('Nendoroid Light Yagami (Death Note)'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Mô hình Nendoroid Light Yagami dòng sưu tầm Good Smile Company với tạo hình đồng phục học sinh, phụ kiện sổ tay biểu tượng và đế trưng bày đi kèm. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'Good Smile Company',
               image_url = '/images/catalog/figures-models/nendoroid-light-yagami-cover.webp',
               images = '["/images/catalog/figures-models/nendoroid-light-yagami-cover.webp"]',
               price = 1950000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-06',
            'Nendoroid Light Yagami (Death Note)', 'Mô hình Nendoroid Light Yagami dòng sưu tầm Good Smile Company với tạo hình đồng phục học sinh, phụ kiện sổ tay biểu tượng và đế trưng bày đi kèm. Dữ liệu trình diễn.', 'LIKE_NEW', 'Good Smile Company',
            '/images/catalog/figures-models/nendoroid-light-yagami-cover.webp', '["/images/catalog/figures-models/nendoroid-light-yagami-cover.webp"]', 1950000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (47 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [30] Figure & mô hình :: Nendoroid Kirishima (Kantai Collection)
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-06'
       AND lower(trim(name)) = lower(trim('Nendoroid Kirishima (Kantai Collection)'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Mô hình Nendoroid Kirishima thuộc dòng Kantai Collection của Good Smile Company với bộ trang bị giáp hạm tách rời, chi tiết sơn sắc nét và khớp xoay linh hoạt. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'Good Smile Company',
               image_url = '/images/catalog/figures-models/nendoroid-kirishima-kancolle-cover.webp',
               images = '["/images/catalog/figures-models/nendoroid-kirishima-kancolle-cover.webp"]',
               price = 1750000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-06',
            'Nendoroid Kirishima (Kantai Collection)', 'Mô hình Nendoroid Kirishima thuộc dòng Kantai Collection của Good Smile Company với bộ trang bị giáp hạm tách rời, chi tiết sơn sắc nét và khớp xoay linh hoạt. Dữ liệu trình diễn.', 'LIKE_NEW', 'Good Smile Company',
            '/images/catalog/figures-models/nendoroid-kirishima-kancolle-cover.webp', '["/images/catalog/figures-models/nendoroid-kirishima-kancolle-cover.webp"]', 1750000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (46 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [31] LEGO sưu tầm :: LEGO Titanic 10294
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-07'
       AND lower(trim(name)) = lower(trim('LEGO Titanic 10294'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Bộ mô hình trưng bày LEGO Titanic 10294 tỷ lệ 1:200 tái hiện khoang tàu, bốn ống khói biểu tượng và buồng máy có thể tách rời theo từng phân đoạn. Dữ liệu trình diễn phi thương mại.',
               condition = 'LIKE_NEW',
               brand = 'LEGO',
               image_url = '/images/catalog/collectible-lego/lego-titanic-10294-cover.webp',
               images = '["/images/catalog/collectible-lego/lego-titanic-10294-cover.webp", "/images/catalog/collectible-lego/lego-titanic-10294-2.webp", "/images/catalog/collectible-lego/lego-titanic-10294-3.webp"]',
               price = 18500000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-07',
            'LEGO Titanic 10294', 'Bộ mô hình trưng bày LEGO Titanic 10294 tỷ lệ 1:200 tái hiện khoang tàu, bốn ống khói biểu tượng và buồng máy có thể tách rời theo từng phân đoạn. Dữ liệu trình diễn phi thương mại.', 'LIKE_NEW', 'LEGO',
            '/images/catalog/collectible-lego/lego-titanic-10294-cover.webp', '["/images/catalog/collectible-lego/lego-titanic-10294-cover.webp", "/images/catalog/collectible-lego/lego-titanic-10294-2.webp", "/images/catalog/collectible-lego/lego-titanic-10294-3.webp"]', 18500000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (45 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [32] LEGO sưu tầm :: LEGO Eiffel Tower 10307
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-07'
       AND lower(trim(name)) = lower(trim('LEGO Eiffel Tower 10307'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Bộ lắp ráp kiến trúc LEGO Eiffel Tower 10307 nổi bật với kết cấu giàn thép đối xứng nhiều tầng, vòm chân đế công viên và chiều cao trưng bày ấn tượng. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'LEGO',
               image_url = '/images/catalog/collectible-lego/lego-eiffel-tower-10307-cover.webp',
               images = '["/images/catalog/collectible-lego/lego-eiffel-tower-10307-cover.webp", "/images/catalog/collectible-lego/lego-eiffel-tower-10307-2.webp", "/images/catalog/collectible-lego/lego-eiffel-tower-10307-3.webp"]',
               price = 16800000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-07',
            'LEGO Eiffel Tower 10307', 'Bộ lắp ráp kiến trúc LEGO Eiffel Tower 10307 nổi bật với kết cấu giàn thép đối xứng nhiều tầng, vòm chân đế công viên và chiều cao trưng bày ấn tượng. Dữ liệu trình diễn.', 'LIKE_NEW', 'LEGO',
            '/images/catalog/collectible-lego/lego-eiffel-tower-10307-cover.webp', '["/images/catalog/collectible-lego/lego-eiffel-tower-10307-cover.webp", "/images/catalog/collectible-lego/lego-eiffel-tower-10307-2.webp", "/images/catalog/collectible-lego/lego-eiffel-tower-10307-3.webp"]', 16800000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (44 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [33] LEGO sưu tầm :: LEGO Star Wars Millennium Falcon 75192
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-07'
       AND lower(trim(name)) = lower(trim('LEGO Star Wars Millennium Falcon 75192'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Siêu phẩm LEGO Star Wars Ultimate Collector Series Millennium Falcon 75192 với 7.541 mảnh ghép, khoang lái chi tiết, đĩa cảm biến thay thế và khung thân đồ sộ. Dữ liệu trình diễn.',
               condition = 'NEW',
               brand = 'LEGO',
               image_url = '/images/catalog/collectible-lego/lego-star-wars-millennium-falcon-75192-cover.webp',
               images = '["/images/catalog/collectible-lego/lego-star-wars-millennium-falcon-75192-cover.webp", "/images/catalog/collectible-lego/lego-star-wars-millennium-falcon-75192-2.webp"]',
               price = 22500000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-07',
            'LEGO Star Wars Millennium Falcon 75192', 'Siêu phẩm LEGO Star Wars Ultimate Collector Series Millennium Falcon 75192 với 7.541 mảnh ghép, khoang lái chi tiết, đĩa cảm biến thay thế và khung thân đồ sộ. Dữ liệu trình diễn.', 'NEW', 'LEGO',
            '/images/catalog/collectible-lego/lego-star-wars-millennium-falcon-75192-cover.webp', '["/images/catalog/collectible-lego/lego-star-wars-millennium-falcon-75192-cover.webp", "/images/catalog/collectible-lego/lego-star-wars-millennium-falcon-75192-2.webp"]', 22500000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (43 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [34] LEGO sưu tầm :: LEGO The Lord of the Rings: Rivendell 10316
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-07'
       AND lower(trim(name)) = lower(trim('LEGO The Lord of the Rings: Rivendell 10316'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Bộ sưu tầm LEGO The Lord of the Rings: Rivendell 10316 tái hiện thung lũng tiên cảnh với mái ngói màu tinh xảo, cây lá thu, cầu đá và quảng trường Hội đồng Elrond. Dữ liệu trình diễn.',
               condition = 'NEW',
               brand = 'LEGO',
               image_url = '/images/catalog/collectible-lego/lego-lord-of-the-rings-rivendell-10316-cover.webp',
               images = '["/images/catalog/collectible-lego/lego-lord-of-the-rings-rivendell-10316-cover.webp", "/images/catalog/collectible-lego/lego-lord-of-the-rings-rivendell-10316-2.webp", "/images/catalog/collectible-lego/lego-lord-of-the-rings-rivendell-10316-3.webp"]',
               price = 13900000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-07',
            'LEGO The Lord of the Rings: Rivendell 10316', 'Bộ sưu tầm LEGO The Lord of the Rings: Rivendell 10316 tái hiện thung lũng tiên cảnh với mái ngói màu tinh xảo, cây lá thu, cầu đá và quảng trường Hội đồng Elrond. Dữ liệu trình diễn.', 'NEW', 'LEGO',
            '/images/catalog/collectible-lego/lego-lord-of-the-rings-rivendell-10316-cover.webp', '["/images/catalog/collectible-lego/lego-lord-of-the-rings-rivendell-10316-cover.webp", "/images/catalog/collectible-lego/lego-lord-of-the-rings-rivendell-10316-2.webp", "/images/catalog/collectible-lego/lego-lord-of-the-rings-rivendell-10316-3.webp"]', 13900000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (42 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [35] LEGO sưu tầm :: LEGO Harry Potter Hogwarts Castle 71043
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-07'
       AND lower(trim(name)) = lower(trim('LEGO Harry Potter Hogwarts Castle 71043'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller01',
               description = 'Bộ mô hình lâu đài LEGO Harry Potter Hogwarts Castle 71043 với hơn 6.000 chi tiết mô phỏng Đại Sảnh Đường, tháp đồng hồ, cầu đá và các phòng học biểu tượng. Dữ liệu trình diễn.',
               condition = 'LIKE_NEW',
               brand = 'LEGO',
               image_url = '/images/catalog/collectible-lego/lego-harry-potter-hogwarts-castle-71043-cover.webp',
               images = '["/images/catalog/collectible-lego/lego-harry-potter-hogwarts-castle-71043-cover.webp", "/images/catalog/collectible-lego/lego-harry-potter-hogwarts-castle-71043-2.webp", "/images/catalog/collectible-lego/lego-harry-potter-hogwarts-castle-71043-3.webp"]',
               price = 12400000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller01', 'cat-07',
            'LEGO Harry Potter Hogwarts Castle 71043', 'Bộ mô hình lâu đài LEGO Harry Potter Hogwarts Castle 71043 với hơn 6.000 chi tiết mô phỏng Đại Sảnh Đường, tháp đồng hồ, cầu đá và các phòng học biểu tượng. Dữ liệu trình diễn.', 'LIKE_NEW', 'LEGO',
            '/images/catalog/collectible-lego/lego-harry-potter-hogwarts-castle-71043-cover.webp', '["/images/catalog/collectible-lego/lego-harry-potter-hogwarts-castle-71043-cover.webp", "/images/catalog/collectible-lego/lego-harry-potter-hogwarts-castle-71043-2.webp", "/images/catalog/collectible-lego/lego-harry-potter-hogwarts-castle-71043-3.webp"]', 12400000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (41 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [36] Đồ cổ :: Bình gốm men ngọc Longquan thời Minh
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-08'
       AND lower(trim(name)) = lower(trim('Bình gốm men ngọc Longquan thời Minh'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu bình gốm men ngọc Longquan thời Minh thế kỷ 15 (hồ sơ The Met 47443, Open Access CC0). Chỉ giới thiệu tư liệu thuyết trình, không chào bán hiện vật bảo tàng.',
               condition = 'VERY_GOOD',
               brand = 'Gốm Longquan (Tham chiếu Met)',
               image_url = '/images/catalog/antiques/binh-gom-men-ngoc-longquan-thoi-minh-cover.webp',
               images = '["/images/catalog/antiques/binh-gom-men-ngoc-longquan-thoi-minh-cover.webp", "/images/catalog/antiques/binh-gom-men-ngoc-longquan-thoi-minh-2.webp", "/images/catalog/antiques/binh-gom-men-ngoc-longquan-thoi-minh-3.webp"]',
               price = 185000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-08',
            'Bình gốm men ngọc Longquan thời Minh', 'Ảnh tham chiếu bình gốm men ngọc Longquan thời Minh thế kỷ 15 (hồ sơ The Met 47443, Open Access CC0). Chỉ giới thiệu tư liệu thuyết trình, không chào bán hiện vật bảo tàng.', 'VERY_GOOD', 'Gốm Longquan (Tham chiếu Met)',
            '/images/catalog/antiques/binh-gom-men-ngoc-longquan-thoi-minh-cover.webp', '["/images/catalog/antiques/binh-gom-men-ngoc-longquan-thoi-minh-cover.webp", "/images/catalog/antiques/binh-gom-men-ngoc-longquan-thoi-minh-2.webp", "/images/catalog/antiques/binh-gom-men-ngoc-longquan-thoi-minh-3.webp"]', 185000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (40 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [37] Đồ cổ :: Gương đồng Trung Quốc thời Hán
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-08'
       AND lower(trim(name)) = lower(trim('Gương đồng Trung Quốc thời Hán'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu gương đồng cổ đúc hoa văn nổi hình học đối xứng thời Hán (hồ sơ The Met 61420, Open Access CC0). Tư liệu phục vụ thuyết trình, không chào bán hiện vật gốc.',
               condition = 'GOOD',
               brand = 'Cổ vật đồng (Tham chiếu Met)',
               image_url = '/images/catalog/antiques/guong-dong-trung-quoc-thoi-han-cover.webp',
               images = '["/images/catalog/antiques/guong-dong-trung-quoc-thoi-han-cover.webp"]',
               price = 95000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-08',
            'Gương đồng Trung Quốc thời Hán', 'Ảnh tham chiếu gương đồng cổ đúc hoa văn nổi hình học đối xứng thời Hán (hồ sơ The Met 61420, Open Access CC0). Tư liệu phục vụ thuyết trình, không chào bán hiện vật gốc.', 'GOOD', 'Cổ vật đồng (Tham chiếu Met)',
            '/images/catalog/antiques/guong-dong-trung-quoc-thoi-han-cover.webp', '["/images/catalog/antiques/guong-dong-trung-quoc-thoi-han-cover.webp"]', 95000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (39 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [38] Đồ cổ :: Hộp trà Nhật Bản đầu thời Edo
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-08'
       AND lower(trim(name)) = lower(trim('Hộp trà Nhật Bản đầu thời Edo'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu hộp trà gốm chaire Nhật Bản đầu thời Edo thế kỷ 17 phủ men nâu trầm tự nhiên (hồ sơ The Met 52206, CC0). Chỉ dùng trình diễn, không bán hiện vật bảo tàng.',
               condition = 'VERY_GOOD',
               brand = 'Trà cụ Edo (Tham chiếu Met)',
               image_url = '/images/catalog/antiques/hop-tra-nhat-ban-dau-thoi-edo-cover.webp',
               images = '["/images/catalog/antiques/hop-tra-nhat-ban-dau-thoi-edo-cover.webp", "/images/catalog/antiques/hop-tra-nhat-ban-dau-thoi-edo-2.webp", "/images/catalog/antiques/hop-tra-nhat-ban-dau-thoi-edo-3.webp"]',
               price = 120000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-08',
            'Hộp trà Nhật Bản đầu thời Edo', 'Ảnh tham chiếu hộp trà gốm chaire Nhật Bản đầu thời Edo thế kỷ 17 phủ men nâu trầm tự nhiên (hồ sơ The Met 52206, CC0). Chỉ dùng trình diễn, không bán hiện vật bảo tàng.', 'VERY_GOOD', 'Trà cụ Edo (Tham chiếu Met)',
            '/images/catalog/antiques/hop-tra-nhat-ban-dau-thoi-edo-cover.webp', '["/images/catalog/antiques/hop-tra-nhat-ban-dau-thoi-edo-cover.webp", "/images/catalog/antiques/hop-tra-nhat-ban-dau-thoi-edo-2.webp", "/images/catalog/antiques/hop-tra-nhat-ban-dau-thoi-edo-3.webp"]', 120000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (38 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [39] Đồ cổ :: Đồng hồ cổ Pháp thế kỷ 18 — Rue de Bondy
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-08'
       AND lower(trim(name)) = lower(trim('Đồng hồ cổ Pháp thế kỷ 18 — Rue de Bondy'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu đồng hồ để bàn Pháp thế kỷ 18 chế tác đồng mạ vàng tinh xảo (hồ sơ The Met 191994, Open Access CC0). Tư liệu minh họa thuyết trình, không bán hiện vật bảo tàng.',
               condition = 'VERY_GOOD',
               brand = 'Chế tác Pháp TK18 (Tham chiếu Met)',
               image_url = '/images/catalog/antiques/dong-ho-co-phap-the-ky-18-rue-de-bondy-cover.webp',
               images = '["/images/catalog/antiques/dong-ho-co-phap-the-ky-18-rue-de-bondy-cover.webp"]',
               price = 240000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-08',
            'Đồng hồ cổ Pháp thế kỷ 18 — Rue de Bondy', 'Ảnh tham chiếu đồng hồ để bàn Pháp thế kỷ 18 chế tác đồng mạ vàng tinh xảo (hồ sơ The Met 191994, Open Access CC0). Tư liệu minh họa thuyết trình, không bán hiện vật bảo tàng.', 'VERY_GOOD', 'Chế tác Pháp TK18 (Tham chiếu Met)',
            '/images/catalog/antiques/dong-ho-co-phap-the-ky-18-rue-de-bondy-cover.webp', '["/images/catalog/antiques/dong-ho-co-phap-the-ky-18-rue-de-bondy-cover.webp"]', 240000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (37 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [40] Đồ cổ :: Đồng hồ bỏ túi Breguet et Fils
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-08'
       AND lower(trim(name)) = lower(trim('Đồng hồ bỏ túi Breguet et Fils'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu đồng hồ bỏ túi Breguet et Fils khoảng năm 1900 gồm mặt số và chi tiết bộ máy cơ tinh xảo (hồ sơ The Met 206812, CC0). Tư liệu thuyết trình, không bán hiện vật gốc.',
               condition = 'VERY_GOOD',
               brand = 'Breguet et Fils (Tham chiếu Met)',
               image_url = '/images/catalog/antiques/dong-ho-bo-tui-breguet-et-fils-cover.webp',
               images = '["/images/catalog/antiques/dong-ho-bo-tui-breguet-et-fils-cover.webp", "/images/catalog/antiques/dong-ho-bo-tui-breguet-et-fils-2.webp", "/images/catalog/antiques/dong-ho-bo-tui-breguet-et-fils-3.webp"]',
               price = 310000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-08',
            'Đồng hồ bỏ túi Breguet et Fils', 'Ảnh tham chiếu đồng hồ bỏ túi Breguet et Fils khoảng năm 1900 gồm mặt số và chi tiết bộ máy cơ tinh xảo (hồ sơ The Met 206812, CC0). Tư liệu thuyết trình, không bán hiện vật gốc.', 'VERY_GOOD', 'Breguet et Fils (Tham chiếu Met)',
            '/images/catalog/antiques/dong-ho-bo-tui-breguet-et-fils-cover.webp', '["/images/catalog/antiques/dong-ho-bo-tui-breguet-et-fils-cover.webp", "/images/catalog/antiques/dong-ho-bo-tui-breguet-et-fils-2.webp", "/images/catalog/antiques/dong-ho-bo-tui-breguet-et-fils-3.webp"]', 310000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (36 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [41] Tranh nghệ thuật :: Vincent van Gogh — The Bedroom
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-09'
       AND lower(trim(name)) = lower(trim('Vincent van Gogh — The Bedroom'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu kiệt tác sơn dầu The Bedroom (1889) của Vincent van Gogh thuộc Art Institute of Chicago (Public Domain). Nội dung phục vụ thuyết trình, không bán tác phẩm gốc.',
               condition = 'VERY_GOOD',
               brand = 'Vincent van Gogh',
               image_url = '/images/catalog/fine-art/vincent-van-gogh-the-bedroom-cover.webp',
               images = '["/images/catalog/fine-art/vincent-van-gogh-the-bedroom-cover.webp"]',
               price = 520000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-09',
            'Vincent van Gogh — The Bedroom', 'Ảnh tham chiếu kiệt tác sơn dầu The Bedroom (1889) của Vincent van Gogh thuộc Art Institute of Chicago (Public Domain). Nội dung phục vụ thuyết trình, không bán tác phẩm gốc.', 'VERY_GOOD', 'Vincent van Gogh',
            '/images/catalog/fine-art/vincent-van-gogh-the-bedroom-cover.webp', '["/images/catalog/fine-art/vincent-van-gogh-the-bedroom-cover.webp"]', 520000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (35 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [42] Tranh nghệ thuật :: Claude Monet — Water Lilies (1906)
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-09'
       AND lower(trim(name)) = lower(trim('Claude Monet — Water Lilies (1906)'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu tác phẩm ấn tượng Water Lilies (1906) của danh họa Claude Monet thuộc bộ sưu tập Art Institute of Chicago (Public Domain). Phục vụ thuyết trình, không bán bản gốc.',
               condition = 'VERY_GOOD',
               brand = 'Claude Monet',
               image_url = '/images/catalog/fine-art/claude-monet-water-lilies-1906-cover.webp',
               images = '["/images/catalog/fine-art/claude-monet-water-lilies-1906-cover.webp"]',
               price = 490000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-09',
            'Claude Monet — Water Lilies (1906)', 'Ảnh tham chiếu tác phẩm ấn tượng Water Lilies (1906) của danh họa Claude Monet thuộc bộ sưu tập Art Institute of Chicago (Public Domain). Phục vụ thuyết trình, không bán bản gốc.', 'VERY_GOOD', 'Claude Monet',
            '/images/catalog/fine-art/claude-monet-water-lilies-1906-cover.webp', '["/images/catalog/fine-art/claude-monet-water-lilies-1906-cover.webp"]', 490000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (34 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [43] Tranh nghệ thuật :: Georges Seurat — A Sunday on La Grande Jatte
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-09'
       AND lower(trim(name)) = lower(trim('Georges Seurat — A Sunday on La Grande Jatte'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu danh họa điểm chấm A Sunday on La Grande Jatte (1884) của Georges Seurat tại Art Institute of Chicago (Public Domain). Trưng bày học tập, không bán hiện vật gốc.',
               condition = 'VERY_GOOD',
               brand = 'Georges Seurat',
               image_url = '/images/catalog/fine-art/georges-seurat-a-sunday-on-la-grande-jatte-cover.webp',
               images = '["/images/catalog/fine-art/georges-seurat-a-sunday-on-la-grande-jatte-cover.webp"]',
               price = 550000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-09',
            'Georges Seurat — A Sunday on La Grande Jatte', 'Ảnh tham chiếu danh họa điểm chấm A Sunday on La Grande Jatte (1884) của Georges Seurat tại Art Institute of Chicago (Public Domain). Trưng bày học tập, không bán hiện vật gốc.', 'VERY_GOOD', 'Georges Seurat',
            '/images/catalog/fine-art/georges-seurat-a-sunday-on-la-grande-jatte-cover.webp', '["/images/catalog/fine-art/georges-seurat-a-sunday-on-la-grande-jatte-cover.webp"]', 550000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (33 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [44] Tranh nghệ thuật :: Gustave Caillebotte — Paris Street; Rainy Day
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-09'
       AND lower(trim(name)) = lower(trim('Gustave Caillebotte — Paris Street; Rainy Day'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu tác phẩm hiện thực ấn tượng Paris Street; Rainy Day (1877) của Gustave Caillebotte tại Art Institute of Chicago (Public Domain). Tư liệu thuyết trình phi thương mại.',
               condition = 'VERY_GOOD',
               brand = 'Gustave Caillebotte',
               image_url = '/images/catalog/fine-art/gustave-caillebotte-paris-street-rainy-day-cover.webp',
               images = '["/images/catalog/fine-art/gustave-caillebotte-paris-street-rainy-day-cover.webp"]',
               price = 480000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-09',
            'Gustave Caillebotte — Paris Street; Rainy Day', 'Ảnh tham chiếu tác phẩm hiện thực ấn tượng Paris Street; Rainy Day (1877) của Gustave Caillebotte tại Art Institute of Chicago (Public Domain). Tư liệu thuyết trình phi thương mại.', 'VERY_GOOD', 'Gustave Caillebotte',
            '/images/catalog/fine-art/gustave-caillebotte-paris-street-rainy-day-cover.webp', '["/images/catalog/fine-art/gustave-caillebotte-paris-street-rainy-day-cover.webp"]', 480000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (32 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [45] Tranh nghệ thuật :: Vincent van Gogh — Wheat Field with Cypresses
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-09'
       AND lower(trim(name)) = lower(trim('Vincent van Gogh — Wheat Field with Cypresses'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'usr-seller-01',
               description = 'Ảnh tham chiếu kiệt tác Wheat Field with Cypresses (1889) của Vincent van Gogh tại The Metropolitan Museum of Art (Open Access CC0). Chỉ phục vụ trình diễn, không bán tác phẩm gốc.',
               condition = 'VERY_GOOD',
               brand = 'Vincent van Gogh',
               image_url = '/images/catalog/fine-art/vincent-van-gogh-wheat-field-with-cypresses-cover.webp',
               images = '["/images/catalog/fine-art/vincent-van-gogh-wheat-field-with-cypresses-cover.webp"]',
               price = 560000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'usr-seller-01', 'cat-09',
            'Vincent van Gogh — Wheat Field with Cypresses', 'Ảnh tham chiếu kiệt tác Wheat Field with Cypresses (1889) của Vincent van Gogh tại The Metropolitan Museum of Art (Open Access CC0). Chỉ phục vụ trình diễn, không bán tác phẩm gốc.', 'VERY_GOOD', 'Vincent van Gogh',
            '/images/catalog/fine-art/vincent-van-gogh-wheat-field-with-cypresses-cover.webp', '["/images/catalog/fine-art/vincent-van-gogh-wheat-field-with-cypresses-cover.webp"]', 560000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (31 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [46] Máy ảnh & ống kính :: Nikon Z 8
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-10'
       AND lower(trim(name)) = lower(trim('Nikon Z 8'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller02',
               description = 'Thân máy ảnh mirrorless full-frame chuyên nghiệp Nikon Z 8 cảm biến xếp chồng 45.7MP, quay video 8K RAW nội bộ, lấy nét nhận diện chủ thể nhanh nhạy và thân hợp kim bền bỉ.',
               condition = 'LIKE_NEW',
               brand = 'Nikon',
               image_url = '/images/catalog/cameras-lenses/nikon-z-8-cover.webp',
               images = '["/images/catalog/cameras-lenses/nikon-z-8-cover.webp", "/images/catalog/cameras-lenses/nikon-z-8-2.webp", "/images/catalog/cameras-lenses/nikon-z-8-3.webp"]',
               price = 86500000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller02', 'cat-10',
            'Nikon Z 8', 'Thân máy ảnh mirrorless full-frame chuyên nghiệp Nikon Z 8 cảm biến xếp chồng 45.7MP, quay video 8K RAW nội bộ, lấy nét nhận diện chủ thể nhanh nhạy và thân hợp kim bền bỉ.', 'LIKE_NEW', 'Nikon',
            '/images/catalog/cameras-lenses/nikon-z-8-cover.webp', '["/images/catalog/cameras-lenses/nikon-z-8-cover.webp", "/images/catalog/cameras-lenses/nikon-z-8-2.webp", "/images/catalog/cameras-lenses/nikon-z-8-3.webp"]', 86500000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (30 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [47] Máy ảnh & ống kính :: Nikon Z6III
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-10'
       AND lower(trim(name)) = lower(trim('Nikon Z6III'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller02',
               description = 'Máy ảnh Nikon Z6III cảm biến full-frame bán xếp chồng 24.5MP, bộ xử lý EXPEED 7, kính ngắm EVF siêu sáng và khả năng quay 6K RAW mượt mà cho cả nhiếp ảnh lẫn quay phim.',
               condition = 'NEW',
               brand = 'Nikon',
               image_url = '/images/catalog/cameras-lenses/nikon-z6iii-cover.webp',
               images = '["/images/catalog/cameras-lenses/nikon-z6iii-cover.webp", "/images/catalog/cameras-lenses/nikon-z6iii-2.webp", "/images/catalog/cameras-lenses/nikon-z6iii-3.webp"]',
               price = 59900000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller02', 'cat-10',
            'Nikon Z6III', 'Máy ảnh Nikon Z6III cảm biến full-frame bán xếp chồng 24.5MP, bộ xử lý EXPEED 7, kính ngắm EVF siêu sáng và khả năng quay 6K RAW mượt mà cho cả nhiếp ảnh lẫn quay phim.', 'NEW', 'Nikon',
            '/images/catalog/cameras-lenses/nikon-z6iii-cover.webp', '["/images/catalog/cameras-lenses/nikon-z6iii-cover.webp", "/images/catalog/cameras-lenses/nikon-z6iii-2.webp", "/images/catalog/cameras-lenses/nikon-z6iii-3.webp"]', 59900000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (29 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [48] Máy ảnh & ống kính :: Nikon Z f
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-10'
       AND lower(trim(name)) = lower(trim('Nikon Z f'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller02',
               description = 'Máy ảnh mirrorless full-frame Nikon Z f kết hợp ngoại hình cơ học lấy cảm hứng từ FM2 với vòng xoay đồng thau, cảm biến 24.5MP và chống rung thân máy 8 stop ấn tượng.',
               condition = 'NEW',
               brand = 'Nikon',
               image_url = '/images/catalog/cameras-lenses/nikon-z-f-cover.webp',
               images = '["/images/catalog/cameras-lenses/nikon-z-f-cover.webp", "/images/catalog/cameras-lenses/nikon-z-f-2.webp", "/images/catalog/cameras-lenses/nikon-z-f-3.webp"]',
               price = 47500000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller02', 'cat-10',
            'Nikon Z f', 'Máy ảnh mirrorless full-frame Nikon Z f kết hợp ngoại hình cơ học lấy cảm hứng từ FM2 với vòng xoay đồng thau, cảm biến 24.5MP và chống rung thân máy 8 stop ấn tượng.', 'NEW', 'Nikon',
            '/images/catalog/cameras-lenses/nikon-z-f-cover.webp', '["/images/catalog/cameras-lenses/nikon-z-f-cover.webp", "/images/catalog/cameras-lenses/nikon-z-f-2.webp", "/images/catalog/cameras-lenses/nikon-z-f-3.webp"]', 47500000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (28 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [49] Máy ảnh & ống kính :: NIKKOR Z 50mm f/1.8 S
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-10'
       AND lower(trim(name)) = lower(trim('NIKKOR Z 50mm f/1.8 S'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller02',
               description = 'Ống kính tiêu cự chuẩn NIKKOR Z 50mm f/1.8 S thuộc dòng S-Line cao cấp cho độ sắc nét biên ấn tượng ngay tại f/1.8, lớp phủ Nano Crystal chống lóa và lấy nét êm ái.',
               condition = 'LIKE_NEW',
               brand = 'Nikon',
               image_url = '/images/catalog/cameras-lenses/nikkor-z-50mm-f18-s-cover.webp',
               images = '["/images/catalog/cameras-lenses/nikkor-z-50mm-f18-s-cover.webp", "/images/catalog/cameras-lenses/nikkor-z-50mm-f18-s-2.webp", "/images/catalog/cameras-lenses/nikkor-z-50mm-f18-s-3.webp"]',
               price = 13200000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller02', 'cat-10',
            'NIKKOR Z 50mm f/1.8 S', 'Ống kính tiêu cự chuẩn NIKKOR Z 50mm f/1.8 S thuộc dòng S-Line cao cấp cho độ sắc nét biên ấn tượng ngay tại f/1.8, lớp phủ Nano Crystal chống lóa và lấy nét êm ái.', 'LIKE_NEW', 'Nikon',
            '/images/catalog/cameras-lenses/nikkor-z-50mm-f18-s-cover.webp', '["/images/catalog/cameras-lenses/nikkor-z-50mm-f18-s-cover.webp", "/images/catalog/cameras-lenses/nikkor-z-50mm-f18-s-2.webp", "/images/catalog/cameras-lenses/nikkor-z-50mm-f18-s-3.webp"]', 13200000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (27 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [50] Máy ảnh & ống kính :: NIKKOR Z 24-70mm f/2.8 S
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-10'
       AND lower(trim(name)) = lower(trim('NIKKOR Z 24-70mm f/2.8 S'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller02',
               description = 'Ống kính zoom đa dụng chuyên nghiệp NIKKOR Z 24-70mm f/2.8 S khẩu độ lớn toàn dải, hệ lấy nét đa nhóm sắc nét, phủ ARNEO chống bóng ma và màn hình OLED hiển thị thông số.',
               condition = 'LIKE_NEW',
               brand = 'Nikon',
               image_url = '/images/catalog/cameras-lenses/nikkor-z-24-70mm-f28-s-cover.webp',
               images = '["/images/catalog/cameras-lenses/nikkor-z-24-70mm-f28-s-cover.webp", "/images/catalog/cameras-lenses/nikkor-z-24-70mm-f28-s-2.webp"]',
               price = 46800000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller02', 'cat-10',
            'NIKKOR Z 24-70mm f/2.8 S', 'Ống kính zoom đa dụng chuyên nghiệp NIKKOR Z 24-70mm f/2.8 S khẩu độ lớn toàn dải, hệ lấy nét đa nhóm sắc nét, phủ ARNEO chống bóng ma và màn hình OLED hiển thị thông số.', 'LIKE_NEW', 'Nikon',
            '/images/catalog/cameras-lenses/nikkor-z-24-70mm-f28-s-cover.webp', '["/images/catalog/cameras-lenses/nikkor-z-24-70mm-f28-s-cover.webp", "/images/catalog/cameras-lenses/nikkor-z-24-70mm-f28-s-2.webp"]', 46800000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (26 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [51] Nhạc cụ :: Yamaha C3X Grand Piano
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-11'
       AND lower(trim(name)) = lower(trim('Yamaha C3X Grand Piano'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller05',
               description = 'Đại dương cầm Yamaha dòng C3 dài 186cm hoàn thiện sơn đen bóng gương, bảng cộng hưởng gỗ vân sam chọn lọc cho âm sắc cân bằng, giàu nội lực cho phòng hòa nhạc và thu âm.',
               condition = 'LIKE_NEW',
               brand = 'Yamaha',
               image_url = '/images/catalog/musical-instruments/yamaha-c3x-grand-piano-cover.webp',
               images = '["/images/catalog/musical-instruments/yamaha-c3x-grand-piano-cover.webp", "/images/catalog/musical-instruments/yamaha-c3x-grand-piano-2.webp"]',
               price = 685000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller05', 'cat-11',
            'Yamaha C3X Grand Piano', 'Đại dương cầm Yamaha dòng C3 dài 186cm hoàn thiện sơn đen bóng gương, bảng cộng hưởng gỗ vân sam chọn lọc cho âm sắc cân bằng, giàu nội lực cho phòng hòa nhạc và thu âm.', 'LIKE_NEW', 'Yamaha',
            '/images/catalog/musical-instruments/yamaha-c3x-grand-piano-cover.webp', '["/images/catalog/musical-instruments/yamaha-c3x-grand-piano-cover.webp", "/images/catalog/musical-instruments/yamaha-c3x-grand-piano-2.webp"]', 685000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (25 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [52] Nhạc cụ :: Yamaha YAS-62 Alto Saxophone
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-11'
       AND lower(trim(name)) = lower(trim('Yamaha YAS-62 Alto Saxophone'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller05',
               description = 'Kèn Alto Saxophone chuyên nghiệp Yamaha YAS-62 chế tác đồng thau mạ vàng bóng, cần cổ 62 cải tiến giúp phản hồi hơi nhạy, âm sắc ấm áp và chuẩn xác ở mọi quãng âm.',
               condition = 'LIKE_NEW',
               brand = 'Yamaha',
               image_url = '/images/catalog/musical-instruments/yamaha-yas-62-alto-saxophone-cover.webp',
               images = '["/images/catalog/musical-instruments/yamaha-yas-62-alto-saxophone-cover.webp", "/images/catalog/musical-instruments/yamaha-yas-62-alto-saxophone-2.webp"]',
               price = 78500000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller05', 'cat-11',
            'Yamaha YAS-62 Alto Saxophone', 'Kèn Alto Saxophone chuyên nghiệp Yamaha YAS-62 chế tác đồng thau mạ vàng bóng, cần cổ 62 cải tiến giúp phản hồi hơi nhạy, âm sắc ấm áp và chuẩn xác ở mọi quãng âm.', 'LIKE_NEW', 'Yamaha',
            '/images/catalog/musical-instruments/yamaha-yas-62-alto-saxophone-cover.webp', '["/images/catalog/musical-instruments/yamaha-yas-62-alto-saxophone-cover.webp", "/images/catalog/musical-instruments/yamaha-yas-62-alto-saxophone-2.webp"]', 78500000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (24 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [53] Nhạc cụ :: Yamaha FG-365SII Acoustic Guitar
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-11'
       AND lower(trim(name)) = lower(trim('Yamaha FG-365SII Acoustic Guitar'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller05',
               description = 'Đàn guitar acoustic dòng Yamaha FG-365SII dáng thùng lớn dreadnought cổ điển, mặt gỗ nguyên tấm cho độ ngân ấm áp, cân bằng rõ ràng giữa dải trầm và dải cao. Dữ liệu trình diễn.',
               condition = 'VERY_GOOD',
               brand = 'Yamaha',
               image_url = '/images/catalog/musical-instruments/yamaha-fg-365sii-acoustic-guitar-cover.webp',
               images = '["/images/catalog/musical-instruments/yamaha-fg-365sii-acoustic-guitar-cover.webp", "/images/catalog/musical-instruments/yamaha-fg-365sii-acoustic-guitar-2.webp"]',
               price = 9800000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller05', 'cat-11',
            'Yamaha FG-365SII Acoustic Guitar', 'Đàn guitar acoustic dòng Yamaha FG-365SII dáng thùng lớn dreadnought cổ điển, mặt gỗ nguyên tấm cho độ ngân ấm áp, cân bằng rõ ràng giữa dải trầm và dải cao. Dữ liệu trình diễn.', 'VERY_GOOD', 'Yamaha',
            '/images/catalog/musical-instruments/yamaha-fg-365sii-acoustic-guitar-cover.webp', '["/images/catalog/musical-instruments/yamaha-fg-365sii-acoustic-guitar-cover.webp", "/images/catalog/musical-instruments/yamaha-fg-365sii-acoustic-guitar-2.webp"]', 9800000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (23 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [54] Nhạc cụ :: Yamaha Silent Violin SV-250
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-11'
       AND lower(trim(name)) = lower(trim('Yamaha Silent Violin SV-250'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller05',
               description = 'Đàn vĩ cầm điện Yamaha Silent Violin SV-250 thiết kế thân rỗng siêu nhẹ tương đương violin cổ điển, hệ thống hai pickup tái tạo âm sắc tự nhiên cho biểu diễn sân khấu và phòng thu.',
               condition = 'LIKE_NEW',
               brand = 'Yamaha',
               image_url = '/images/catalog/musical-instruments/yamaha-silent-violin-sv250-cover.webp',
               images = '["/images/catalog/musical-instruments/yamaha-silent-violin-sv250-cover.webp"]',
               price = 29500000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller05', 'cat-11',
            'Yamaha Silent Violin SV-250', 'Đàn vĩ cầm điện Yamaha Silent Violin SV-250 thiết kế thân rỗng siêu nhẹ tương đương violin cổ điển, hệ thống hai pickup tái tạo âm sắc tự nhiên cho biểu diễn sân khấu và phòng thu.', 'LIKE_NEW', 'Yamaha',
            '/images/catalog/musical-instruments/yamaha-silent-violin-sv250-cover.webp', '["/images/catalog/musical-instruments/yamaha-silent-violin-sv250-cover.webp"]', 29500000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (22 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [55] Nhạc cụ :: Yamaha Pacifica 012 Electric Guitar
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-11'
       AND lower(trim(name)) = lower(trim('Yamaha Pacifica 012 Electric Guitar'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller05',
               description = 'Đàn guitar điện Yamaha Pacifica 012 cấu hình pickup H-S-S linh hoạt, cần đàn gỗ thích thon gọn dễ bấm và cầu nhún vintage đáp ứng tốt từ pop, blues tới rock hiện đại.',
               condition = 'NEW',
               brand = 'Yamaha',
               image_url = '/images/catalog/musical-instruments/yamaha-pacifica-012-electric-guitar-cover.webp',
               images = '["/images/catalog/musical-instruments/yamaha-pacifica-012-electric-guitar-cover.webp", "/images/catalog/musical-instruments/yamaha-pacifica-012-electric-guitar-2.webp", "/images/catalog/musical-instruments/yamaha-pacifica-012-electric-guitar-3.webp"]',
               price = 6900000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller05', 'cat-11',
            'Yamaha Pacifica 012 Electric Guitar', 'Đàn guitar điện Yamaha Pacifica 012 cấu hình pickup H-S-S linh hoạt, cần đàn gỗ thích thon gọn dễ bấm và cầu nhún vintage đáp ứng tốt từ pop, blues tới rock hiện đại.', 'NEW', 'Yamaha',
            '/images/catalog/musical-instruments/yamaha-pacifica-012-electric-guitar-cover.webp', '["/images/catalog/musical-instruments/yamaha-pacifica-012-electric-guitar-cover.webp", "/images/catalog/musical-instruments/yamaha-pacifica-012-electric-guitar-2.webp", "/images/catalog/musical-instruments/yamaha-pacifica-012-electric-guitar-3.webp"]', 6900000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (21 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [56] Điện thoại :: Apple iPhone 18 Pro
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-12'
       AND lower(trim(name)) = lower(trim('Apple iPhone 18 Pro'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller07',
               description = 'Điện thoại Apple iPhone 18 Pro thế hệ mới nhất với khung hoàn thiện cao cấp, hệ thống camera Pro đa tiêu cự, màn hình OLED tần số quét thích ứng và kết nối USB-C tốc độ cao.',
               condition = 'NEW',
               brand = 'Apple',
               image_url = '/images/catalog/phones/apple-iphone-18-pro-cover.webp',
               images = '["/images/catalog/phones/apple-iphone-18-pro-cover.webp", "/images/catalog/phones/apple-iphone-18-pro-2.webp", "/images/catalog/phones/apple-iphone-18-pro-3.webp"]',
               price = 34990000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller07', 'cat-12',
            'Apple iPhone 18 Pro', 'Điện thoại Apple iPhone 18 Pro thế hệ mới nhất với khung hoàn thiện cao cấp, hệ thống camera Pro đa tiêu cự, màn hình OLED tần số quét thích ứng và kết nối USB-C tốc độ cao.', 'NEW', 'Apple',
            '/images/catalog/phones/apple-iphone-18-pro-cover.webp', '["/images/catalog/phones/apple-iphone-18-pro-cover.webp", "/images/catalog/phones/apple-iphone-18-pro-2.webp", "/images/catalog/phones/apple-iphone-18-pro-3.webp"]', 34990000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (20 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [57] Điện thoại :: Apple iPhone Air
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-12'
       AND lower(trim(name)) = lower(trim('Apple iPhone Air'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller07',
               description = 'Điện thoại Apple iPhone Air nổi bật với thân máy siêu mỏng nhẹ, mặt lưng hoàn thiện mịn sang trọng, cụm camera tối giản tinh tế và thời lượng pin tối ưu cho di động hằng ngày.',
               condition = 'NEW',
               brand = 'Apple',
               image_url = '/images/catalog/phones/apple-iphone-air-cover.webp',
               images = '["/images/catalog/phones/apple-iphone-air-cover.webp", "/images/catalog/phones/apple-iphone-air-2.webp", "/images/catalog/phones/apple-iphone-air-3.webp"]',
               price = 29990000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller07', 'cat-12',
            'Apple iPhone Air', 'Điện thoại Apple iPhone Air nổi bật với thân máy siêu mỏng nhẹ, mặt lưng hoàn thiện mịn sang trọng, cụm camera tối giản tinh tế và thời lượng pin tối ưu cho di động hằng ngày.', 'NEW', 'Apple',
            '/images/catalog/phones/apple-iphone-air-cover.webp', '["/images/catalog/phones/apple-iphone-air-cover.webp", "/images/catalog/phones/apple-iphone-air-2.webp", "/images/catalog/phones/apple-iphone-air-3.webp"]', 29990000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (19 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [58] Điện thoại :: Apple iPhone 17
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-12'
       AND lower(trim(name)) = lower(trim('Apple iPhone 17'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller07',
               description = 'Apple iPhone 17 bản tiêu chuẩn với cụm camera kép đặt dọc tinh gọn, màn hình Super Retina XDR sắc nét, hiệu năng mạnh mẽ và khung nhôm vát cạnh thoải mái khi cầm nắm.',
               condition = 'NEW',
               brand = 'Apple',
               image_url = '/images/catalog/phones/apple-iphone-17-cover.webp',
               images = '["/images/catalog/phones/apple-iphone-17-cover.webp", "/images/catalog/phones/apple-iphone-17-2.webp", "/images/catalog/phones/apple-iphone-17-3.webp"]',
               price = 24990000.00,
               stock = GREATEST(stock, 4),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller07', 'cat-12',
            'Apple iPhone 17', 'Apple iPhone 17 bản tiêu chuẩn với cụm camera kép đặt dọc tinh gọn, màn hình Super Retina XDR sắc nét, hiệu năng mạnh mẽ và khung nhôm vát cạnh thoải mái khi cầm nắm.', 'NEW', 'Apple',
            '/images/catalog/phones/apple-iphone-17-cover.webp', '["/images/catalog/phones/apple-iphone-17-cover.webp", "/images/catalog/phones/apple-iphone-17-2.webp", "/images/catalog/phones/apple-iphone-17-3.webp"]', 24990000.00, 4, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (18 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [59] Điện thoại :: Apple iPhone 17e
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-12'
       AND lower(trim(name)) = lower(trim('Apple iPhone 17e'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller07',
               description = 'Apple iPhone 17e hướng tới sự gọn gàng và bền bỉ với thiết kế mặt lưng kính tối giản một camera chính độ phân giải cao, cổng USB-C tiện dụng và hiệu năng ổn định dài lâu.',
               condition = 'NEW',
               brand = 'Apple',
               image_url = '/images/catalog/phones/apple-iphone-17e-cover.webp',
               images = '["/images/catalog/phones/apple-iphone-17e-cover.webp", "/images/catalog/phones/apple-iphone-17e-2.webp"]',
               price = 17990000.00,
               stock = GREATEST(stock, 4),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller07', 'cat-12',
            'Apple iPhone 17e', 'Apple iPhone 17e hướng tới sự gọn gàng và bền bỉ với thiết kế mặt lưng kính tối giản một camera chính độ phân giải cao, cổng USB-C tiện dụng và hiệu năng ổn định dài lâu.', 'NEW', 'Apple',
            '/images/catalog/phones/apple-iphone-17e-cover.webp', '["/images/catalog/phones/apple-iphone-17e-cover.webp", "/images/catalog/phones/apple-iphone-17e-2.webp"]', 17990000.00, 4, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (17 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [60] Điện thoại :: Apple iPhone 16
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-12'
       AND lower(trim(name)) = lower(trim('Apple iPhone 16'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller07',
               description = 'Apple iPhone 16 màn hình 6.1 inch gọn tay với chip A18, cụm hai camera đặt dọc hỗ trợ chụp không gian, nút Camera Control cảm ứng lực bên cạnh phải và cổng sạc USB-C.',
               condition = 'LIKE_NEW',
               brand = 'Apple',
               image_url = '/images/catalog/phones/apple-iphone-16-cover.webp',
               images = '["/images/catalog/phones/apple-iphone-16-cover.webp", "/images/catalog/phones/apple-iphone-16-2.webp", "/images/catalog/phones/apple-iphone-16-3.webp"]',
               price = 19990000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller07', 'cat-12',
            'Apple iPhone 16', 'Apple iPhone 16 màn hình 6.1 inch gọn tay với chip A18, cụm hai camera đặt dọc hỗ trợ chụp không gian, nút Camera Control cảm ứng lực bên cạnh phải và cổng sạc USB-C.', 'LIKE_NEW', 'Apple',
            '/images/catalog/phones/apple-iphone-16-cover.webp', '["/images/catalog/phones/apple-iphone-16-cover.webp", "/images/catalog/phones/apple-iphone-16-2.webp", "/images/catalog/phones/apple-iphone-16-3.webp"]', 19990000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (16 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [61] Laptop :: Apple MacBook Air 13 inch
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-13'
       AND lower(trim(name)) = lower(trim('Apple MacBook Air 13 inch'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller04',
               description = 'Laptop Apple MacBook Air 13 inch chip Apple Silicon M4 hoàn thiện nhôm nguyên khối màu bạc, thiết kế không quạt yên tĩnh, màn hình Liquid Retina sắc nét và sạc từ tính MagSafe 3.',
               condition = 'NEW',
               brand = 'Apple',
               image_url = '/images/catalog/laptops/apple-macbook-air-13-inch-cover.webp',
               images = '["/images/catalog/laptops/apple-macbook-air-13-inch-cover.webp"]',
               price = 26990000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller04', 'cat-13',
            'Apple MacBook Air 13 inch', 'Laptop Apple MacBook Air 13 inch chip Apple Silicon M4 hoàn thiện nhôm nguyên khối màu bạc, thiết kế không quạt yên tĩnh, màn hình Liquid Retina sắc nét và sạc từ tính MagSafe 3.', 'NEW', 'Apple',
            '/images/catalog/laptops/apple-macbook-air-13-inch-cover.webp', '["/images/catalog/laptops/apple-macbook-air-13-inch-cover.webp"]', 26990000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (15 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [62] Laptop :: Apple MacBook Pro 14 inch
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-13'
       AND lower(trim(name)) = lower(trim('Apple MacBook Pro 14 inch'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller04',
               description = 'Laptop Apple MacBook Pro 14 inch màu Space Black màn hình Liquid Retina XDR tần số quét 120Hz, hệ thống cổng kết nối HDMI, khe thẻ SD và Thunderbolt đầy đủ cho công việc sáng tạo.',
               condition = 'NEW',
               brand = 'Apple',
               image_url = '/images/catalog/laptops/apple-macbook-pro-14-inch-cover.webp',
               images = '["/images/catalog/laptops/apple-macbook-pro-14-inch-cover.webp", "/images/catalog/laptops/apple-macbook-pro-14-inch-2.webp", "/images/catalog/laptops/apple-macbook-pro-14-inch-3.webp"]',
               price = 42990000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller04', 'cat-13',
            'Apple MacBook Pro 14 inch', 'Laptop Apple MacBook Pro 14 inch màu Space Black màn hình Liquid Retina XDR tần số quét 120Hz, hệ thống cổng kết nối HDMI, khe thẻ SD và Thunderbolt đầy đủ cho công việc sáng tạo.', 'NEW', 'Apple',
            '/images/catalog/laptops/apple-macbook-pro-14-inch-cover.webp', '["/images/catalog/laptops/apple-macbook-pro-14-inch-cover.webp", "/images/catalog/laptops/apple-macbook-pro-14-inch-2.webp", "/images/catalog/laptops/apple-macbook-pro-14-inch-3.webp"]', 42990000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (14 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [63] Laptop :: ASUS Zenbook UX32V Ultrabook
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-13'
       AND lower(trim(name)) = lower(trim('ASUS Zenbook UX32V Ultrabook'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller04',
               description = 'Laptop mỏng nhẹ ASUS Zenbook UX32V nổi bật với nắp máy hợp kim nhôm phay xước đồng tâm đặc trưng dòng Zenbook, kiểu dáng cơ động và bàn phím gõ êm cho công việc văn phòng.',
               condition = 'VERY_GOOD',
               brand = 'ASUS',
               image_url = '/images/catalog/laptops/asus-zenbook-ux32v-cover.webp',
               images = '["/images/catalog/laptops/asus-zenbook-ux32v-cover.webp"]',
               price = 19500000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller04', 'cat-13',
            'ASUS Zenbook UX32V Ultrabook', 'Laptop mỏng nhẹ ASUS Zenbook UX32V nổi bật với nắp máy hợp kim nhôm phay xước đồng tâm đặc trưng dòng Zenbook, kiểu dáng cơ động và bàn phím gõ êm cho công việc văn phòng.', 'VERY_GOOD', 'ASUS',
            '/images/catalog/laptops/asus-zenbook-ux32v-cover.webp', '["/images/catalog/laptops/asus-zenbook-ux32v-cover.webp"]', 19500000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (13 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [64] Laptop :: ASUS Zenbook UX31E Ultrabook
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-13'
       AND lower(trim(name)) = lower(trim('ASUS Zenbook UX31E Ultrabook'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller04',
               description = 'Ultrabook ASUS Zenbook UX31E thân nhôm nguyên khối vát mỏng tinh tế, bàn phím chiclet tối ưu không gian và túi chống sốc đồng bộ thuận tiện di chuyển hằng ngày. Dữ liệu trình diễn.',
               condition = 'VERY_GOOD',
               brand = 'ASUS',
               image_url = '/images/catalog/laptops/asus-zenbook-ux31e-cover.webp',
               images = '["/images/catalog/laptops/asus-zenbook-ux31e-cover.webp", "/images/catalog/laptops/asus-zenbook-ux31e-2.webp", "/images/catalog/laptops/asus-zenbook-ux31e-3.webp"]',
               price = 17900000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller04', 'cat-13',
            'ASUS Zenbook UX31E Ultrabook', 'Ultrabook ASUS Zenbook UX31E thân nhôm nguyên khối vát mỏng tinh tế, bàn phím chiclet tối ưu không gian và túi chống sốc đồng bộ thuận tiện di chuyển hằng ngày. Dữ liệu trình diễn.', 'VERY_GOOD', 'ASUS',
            '/images/catalog/laptops/asus-zenbook-ux31e-cover.webp', '["/images/catalog/laptops/asus-zenbook-ux31e-cover.webp", "/images/catalog/laptops/asus-zenbook-ux31e-2.webp", "/images/catalog/laptops/asus-zenbook-ux31e-3.webp"]', 17900000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (12 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [65] Laptop :: Dell XPS 13
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-13'
       AND lower(trim(name)) = lower(trim('Dell XPS 13'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller04',
               description = 'Laptop cao cấp Dell XPS 13 nổi tiếng với màn hình viền siêu mỏng InfinityEdge, khung nhôm cắt CNC kết hợp chiếu nghỉ sợi carbon bền nhẹ và tính di động hàng đầu phân khúc.',
               condition = 'LIKE_NEW',
               brand = 'Dell',
               image_url = '/images/catalog/laptops/dell-xps-13-cover.webp',
               images = '["/images/catalog/laptops/dell-xps-13-cover.webp", "/images/catalog/laptops/dell-xps-13-2.webp", "/images/catalog/laptops/dell-xps-13-3.webp"]',
               price = 31500000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller04', 'cat-13',
            'Dell XPS 13', 'Laptop cao cấp Dell XPS 13 nổi tiếng với màn hình viền siêu mỏng InfinityEdge, khung nhôm cắt CNC kết hợp chiếu nghỉ sợi carbon bền nhẹ và tính di động hàng đầu phân khúc.', 'LIKE_NEW', 'Dell',
            '/images/catalog/laptops/dell-xps-13-cover.webp', '["/images/catalog/laptops/dell-xps-13-cover.webp", "/images/catalog/laptops/dell-xps-13-2.webp", "/images/catalog/laptops/dell-xps-13-3.webp"]', 31500000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (11 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [66] Nước hoa cao cấp :: Bleu de Chanel Eau de Parfum
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-14'
       AND lower(trim(name)) = lower(trim('Bleu de Chanel Eau de Parfum'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Nước hoa nam Bleu de Chanel Eau de Parfum mang phong cách gỗ thơm lịch lãm với hương cam chanh mở đầu tươi mát hòa quyện gỗ tuyết tùng, đàn hương và hổ phách ấm áp.',
               condition = 'NEW',
               brand = 'Chanel',
               image_url = '/images/catalog/luxury-fragrances/bleu-de-chanel-eau-de-parfum-cover.webp',
               images = '["/images/catalog/luxury-fragrances/bleu-de-chanel-eau-de-parfum-cover.webp"]',
               price = 4150000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-14',
            'Bleu de Chanel Eau de Parfum', 'Nước hoa nam Bleu de Chanel Eau de Parfum mang phong cách gỗ thơm lịch lãm với hương cam chanh mở đầu tươi mát hòa quyện gỗ tuyết tùng, đàn hương và hổ phách ấm áp.', 'NEW', 'Chanel',
            '/images/catalog/luxury-fragrances/bleu-de-chanel-eau-de-parfum-cover.webp', '["/images/catalog/luxury-fragrances/bleu-de-chanel-eau-de-parfum-cover.webp"]', 4150000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (10 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [67] Nước hoa cao cấp :: Chanel Chance Eau Tendre Eau de Parfum
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-14'
       AND lower(trim(name)) = lower(trim('Chanel Chance Eau Tendre Eau de Parfum'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Nước hoa nữ Chanel Chance Eau Tendre thiết kế chai tròn thanh lịch, kết hợp hương trái cây dịu ngọt, hoa nhài tinh khôi và xạ hương trắng mềm mại tạo cảm giác thanh thoát.',
               condition = 'NEW',
               brand = 'Chanel',
               image_url = '/images/catalog/luxury-fragrances/chanel-chance-eau-de-parfum-cover.webp',
               images = '["/images/catalog/luxury-fragrances/chanel-chance-eau-de-parfum-cover.webp", "/images/catalog/luxury-fragrances/chanel-chance-eau-de-parfum-2.webp"]',
               price = 4250000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-14',
            'Chanel Chance Eau Tendre Eau de Parfum', 'Nước hoa nữ Chanel Chance Eau Tendre thiết kế chai tròn thanh lịch, kết hợp hương trái cây dịu ngọt, hoa nhài tinh khôi và xạ hương trắng mềm mại tạo cảm giác thanh thoát.', 'NEW', 'Chanel',
            '/images/catalog/luxury-fragrances/chanel-chance-eau-de-parfum-cover.webp', '["/images/catalog/luxury-fragrances/chanel-chance-eau-de-parfum-cover.webp", "/images/catalog/luxury-fragrances/chanel-chance-eau-de-parfum-2.webp"]', 4250000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (9 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [68] Nước hoa cao cấp :: Chanel Coco Mademoiselle Eau de Parfum
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-14'
       AND lower(trim(name)) = lower(trim('Chanel Coco Mademoiselle Eau de Parfum'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Nước hoa Chanel Coco Mademoiselle Eau de Parfum hiện đại với tầng hương cam bergamot tươi sáng, hoa hồng và hoa nhài quyến rũ trên nền hoắc hương cùng cỏ hương bài lưu hương lâu.',
               condition = 'NEW',
               brand = 'Chanel',
               image_url = '/images/catalog/luxury-fragrances/chanel-coco-mademoiselle-eau-de-parfum-cover.webp',
               images = '["/images/catalog/luxury-fragrances/chanel-coco-mademoiselle-eau-de-parfum-cover.webp"]',
               price = 4390000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-14',
            'Chanel Coco Mademoiselle Eau de Parfum', 'Nước hoa Chanel Coco Mademoiselle Eau de Parfum hiện đại với tầng hương cam bergamot tươi sáng, hoa hồng và hoa nhài quyến rũ trên nền hoắc hương cùng cỏ hương bài lưu hương lâu.', 'NEW', 'Chanel',
            '/images/catalog/luxury-fragrances/chanel-coco-mademoiselle-eau-de-parfum-cover.webp', '["/images/catalog/luxury-fragrances/chanel-coco-mademoiselle-eau-de-parfum-cover.webp"]', 4390000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (8 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [69] Nước hoa cao cấp :: Chanel N°5 Eau de Parfum
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-14'
       AND lower(trim(name)) = lower(trim('Chanel N°5 Eau de Parfum'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Biểu tượng nước hoa cổ điển Chanel N°5 Eau de Parfum hòa quyện aldehyde, hoa hồng tháng Năm, hoa nhài xứ Grasse và vani ấm áp trong thiết kế chai thủy tinh vuông tối giản vượt thời gian.',
               condition = 'NEW',
               brand = 'Chanel',
               image_url = '/images/catalog/luxury-fragrances/chanel-no5-eau-de-parfum-cover.webp',
               images = '["/images/catalog/luxury-fragrances/chanel-no5-eau-de-parfum-cover.webp"]',
               price = 4650000.00,
               stock = GREATEST(stock, 3),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-14',
            'Chanel N°5 Eau de Parfum', 'Biểu tượng nước hoa cổ điển Chanel N°5 Eau de Parfum hòa quyện aldehyde, hoa hồng tháng Năm, hoa nhài xứ Grasse và vani ấm áp trong thiết kế chai thủy tinh vuông tối giản vượt thời gian.', 'NEW', 'Chanel',
            '/images/catalog/luxury-fragrances/chanel-no5-eau-de-parfum-cover.webp', '["/images/catalog/luxury-fragrances/chanel-no5-eau-de-parfum-cover.webp"]', 4650000.00, 3, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (7 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [70] Nước hoa cao cấp :: Chanel Coco Eau de Parfum
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-14'
       AND lower(trim(name)) = lower(trim('Chanel Coco Eau de Parfum'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller08',
               description = 'Nước hoa Chanel Coco Eau de Parfum mang âm hưởng phương Đông cổ điển đầy chiều sâu với hương quýt Sicily, hoa hồng, đinh hương và nền nhựa thơm hổ phách nồng nàn sang trọng.',
               condition = 'NEW',
               brand = 'Chanel',
               image_url = '/images/catalog/luxury-fragrances/chanel-coco-eau-de-parfum-cover.webp',
               images = '["/images/catalog/luxury-fragrances/chanel-coco-eau-de-parfum-cover.webp"]',
               price = 4450000.00,
               stock = GREATEST(stock, 2),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller08', 'cat-14',
            'Chanel Coco Eau de Parfum', 'Nước hoa Chanel Coco Eau de Parfum mang âm hưởng phương Đông cổ điển đầy chiều sâu với hương quýt Sicily, hoa hồng, đinh hương và nền nhựa thơm hổ phách nồng nàn sang trọng.', 'NEW', 'Chanel',
            '/images/catalog/luxury-fragrances/chanel-coco-eau-de-parfum-cover.webp', '["/images/catalog/luxury-fragrances/chanel-coco-eau-de-parfum-cover.webp"]', 4450000.00, 2, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (6 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [71] Xe sưu tập :: Ferrari F40
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-15'
       AND lower(trim(name)) = lower(trim('Ferrari F40'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Hồ sơ tham chiếu siêu xe sưu tầm Ferrari F40 động cơ V8 tăng áp kép 2.9L thân sợi carbon-Kevlar, biểu tượng kỷ niệm 40 năm Ferrari. Giá và tình trạng mang tính trình diễn học tập.',
               condition = 'VERY_GOOD',
               brand = 'Ferrari',
               image_url = '/images/catalog/collectible-vehicles/ferrari-f40-cover.webp',
               images = '["/images/catalog/collectible-vehicles/ferrari-f40-cover.webp", "/images/catalog/collectible-vehicles/ferrari-f40-2.webp", "/images/catalog/collectible-vehicles/ferrari-f40-3.webp"]',
               price = 980000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-15',
            'Ferrari F40', 'Hồ sơ tham chiếu siêu xe sưu tầm Ferrari F40 động cơ V8 tăng áp kép 2.9L thân sợi carbon-Kevlar, biểu tượng kỷ niệm 40 năm Ferrari. Giá và tình trạng mang tính trình diễn học tập.', 'VERY_GOOD', 'Ferrari',
            '/images/catalog/collectible-vehicles/ferrari-f40-cover.webp', '["/images/catalog/collectible-vehicles/ferrari-f40-cover.webp", "/images/catalog/collectible-vehicles/ferrari-f40-2.webp", "/images/catalog/collectible-vehicles/ferrari-f40-3.webp"]', 980000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (5 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [72] Xe sưu tập :: Ferrari F50
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-15'
       AND lower(trim(name)) = lower(trim('Ferrari F50'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Hồ sơ tham chiếu siêu xe Ferrari F50 sản xuất giới hạn 349 chiếc với động cơ V12 hút khí tự nhiên 4.7L thừa hưởng công nghệ F1 và mui targa tháo rời. Dữ liệu trình diễn học tập.',
               condition = 'VERY_GOOD',
               brand = 'Ferrari',
               image_url = '/images/catalog/collectible-vehicles/ferrari-f50-cover.webp',
               images = '["/images/catalog/collectible-vehicles/ferrari-f50-cover.webp", "/images/catalog/collectible-vehicles/ferrari-f50-2.webp", "/images/catalog/collectible-vehicles/ferrari-f50-3.webp"]',
               price = 990000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-15',
            'Ferrari F50', 'Hồ sơ tham chiếu siêu xe Ferrari F50 sản xuất giới hạn 349 chiếc với động cơ V12 hút khí tự nhiên 4.7L thừa hưởng công nghệ F1 và mui targa tháo rời. Dữ liệu trình diễn học tập.', 'VERY_GOOD', 'Ferrari',
            '/images/catalog/collectible-vehicles/ferrari-f50-cover.webp', '["/images/catalog/collectible-vehicles/ferrari-f50-cover.webp", "/images/catalog/collectible-vehicles/ferrari-f50-2.webp", "/images/catalog/collectible-vehicles/ferrari-f50-3.webp"]', 990000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (4 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [73] Xe sưu tập :: Ferrari Enzo
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-15'
       AND lower(trim(name)) = lower(trim('Ferrari Enzo'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Hồ sơ tham chiếu siêu xe Ferrari Enzo mang tên nhà sáng lập, khung liền khối sợi carbon, cửa cánh bướm và động cơ V12 6.0L đặt giữa. Dữ liệu trình diễn phi thương mại trên TORII.',
               condition = 'LIKE_NEW',
               brand = 'Ferrari',
               image_url = '/images/catalog/collectible-vehicles/ferrari-enzo-cover.webp',
               images = '["/images/catalog/collectible-vehicles/ferrari-enzo-cover.webp", "/images/catalog/collectible-vehicles/ferrari-enzo-2.webp", "/images/catalog/collectible-vehicles/ferrari-enzo-3.webp"]',
               price = 970000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-15',
            'Ferrari Enzo', 'Hồ sơ tham chiếu siêu xe Ferrari Enzo mang tên nhà sáng lập, khung liền khối sợi carbon, cửa cánh bướm và động cơ V12 6.0L đặt giữa. Dữ liệu trình diễn phi thương mại trên TORII.', 'LIKE_NEW', 'Ferrari',
            '/images/catalog/collectible-vehicles/ferrari-enzo-cover.webp', '["/images/catalog/collectible-vehicles/ferrari-enzo-cover.webp", "/images/catalog/collectible-vehicles/ferrari-enzo-2.webp", "/images/catalog/collectible-vehicles/ferrari-enzo-3.webp"]', 970000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (3 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [74] Xe sưu tập :: Ferrari 288 GTO
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-15'
       AND lower(trim(name)) = lower(trim('Ferrari 288 GTO'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Hồ sơ tham chiếu siêu xe kinh điển Ferrari 288 GTO sản xuất giới hạn 272 chiếc, trang bị động cơ V8 twin-turbo 2.85L và thiết kế thân rộng Pininfarina. Dữ liệu trình diễn học tập.',
               condition = 'VERY_GOOD',
               brand = 'Ferrari',
               image_url = '/images/catalog/collectible-vehicles/ferrari-288-gto-cover.webp',
               images = '["/images/catalog/collectible-vehicles/ferrari-288-gto-cover.webp", "/images/catalog/collectible-vehicles/ferrari-288-gto-2.webp", "/images/catalog/collectible-vehicles/ferrari-288-gto-3.webp"]',
               price = 950000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-15',
            'Ferrari 288 GTO', 'Hồ sơ tham chiếu siêu xe kinh điển Ferrari 288 GTO sản xuất giới hạn 272 chiếc, trang bị động cơ V8 twin-turbo 2.85L và thiết kế thân rộng Pininfarina. Dữ liệu trình diễn học tập.', 'VERY_GOOD', 'Ferrari',
            '/images/catalog/collectible-vehicles/ferrari-288-gto-cover.webp', '["/images/catalog/collectible-vehicles/ferrari-288-gto-cover.webp", "/images/catalog/collectible-vehicles/ferrari-288-gto-2.webp", "/images/catalog/collectible-vehicles/ferrari-288-gto-3.webp"]', 950000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (2 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
    -- [75] Xe sưu tập :: Ferrari 250 GTO
    SELECT id INTO v_existing_id FROM products
     WHERE category_id = 'cat-15'
       AND lower(trim(name)) = lower(trim('Ferrari 250 GTO'))
     ORDER BY created_at ASC LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
        UPDATE products
           SET seller_id = 'qa26-seller03',
               description = 'Hồ sơ tham chiếu huyền thoại xe đua cổ điển Ferrari 250 GTO (1962–1964) chỉ 36 chiếc được chế tác với động cơ V12 Colombo 3.0L. Giá hiển thị phục vụ trình diễn phi thương mại.',
               condition = 'VERY_GOOD',
               brand = 'Ferrari',
               image_url = '/images/catalog/collectible-vehicles/ferrari-250-gto-cover.webp',
               images = '["/images/catalog/collectible-vehicles/ferrari-250-gto-cover.webp", "/images/catalog/collectible-vehicles/ferrari-250-gto-2.webp", "/images/catalog/collectible-vehicles/ferrari-250-gto-3.webp"]',
               price = 995000000.00,
               stock = GREATEST(stock, 1),
               kind = 'FIXED',
               custody = 'SELLER',
               custody_status = 'NONE',
               moderation = 'APPROVED',
               paused = FALSE,
               updated_at = NOW()
         WHERE id = v_existing_id;
    ELSE
        INSERT INTO products (
            id, seller_id, category_id, name, description, condition, brand,
            image_url, images, price, stock, reserved, allocated, sold,
            kind, custody, custody_status, moderation, paused, created_at, updated_at, version
        ) VALUES (
            gen_random_uuid()::text, 'qa26-seller03', 'cat-15',
            'Ferrari 250 GTO', 'Hồ sơ tham chiếu huyền thoại xe đua cổ điển Ferrari 250 GTO (1962–1964) chỉ 36 chiếc được chế tác với động cơ V12 Colombo 3.0L. Giá hiển thị phục vụ trình diễn phi thương mại.', 'VERY_GOOD', 'Ferrari',
            '/images/catalog/collectible-vehicles/ferrari-250-gto-cover.webp', '["/images/catalog/collectible-vehicles/ferrari-250-gto-cover.webp", "/images/catalog/collectible-vehicles/ferrari-250-gto-2.webp", "/images/catalog/collectible-vehicles/ferrari-250-gto-3.webp"]', 995000000.00, 1, 0, 0, 0,
            'FIXED', 'SELLER', 'NONE', 'APPROVED', FALSE,
            v_base_ts + (1 * INTERVAL '1 second'), NOW(), 0
        );
    END IF;
END $$;
COMMIT;

-- Verification summary
SELECT c.id, c.name, COUNT(p.id) AS active_fixed_count
  FROM categories c
  LEFT JOIN products p ON p.category_id = c.id AND p.kind = 'FIXED' AND p.moderation = 'APPROVED' AND p.paused = FALSE
 GROUP BY c.id, c.name
 ORDER BY c.id;
SELECT COUNT(*) AS total_active_marketplace_products FROM products WHERE kind = 'FIXED' AND moderation = 'APPROVED' AND paused = FALSE;
