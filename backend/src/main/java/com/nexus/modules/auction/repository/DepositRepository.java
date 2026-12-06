package com.nexus.modules.auction.repository;

import com.nexus.modules.auction.domain.Deposit;
import com.nexus.modules.auction.domain.DepositStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.Optional;

@Repository
public interface DepositRepository extends JpaRepository<Deposit, String> {

    Optional<Deposit> findByAuctionIdAndBuyerId(String auctionId, String buyerId);

    List<Deposit> findByAuctionId(String auctionId);

    List<Deposit> findByAuctionIdAndStatus(String auctionId, DepositStatus status);

    Page<Deposit> findByBuyerIdOrderByCreatedAtDescIdDesc(String buyerId, Pageable pageable);

    @org.springframework.data.jpa.repository.Query("""
        SELECT tx.referenceId FROM WalletTransaction tx, Wallet w, Deposit d
        WHERE w.userId = :buyerId AND tx.walletId = w.id AND d.buyerId = :buyerId
          AND d.auctionId = tx.referenceId AND d.auctionId IN :auctionIds
          AND tx.referenceType = 'AUCTION' AND tx.type = 'DEPOSIT_RELEASE' AND tx.amount = d.amount
        """)
    List<String> findVerifiedReleaseAuctionIds(@org.springframework.data.repository.query.Param("buyerId") String buyerId,
            @org.springframework.data.repository.query.Param("auctionIds") java.util.Collection<String> auctionIds);

    boolean existsByAuctionIdAndBuyerIdAndStatus(String auctionId, String buyerId, DepositStatus status);
}
