package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.WarehouseEnums;
import com.nexus.modules.warehouse.domain.WarehouseReconciliation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarehouseReconciliationRepository extends JpaRepository<WarehouseReconciliation, String> {
    List<WarehouseReconciliation> findByInventoryItemIdOrderByVerifiedAtDesc(String inventoryItemId);
    List<WarehouseReconciliation> findByStatusInOrderByVerifiedAtDesc(List<WarehouseEnums.ReconciliationStatus> statuses);
    List<WarehouseReconciliation> findAllByOrderByVerifiedAtDesc();
}
