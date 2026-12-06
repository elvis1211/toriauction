package com.nexus.modules.auction.dto;

import com.nexus.modules.auction.domain.Auction;
import com.nexus.modules.auction.domain.AuctionStatus;
import java.math.BigDecimal;
import java.time.Instant;

public class AuctionResponseDTO {

    private final Instant serverTime = Instant.now();
    public Instant getServerTime() { return serverTime; }

    private String id;
    private String productId;
    private String productName;
    private String consignmentRequestId;
    private BigDecimal startPrice;
    private BigDecimal currentHighestBid;
    private BigDecimal minIncrement;
    private BigDecimal nextMinBid;
    private BigDecimal buyNowPrice;
    private BigDecimal requiredDeposit; // 10% Starting Price
    private BigDecimal reservePrice; // Chỉ hiển thị cho STAFF / SELLER
    private Instant opensAt;
    private Instant endsAt;
    private Instant originalEndsAt;
    private int extensionCount;
    private AuctionStatus status;
    private String winnerId;
    private BigDecimal finalPrice;
    private Instant payBy;
    private boolean paid;
    private long totalBids;
    private boolean hasUserDeposited;
    private boolean isUserWinner;

    public AuctionResponseDTO() {}

    public static AuctionResponseDTO fromEntity(Auction a, String productName, BigDecimal currentHighest,
                                                BigDecimal nextMin, long totalBids, boolean showReserve,
                                                boolean userDeposited, String currentUserId) {
        AuctionResponseDTO dto = new AuctionResponseDTO();
        dto.setId(a.getId());
        dto.setProductId(a.getProductId());
        dto.setProductName(productName);
        dto.setConsignmentRequestId(a.getConsignmentRequestId());
        dto.setStartPrice(a.getStartPrice());
        dto.setCurrentHighestBid(currentHighest != null ? currentHighest : a.getStartPrice());
        dto.setMinIncrement(a.getMinIncrement());
        dto.setNextMinBid(nextMin);
        dto.setBuyNowPrice(a.getBuyNowPrice());
        dto.setRequiredDeposit(a.getStartPrice().multiply(BigDecimal.valueOf(0.10)));
        if (showReserve) {
            dto.setReservePrice(a.getReservePrice());
        }
        dto.setOpensAt(a.getOpensAt());
        dto.setEndsAt(a.getEndsAt());
        dto.setOriginalEndsAt(a.getOriginalEndsAt());
        dto.setExtensionCount(a.getExtensionCount());
        dto.setStatus(a.getStatus());
        dto.setWinnerId(a.getWinnerId());
        dto.setFinalPrice(a.getFinalPrice());
        dto.setPayBy(a.getPayBy());
        dto.setPaid(a.isPaid());
        dto.setTotalBids(totalBids);
        dto.setHasUserDeposited(userDeposited);
        dto.setUserWinner(currentUserId != null && currentUserId.equals(a.getWinnerId()));
        return dto;
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public String getConsignmentRequestId() { return consignmentRequestId; }
    public void setConsignmentRequestId(String consignmentRequestId) { this.consignmentRequestId = consignmentRequestId; }

    public BigDecimal getStartPrice() { return startPrice; }
    public void setStartPrice(BigDecimal startPrice) { this.startPrice = startPrice; }

    public BigDecimal getCurrentHighestBid() { return currentHighestBid; }
    public void setCurrentHighestBid(BigDecimal currentHighestBid) { this.currentHighestBid = currentHighestBid; }

    public BigDecimal getMinIncrement() { return minIncrement; }
    public void setMinIncrement(BigDecimal minIncrement) { this.minIncrement = minIncrement; }

    public BigDecimal getNextMinBid() { return nextMinBid; }
    public void setNextMinBid(BigDecimal nextMinBid) { this.nextMinBid = nextMinBid; }

    public BigDecimal getBuyNowPrice() { return buyNowPrice; }
    public void setBuyNowPrice(BigDecimal buyNowPrice) { this.buyNowPrice = buyNowPrice; }

    public BigDecimal getRequiredDeposit() { return requiredDeposit; }
    public void setRequiredDeposit(BigDecimal requiredDeposit) { this.requiredDeposit = requiredDeposit; }

    public BigDecimal getReservePrice() { return reservePrice; }
    public void setReservePrice(BigDecimal reservePrice) { this.reservePrice = reservePrice; }

    public Instant getOpensAt() { return opensAt; }
    public void setOpensAt(Instant opensAt) { this.opensAt = opensAt; }

    public Instant getEndsAt() { return endsAt; }
    public void setEndsAt(Instant endsAt) { this.endsAt = endsAt; }

    public Instant getOriginalEndsAt() { return originalEndsAt; }
    public void setOriginalEndsAt(Instant originalEndsAt) { this.originalEndsAt = originalEndsAt; }

    public int getExtensionCount() { return extensionCount; }
    public void setExtensionCount(int extensionCount) { this.extensionCount = extensionCount; }

    public AuctionStatus getStatus() { return status; }
    public void setStatus(AuctionStatus status) { this.status = status; }

    public String getWinnerId() { return winnerId; }
    public void setWinnerId(String winnerId) { this.winnerId = winnerId; }

    public BigDecimal getFinalPrice() { return finalPrice; }
    public void setFinalPrice(BigDecimal finalPrice) { this.finalPrice = finalPrice; }

    public Instant getPayBy() { return payBy; }
    public void setPayBy(Instant payBy) { this.payBy = payBy; }

    public boolean isPaid() { return paid; }
    public void setPaid(boolean paid) { this.paid = paid; }

    public long getTotalBids() { return totalBids; }
    public void setTotalBids(long totalBids) { this.totalBids = totalBids; }

    public boolean isHasUserDeposited() { return hasUserDeposited; }
    public void setHasUserDeposited(boolean hasUserDeposited) { this.hasUserDeposited = hasUserDeposited; }

    @com.fasterxml.jackson.annotation.JsonProperty("isUserWinner")
    public boolean isUserWinner() { return isUserWinner; }
    public void setUserWinner(boolean userWinner) { isUserWinner = userWinner; }
}
