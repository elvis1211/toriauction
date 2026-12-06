package com.nexus.modules.order.repository;

import com.nexus.modules.order.domain.PayoutRecord;
import com.nexus.modules.order.domain.PayoutStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface PayoutRecordRepository extends JpaRepository<PayoutRecord, String> {
    @org.springframework.data.jpa.repository.Query("select p.orderId from PayoutRecord p where p.id = :payoutId")
    Optional<String> findOrderIdByPayoutId(String payoutId);

    Optional<PayoutRecord> findByOrderId(String orderId);
    List<PayoutRecord> findBySellerIdOrderByCreatedAtDesc(String sellerId);
    List<PayoutRecord> findByStatus(PayoutStatus status);
    List<PayoutRecord> findByStatusAndHoldUntilBefore(PayoutStatus status, Instant cutoffTime);
}
