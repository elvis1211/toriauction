package com.nexus.modules.auction.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "auction_extensions", indexes = {
        @Index(name = "idx_extensions_auction", columnList = "auction_id")
})
public class AuctionExtension {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "auction_id", nullable = false, length = 36)
    private String auctionId;

    @Column(name = "bid_id", length = 36)
    private String bidId;

    @Column(name = "extension_seconds", nullable = false)
    private int extensionSeconds = 180; // 3 phút theo BR-BID-02

    @Column(name = "old_ends_at", nullable = false)
    private Instant oldEndsAt;

    @Column(name = "new_ends_at", nullable = false)
    private Instant newEndsAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public AuctionExtension() {}

    public AuctionExtension(String id, String auctionId, String bidId, int extensionSeconds, Instant oldEndsAt, Instant newEndsAt) {
        this.id = id;
        this.auctionId = auctionId;
        this.bidId = bidId;
        this.extensionSeconds = extensionSeconds;
        this.oldEndsAt = oldEndsAt;
        this.newEndsAt = newEndsAt;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAuctionId() { return auctionId; }
    public void setAuctionId(String auctionId) { this.auctionId = auctionId; }

    public String getBidId() { return bidId; }
    public void setBidId(String bidId) { this.bidId = bidId; }

    public int getExtensionSeconds() { return extensionSeconds; }
    public void setExtensionSeconds(int extensionSeconds) { this.extensionSeconds = extensionSeconds; }

    public Instant getOldEndsAt() { return oldEndsAt; }
    public void setOldEndsAt(Instant oldEndsAt) { this.oldEndsAt = oldEndsAt; }

    public Instant getNewEndsAt() { return newEndsAt; }
    public void setNewEndsAt(Instant newEndsAt) { this.newEndsAt = newEndsAt; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
