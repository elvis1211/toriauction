package com.nexus.modules.auction.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "wallet_transactions", indexes = {
        @Index(name = "idx_wallet_tx_wallet", columnList = "wallet_id")
})
public class WalletTransaction {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "wallet_id", nullable = false, length = 36)
    private String walletId;

    @Column(nullable = false, precision = 15, scale = 2, updatable = false)
    private BigDecimal amount;

    @Column(name = "available_delta", nullable = false, precision = 15, scale = 2, updatable = false)
    private BigDecimal availableDelta;

    @Column(name = "locked_delta", nullable = false, precision = 15, scale = 2, updatable = false)
    private BigDecimal lockedDelta;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30, updatable = false)
    private WalletTransactionType type;

    @Column(name = "reference_type", length = 50)
    private String referenceType;

    @Column(name = "reference_id", length = 100)
    private String referenceId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public WalletTransaction() {}

    public WalletTransaction(String id, String walletId, BigDecimal amount,
                             WalletTransactionType type, String referenceType, String referenceId) {
        this.id = id;
        this.walletId = walletId;
        this.amount = amount;
        this.type = type;
        this.availableDelta = switch (type) {
            case DEPOSIT_APPLIED, DEPOSIT_FORFEIT_PLATFORM -> BigDecimal.ZERO;
            default -> amount;
        };
        this.lockedDelta = switch (type) {
            case DEPOSIT_LOCK, DEPOSIT_RELEASE, DEPOSIT_APPLIED -> amount.negate();
            case DEPOSIT_FORFEIT_PLATFORM -> amount;
            default -> BigDecimal.ZERO;
        };
        this.referenceType = referenceType;
        this.referenceId = referenceId;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getWalletId() { return walletId; }
    public void setWalletId(String walletId) { this.walletId = walletId; }

    public BigDecimal getAmount() { return amount; }
    public BigDecimal getAvailableDelta() { return availableDelta; }
    public BigDecimal getLockedDelta() { return lockedDelta; }

    public WalletTransactionType getType() { return type; }

    public String getReferenceType() { return referenceType; }
    public void setReferenceType(String referenceType) { this.referenceType = referenceType; }

    public String getReferenceId() { return referenceId; }
    public void setReferenceId(String referenceId) { this.referenceId = referenceId; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
