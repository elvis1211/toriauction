package com.nexus.modules.order.dto;

import com.nexus.modules.order.domain.PayoutRecord;
import com.nexus.modules.order.domain.PayoutStatus;
import java.math.BigDecimal;
import java.time.Instant;

public class PayoutResponseDTO {
    private String id;
    private String orderId;
    private String sellerId;
    private BigDecimal grossAmount;
    private BigDecimal platformFeeAmount;
    private BigDecimal fixedFeeAmount;
    private BigDecimal netPayoutAmount;
    private PayoutStatus status;
    private Instant holdUntil;
    private String disputeReason;
    private Instant paidAt;
    private Instant createdAt;
    private String feePolicyStatus;
    private boolean settlementBlocked;

    public PayoutResponseDTO() {}

    public static PayoutResponseDTO fromEntity(PayoutRecord entity) {
        PayoutResponseDTO dto = new PayoutResponseDTO();
        dto.id = entity.getId();
        dto.orderId = entity.getOrderId();
        dto.sellerId = entity.getSellerId();
        dto.grossAmount = entity.getGrossAmount();
        dto.platformFeeAmount = entity.getPlatformFeeAmount();
        dto.fixedFeeAmount = entity.getFixedFeeAmount();
        dto.netPayoutAmount = entity.getNetPayoutAmount();
        dto.status = entity.getStatus();
        dto.holdUntil = entity.getHoldUntil();
        dto.disputeReason = entity.getDisputeReason();
        dto.paidAt = entity.getPaidAt();
        dto.createdAt = entity.getCreatedAt();
        dto.feePolicyStatus = entity.getFeePolicyStatus();
        dto.settlementBlocked = entity.isSettlementBlocked();
        return dto;
    }

    public String getFeePolicyStatus() { return feePolicyStatus; }
    public void setFeePolicyStatus(String feePolicyStatus) { this.feePolicyStatus = feePolicyStatus; }

    public boolean isSettlementBlocked() { return settlementBlocked; }
    public void setSettlementBlocked(boolean settlementBlocked) { this.settlementBlocked = settlementBlocked; }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public String getSellerId() { return sellerId; }
    public void setSellerId(String sellerId) { this.sellerId = sellerId; }

    public BigDecimal getGrossAmount() { return grossAmount; }
    public void setGrossAmount(BigDecimal grossAmount) { this.grossAmount = grossAmount; }

    public BigDecimal getPlatformFeeAmount() { return platformFeeAmount; }
    public void setPlatformFeeAmount(BigDecimal platformFeeAmount) { this.platformFeeAmount = platformFeeAmount; }

    public BigDecimal getFixedFeeAmount() { return fixedFeeAmount; }
    public void setFixedFeeAmount(BigDecimal fixedFeeAmount) { this.fixedFeeAmount = fixedFeeAmount; }

    public BigDecimal getNetPayoutAmount() { return netPayoutAmount; }
    public void setNetPayoutAmount(BigDecimal netPayoutAmount) { this.netPayoutAmount = netPayoutAmount; }

    public PayoutStatus getStatus() { return status; }
    public void setStatus(PayoutStatus status) { this.status = status; }

    public Instant getHoldUntil() { return holdUntil; }
    public void setHoldUntil(Instant holdUntil) { this.holdUntil = holdUntil; }

    public String getDisputeReason() { return disputeReason; }
    public void setDisputeReason(String disputeReason) { this.disputeReason = disputeReason; }

    public Instant getPaidAt() { return paidAt; }
    public void setPaidAt(Instant paidAt) { this.paidAt = paidAt; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
