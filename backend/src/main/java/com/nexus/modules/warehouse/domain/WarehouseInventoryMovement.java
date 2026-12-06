package com.nexus.modules.warehouse.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "warehouse_inventory_movements")
public class WarehouseInventoryMovement {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "inventory_item_id", nullable = false, length = 36)
    private String inventoryItemId;

    @Column(name = "from_location_id", length = 36)
    private String fromLocationId;

    @Column(name = "to_location_id", length = 36)
    private String toLocationId;

    @Enumerated(EnumType.STRING)
    @Column(name = "movement_type", nullable = false, length = 30)
    private WarehouseEnums.InventoryMovementType movementType;

    @Column(nullable = false)
    private int quantity = 1;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String reason;

    @Column(nullable = false, length = 20)
    private String status = "COMPLETED";

    @Column(name = "performed_by", nullable = false, length = 36)
    private String performedBy;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public WarehouseInventoryMovement() {
        this.id = UUID.randomUUID().toString();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInventoryItemId() { return inventoryItemId; }
    public void setInventoryItemId(String inventoryItemId) { this.inventoryItemId = inventoryItemId; }
    public String getFromLocationId() { return fromLocationId; }
    public void setFromLocationId(String fromLocationId) { this.fromLocationId = fromLocationId; }
    public String getToLocationId() { return toLocationId; }
    public void setToLocationId(String toLocationId) { this.toLocationId = toLocationId; }
    public WarehouseEnums.InventoryMovementType getMovementType() { return movementType; }
    public void setMovementType(WarehouseEnums.InventoryMovementType movementType) { this.movementType = movementType; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getPerformedBy() { return performedBy; }
    public void setPerformedBy(String performedBy) { this.performedBy = performedBy; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
