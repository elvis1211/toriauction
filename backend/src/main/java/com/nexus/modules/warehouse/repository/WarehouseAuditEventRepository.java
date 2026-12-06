package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.WarehouseAuditEvent;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarehouseAuditEventRepository extends JpaRepository<WarehouseAuditEvent, String> {
    List<WarehouseAuditEvent> findTop100ByInventoryItemIdOrderByCreatedAtDesc(String inventoryItemId);
    List<WarehouseAuditEvent> findTop100ByWarehouseIdOrderByCreatedAtDesc(String warehouseId);
    Page<WarehouseAuditEvent> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
