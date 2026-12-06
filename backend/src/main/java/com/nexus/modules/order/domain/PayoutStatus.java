package com.nexus.modules.order.domain;

public enum PayoutStatus {
    HOLDING_7_DAYS,
    PENDING_APPROVAL,
    APPROVED,
    DISPUTE_LOCKED,
    PAID,
    CANCELLED,
    PENDING_FEE_POLICY,
    BLOCKED_BY_POLICY,
    READY_FOR_RECONCILIATION,
    SETTLEMENT_APPROVED
}
