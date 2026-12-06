package com.nexus.modules.policy.dto;

import com.nexus.modules.policy.domain.PolicyDocument;
import com.nexus.modules.policy.domain.PolicyVersion;

import java.time.Instant;

public class PolicyDocumentDTO {
    private String id;
    private String policyCode;
    private String title;
    private String category;
    private String description;
    private String latestVersionTag;
    private String latestContentMd;
    private Instant effectiveDate;

    public PolicyDocumentDTO() {}

    public static PolicyDocumentDTO fromEntity(PolicyDocument doc, PolicyVersion latest) {
        PolicyDocumentDTO dto = new PolicyDocumentDTO();
        dto.setId(doc.getId());
        dto.setPolicyCode(doc.getPolicyCode());
        dto.setTitle(doc.getTitle());
        dto.setCategory(doc.getCategory());
        dto.setDescription(doc.getDescription());
        if (latest != null) {
            dto.setLatestVersionTag(latest.getVersionTag());
            dto.setLatestContentMd(latest.getContentMd());
            dto.setEffectiveDate(latest.getEffectiveDate());
        }
        return dto;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getPolicyCode() {
        return policyCode;
    }

    public void setPolicyCode(String policyCode) {
        this.policyCode = policyCode;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getLatestVersionTag() {
        return latestVersionTag;
    }

    public void setLatestVersionTag(String latestVersionTag) {
        this.latestVersionTag = latestVersionTag;
    }

    public String getLatestContentMd() {
        return latestContentMd;
    }

    public void setLatestContentMd(String latestContentMd) {
        this.latestContentMd = latestContentMd;
    }

    public Instant getEffectiveDate() {
        return effectiveDate;
    }

    public void setEffectiveDate(Instant effectiveDate) {
        this.effectiveDate = effectiveDate;
    }
}
