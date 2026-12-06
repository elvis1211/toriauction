package com.nexus.modules.auction.dto;

import com.nexus.modules.auction.domain.Bid;
import java.math.BigDecimal;
import java.time.Instant;

public class BidResponseDTO {

    private String id;
    private String auctionId;
    private String maskedBidderName;
    private BigDecimal amount;
    private Instant bidAt;
    private boolean isOwnBid;

    public BidResponseDTO() {}

    public static BidResponseDTO fromEntity(Bid b, String buyerName, String currentUserId) {
        BidResponseDTO dto = new BidResponseDTO();
        dto.setId(b.getId());
        dto.setAuctionId(b.getAuctionId());
        dto.setMaskedBidderName(maskName(buyerName));
        dto.setAmount(b.getAmount());
        dto.setBidAt(b.getBidAt());
        dto.setOwnBid(currentUserId != null && currentUserId.equals(b.getBuyerId()));
        return dto;
    }

    private static String maskName(String name) {
        if (name == null || name.isBlank()) return "Khách ẩn danh";
        if (name.length() <= 3) return name.charAt(0) + "***";
        return name.substring(0, 2) + "***" + name.charAt(name.length() - 1);
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAuctionId() { return auctionId; }
    public void setAuctionId(String auctionId) { this.auctionId = auctionId; }

    public String getMaskedBidderName() { return maskedBidderName; }
    public void setMaskedBidderName(String maskedBidderName) { this.maskedBidderName = maskedBidderName; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public Instant getBidAt() { return bidAt; }
    public void setBidAt(Instant bidAt) { this.bidAt = bidAt; }

    public boolean isOwnBid() { return isOwnBid; }
    public void setOwnBid(boolean ownBid) { isOwnBid = ownBid; }
}
