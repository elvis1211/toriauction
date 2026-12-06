package com.nexus.modules.auction.repository;

import com.nexus.modules.auction.domain.WalletTransaction;
import com.nexus.modules.auction.domain.WalletTransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;

@Repository
public interface WalletTransactionRepository extends JpaRepository<WalletTransaction, String> {

    Page<WalletTransaction> findByWalletIdOrderByCreatedAtDescIdDesc(String walletId, Pageable pageable);

    boolean existsByReferenceTypeAndReferenceId(String referenceType, String referenceId);

    boolean existsByReferenceId(String referenceId);

    @Query("""
            select sum(t.lockedDelta) from WalletTransaction t
            where t.walletId = :walletId and t.referenceId = :auctionId
              and t.referenceType in ('AUCTION', 'AUCTION_DEFAULT_FORFEIT') and t.lockedDelta <> 0
            """)
    BigDecimal sumLockedForAuction(String walletId, String auctionId);

    boolean existsByWalletIdAndReferenceIdAndTypeAndAmount(
            String walletId, String referenceId, WalletTransactionType type, BigDecimal amount);
}
