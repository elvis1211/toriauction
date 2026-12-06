package com.nexus.modules.auction.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "winner_payment_obligations")
public class WinnerPaymentObligation {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "auction_id", nullable = false, unique = true, length = 36)
    private String auctionId;

    @Column(name = "winner_id", nullable = false, length = 36)
    private String winnerId;

    @Column(name = "winning_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal winningPrice;

    @Column(name = "deposit_credited", nullable = false, precision = 15, scale = 2)
    private BigDecimal depositCredited;

    @Column(name = "remaining_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal remainingAmount;

    @Column(name = "payment_deadline", nullable = false)
    private Instant paymentDeadline;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ObligationStatus status = ObligationStatus.PENDING;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "forfeited_at")
    private Instant forfeitedAt;

    @Column(name = "seller_compensation_amount", precision = 15, scale = 2)
    private BigDecimal sellerCompensationAmount;

    @Column(name = "platform_fee_amount", precision = 15, scale = 2)
    private BigDecimal platformFeeAmount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public WinnerPaymentObligation() {}

    public WinnerPaymentObligation(String id, String auctionId, String winnerId,
                                   BigDecimal winningPrice, BigDecimal depositCredited,
                                   BigDecimal remainingAmount, Instant paymentDeadline) {
        this.id = id;
        this.auctionId = auctionId;
        this.winnerId = winnerId;
        this.winningPrice = winningPrice;
        this.depositCredited = depositCredited;
        this.remainingAmount = remainingAmount;
        this.paymentDeadline = paymentDeadline;
        this.status = ObligationStatus.PENDING;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAuctionId() { return auctionId; }
    public void setAuctionId(String auctionId) { this.auctionId = auctionId; }

    public String getWinnerId() { return winnerId; }
    public void setWinnerId(String winnerId) { this.winnerId = winnerId; }

    public BigDecimal getWinningPrice() { return winningPrice; }
    public void setWinningPrice(BigDecimal winningPrice) { this.winningPrice = winningPrice; }

    public BigDecimal getDepositCredited() { return depositCredited; }
    public void setDepositCredited(BigDecimal depositCredited) { this.depositCredited = depositCredited; }

    public BigDecimal getRemainingAmount() { return remainingAmount; }
    public void setRemainingAmount(BigDecimal remainingAmount) { this.remainingAmount = remainingAmount; }

    public Instant getPaymentDeadline() { return paymentDeadline; }
    public void setPaymentDeadline(Instant paymentDeadline) { this.paymentDeadline = paymentDeadline; }

    public ObligationStatus getStatus() { return status; }
    public void setStatus(ObligationStatus status) { this.status = status; }

    public Instant getPaidAt() { return paidAt; }
    public void setPaidAt(Instant paidAt) { this.paidAt = paidAt; }

    public Instant getForfeitedAt() { return forfeitedAt; }
    public void setForfeitedAt(Instant forfeitedAt) { this.forfeitedAt = forfeitedAt; }

    public BigDecimal getSellerCompensationAmount() { return sellerCompensationAmount; }
    public void setSellerCompensationAmount(BigDecimal sellerCompensationAmount) { this.sellerCompensationAmount = sellerCompensationAmount; }

    public BigDecimal getPlatformFeeAmount() { return platformFeeAmount; }
    public void setPlatformFeeAmount(BigDecimal platformFeeAmount) { this.platformFeeAmount = platformFeeAmount; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
