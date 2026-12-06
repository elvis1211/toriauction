package com.nexus.modules.order.repository;

import com.nexus.modules.order.domain.ReturnRequest;
import com.nexus.modules.order.domain.ReturnStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReturnRequestRepository extends JpaRepository<ReturnRequest, String> {
    @org.springframework.data.jpa.repository.Query("select r.orderId from ReturnRequest r where r.id = :returnId")
    Optional<String> findOrderIdByReturnId(String returnId);

    @org.springframework.data.jpa.repository.Query("""
            select r from ReturnRequest r, Order o
            where o.id = r.orderId and o.sellerId = :sellerId and r.recipientType = 'SELLER'
            order by r.createdAt desc
            """)
    List<ReturnRequest> findSellerReturns(String sellerId);

    boolean existsByOrderId(String orderId);
    Optional<ReturnRequest> findByOrderIdAndStatusNot(String orderId, ReturnStatus status);
    List<ReturnRequest> findByBuyerIdOrderByCreatedAtDesc(String buyerId);
    List<ReturnRequest> findByStatus(ReturnStatus status);
}
