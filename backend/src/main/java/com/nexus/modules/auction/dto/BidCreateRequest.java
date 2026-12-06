package com.nexus.modules.auction.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class BidCreateRequest {

    @NotNull(message = "Số tiền trả giá không được để trống.")
    @DecimalMin(value = "1000", message = "Số tiền trả giá tối thiểu là 1.000 VNĐ.")
    private BigDecimal amount;

    private String idempotencyKey;

    public BidCreateRequest() {}

    public BidCreateRequest(BigDecimal amount, String idempotencyKey) {
        this.amount = amount;
        this.idempotencyKey = idempotencyKey;
    }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
}
