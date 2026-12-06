package com.nexus.modules.consignment.repository;

import com.nexus.modules.consignment.domain.WarehouseMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarehouseMovementRepository extends JpaRepository<WarehouseMovement, String> {
    List<WarehouseMovement> findByProductIdOrderByCreatedAtDesc(String productId);
    List<WarehouseMovement> findByReferenceIdOrderByCreatedAtDesc(String referenceId);
}
