package com.nexus.modules.auction.repository;

import com.nexus.modules.auction.domain.Bid;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BidRepository extends JpaRepository<Bid, String> {

    List<Bid> findByAuctionIdOrderByAmountDesc(String auctionId);

    List<Bid> findByAuctionIdOrderByBidAtAsc(String auctionId);

    Optional<Bid> findTopByAuctionIdOrderByAmountDesc(String auctionId);

    boolean existsByAuctionIdAndBuyerId(String auctionId, String buyerId);

    long countByAuctionId(String auctionId);

    boolean existsByIdempotencyKey(String idempotencyKey);
}
