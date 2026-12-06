package com.nexus.modules.order.domain;

public enum OrderStatus {
    PAYMENT_PENDING,
    AWAITING_SELLER,
    CONFIRMED,
    SHIPPING,
    DELIVERED,
    COMPLETED,
    CANCELLED,
    RETURNED
}
