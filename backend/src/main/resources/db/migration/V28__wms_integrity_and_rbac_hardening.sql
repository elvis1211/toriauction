-- =============================================================================
-- TORII Phase J2 — Consignment WMS Integrity & RBAC Hardening
-- Flyway Migration: V28__wms_integrity_and_rbac_hardening.sql
-- Compatible with PostgreSQL 17 and H2 (MODE=PostgreSQL)
-- Additive only: preserves V1..V27 and all existing warehouse/consignment data.
-- =============================================================================

-- 1. Separate RETURNED (buyer return back into warehouse custody, awaiting reinspection)
--    from RETURNED_TO_SELLER (item physically released back to seller, qty = 0, no cell).
--    Cross-DBMS safe replacement (drops unnamed inline V27 CHECK cleanly on both PG17 and H2).
ALTER TABLE warehouse_inventory_items
    ADD COLUMN custody_status_v28 VARCHAR(30) NOT NULL DEFAULT 'AWAITING_INBOUND'
    CONSTRAINT chk_wii_custody_status CHECK (custody_status_v28 IN (
        'AWAITING_INBOUND',
        'RECEIVED',
        'STORED',
        'IN_MOVEMENT',
        'OUTBOUND_PREP',
        'RELEASED',
        'RETURNED',
        'RETURNED_TO_SELLER'
    ));

UPDATE warehouse_inventory_items SET custody_status_v28 = custody_status;

-- Backfill any existing seller-return outbound completed records to RETURNED_TO_SELLER
UPDATE warehouse_inventory_items
SET custody_status_v28 = 'RETURNED_TO_SELLER'
WHERE custody_status_v28 = 'RETURNED'
  AND physical_quantity = 0
  AND location_id IS NULL
  AND id IN (
      SELECT inventory_item_id
      FROM warehouse_outbound_records
      WHERE outbound_type = 'RETURN_TO_SELLER'
        AND status = 'RELEASED'
  );

DROP INDEX IF EXISTS idx_wii_wh_custody;
ALTER TABLE warehouse_inventory_items DROP COLUMN custody_status;
ALTER TABLE warehouse_inventory_items RENAME COLUMN custody_status_v28 TO custody_status;
CREATE INDEX IF NOT EXISTS idx_wii_wh_custody ON warehouse_inventory_items(warehouse_id, custody_status);

-- 2. Performance & idempotency indexes for movement history and outbound/return lookups
CREATE INDEX IF NOT EXISTS idx_wim_item_type ON warehouse_inventory_movements(inventory_item_id, movement_type);
CREATE INDEX IF NOT EXISTS idx_wrec_status ON warehouse_reconciliations(status, verified_at DESC);
