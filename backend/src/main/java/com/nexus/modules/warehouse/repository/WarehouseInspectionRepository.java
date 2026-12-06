package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.WarehouseInspection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarehouseInspectionRepository extends JpaRepository<WarehouseInspection, String> {
    List<WarehouseInspection> findByInventoryItemIdOrderByInspectedAtDesc(String inventoryItemId);
}
