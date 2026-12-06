package com.nexus.modules.auction.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "reputation_logs", indexes = {
        @Index(name = "idx_rep_user_created", columnList = "user_id, created_at DESC")
})
public class ReputationLog {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    @Column(name = "score_change", nullable = false)
    private int scoreChange;

    @Column(nullable = false, length = 100)
    private String reason;

    @Column(name = "reference_id", length = 36)
    private String referenceId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public ReputationLog() {}

    public ReputationLog(String id, String userId, int scoreChange, String reason, String referenceId) {
        this.id = id;
        this.userId = userId;
        this.scoreChange = scoreChange;
        this.reason = reason;
        this.referenceId = referenceId;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public int getScoreChange() { return scoreChange; }
    public void setScoreChange(int scoreChange) { this.scoreChange = scoreChange; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getReferenceId() { return referenceId; }
    public void setReferenceId(String referenceId) { this.referenceId = referenceId; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
