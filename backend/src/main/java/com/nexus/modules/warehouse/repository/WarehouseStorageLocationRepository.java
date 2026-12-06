package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.WarehouseStorageLocation;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseStorageLocationRepository extends JpaRepository<WarehouseStorageLocation, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM WarehouseStorageLocation l WHERE l.id = :id")
    Optional<WarehouseStorageLocation> findByIdForUpdate(@Param("id") String id);

    Optional<WarehouseStorageLocation> findByLocationCodeIgnoreCase(String locationCode);

    boolean existsByLocationCodeIgnoreCase(String locationCode);

    List<WarehouseStorageLocation> findByWarehouseIdOrderByLocationCodeAsc(String warehouseId);

    List<WarehouseStorageLocation> findByZoneIdOrderByLocationCodeAsc(String zoneId);

    List<WarehouseStorageLocation> findByZoneIdInOrderByLocationCodeAsc(Collection<String> zoneIds);

    long countByWarehouseIdAndCurrentOccupancyGreaterThan(String warehouseId, int occupancy);

    long countByZoneIdAndCurrentOccupancyGreaterThan(String zoneId, int occupancy);

    long countByWarehouseId(String warehouseId);

    long countByWarehouseIdAndStatus(String warehouseId, com.nexus.modules.warehouse.domain.WarehouseEnums.StorageLocationStatus status);

    @Query("SELECT COALESCE(SUM(l.capacity), 0) FROM WarehouseStorageLocation l WHERE l.warehouseId = :warehouseId AND l.status <> com.nexus.modules.warehouse.domain.WarehouseEnums$StorageLocationStatus.UNAVAILABLE")
    long sumUsableCapacityByWarehouseId(@Param("warehouseId") String warehouseId);

    @Query("SELECT COALESCE(SUM(l.capacity), 0) FROM WarehouseStorageLocation l WHERE l.zoneId = :zoneId AND l.status <> com.nexus.modules.warehouse.domain.WarehouseEnums$StorageLocationStatus.UNAVAILABLE")
    long sumUsableCapacityByZoneId(@Param("zoneId") String zoneId);

    @Query("SELECT COALESCE(SUM(l.currentOccupancy), 0) FROM WarehouseStorageLocation l WHERE l.warehouseId = :warehouseId")
    long sumOccupancyByWarehouseId(@Param("warehouseId") String warehouseId);
}
