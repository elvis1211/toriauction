ALTER TABLE wallet_transactions ADD COLUMN available_delta DECIMAL(15,2);
ALTER TABLE wallet_transactions ADD COLUMN locked_delta DECIMAL(15,2);

-- Keep the original event value and balances intact. Recover each movement from its event type.
UPDATE wallet_transactions
SET available_delta = CASE
        WHEN type IN ('DEPOSIT_APPLIED', 'DEPOSIT_FORFEIT_PLATFORM') THEN 0
        ELSE amount
    END,
    locked_delta = CASE
        WHEN type IN ('DEPOSIT_LOCK', 'DEPOSIT_RELEASE', 'DEPOSIT_APPLIED') THEN -amount
        WHEN type = 'DEPOSIT_FORFEIT_PLATFORM' THEN amount
        ELSE 0
    END;

ALTER TABLE wallet_transactions ALTER COLUMN available_delta SET NOT NULL;
ALTER TABLE wallet_transactions ALTER COLUMN locked_delta SET NOT NULL;
