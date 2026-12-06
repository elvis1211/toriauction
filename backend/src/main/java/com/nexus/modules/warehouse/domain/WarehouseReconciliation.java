package com.nexus.modules.warehouse.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "warehouse_reconciliations")
public class WarehouseReconciliation {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "inventory_item_id", nullable = false, length = 36)
    private String inventoryItemId;

    @Column(name = "location_id", length = 36)
    private String locationId;

    @Column(name = "expected_quantity", nullable = false)
    private int expectedQuantity;

    @Column(name = "counted_quantity", nullable = false)
    private int countedQuantity;

    @Column(name = "location_matched", nullable = false)
    private boolean locationMatched = true;

    @Column(name = "condition_changed", nullable = false)
    private boolean conditionChanged = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "discrepancy_type", nullable = false, length = 30)
    private WarehouseEnums.ReconciliationDiscrepancyType discrepancyType = WarehouseEnums.ReconciliationDiscrepancyType.NONE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private WarehouseEnums.ReconciliationStatus status = WarehouseEnums.ReconciliationStatus.VERIFIED;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "resolution_notes", columnDefinition = "TEXT")
    private String resolutionNotes;

    @Column(name = "verified_by", nullable = false, length = 36)
    private String verifiedBy;

    @Column(name = "resolved_by", length = 36)
    private String resolvedBy;

    @Column(name = "verified_at", nullable = false, updatable = false)
    private Instant verifiedAt = Instant.now();

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    public WarehouseReconciliation() {
        this.id = UUID.randomUUID().toString();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInventoryItemId() { return inventoryItemId; }
    public void setInventoryItemId(String inventoryItemId) { this.inventoryItemId = inventoryItemId; }
    public String getLocationId() { return locationId; }
    public void setLocationId(String locationId) { this.locationId = locationId; }
    public int getExpectedQuantity() { return expectedQuantity; }
    public void setExpectedQuantity(int expectedQuantity) { this.expectedQuantity = expectedQuantity; }
    public int getCountedQuantity() { return countedQuantity; }
    public void setCountedQuantity(int countedQuantity) { this.countedQuantity = countedQuantity; }
    public boolean isLocationMatched() { return locationMatched; }
    public void setLocationMatched(boolean locationMatched) { this.locationMatched = locationMatched; }
    public boolean isConditionChanged() { return conditionChanged; }
    public void setConditionChanged(boolean conditionChanged) { this.conditionChanged = conditionChanged; }
    public WarehouseEnums.ReconciliationDiscrepancyType getDiscrepancyType() { return discrepancyType; }
    public void setDiscrepancyType(WarehouseEnums.ReconciliationDiscrepancyType discrepancyType) { this.discrepancyType = discrepancyType; }
    public WarehouseEnums.ReconciliationStatus getStatus() { return status; }
    public void setStatus(WarehouseEnums.ReconciliationStatus status) { this.status = status; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getResolutionNotes() { return resolutionNotes; }
    public void setResolutionNotes(String resolutionNotes) { this.resolutionNotes = resolutionNotes; }
    public String getVerifiedBy() { return verifiedBy; }
    public void setVerifiedBy(String verifiedBy) { this.verifiedBy = verifiedBy; }
    public String getResolvedBy() { return resolvedBy; }
    public void setResolvedBy(String resolvedBy) { this.resolvedBy = resolvedBy; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(Instant verifiedAt) { this.verifiedAt = verifiedAt; }
    public Instant getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(Instant resolvedAt) { this.resolvedAt = resolvedAt; }
}
