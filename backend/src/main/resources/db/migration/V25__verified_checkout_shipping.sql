ALTER TABLE buyer_addresses ADD COLUMN ghn_province_id INTEGER;
ALTER TABLE buyer_addresses ADD COLUMN ghn_district_id INTEGER;
ALTER TABLE buyer_addresses ADD COLUMN ghn_ward_code VARCHAR(20);

ALTER TABLE orders ADD COLUMN shipping_fee DECIMAL(15,2) CHECK (shipping_fee >= 0);
ALTER TABLE orders ADD COLUMN to_district_id INTEGER;
ALTER TABLE orders ADD COLUMN to_ward_code VARCHAR(20);
ALTER TABLE orders ADD COLUMN shipping_weight_grams INTEGER;
ALTER TABLE orders ADD COLUMN buyer_address_id VARCHAR(36);
