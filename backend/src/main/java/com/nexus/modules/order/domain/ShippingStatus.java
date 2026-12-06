package com.nexus.modules.order.domain;

public enum ShippingStatus {
    NONE,
    SHIPMENT_REQUESTED,
    LABEL_CREATED,
    PICKUP_PENDING,
    HANDED_OVER,
    IN_TRANSIT,
    DELIVERED,
    DELIVERY_FAILED,
    RETURNING,
    RETURNED
}
