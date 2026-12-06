package com.nexus.modules.auction.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "auctions", indexes = {
        @Index(name = "idx_auctions_status_timeline", columnList = "status, opens_at, ends_at"),
        @Index(name = "idx_auctions_product", columnList = "product_id")
})
public class Auction {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "product_id", nullable = false, length = 36)
    private String productId;

    @Column(name = "consignment_request_id", length = 36)
    private String consignmentRequestId;

    @Column(name = "start_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal startPrice;

    @Column(name = "reserve_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal reservePrice;

    @Column(name = "buy_now_price", precision = 15, scale = 2)
    private BigDecimal buyNowPrice;

    @Column(name = "min_increment", precision = 15, scale = 2)
    private BigDecimal minIncrement;

    @Column(name = "opens_at", nullable = false)
    private Instant opensAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(name = "original_ends_at")
    private Instant originalEndsAt;

    @Column(name = "extension_count", nullable = false)
    private int extensionCount = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AuctionStatus status = AuctionStatus.SCHEDULED;

    @Column(name = "winner_id", length = 36)
    private String winnerId;

    @Column(name = "final_price", precision = 15, scale = 2)
    private BigDecimal finalPrice;

    @Column(name = "pay_by")
    private Instant payBy;

    @Column(nullable = false)
    private boolean paid = false;

    @Column(name = "default_cause", length = 20)
    private String defaultCause;

    @Column(name = "default_note", columnDefinition = "TEXT")
    private String defaultNote;

    @Column(name = "cancel_reason", columnDefinition = "TEXT")
    private String cancelReason;

    @Column(name = "cancelled_by", length = 36)
    private String cancelledBy;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    public Auction() {}

    public Auction(String id, String productId, String consignmentRequestId,
                   BigDecimal startPrice, BigDecimal reservePrice, BigDecimal buyNowPrice,
                   BigDecimal minIncrement, Instant opensAt, Instant endsAt) {
        this.id = id;
        this.productId = productId;
        this.consignmentRequestId = consignmentRequestId;
        this.startPrice = startPrice;
        this.reservePrice = reservePrice;
        this.buyNowPrice = buyNowPrice;
        this.minIncrement = minIncrement;
        this.opensAt = opensAt;
        this.endsAt = endsAt;
        this.originalEndsAt = endsAt;
        this.extensionCount = 0;
        this.status = AuctionStatus.SCHEDULED;
        this.paid = false;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
        this.version = 0L;
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getConsignmentRequestId() { return consignmentRequestId; }
    public void setConsignmentRequestId(String consignmentRequestId) { this.consignmentRequestId = consignmentRequestId; }

    public BigDecimal getStartPrice() { return startPrice; }
    public void setStartPrice(BigDecimal startPrice) { this.startPrice = startPrice; }

    public BigDecimal getReservePrice() { return reservePrice; }
    public void setReservePrice(BigDecimal reservePrice) { this.reservePrice = reservePrice; }

    public BigDecimal getBuyNowPrice() { return buyNowPrice; }
    public void setBuyNowPrice(BigDecimal buyNowPrice) { this.buyNowPrice = buyNowPrice; }

    public BigDecimal getMinIncrement() { return minIncrement; }
    public void setMinIncrement(BigDecimal minIncrement) { this.minIncrement = minIncrement; }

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

    public String getDefaultCause() { return defaultCause; }
    public void setDefaultCause(String defaultCause) { this.defaultCause = defaultCause; }

    public String getDefaultNote() { return defaultNote; }
    public void setDefaultNote(String defaultNote) { this.defaultNote = defaultNote; }

    public String getCancelReason() { return cancelReason; }
    public void setCancelReason(String cancelReason) { this.cancelReason = cancelReason; }

    public String getCancelledBy() { return cancelledBy; }
    public void setCancelledBy(String cancelledBy) { this.cancelledBy = cancelledBy; }

    public Instant getCancelledAt() { return cancelledAt; }
    public void setCancelledAt(Instant cancelledAt) { this.cancelledAt = cancelledAt; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
