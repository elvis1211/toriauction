package com.nexus.modules.auction.repository;

import com.nexus.modules.auction.domain.AuctionExtension;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuctionExtensionRepository extends JpaRepository<AuctionExtension, String> {

    List<AuctionExtension> findByAuctionIdOrderByCreatedAtAsc(String auctionId);

    int countByAuctionId(String auctionId);
}
