-- Recreate the FK so H2 releases the shared index backing the old UNIQUE.
ALTER TABLE auctions DROP CONSTRAINT fk_auction_product;
ALTER TABLE auctions DROP CONSTRAINT IF EXISTS auctions_product_id_key;
ALTER TABLE auctions DROP CONSTRAINT IF EXISTS "CONSTRAINT_39";

CREATE INDEX idx_auctions_product_history ON auctions (product_id);
ALTER TABLE auctions ADD CONSTRAINT fk_auction_product FOREIGN KEY (product_id) REFERENCES products(id);
