package com.nexus.modules.consignment.dto;

import com.nexus.modules.consignment.domain.AppraisalProposal;
import com.nexus.modules.consignment.domain.ProposalStatus;
import java.math.BigDecimal;
import java.time.Instant;

public class ProposalResponseDTO {

    private String id;
    private String consignmentRequestId;
    private int versionNumber;
    private ProposalStatus status;
    private BigDecimal marketValuation;
    private BigDecimal startingPrice;
    private BigDecimal reservePrice;
    private BigDecimal buyNowPrice;
    private BigDecimal serviceFee;
    private BigDecimal requiredDeposit; // 10% Starting Price [CHỐT]
    private String appraiserId;
    private String appraiserNotes;
    private String sellerFeedback;
    private Instant createdAt;
    private Instant respondedAt;

    public ProposalResponseDTO() {}

    public static ProposalResponseDTO fromEntity(AppraisalProposal entity) {
        ProposalResponseDTO dto = new ProposalResponseDTO();
        dto.setId(entity.getId());
        dto.setConsignmentRequestId(entity.getConsignmentRequestId());
        dto.setVersionNumber(entity.getVersionNumber());
        dto.setStatus(entity.getStatus());
        dto.setMarketValuation(entity.getMarketValuation());
        dto.setStartingPrice(entity.getStartingPrice());
        dto.setReservePrice(entity.getReservePrice());
        dto.setBuyNowPrice(entity.getBuyNowPrice());
        dto.setServiceFee(entity.getServiceFee());
        if (entity.getStartingPrice() != null) {
            dto.setRequiredDeposit(entity.getStartingPrice().multiply(BigDecimal.valueOf(0.10)));
        }
        dto.setAppraiserId(entity.getAppraiserId());
        dto.setAppraiserNotes(entity.getAppraiserNotes());
        dto.setSellerFeedback(entity.getSellerFeedback());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setRespondedAt(entity.getRespondedAt());
        return dto;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getConsignmentRequestId() { return consignmentRequestId; }
    public void setConsignmentRequestId(String consignmentRequestId) { this.consignmentRequestId = consignmentRequestId; }

    public int getVersionNumber() { return versionNumber; }
    public void setVersionNumber(int versionNumber) { this.versionNumber = versionNumber; }

    public ProposalStatus getStatus() { return status; }
    public void setStatus(ProposalStatus status) { this.status = status; }

    public BigDecimal getMarketValuation() { return marketValuation; }
    public void setMarketValuation(BigDecimal marketValuation) { this.marketValuation = marketValuation; }

    public BigDecimal getStartingPrice() { return startingPrice; }
    public void setStartingPrice(BigDecimal startingPrice) { this.startingPrice = startingPrice; }

    public BigDecimal getReservePrice() { return reservePrice; }
    public void setReservePrice(BigDecimal reservePrice) { this.reservePrice = reservePrice; }

    public BigDecimal getBuyNowPrice() { return buyNowPrice; }
    public void setBuyNowPrice(BigDecimal buyNowPrice) { this.buyNowPrice = buyNowPrice; }

    public BigDecimal getServiceFee() { return serviceFee; }
    public void setServiceFee(BigDecimal serviceFee) { this.serviceFee = serviceFee; }

    public BigDecimal getRequiredDeposit() { return requiredDeposit; }
    public void setRequiredDeposit(BigDecimal requiredDeposit) { this.requiredDeposit = requiredDeposit; }

    public String getAppraiserId() { return appraiserId; }
    public void setAppraiserId(String appraiserId) { this.appraiserId = appraiserId; }

    public String getAppraiserNotes() { return appraiserNotes; }
    public void setAppraiserNotes(String appraiserNotes) { this.appraiserNotes = appraiserNotes; }

    public String getSellerFeedback() { return sellerFeedback; }
    public void setSellerFeedback(String sellerFeedback) { this.sellerFeedback = sellerFeedback; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getRespondedAt() { return respondedAt; }
    public void setRespondedAt(Instant respondedAt) { this.respondedAt = respondedAt; }
}
