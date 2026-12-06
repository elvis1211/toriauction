package com.nexus.modules.product.dto;

import jakarta.validation.constraints.NotBlank;

public class ProductReviewRequest {

    @NotBlank(message = "Hành động xét duyệt bắt buộc (APPROVE hoặc REJECT)")
    private String action; // APPROVE hoặc REJECT

    private String reason; // Bắt buộc nếu REJECT

    public ProductReviewRequest() {
    }

    public ProductReviewRequest(String action, String reason) {
        this.action = action;
        this.reason = reason;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
