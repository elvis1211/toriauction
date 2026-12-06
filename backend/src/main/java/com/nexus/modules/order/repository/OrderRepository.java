package com.nexus.modules.order.repository;

import com.nexus.modules.order.domain.Order;
import com.nexus.modules.order.domain.OrderStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") String id);

    @Query("select distinct o from Order o left join fetch o.items order by o.createdAt desc")
    List<Order> findAllWithItems();

    Optional<Order> findByIdempotencyKey(String idempotencyKey);

    List<Order> findByBuyerIdOrderByCreatedAtDesc(String buyerId);

    List<Order> findBySellerIdOrderByCreatedAtDesc(String sellerId);

    List<Order> findByAuctionIdOrderByCreatedAtDesc(String auctionId);

    List<Order> findByAuctionIdInOrderByCreatedAtDesc(java.util.Collection<String> auctionIds);

    List<Order> findByStatusAndConfirmedByIsNullAndUpdatedAtLessThanEqual(OrderStatus status, Instant cutoffTime);

    @Query("select o.id from Order o where o.status = com.nexus.modules.order.domain.OrderStatus.PAYMENT_PENDING and o.reservationStatus = com.nexus.modules.order.domain.ReservationStatus.ACTIVE and o.reservationExpiresAt <= :now")
    List<String> findExpiredReservationIds(Instant now);

    List<Order> findByStatus(OrderStatus status);
}
