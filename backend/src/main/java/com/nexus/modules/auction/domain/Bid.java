package com.nexus.modules.auction.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "bids", indexes = {
        @Index(name = "idx_bids_auction_amount", columnList = "auction_id, amount DESC"),
        @Index(name = "idx_bids_buyer", columnList = "buyer_id")
})
public class Bid {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "auction_id", nullable = false, length = 36)
    private String auctionId;

    @Column(name = "buyer_id", nullable = false, length = 36)
    private String buyerId;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(name = "bid_at", nullable = false, updatable = false)
    private Instant bidAt = Instant.now();

    @Column(name = "idempotency_key", nullable = false, unique = true, length = 100)
    private String idempotencyKey;

    public Bid() {}

    public Bid(String id, String auctionId, String buyerId, BigDecimal amount, String idempotencyKey) {
        this.id = id;
        this.auctionId = auctionId;
        this.buyerId = buyerId;
        this.amount = amount;
        this.idempotencyKey = idempotencyKey;
        this.bidAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAuctionId() { return auctionId; }
    public void setAuctionId(String auctionId) { this.auctionId = auctionId; }

    public String getBuyerId() { return buyerId; }
    public void setBuyerId(String buyerId) { this.buyerId = buyerId; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public Instant getBidAt() { return bidAt; }
    public void setBidAt(Instant bidAt) { this.bidAt = bidAt; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
}
