package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.WarehouseEvidence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface WarehouseEvidenceRepository extends JpaRepository<WarehouseEvidence, String> {
    List<WarehouseEvidence> findByInventoryItemIdOrderByUploadedAtDesc(String inventoryItemId);
    List<WarehouseEvidence> findByInventoryItemIdAndSellerVisibleTrueOrderByUploadedAtDesc(String inventoryItemId);
    List<WarehouseEvidence> findByInventoryItemIdIn(Collection<String> inventoryItemIds);
}
