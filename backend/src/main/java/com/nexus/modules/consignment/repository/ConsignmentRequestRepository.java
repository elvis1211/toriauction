package com.nexus.modules.consignment.repository;

import com.nexus.modules.consignment.domain.ConsignmentRequest;
import com.nexus.modules.consignment.domain.ConsignmentServiceType;
import com.nexus.modules.consignment.domain.ConsignmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConsignmentRequestRepository extends JpaRepository<ConsignmentRequest, String> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select c from ConsignmentRequest c where c.id = :id")
    Optional<ConsignmentRequest> lockById(String id);

    List<ConsignmentRequest> findBySellerIdOrderByCreatedAtDesc(String sellerId);
    Optional<ConsignmentRequest> findByProductId(String productId);
    boolean existsByProductId(String productId);
    List<ConsignmentRequest> findByStatus(ConsignmentStatus status);
    List<ConsignmentRequest> findByServiceTypeAndStatus(ConsignmentServiceType serviceType, ConsignmentStatus status);
}
