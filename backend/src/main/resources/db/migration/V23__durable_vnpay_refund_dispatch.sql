ALTER TABLE refunds DROP CONSTRAINT IF EXISTS refunds_status_check;
-- H2's generated name for the original V1 status check. PostgreSQL uses the name above.
ALTER TABLE refunds DROP CONSTRAINT IF EXISTS "CONSTRAINT_40B4";
ALTER TABLE refunds ADD CONSTRAINT ck_refunds_status CHECK (status IN (
    'REFUND_PENDING', 'REFUNDED_SIMULATED', 'REFUND_FAILED', 'REFUNDED_GATEWAY', 'GATEWAY_UNKNOWN'
));

ALTER TABLE refunds ADD COLUMN gateway_request_id VARCHAR(32);
ALTER TABLE refunds ADD COLUMN gateway_requested_at TIMESTAMP;
ALTER TABLE refunds ADD COLUMN gateway_response_id VARCHAR(100);
ALTER TABLE refunds ADD COLUMN gateway_refund_transaction_no VARCHAR(100);
ALTER TABLE refunds ADD CONSTRAINT uq_refunds_gateway_request_id UNIQUE (gateway_request_id);
ALTER TABLE refunds ADD CONSTRAINT ck_refunds_gateway_request_time CHECK (
    (gateway_request_id IS NULL AND gateway_requested_at IS NULL)
    OR (gateway_request_id IS NOT NULL AND gateway_requested_at IS NOT NULL)
);

-- Previously a timeout rolled back any local evidence of dispatch. Quarantine these rows without fabricating request IDs.
UPDATE refunds
SET status = 'GATEWAY_UNKNOWN',
    failure_reason = COALESCE(failure_reason || ' | ', '') ||
        'Hồ sơ tạo trước khi lưu mã yêu cầu VNPay. Cần đối chiếu với nhà cung cấp trước khi xử lý tiếp.'
WHERE status = 'REFUND_PENDING'
  AND EXISTS (SELECT 1 FROM orders WHERE orders.id = refunds.order_id AND orders.method = 'VNPAY');

UPDATE orders SET settlement_status = 'BLOCKED'
WHERE settlement_status = 'HELD' AND EXISTS (
    SELECT 1 FROM refunds WHERE refunds.order_id = orders.id AND refunds.status = 'GATEWAY_UNKNOWN'
);
