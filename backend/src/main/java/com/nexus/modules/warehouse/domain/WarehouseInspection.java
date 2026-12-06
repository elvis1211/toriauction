package com.nexus.modules.warehouse.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "warehouse_inspections")
public class WarehouseInspection {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "inventory_item_id", nullable = false, length = 36)
    private String inventoryItemId;

    @Enumerated(EnumType.STRING)
    @Column(name = "inspection_type", nullable = false, length = 30)
    private WarehouseEnums.InspectionType inspectionType;

    @Column(name = "inspector_id", nullable = false, length = 36)
    private String inspectorId;

    @Column(name = "condition_grade", nullable = false, length = 50)
    private String conditionGrade;

    @Column(name = "packaging_condition", length = 100)
    private String packagingCondition;

    @Column(name = "accessories_verified", nullable = false)
    private boolean accessoriesVerified = true;

    @Column(columnDefinition = "TEXT")
    private String observations;

    @Column(name = "discrepancy_summary", columnDefinition = "TEXT")
    private String discrepancySummary;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private WarehouseEnums.InspectionOutcome outcome;

    @Column(name = "inspected_at", nullable = false, updatable = false)
    private Instant inspectedAt = Instant.now();

    public WarehouseInspection() {
        this.id = UUID.randomUUID().toString();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInventoryItemId() { return inventoryItemId; }
    public void setInventoryItemId(String inventoryItemId) { this.inventoryItemId = inventoryItemId; }
    public WarehouseEnums.InspectionType getInspectionType() { return inspectionType; }
    public void setInspectionType(WarehouseEnums.InspectionType inspectionType) { this.inspectionType = inspectionType; }
    public String getInspectorId() { return inspectorId; }
    public void setInspectorId(String inspectorId) { this.inspectorId = inspectorId; }
    public String getConditionGrade() { return conditionGrade; }
    public void setConditionGrade(String conditionGrade) { this.conditionGrade = conditionGrade; }
    public String getPackagingCondition() { return packagingCondition; }
    public void setPackagingCondition(String packagingCondition) { this.packagingCondition = packagingCondition; }
    public boolean isAccessoriesVerified() { return accessoriesVerified; }
    public void setAccessoriesVerified(boolean accessoriesVerified) { this.accessoriesVerified = accessoriesVerified; }
    public String getObservations() { return observations; }
    public void setObservations(String observations) { this.observations = observations; }
    public String getDiscrepancySummary() { return discrepancySummary; }
    public void setDiscrepancySummary(String discrepancySummary) { this.discrepancySummary = discrepancySummary; }
    public WarehouseEnums.InspectionOutcome getOutcome() { return outcome; }
    public void setOutcome(WarehouseEnums.InspectionOutcome outcome) { this.outcome = outcome; }
    public Instant getInspectedAt() { return inspectedAt; }
    public void setInspectedAt(Instant inspectedAt) { this.inspectedAt = inspectedAt; }
}
