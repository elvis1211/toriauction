package com.nexus.modules.auction.repository;

import com.nexus.modules.auction.domain.ObligationStatus;
import com.nexus.modules.auction.domain.WinnerPaymentObligation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface WinnerPaymentObligationRepository extends JpaRepository<WinnerPaymentObligation, String> {

    Optional<WinnerPaymentObligation> findByAuctionId(String auctionId);

    List<WinnerPaymentObligation> findByWinnerId(String winnerId);

    List<WinnerPaymentObligation> findByStatusAndPaymentDeadlineBefore(ObligationStatus status, Instant now);
}
