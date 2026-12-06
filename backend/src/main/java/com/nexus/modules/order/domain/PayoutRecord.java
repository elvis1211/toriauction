package com.nexus.modules.order.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "payout_records", indexes = {
        @Index(name = "idx_pr_order", columnList = "order_id"),
        @Index(name = "idx_pr_seller_status", columnList = "seller_id, status"),
        @Index(name = "idx_pr_hold_until", columnList = "status, hold_until")
})
public class PayoutRecord {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "order_id", length = 36, nullable = false)
    private String orderId;

    @Column(name = "seller_id", length = 36, nullable = false)
    private String sellerId;

    @Column(name = "gross_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal grossAmount;

    @Column(name = "platform_fee_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal platformFeeAmount;

    @Column(name = "fixed_fee_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal fixedFeeAmount = BigDecimal.ZERO;

    @Column(name = "net_payout_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal netPayoutAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PayoutStatus status = PayoutStatus.HOLDING_7_DAYS;

    @Column(name = "hold_until", nullable = false)
    private Instant holdUntil;

    @Column(name = "dispute_reason", columnDefinition = "TEXT")
    private String disputeReason;

    @Column(name = "requires_dual_approval", nullable = false)
    private boolean requiresDualApproval = false;

    @Column(name = "approved_by", length = 36)
    private String approvedBy;

    @Column(name = "second_approved_by", length = 36)
    private String secondApprovedBy;

    @Column(name = "fee_policy_status", length = 50)
    private String feePolicyStatus = "BLOCKED_BY_POLICY";

    @Column(name = "is_settlement_blocked", nullable = false)
    private boolean settlementBlocked = true;

    @Column(name = "fee_policy_notes", columnDefinition = "TEXT")
    private String feePolicyNotes;

    @Column(name = "fee_policy_id", length = 36)
    private String feePolicyId;

    @Column(name = "fee_policy_code", length = 50)
    private String feePolicyCode;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public PayoutRecord() {}

    public PayoutRecord(String id, String orderId, String sellerId, BigDecimal grossAmount,
                        BigDecimal platformFeeAmount, BigDecimal fixedFeeAmount,
                        BigDecimal netPayoutAmount, Instant holdUntil) {
        this.id = id;
        this.orderId = orderId;
        this.sellerId = sellerId;
        this.grossAmount = grossAmount;
        this.platformFeeAmount = platformFeeAmount;
        this.fixedFeeAmount = fixedFeeAmount != null ? fixedFeeAmount : BigDecimal.ZERO;
        this.netPayoutAmount = netPayoutAmount;
        this.holdUntil = holdUntil;
        this.status = PayoutStatus.HOLDING_7_DAYS;
        this.createdAt = Instant.now();
    }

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

    public boolean isRequiresDualApproval() { return requiresDualApproval; }
    public void setRequiresDualApproval(boolean requiresDualApproval) { this.requiresDualApproval = requiresDualApproval; }

    public String getApprovedBy() { return approvedBy; }
    public void setApprovedBy(String approvedBy) { this.approvedBy = approvedBy; }

    public String getSecondApprovedBy() { return secondApprovedBy; }
    public void setSecondApprovedBy(String secondApprovedBy) { this.secondApprovedBy = secondApprovedBy; }

    public String getFeePolicyStatus() { return feePolicyStatus; }
    public void setFeePolicyStatus(String feePolicyStatus) { this.feePolicyStatus = feePolicyStatus; }

    public boolean isSettlementBlocked() { return settlementBlocked; }
    public void setSettlementBlocked(boolean settlementBlocked) { this.settlementBlocked = settlementBlocked; }

    public String getFeePolicyNotes() { return feePolicyNotes; }
    public void setFeePolicyNotes(String feePolicyNotes) { this.feePolicyNotes = feePolicyNotes; }

    public String getFeePolicyId() { return feePolicyId; }
    public void setFeePolicyId(String feePolicyId) { this.feePolicyId = feePolicyId; }

    public String getFeePolicyCode() { return feePolicyCode; }
    public void setFeePolicyCode(String feePolicyCode) { this.feePolicyCode = feePolicyCode; }

    public Instant getPaidAt() { return paidAt; }
    public void setPaidAt(Instant paidAt) { this.paidAt = paidAt; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
