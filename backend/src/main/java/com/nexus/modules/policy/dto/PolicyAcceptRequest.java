package com.nexus.modules.policy.dto;

import jakarta.validation.constraints.NotBlank;

public class PolicyAcceptRequest {

    @NotBlank(message = "Mã chính sách không được để trống")
    private String policyCode;

    @NotBlank(message = "Phiên bản chính sách không được để trống")
    private String versionTag;

    private String acceptanceContext = "MANUAL_CONSENT";

    public PolicyAcceptRequest() {}

    public PolicyAcceptRequest(String policyCode, String versionTag, String acceptanceContext) {
        this.policyCode = policyCode;
        this.versionTag = versionTag;
        this.acceptanceContext = acceptanceContext;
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

    public String getAcceptanceContext() {
        return acceptanceContext;
    }

    public void setAcceptanceContext(String acceptanceContext) {
        this.acceptanceContext = acceptanceContext;
    }
}
