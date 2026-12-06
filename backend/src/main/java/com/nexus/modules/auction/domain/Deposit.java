package com.nexus.modules.auction.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "deposits", uniqueConstraints = {
        @UniqueConstraint(name = "uq_deposit_auction_buyer", columnNames = {"auction_id", "buyer_id"})
}, indexes = {
        @Index(name = "idx_deposits_auction_status", columnList = "auction_id, status")
})
public class Deposit {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "auction_id", nullable = false, length = 36)
    private String auctionId;

    @Column(name = "buyer_id", nullable = false, length = 36)
    private String buyerId;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DepositStatus status = DepositStatus.LOCKED;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Deposit() {}

    public Deposit(String id, String auctionId, String buyerId, BigDecimal amount) {
        this.id = id;
        this.auctionId = auctionId;
        this.buyerId = buyerId;
        this.amount = amount;
        this.status = DepositStatus.LOCKED;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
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
    public void setStatus(DepositStatus status) {
        this.status = status;
        this.updatedAt = Instant.now();
    }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
