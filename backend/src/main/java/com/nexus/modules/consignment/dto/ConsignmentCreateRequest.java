package com.nexus.modules.consignment.dto;

import com.nexus.modules.consignment.domain.ConsignmentServiceType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

public class ConsignmentCreateRequest {

    @NotNull(message = "Hình thức dịch vụ (ONLINE hoặc PREMIUM) là bắt buộc.")
    private ConsignmentServiceType serviceType;

    @Positive(message = "Giá kỳ vọng của Người bán phải lớn hơn 0.")
    private BigDecimal expectedPrice;

    private String note;

    public ConsignmentCreateRequest() {}

    public ConsignmentCreateRequest(ConsignmentServiceType serviceType, BigDecimal expectedPrice, String note) {
        this.serviceType = serviceType;
        this.expectedPrice = expectedPrice;
        this.note = note;
    }

    public ConsignmentServiceType getServiceType() { return serviceType; }
    public void setServiceType(ConsignmentServiceType serviceType) { this.serviceType = serviceType; }

    public BigDecimal getExpectedPrice() { return expectedPrice; }
    public void setExpectedPrice(BigDecimal expectedPrice) { this.expectedPrice = expectedPrice; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
