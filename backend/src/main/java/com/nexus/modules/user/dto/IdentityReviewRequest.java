package com.nexus.modules.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class IdentityReviewRequest {

    @NotBlank(message = "ID người dùng không được để trống")
    private String userId;

    @NotNull(message = "Quyết định phê duyệt không được để trống")
    private Boolean approve;

    @NotBlank(message = "Lý do phê duyệt hoặc từ chối không được để trống")
    private String reason;

    public IdentityReviewRequest() {}

    public IdentityReviewRequest(String userId, Boolean approve, String reason) {
        this.userId = userId;
        this.approve = approve;
        this.reason = reason;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public Boolean getApprove() {
        return approve;
    }

    public void setApprove(Boolean approve) {
        this.approve = approve;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
