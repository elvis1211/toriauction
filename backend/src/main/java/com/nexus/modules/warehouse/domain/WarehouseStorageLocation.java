package com.nexus.modules.warehouse.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "warehouse_storage_locations")
public class WarehouseStorageLocation {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "warehouse_id", nullable = false, length = 36)
    private String warehouseId;

    @Column(name = "zone_id", nullable = false, length = 36)
    private String zoneId;

    @Column(name = "location_code", nullable = false, unique = true, length = 60)
    private String locationCode;

    @Column(name = "rack_code", nullable = false, length = 16)
    private String rackCode;

    @Column(name = "shelf_code", nullable = false, length = 16)
    private String shelfCode;

    @Column(name = "cell_code", nullable = false, length = 16)
    private String cellCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "location_type", nullable = false, length = 30)
    private WarehouseEnums.StorageType locationType;

    @Column(nullable = false)
    private int capacity = 1;

    @Column(name = "current_occupancy", nullable = false)
    private int currentOccupancy = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private WarehouseEnums.StorageLocationStatus status = WarehouseEnums.StorageLocationStatus.AVAILABLE;

    @Column(name = "last_verified_at")
    private Instant lastVerifiedAt;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    public WarehouseStorageLocation() {
        this.id = UUID.randomUUID().toString();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public int getRemainingCapacity() {
        return Math.max(0, capacity - currentOccupancy);
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getWarehouseId() { return warehouseId; }
    public void setWarehouseId(String warehouseId) { this.warehouseId = warehouseId; }
    public String getZoneId() { return zoneId; }
    public void setZoneId(String zoneId) { this.zoneId = zoneId; }
    public String getLocationCode() { return locationCode; }
    public void setLocationCode(String locationCode) { this.locationCode = locationCode; }
    public String getRackCode() { return rackCode; }
    public void setRackCode(String rackCode) { this.rackCode = rackCode; }
    public String getShelfCode() { return shelfCode; }
    public void setShelfCode(String shelfCode) { this.shelfCode = shelfCode; }
    public String getCellCode() { return cellCode; }
    public void setCellCode(String cellCode) { this.cellCode = cellCode; }
    public WarehouseEnums.StorageType getLocationType() { return locationType; }
    public void setLocationType(WarehouseEnums.StorageType locationType) { this.locationType = locationType; }
    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }
    public int getCurrentOccupancy() { return currentOccupancy; }
    public void setCurrentOccupancy(int currentOccupancy) { this.currentOccupancy = currentOccupancy; }
    public WarehouseEnums.StorageLocationStatus getStatus() { return status; }
    public void setStatus(WarehouseEnums.StorageLocationStatus status) { this.status = status; }
    public Instant getLastVerifiedAt() { return lastVerifiedAt; }
    public void setLastVerifiedAt(Instant lastVerifiedAt) { this.lastVerifiedAt = lastVerifiedAt; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
