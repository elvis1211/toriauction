package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.WarehouseInventoryMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarehouseInventoryMovementRepository extends JpaRepository<WarehouseInventoryMovement, String> {
    List<WarehouseInventoryMovement> findByInventoryItemIdOrderByCreatedAtDesc(String inventoryItemId);
}
