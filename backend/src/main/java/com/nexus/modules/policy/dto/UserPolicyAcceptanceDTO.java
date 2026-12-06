package com.nexus.modules.policy.dto;

import com.nexus.modules.policy.domain.UserPolicyAcceptance;

import java.time.Instant;

public class UserPolicyAcceptanceDTO {
    private String id;
    private String userId;
    private String policyCode;
    private String versionTag;
    private String applicableRole;
    private Instant acceptedAt;
    private String acceptanceContext;

    public UserPolicyAcceptanceDTO() {}

    public static UserPolicyAcceptanceDTO fromEntity(UserPolicyAcceptance entity) {
        UserPolicyAcceptanceDTO dto = new UserPolicyAcceptanceDTO();
        dto.setId(entity.getId());
        dto.setUserId(entity.getUserId());
        dto.setPolicyCode(entity.getPolicyCode());
        dto.setVersionTag(entity.getVersionTag());
        dto.setApplicableRole(entity.getApplicableRole());
        dto.setAcceptedAt(entity.getAcceptedAt());
        dto.setAcceptanceContext(entity.getAcceptanceContext());
        return dto;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getPolicyCode() {
        return policyCode;
    }

    public void setPolicyCode(String policyCode) {
        this.policyCode = policyCode;
    }

    public String getVersionTag() {
        return versionTag;
    }

    public void setVersionTag(String versionTag) {
        this.versionTag = versionTag;
    }

    public String getApplicableRole() {
        return applicableRole;
    }

    public void setApplicableRole(String applicableRole) {
        this.applicableRole = applicableRole;
    }

    public Instant getAcceptedAt() {
        return acceptedAt;
    }

    public void setAcceptedAt(Instant acceptedAt) {
        this.acceptedAt = acceptedAt;
    }

    public String getAcceptanceContext() {
        return acceptanceContext;
    }

    public void setAcceptanceContext(String acceptanceContext) {
        this.acceptanceContext = acceptanceContext;
    }
}
