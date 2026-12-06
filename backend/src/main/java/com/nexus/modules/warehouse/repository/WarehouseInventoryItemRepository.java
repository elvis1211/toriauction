package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.WarehouseEnums;
import com.nexus.modules.warehouse.domain.WarehouseInventoryItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseInventoryItemRepository extends JpaRepository<WarehouseInventoryItem, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM WarehouseInventoryItem i WHERE i.id = :id")
    Optional<WarehouseInventoryItem> findByIdForUpdate(@Param("id") String id);

    Optional<WarehouseInventoryItem> findByConsignmentRequestId(String consignmentRequestId);

    Optional<WarehouseInventoryItem> findByProductId(String productId);

    List<WarehouseInventoryItem> findByConsignmentRequestIdIn(Collection<String> consignmentRequestIds);

    List<WarehouseInventoryItem> findByWarehouseIdOrderByUpdatedAtDesc(String warehouseId);

    List<WarehouseInventoryItem> findByLocationId(String locationId);

    List<WarehouseInventoryItem> findByLocationIdIn(Collection<String> locationIds);

    List<WarehouseInventoryItem> findBySellerIdOrderByUpdatedAtDesc(String sellerId);

    long countByWarehouseIdAndCustodyStatusIn(String warehouseId, Collection<WarehouseEnums.PhysicalCustodyStatus> statuses);

    long countByLocationIdAndCustodyStatusIn(String locationId, Collection<WarehouseEnums.PhysicalCustodyStatus> statuses);

    @Query("""
            SELECT i FROM WarehouseInventoryItem i
            WHERE (:warehouseId IS NULL OR i.warehouseId = :warehouseId)
              AND (:zoneId IS NULL OR i.zoneId = :zoneId)
              AND (:categoryId IS NULL OR i.categoryId = :categoryId)
              AND (:custodyStatus IS NULL OR i.custodyStatus = :custodyStatus)
              AND (:inspectionStatus IS NULL OR i.inspectionStatus = :inspectionStatus)
            ORDER BY i.updatedAt DESC
            """)
    Page<WarehouseInventoryItem> searchItems(
            @Param("warehouseId") String warehouseId,
            @Param("zoneId") String zoneId,
            @Param("categoryId") String categoryId,
            @Param("custodyStatus") WarehouseEnums.PhysicalCustodyStatus custodyStatus,
            @Param("inspectionStatus") WarehouseEnums.InspectionStatus inspectionStatus,
            Pageable pageable
    );
}
