package com.nexus.modules.warehouse.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "warehouse_audit_events")
public class WarehouseAuditEvent {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "warehouse_id", length = 36)
    private String warehouseId;

    @Column(name = "inventory_item_id", length = 36)
    private String inventoryItemId;

    @Column(name = "actor_id", nullable = false, length = 36)
    private String actorId;

    @Column(name = "actor_role", nullable = false, length = 30)
    private String actorRole;

    @Column(name = "event_type", nullable = false, length = 60)
    private String eventType;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public WarehouseAuditEvent() {
        this.id = UUID.randomUUID().toString();
    }

    public static WarehouseAuditEvent of(String warehouseId, String inventoryItemId, String actorId, String actorRole,
                                         String eventType, String summary, String details) {
        WarehouseAuditEvent e = new WarehouseAuditEvent();
        e.setWarehouseId(warehouseId);
        e.setInventoryItemId(inventoryItemId);
        e.setActorId(actorId);
        e.setActorRole(actorRole);
        e.setEventType(eventType);
        e.setSummary(summary);
        e.setDetails(details);
        return e;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getWarehouseId() { return warehouseId; }
    public void setWarehouseId(String warehouseId) { this.warehouseId = warehouseId; }
    public String getInventoryItemId() { return inventoryItemId; }
    public void setInventoryItemId(String inventoryItemId) { this.inventoryItemId = inventoryItemId; }
    public String getActorId() { return actorId; }
    public void setActorId(String actorId) { this.actorId = actorId; }
    public String getActorRole() { return actorRole; }
    public void setActorRole(String actorRole) { this.actorRole = actorRole; }
    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getDetails() { return details; }
    public void setDetails(String details) { this.details = details; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
