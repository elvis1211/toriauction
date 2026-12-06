CREATE INDEX idx_wallet_history ON wallet_transactions (wallet_id, created_at DESC, id DESC);
CREATE INDEX idx_deposit_buyer_history ON deposits (buyer_id, created_at DESC, id DESC);
