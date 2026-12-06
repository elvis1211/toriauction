package com.nexus.modules.warehouse.repository;

import com.nexus.modules.warehouse.domain.Warehouse;
import com.nexus.modules.warehouse.domain.WarehouseEnums;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseRepository extends JpaRepository<Warehouse, String> {
    Optional<Warehouse> findByCodeIgnoreCase(String code);
    boolean existsByCodeIgnoreCase(String code);
    List<Warehouse> findAllByOrderByCodeAsc();
    List<Warehouse> findByStatusOrderByCodeAsc(WarehouseEnums.WarehouseStatus status);
}
