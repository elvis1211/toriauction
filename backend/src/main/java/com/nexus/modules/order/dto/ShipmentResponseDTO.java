package com.nexus.modules.order.dto;

import com.nexus.modules.order.domain.Shipment;
import com.nexus.modules.order.domain.ShippingStatus;
import java.time.Instant;

public class ShipmentResponseDTO {
    private String id;
    private String orderId;
    private String carrier;
    private String trackingCode;
    private ShippingStatus status;
    private String fulfillmentActor;
    private Instant labelCreatedAt;
    private Instant handedOverAt;
    private Instant deliveredAt;
    private Instant slaDeadline;
    private boolean slaBreached;
    private String failureReason;
    private String notes;

    public ShipmentResponseDTO() {}

    public static ShipmentResponseDTO fromEntity(Shipment entity) {
        ShipmentResponseDTO dto = new ShipmentResponseDTO();
        dto.id = entity.getId();
        dto.orderId = entity.getOrderId();
        dto.carrier = entity.getCarrier();
        dto.trackingCode = entity.getTrackingCode();
        dto.status = entity.getStatus();
        dto.fulfillmentActor = entity.getFulfillmentActor();
        dto.labelCreatedAt = entity.getLabelCreatedAt();
        dto.handedOverAt = entity.getHandedOverAt();
        dto.deliveredAt = entity.getDeliveredAt();
        dto.slaDeadline = entity.getSlaDeadline();
        dto.slaBreached = entity.isSlaBreached();
        dto.failureReason = entity.getFailureReason();
        dto.notes = entity.getNotes();
        return dto;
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
}
