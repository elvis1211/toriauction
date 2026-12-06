package com.nexus.modules.order.repository;

import com.nexus.modules.order.domain.RefundRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RefundRecordRepository extends JpaRepository<RefundRecord, String> {
    List<RefundRecord> findByOrderId(String orderId);
    Optional<RefundRecord> findByIdempotencyKey(String idempotencyKey);

    @Query("select r.orderId from RefundRecord r where r.id = :id")
    Optional<String> findOrderIdByRefundId(String id);
}
