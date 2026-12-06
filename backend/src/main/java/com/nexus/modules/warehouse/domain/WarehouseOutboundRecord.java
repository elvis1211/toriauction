package com.nexus.modules.warehouse.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "warehouse_outbound_records")
public class WarehouseOutboundRecord {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "inventory_item_id", nullable = false, length = 36)
    private String inventoryItemId;

    @Enumerated(EnumType.STRING)
    @Column(name = "outbound_type", nullable = false, length = 30)
    private WarehouseEnums.OutboundType outboundType;

    @Column(name = "order_id", length = 36)
    private String orderId;

    @Column(name = "shipment_id", length = 36)
    private String shipmentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private WarehouseEnums.OutboundStatus status = WarehouseEnums.OutboundStatus.PICKING;

    @Column(name = "picked_by", length = 36)
    private String pickedBy;

    @Column(name = "packed_by", length = 36)
    private String packedBy;

    @Column(name = "released_by", length = 36)
    private String releasedBy;

    @Column(name = "condition_recheck_passed", nullable = false)
    private boolean conditionRecheckPassed = false;

    @Column(name = "packing_evidence_url", columnDefinition = "TEXT")
    private String packingEvidenceUrl;

    @Column(name = "handover_reference", length = 100)
    private String handoverReference;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "picked_at")
    private Instant pickedAt;

    @Column(name = "packed_at")
    private Instant packedAt;

    @Column(name = "released_at")
    private Instant releasedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public WarehouseOutboundRecord() {
        this.id = UUID.randomUUID().toString();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInventoryItemId() { return inventoryItemId; }
    public void setInventoryItemId(String inventoryItemId) { this.inventoryItemId = inventoryItemId; }
    public WarehouseEnums.OutboundType getOutboundType() { return outboundType; }
    public void setOutboundType(WarehouseEnums.OutboundType outboundType) { this.outboundType = outboundType; }
    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }
    public String getShipmentId() { return shipmentId; }
    public void setShipmentId(String shipmentId) { this.shipmentId = shipmentId; }
    public WarehouseEnums.OutboundStatus getStatus() { return status; }
    public void setStatus(WarehouseEnums.OutboundStatus status) { this.status = status; }
    public String getPickedBy() { return pickedBy; }
    public void setPickedBy(String pickedBy) { this.pickedBy = pickedBy; }
    public String getPackedBy() { return packedBy; }
    public void setPackedBy(String packedBy) { this.packedBy = packedBy; }
    public String getReleasedBy() { return releasedBy; }
    public void setReleasedBy(String releasedBy) { this.releasedBy = releasedBy; }
    public boolean isConditionRecheckPassed() { return conditionRecheckPassed; }
    public void setConditionRecheckPassed(boolean conditionRecheckPassed) { this.conditionRecheckPassed = conditionRecheckPassed; }
    public String getPackingEvidenceUrl() { return packingEvidenceUrl; }
    public void setPackingEvidenceUrl(String packingEvidenceUrl) { this.packingEvidenceUrl = packingEvidenceUrl; }
    public String getHandoverReference() { return handoverReference; }
    public void setHandoverReference(String handoverReference) { this.handoverReference = handoverReference; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Instant getPickedAt() { return pickedAt; }
    public void setPickedAt(Instant pickedAt) { this.pickedAt = pickedAt; }
    public Instant getPackedAt() { return packedAt; }
    public void setPackedAt(Instant packedAt) { this.packedAt = packedAt; }
    public Instant getReleasedAt() { return releasedAt; }
    public void setReleasedAt(Instant releasedAt) { this.releasedAt = releasedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
