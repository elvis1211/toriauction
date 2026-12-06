package com.nexus.modules.policy.domain;

import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(name = "policy_versions", uniqueConstraints = {
    @UniqueConstraint(name = "uq_policy_version", columnNames = {"policy_id", "version_tag"})
})
@EntityListeners(AuditingEntityListener.class)
public class PolicyVersion {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "policy_id", length = 36, nullable = false)
    private String policyId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "policy_id", insertable = false, updatable = false)
    private PolicyDocument policyDocument;

    @Column(name = "version_tag", length = 20, nullable = false)
    private String versionTag;

    @Column(length = 30, nullable = false)
    private String status = "APPROVED";

    @Column(name = "content_md", nullable = false, columnDefinition = "TEXT")
    private String contentMd;

    @Column(name = "effective_date", nullable = false)
    private Instant effectiveDate = Instant.now();

    @Column(name = "approved_by", length = 36)
    private String approvedBy;

    @Column(name = "approval_notes", columnDefinition = "TEXT")
    private String approvalNotes;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "drafted_by", length = 36)
    private String draftedBy;

    @Column(name = "approved_at")
    private Instant approvedAt;

    @Column(name = "published_by", length = 36)
    private String publishedBy;

    @Column(name = "published_at")
    private Instant publishedAt;

    public String getDraftedBy() { return draftedBy; }
    public void setDraftedBy(String draftedBy) { this.draftedBy = draftedBy; }
    public Instant getApprovedAt() { return approvedAt; }
    public void setApprovedAt(Instant approvedAt) { this.approvedAt = approvedAt; }
    public String getPublishedBy() { return publishedBy; }
    public void setPublishedBy(String publishedBy) { this.publishedBy = publishedBy; }
    public Instant getPublishedAt() { return publishedAt; }
    public void setPublishedAt(Instant publishedAt) { this.publishedAt = publishedAt; }

    public PolicyVersion() {}

    public PolicyVersion(String id, String policyId, String versionTag, String status, String contentMd, Instant effectiveDate, String approvedBy, String approvalNotes) {
        this.id = id;
        this.policyId = policyId;
        this.versionTag = versionTag;
        this.status = status;
        this.contentMd = contentMd;
        this.effectiveDate = effectiveDate != null ? effectiveDate : Instant.now();
        this.approvedBy = approvedBy;
        this.approvalNotes = approvalNotes;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getPolicyId() {
        return policyId;
    }

    public void setPolicyId(String policyId) {
        this.policyId = policyId;
    }

    public PolicyDocument getPolicyDocument() {
        return policyDocument;
    }

    public void setPolicyDocument(PolicyDocument policyDocument) {
        this.policyDocument = policyDocument;
    }

    public String getVersionTag() {
        return versionTag;
    }

    public void setVersionTag(String versionTag) {
        this.versionTag = versionTag;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getContentMd() {
        return contentMd;
    }

    public void setContentMd(String contentMd) {
        this.contentMd = contentMd;
    }

    public Instant getEffectiveDate() {
        return effectiveDate;
    }

    public void setEffectiveDate(Instant effectiveDate) {
        this.effectiveDate = effectiveDate;
    }

    public String getApprovedBy() {
        return approvedBy;
    }

    public void setApprovedBy(String approvedBy) {
        this.approvedBy = approvedBy;
    }

    public String getApprovalNotes() {
        return approvalNotes;
    }

    public void setApprovalNotes(String approvalNotes) {
        this.approvalNotes = approvalNotes;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
