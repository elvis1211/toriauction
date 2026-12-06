package com.nexus.modules.consignment.repository;

import com.nexus.modules.consignment.domain.WarehouseReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseReceiptRepository extends JpaRepository<WarehouseReceipt, String> {
    List<WarehouseReceipt> findByConsignmentRequestIdIn(java.util.Collection<String> ids);
    Optional<WarehouseReceipt> findByConsignmentRequestId(String consignmentRequestId);
    List<WarehouseReceipt> findByProductId(String productId);
}
