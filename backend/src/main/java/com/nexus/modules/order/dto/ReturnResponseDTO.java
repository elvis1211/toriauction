package com.nexus.modules.order.dto;

import com.nexus.modules.order.domain.ReturnReason;
import com.nexus.modules.order.domain.ReturnRequest;
import com.nexus.modules.order.domain.ReturnStatus;
import java.time.Instant;

public class ReturnResponseDTO {
    private String id;
    private String orderId;
    private String buyerId;
    private ReturnReason reason;
    private String description;
    private String evidenceUrls;
    private ReturnStatus status;
    private String recipientType;
    private String reviewedBy;
    private Instant reviewedAt;
    private String staffNotes;
    private Instant receivedAt;
    private Instant createdAt;

    public ReturnResponseDTO() {}

    public static ReturnResponseDTO fromEntity(ReturnRequest req) {
        ReturnResponseDTO dto = new ReturnResponseDTO();
        dto.id = req.getId();
        dto.orderId = req.getOrderId();
        dto.buyerId = req.getBuyerId();
        dto.reason = req.getReason();
        dto.description = req.getDescription();
        dto.evidenceUrls = req.getEvidenceUrls();
        dto.status = req.getStatus();
        dto.recipientType = req.getRecipientType();
        dto.reviewedBy = req.getReviewedBy();
        dto.reviewedAt = req.getReviewedAt();
        dto.staffNotes = req.getStaffNotes();
        dto.receivedAt = req.getReceivedAt();
        dto.createdAt = req.getCreatedAt();
        return dto;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public String getBuyerId() { return buyerId; }
    public void setBuyerId(String buyerId) { this.buyerId = buyerId; }

    public ReturnReason getReason() { return reason; }
    public void setReason(ReturnReason reason) { this.reason = reason; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getEvidenceUrls() { return evidenceUrls; }
    public void setEvidenceUrls(String evidenceUrls) { this.evidenceUrls = evidenceUrls; }

    public ReturnStatus getStatus() { return status; }
    public void setStatus(ReturnStatus status) { this.status = status; }

    public String getRecipientType() { return recipientType; }
    public void setRecipientType(String recipientType) { this.recipientType = recipientType; }

    public String getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(String reviewedBy) { this.reviewedBy = reviewedBy; }

    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; }

    public String getStaffNotes() { return staffNotes; }
    public void setStaffNotes(String staffNotes) { this.staffNotes = staffNotes; }

    public Instant getReceivedAt() { return receivedAt; }
    public void setReceivedAt(Instant receivedAt) { this.receivedAt = receivedAt; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
