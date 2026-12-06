package com.nexus.modules.auction.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuctionCancelRequest {

    @NotBlank(message = "Lý do hủy phiên đấu giá không được để trống.")
    @Size(min = 10, message = "Lý do hủy phiên phải có độ dài tối thiểu 10 ký tự.")
    private String reason;

    private String evidenceUrl;

    public AuctionCancelRequest() {}

    public AuctionCancelRequest(String reason, String evidenceUrl) {
        this.reason = reason;
        this.evidenceUrl = evidenceUrl;
    }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getEvidenceUrl() { return evidenceUrl; }
    public void setEvidenceUrl(String evidenceUrl) { this.evidenceUrl = evidenceUrl; }
}
