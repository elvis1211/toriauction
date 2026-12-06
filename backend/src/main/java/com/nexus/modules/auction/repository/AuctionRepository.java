package com.nexus.modules.auction.repository;

import com.nexus.modules.auction.domain.Auction;
import com.nexus.modules.auction.domain.AuctionStatus;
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
public interface AuctionRepository extends JpaRepository<Auction, String> {

    List<Auction> findAllByProductId(String productId);

    boolean existsByProductId(String productId);

    Optional<Auction> findByConsignmentRequestId(String consignmentRequestId);

    List<Auction> findByConsignmentRequestIdIn(java.util.Collection<String> consignmentRequestIds);

    List<Auction> findByStatus(AuctionStatus status);

    List<Auction> findByStatusOrderByOpensAtAsc(AuctionStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Auction a WHERE a.id = :id")
    Optional<Auction> findByIdForUpdate(@Param("id") String id);

    @Query("SELECT a FROM Auction a WHERE a.status = 'SCHEDULED' AND a.opensAt <= :now")
    List<Auction> findScheduledAuctionsToActivate(@Param("now") Instant now);

    @Query("SELECT a FROM Auction a WHERE a.status = 'LIVE' AND a.endsAt <= :now")
    List<Auction> findLiveAuctionsToClose(@Param("now") Instant now);
}
