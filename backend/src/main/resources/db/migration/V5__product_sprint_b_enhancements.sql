-- =============================================================================
-- Akatsuki E-Commerce & Auction Platform — Business Specification v0.6 Sprint B
-- Flyway Migration: V5__product_sprint_b_enhancements.sql
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- =============================================================================

-- Add images column to products to store multi-image JSON array (3-10 images)
ALTER TABLE products ADD COLUMN IF NOT EXISTS images TEXT;

-- Create index for catalog listing: active products by category and kind
CREATE INDEX IF NOT EXISTS idx_prod_cat_mod ON products(category_id, moderation, paused);
CREATE INDEX IF NOT EXISTS idx_prod_seller_kind ON products(seller_id, kind);
