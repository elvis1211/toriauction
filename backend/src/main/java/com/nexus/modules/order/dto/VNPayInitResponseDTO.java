package com.nexus.modules.order.dto;

import java.time.Instant;

public class VNPayInitResponseDTO {
    private String orderId;
    private String paymentAttemptId;
    private String paymentUrl;
    private Instant expiresAt;
    private String lifecycleState = "PAYMENT_CREATED";

    public VNPayInitResponseDTO() {}

    public VNPayInitResponseDTO(String orderId, String paymentAttemptId, String paymentUrl, Instant expiresAt) {
        this(orderId, paymentAttemptId, paymentUrl, expiresAt, "PAYMENT_CREATED");
    }

    public VNPayInitResponseDTO(String orderId, String paymentAttemptId, String paymentUrl, Instant expiresAt, String lifecycleState) {
        this.orderId = orderId;
        this.paymentAttemptId = paymentAttemptId;
        this.paymentUrl = paymentUrl;
        this.expiresAt = expiresAt;
        this.lifecycleState = lifecycleState;
    }

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public String getPaymentAttemptId() { return paymentAttemptId; }
    public void setPaymentAttemptId(String paymentAttemptId) { this.paymentAttemptId = paymentAttemptId; }

    public String getPaymentUrl() { return paymentUrl; }
    public void setPaymentUrl(String paymentUrl) { this.paymentUrl = paymentUrl; }

    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }

    public String getLifecycleState() { return lifecycleState; }
    public void setLifecycleState(String lifecycleState) { this.lifecycleState = lifecycleState; }
}
