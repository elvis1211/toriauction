package com.nexus.modules.consignment.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "appraisal_proposals")
public class AppraisalProposal {

    @Id
    @Column(name = "id", length = 36)
    private String id;

    @Column(name = "consignment_request_id", nullable = false, length = 36)
    private String consignmentRequestId;

    @Column(name = "version_number", nullable = false)
    private int versionNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private ProposalStatus status;

    @Column(name = "market_valuation", nullable = false, precision = 15, scale = 2)
    private BigDecimal marketValuation;

    @Column(name = "starting_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal startingPrice;

    @Column(name = "reserve_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal reservePrice;

    @Column(name = "buy_now_price", precision = 15, scale = 2)
    private BigDecimal buyNowPrice;

    @Column(name = "service_fee", nullable = false, precision = 15, scale = 2)
    private BigDecimal serviceFee;

    @Column(name = "appraiser_id", nullable = false, length = 36)
    private String appraiserId;

    @Column(name = "appraiser_notes", columnDefinition = "TEXT")
    private String appraiserNotes;

    @Column(name = "seller_feedback", columnDefinition = "TEXT")
    private String sellerFeedback;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "responded_at")
    private Instant respondedAt;

    public AppraisalProposal() {}

    public AppraisalProposal(String id, String consignmentRequestId, int versionNumber, BigDecimal marketValuation,
                             BigDecimal startingPrice, BigDecimal reservePrice, BigDecimal buyNowPrice,
                             BigDecimal serviceFee, String appraiserId, String appraiserNotes) {
        this.id = id;
        this.consignmentRequestId = consignmentRequestId;
        this.versionNumber = versionNumber;
        this.status = ProposalStatus.SUBMITTED;
        this.marketValuation = marketValuation;
        this.startingPrice = startingPrice;
        this.reservePrice = reservePrice;
        this.buyNowPrice = buyNowPrice;
        this.serviceFee = serviceFee;
        this.appraiserId = appraiserId;
        this.appraiserNotes = appraiserNotes;
        this.createdAt = Instant.now();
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
