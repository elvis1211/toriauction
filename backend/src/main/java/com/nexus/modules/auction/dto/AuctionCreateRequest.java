package com.nexus.modules.auction.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public class AuctionCreateRequest {

    @NotNull(message = "Mã hồ sơ ký gửi không được để trống.")
    private String consignmentRequestId;

    @NotNull(message = "Thời điểm mở phiên không được để trống.")
    private Instant opensAt;

    @NotNull(message = "Thời điểm kết thúc phiên không được để trống.")
    @Future(message = "Thời điểm kết thúc phiên phải ở tương lai.")
    private Instant endsAt;

    public AuctionCreateRequest() {}

    public AuctionCreateRequest(String consignmentRequestId, Instant opensAt, Instant endsAt) {
        this.consignmentRequestId = consignmentRequestId;
        this.opensAt = opensAt;
        this.endsAt = endsAt;
    }

    public String getConsignmentRequestId() { return consignmentRequestId; }
    public void setConsignmentRequestId(String consignmentRequestId) { this.consignmentRequestId = consignmentRequestId; }

    public Instant getOpensAt() { return opensAt; }
    public void setOpensAt(Instant opensAt) { this.opensAt = opensAt; }

    public Instant getEndsAt() { return endsAt; }
    public void setEndsAt(Instant endsAt) { this.endsAt = endsAt; }
}
