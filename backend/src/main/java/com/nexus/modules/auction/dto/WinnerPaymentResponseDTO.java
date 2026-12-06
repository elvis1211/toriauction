package com.nexus.modules.auction.dto;

import com.nexus.modules.auction.domain.ObligationStatus;
import com.nexus.modules.auction.domain.WinnerPaymentObligation;
import java.math.BigDecimal;
import java.time.Instant;

public class WinnerPaymentResponseDTO {

    private String id;
    private String auctionId;
    private String winnerId;
    private BigDecimal winningPrice;
    private BigDecimal depositCredited;
    private BigDecimal remainingAmount;
    private Instant paymentDeadline;
    private ObligationStatus status;
    private Instant paidAt;
    private Instant forfeitedAt;
    private BigDecimal sellerCompensationAmount;
    private BigDecimal platformFeeAmount;

    public WinnerPaymentResponseDTO() {}

    public static WinnerPaymentResponseDTO fromEntity(WinnerPaymentObligation o) {
        WinnerPaymentResponseDTO dto = new WinnerPaymentResponseDTO();
        dto.setId(o.getId());
        dto.setAuctionId(o.getAuctionId());
        dto.setWinnerId(o.getWinnerId());
        dto.setWinningPrice(o.getWinningPrice());
        dto.setDepositCredited(o.getDepositCredited());
        dto.setRemainingAmount(o.getRemainingAmount());
        dto.setPaymentDeadline(o.getPaymentDeadline());
        dto.setStatus(o.getStatus());
        dto.setPaidAt(o.getPaidAt());
        dto.setForfeitedAt(o.getForfeitedAt());
        dto.setSellerCompensationAmount(o.getSellerCompensationAmount());
        dto.setPlatformFeeAmount(o.getPlatformFeeAmount());
        return dto;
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
}
