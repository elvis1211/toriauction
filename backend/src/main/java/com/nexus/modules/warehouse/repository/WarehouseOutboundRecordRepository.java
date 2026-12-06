package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.WarehouseEnums;
import com.nexus.modules.warehouse.domain.WarehouseOutboundRecord;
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
public interface WarehouseOutboundRecordRepository extends JpaRepository<WarehouseOutboundRecord, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM WarehouseOutboundRecord o WHERE o.id = :id")
    Optional<WarehouseOutboundRecord> findByIdForUpdate(@Param("id") String id);

    List<WarehouseOutboundRecord> findByInventoryItemIdOrderByCreatedAtDesc(String inventoryItemId);
    Optional<WarehouseOutboundRecord> findByOrderId(String orderId);
    boolean existsByInventoryItemIdAndStatusIn(String inventoryItemId, Collection<WarehouseEnums.OutboundStatus> statuses);
    List<WarehouseOutboundRecord> findAllByOrderByCreatedAtDesc();
}
