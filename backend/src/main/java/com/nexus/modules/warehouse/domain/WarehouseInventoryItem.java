package com.nexus.modules.warehouse.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "warehouse_inventory_items")
public class WarehouseInventoryItem {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "consignment_request_id", nullable = false, unique = true, length = 36)
    private String consignmentRequestId;

    @Column(name = "product_id", nullable = false, length = 36)
    private String productId;

    @Column(name = "seller_id", nullable = false, length = 36)
    private String sellerId;

    @Column(name = "category_id", nullable = false, length = 36)
    private String categoryId;

    @Column(name = "warehouse_id", length = 36)
    private String warehouseId;

    @Column(name = "zone_id", length = 36)
    private String zoneId;

    @Column(name = "location_id", length = 36)
    private String locationId;

    @Column(name = "receipt_id", length = 36)
    private String receiptId;

    @Column(name = "expected_quantity", nullable = false)
    private int expectedQuantity = 1;

    @Column(name = "received_quantity", nullable = false)
    private int receivedQuantity = 0;

    @Column(name = "physical_quantity", nullable = false)
    private int physicalQuantity = 0;

    @Enumerated(EnumType.STRING)
    @Column(name = "custody_status", nullable = false, length = 30)
    private WarehouseEnums.PhysicalCustodyStatus custodyStatus = WarehouseEnums.PhysicalCustodyStatus.AWAITING_INBOUND;

    @Enumerated(EnumType.STRING)
    @Column(name = "inspection_status", nullable = false, length = 30)
    private WarehouseEnums.InspectionStatus inspectionStatus = WarehouseEnums.InspectionStatus.PENDING_INSPECTION;

    @Column(name = "condition_grade", length = 50)
    private String conditionGrade;

    @Column(name = "condition_notes", columnDefinition = "TEXT")
    private String conditionNotes;

    @Column(name = "accessories_notes", columnDefinition = "TEXT")
    private String accessoriesNotes;

    @Column(name = "serial_number", length = 100)
    private String serialNumber;

    @Column(name = "responsible_staff_id", length = 36)
    private String responsibleStaffId;

    @Column(name = "received_at")
    private Instant receivedAt;

    @Column(name = "stored_at")
    private Instant storedAt;

    @Column(name = "last_verified_at")
    private Instant lastVerifiedAt;

    @Column(name = "released_at")
    private Instant releasedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    public WarehouseInventoryItem() {
        this.id = UUID.randomUUID().toString();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getConsignmentRequestId() { return consignmentRequestId; }
    public void setConsignmentRequestId(String consignmentRequestId) { this.consignmentRequestId = consignmentRequestId; }
    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }
    public String getSellerId() { return sellerId; }
    public void setSellerId(String sellerId) { this.sellerId = sellerId; }
    public String getCategoryId() { return categoryId; }
    public void setCategoryId(String categoryId) { this.categoryId = categoryId; }
    public String getWarehouseId() { return warehouseId; }
    public void setWarehouseId(String warehouseId) { this.warehouseId = warehouseId; }
    public String getZoneId() { return zoneId; }
    public void setZoneId(String zoneId) { this.zoneId = zoneId; }
    public String getLocationId() { return locationId; }
    public void setLocationId(String locationId) { this.locationId = locationId; }
    public String getReceiptId() { return receiptId; }
    public void setReceiptId(String receiptId) { this.receiptId = receiptId; }
    public int getExpectedQuantity() { return expectedQuantity; }
    public void setExpectedQuantity(int expectedQuantity) { this.expectedQuantity = expectedQuantity; }
    public int getReceivedQuantity() { return receivedQuantity; }
    public void setReceivedQuantity(int receivedQuantity) { this.receivedQuantity = receivedQuantity; }
    public int getPhysicalQuantity() { return physicalQuantity; }
    public void setPhysicalQuantity(int physicalQuantity) { this.physicalQuantity = physicalQuantity; }
    public WarehouseEnums.PhysicalCustodyStatus getCustodyStatus() { return custodyStatus; }
    public void setCustodyStatus(WarehouseEnums.PhysicalCustodyStatus custodyStatus) { this.custodyStatus = custodyStatus; }
    public WarehouseEnums.InspectionStatus getInspectionStatus() { return inspectionStatus; }
    public void setInspectionStatus(WarehouseEnums.InspectionStatus inspectionStatus) { this.inspectionStatus = inspectionStatus; }
    public String getConditionGrade() { return conditionGrade; }
    public void setConditionGrade(String conditionGrade) { this.conditionGrade = conditionGrade; }
    public String getConditionNotes() { return conditionNotes; }
    public void setConditionNotes(String conditionNotes) { this.conditionNotes = conditionNotes; }
    public String getAccessoriesNotes() { return accessoriesNotes; }
    public void setAccessoriesNotes(String accessoriesNotes) { this.accessoriesNotes = accessoriesNotes; }
    public String getSerialNumber() { return serialNumber; }
    public void setSerialNumber(String serialNumber) { this.serialNumber = serialNumber; }
    public String getResponsibleStaffId() { return responsibleStaffId; }
    public void setResponsibleStaffId(String responsibleStaffId) { this.responsibleStaffId = responsibleStaffId; }
    public Instant getReceivedAt() { return receivedAt; }
    public void setReceivedAt(Instant receivedAt) { this.receivedAt = receivedAt; }
    public Instant getStoredAt() { return storedAt; }
    public void setStoredAt(Instant storedAt) { this.storedAt = storedAt; }
    public Instant getLastVerifiedAt() { return lastVerifiedAt; }
    public void setLastVerifiedAt(Instant lastVerifiedAt) { this.lastVerifiedAt = lastVerifiedAt; }
    public Instant getReleasedAt() { return releasedAt; }
    public void setReleasedAt(Instant releasedAt) { this.releasedAt = releasedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
