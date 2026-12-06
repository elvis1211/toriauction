package com.nexus.modules.auction.service;

import com.nexus.modules.auction.domain.Wallet;
import com.nexus.modules.auction.domain.WalletTransaction;
import com.nexus.modules.auction.dto.WalletResponseDTO;

import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface WalletService {

    Wallet getOrCreateWallet(String userId);

    WalletResponseDTO getWalletDTO(String userId);

    Wallet topup(String userId, BigDecimal amount, String referenceId);

    void lockDeposit(String userId, String auctionId, BigDecimal amount);

    void releaseDeposit(String userId, String auctionId, BigDecimal amount);

    void applyDeposit(String userId, String auctionId, BigDecimal amount);

    void forfeitDeposit(String winnerId, String sellerId, String auctionId, BigDecimal amount);

    void deductBuyerReputation(String userId, int points, String reason, String referenceId);

    Page<WalletTransaction> getTransactions(String userId, Pageable pageable);
}
