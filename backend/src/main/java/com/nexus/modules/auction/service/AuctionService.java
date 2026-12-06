package com.nexus.modules.auction.service;

import com.nexus.modules.auction.domain.AuctionStatus;
import com.nexus.modules.auction.dto.*;

import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.time.Instant;
import java.util.List;

public interface AuctionService {

    AuctionResponseDTO scheduleAuction(String staffUserId, AuctionCreateRequest req);

    AuctionResponseDTO activateAuction(String staffUserId, String auctionId);

    DepositResponseDTO lockDeposit(String buyerId, String auctionId);

    BidResponseDTO placeManualBid(String buyerId, String auctionId, BidCreateRequest req, Instant testTime);

    AuctionResponseDTO buyNow(String buyerId, String auctionId, BuyNowRequest req, Instant testTime);

    AuctionResponseDTO closeAuction(String auctionId, Instant testTime);

    AuctionResponseDTO cancelAuction(String staffUserId, String auctionId, AuctionCancelRequest req);

    WinnerPaymentResponseDTO recordWinnerPayment(String staffUserId, String auctionId, BigDecimal amount, String note);

    WinnerPaymentResponseDTO processWinnerDefault(String staffUserId, String auctionId, String note, Instant testTime);

    AuctionResponseDTO getAuctionDetail(String auctionId, String currentUserId);

    List<AuctionResponseDTO> getAuctions(AuctionStatus status, String currentUserId);

    List<BidResponseDTO> getAuctionBids(String auctionId, String currentUserId);

    Page<DepositResponseDTO> getBuyerDeposits(String buyerId, Pageable pageable);

    BigDecimal calculateMinimumIncrement(BigDecimal startPrice);
}
