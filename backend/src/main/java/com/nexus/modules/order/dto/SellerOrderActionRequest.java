package com.nexus.modules.order.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class SellerOrderActionRequest {

    @NotBlank(message = "Hành động xác nhận không được để trống.")
    @Pattern(regexp = "CONFIRM|REJECT", message = "Hành động chỉ chấp nhận CONFIRM hoặc REJECT.")
    private String action;

    private String reason;

    public SellerOrderActionRequest() {}

    public SellerOrderActionRequest(String action, String reason) {
        this.action = action;
        this.reason = reason;
    }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
