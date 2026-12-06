package com.nexus.modules.order.repository;

import com.nexus.modules.order.domain.PaymentAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentAttemptRepository extends JpaRepository<PaymentAttempt, String> {
    @org.springframework.data.jpa.repository.Query("select p.orderId from PaymentAttempt p where p.id = :attemptId")
    Optional<String> findOrderIdByAttemptId(String attemptId);

    boolean existsByMethodAndGatewayTransactionNo(String method, String gatewayTransactionNo);

    List<PaymentAttempt> findByOrderIdOrderByCreatedAtDesc(String orderId);
    Optional<PaymentAttempt> findByIdempotencyKey(String idempotencyKey);
    Optional<PaymentAttempt> findTopByOrderIdAndStatusOrderByCreatedAtDesc(String orderId, String status);
    Optional<PaymentAttempt> findTopByOrderIdAndMethodAndStatusOrderByCreatedAtDesc(String orderId, String method, String status);
}
