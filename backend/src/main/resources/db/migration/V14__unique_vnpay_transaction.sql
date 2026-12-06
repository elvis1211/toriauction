CREATE UNIQUE INDEX uq_payment_gateway_transaction ON payment_attempts(method, gateway_transaction_no);
