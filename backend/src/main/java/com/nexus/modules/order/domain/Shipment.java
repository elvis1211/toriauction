package com.nexus.modules.order.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "shipments", indexes = {
        @Index(name = "idx_shipment_order", columnList = "order_id"),
        @Index(name = "idx_shipment_tracking", columnList = "tracking_code"),
        @Index(name = "idx_shipment_status", columnList = "status")
})
public class Shipment {
    public static final String GHN_CANCEL_CONFIRMED = "GHN đã xác nhận hủy vận đơn.";

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "order_id", length = 36, nullable = false, unique = true)
    private String orderId;

    @Column(length = 50, nullable = false)
    private String carrier = "GHN";

    @Column(name = "tracking_code", length = 100, nullable = false)
    private String trackingCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private ShippingStatus status = ShippingStatus.SHIPMENT_REQUESTED;

    @Column(name = "fulfillment_actor", length = 30, nullable = false)
    private String fulfillmentActor = "SELLER"; // "SELLER" or "OPERATIONS"

    @Column(name = "label_created_at")
    private Instant labelCreatedAt;

    @Column(name = "handed_over_at")
    private Instant handedOverAt;

    @Column(name = "delivered_at")
    private Instant deliveredAt;

    @Column(name = "sla_deadline")
    private Instant slaDeadline;

    @Column(name = "is_sla_breached", nullable = false)
    private boolean slaBreached = false;

    @Column(name = "failure_reason", columnDefinition = "TEXT")
    private String failureReason;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Shipment() {}

    public Shipment(String id, String orderId, String carrier, String trackingCode,
                    ShippingStatus status, String fulfillmentActor) {
        this.id = id;
        this.orderId = orderId;
        this.carrier = carrier;
        this.trackingCode = trackingCode;
        this.status = status;
        this.fulfillmentActor = fulfillmentActor;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public boolean confirmsDelivery(boolean allowTestCarrier) {
        return status == ShippingStatus.DELIVERED
                && ("GHN".equals(carrier) || (allowTestCarrier && "MOCK_GHN".equals(carrier)));
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public String getCarrier() { return carrier; }
    public void setCarrier(String carrier) { this.carrier = carrier; }

    public String getTrackingCode() { return trackingCode; }
    public void setTrackingCode(String trackingCode) { this.trackingCode = trackingCode; }

    public ShippingStatus getStatus() { return status; }
    public void setStatus(ShippingStatus status) { this.status = status; }

    public String getFulfillmentActor() { return fulfillmentActor; }
    public void setFulfillmentActor(String fulfillmentActor) { this.fulfillmentActor = fulfillmentActor; }

    public Instant getLabelCreatedAt() { return labelCreatedAt; }
    public void setLabelCreatedAt(Instant labelCreatedAt) { this.labelCreatedAt = labelCreatedAt; }

    public Instant getHandedOverAt() { return handedOverAt; }
    public void setHandedOverAt(Instant handedOverAt) { this.handedOverAt = handedOverAt; }

    public Instant getDeliveredAt() { return deliveredAt; }
    public void setDeliveredAt(Instant deliveredAt) { this.deliveredAt = deliveredAt; }

    public Instant getSlaDeadline() { return slaDeadline; }
    public void setSlaDeadline(Instant slaDeadline) { this.slaDeadline = slaDeadline; }

    public boolean isSlaBreached() { return slaBreached; }
    public void setSlaBreached(boolean slaBreached) { this.slaBreached = slaBreached; }

    public String getFailureReason() { return failureReason; }
    public void setFailureReason(String failureReason) { this.failureReason = failureReason; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
