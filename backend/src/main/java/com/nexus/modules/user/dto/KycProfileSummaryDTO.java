package com.nexus.modules.user.dto;

import com.nexus.modules.user.domain.IdentityProfile;
import com.nexus.modules.user.domain.User;
import java.time.Instant;

public class KycProfileSummaryDTO {
    private String id;
    private String userId;
    private String userEmail;
    private String userName;
    private String userPhone;
    private String fullName;
    private String address;
    private String documentType;
    private String documentNumber;
    private String evidenceUrl;
    private String status;
    private String rejectionReason;
    private String bankName;
    private String bankAccountNumber;
    private String bankAccountHolder;
    private Instant submittedAt;
    private Instant reviewedAt;
    private String reviewedBy;

    public KycProfileSummaryDTO() {}

    public static KycProfileSummaryDTO from(IdentityProfile p, User u) {
        KycProfileSummaryDTO dto = new KycProfileSummaryDTO();
        dto.setId(p.getId());
        dto.setUserId(p.getUserId());
        dto.setFullName(p.getFullName());
        dto.setAddress(p.getAddress());
        dto.setDocumentType(p.getDocumentType());
        dto.setDocumentNumber(p.getDocumentNumber());
        dto.setEvidenceUrl(p.getEvidenceUrl());
        dto.setStatus(p.getStatus());
        dto.setRejectionReason(p.getRejectionReason());
        dto.setSubmittedAt(p.getSubmittedAt());
        dto.setReviewedAt(p.getReviewedAt());
        dto.setReviewedBy(p.getReviewedBy());
        if (u != null) {
            dto.setUserEmail(u.getEmail());
            dto.setUserName(u.getName());
            dto.setUserPhone(u.getPhone());
            dto.setBankName(u.getBankName());
            dto.setBankAccountNumber(u.getBankAccountNumber());
            dto.setBankAccountHolder(u.getBankAccountHolder());
        }
        return dto;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getUserEmail() { return userEmail; }
    public void setUserEmail(String userEmail) { this.userEmail = userEmail; }
    public String getUserName() { return userName; }
    public void setUserName(String userName) { this.userName = userName; }
    public String getUserPhone() { return userPhone; }
    public void setUserPhone(String userPhone) { this.userPhone = userPhone; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getDocumentType() { return documentType; }
    public void setDocumentType(String documentType) { this.documentType = documentType; }
    public String getDocumentNumber() { return documentNumber; }
    public void setDocumentNumber(String documentNumber) { this.documentNumber = documentNumber; }
    public String getEvidenceUrl() { return evidenceUrl; }
    public void setEvidenceUrl(String evidenceUrl) { this.evidenceUrl = evidenceUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public String getBankName() { return bankName; }
    public void setBankName(String bankName) { this.bankName = bankName; }
    public String getBankAccountNumber() { return bankAccountNumber; }
    public void setBankAccountNumber(String bankAccountNumber) { this.bankAccountNumber = bankAccountNumber; }
    public String getBankAccountHolder() { return bankAccountHolder; }
    public void setBankAccountHolder(String bankAccountHolder) { this.bankAccountHolder = bankAccountHolder; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; }
    public String getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(String reviewedBy) { this.reviewedBy = reviewedBy; }
}
