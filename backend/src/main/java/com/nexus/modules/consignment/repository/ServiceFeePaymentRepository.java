package com.nexus.modules.consignment.repository;

import com.nexus.modules.consignment.domain.ServiceFeePayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ServiceFeePaymentRepository extends JpaRepository<ServiceFeePayment, String> {
    List<ServiceFeePayment> findByConsignmentRequestIdOrderByCreatedAtDesc(String consignmentRequestId);
}
