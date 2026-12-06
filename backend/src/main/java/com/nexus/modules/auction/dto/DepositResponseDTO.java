package com.nexus.modules.auction.dto;

import com.nexus.modules.auction.domain.Deposit;
import com.nexus.modules.auction.domain.DepositStatus;
import java.math.BigDecimal;
import java.time.Instant;

public class DepositResponseDTO {

    private String id;
    private String auctionId;
    private String buyerId;
    private BigDecimal amount;
    private DepositStatus status;
    private Instant createdAt;
    private Boolean releaseVerified;

    public Boolean getReleaseVerified() { return releaseVerified; }
    public void setReleaseVerified(Boolean releaseVerified) { this.releaseVerified = releaseVerified; }

    public DepositResponseDTO() {}

    public static DepositResponseDTO fromEntity(Deposit d) {
        DepositResponseDTO dto = new DepositResponseDTO();
        dto.setId(d.getId());
        dto.setAuctionId(d.getAuctionId());
        dto.setBuyerId(d.getBuyerId());
        dto.setAmount(d.getAmount());
        dto.setStatus(d.getStatus());
        dto.setCreatedAt(d.getCreatedAt());
        return dto;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAuctionId() { return auctionId; }
    public void setAuctionId(String auctionId) { this.auctionId = auctionId; }

    public String getBuyerId() { return buyerId; }
    public void setBuyerId(String buyerId) { this.buyerId = buyerId; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public DepositStatus getStatus() { return status; }
    public void setStatus(DepositStatus status) { this.status = status; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
