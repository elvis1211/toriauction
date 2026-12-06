package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.WarehouseZone;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseZoneRepository extends JpaRepository<WarehouseZone, String> {
    List<WarehouseZone> findByWarehouseIdOrderByCodeAsc(String warehouseId);
    List<WarehouseZone> findByWarehouseIdInOrderByCodeAsc(Collection<String> warehouseIds);
    Optional<WarehouseZone> findByWarehouseIdAndCodeIgnoreCase(String warehouseId, String code);
    boolean existsByWarehouseIdAndCodeIgnoreCase(String warehouseId, String code);
}
