package com.nexus.modules.order.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "refunds", indexes = {
        @Index(name = "idx_refund_order", columnList = "order_id")
})
public class RefundRecord {

    public static final String PENDING = "REFUND_PENDING";
    public static final String GATEWAY_UNKNOWN = "GATEWAY_UNKNOWN";
    public static final String REFUNDED_GATEWAY = "REFUNDED_GATEWAY";

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "order_id", length = 36, nullable = false)
    private String orderId;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String reason;

    @Column(nullable = false, length = 30)
    private String status = PENDING;

    @Column(name = "processed_by", length = 36)
    private String processedBy;

    @Column(name = "idempotency_key", length = 100, nullable = false, unique = true)
    private String idempotencyKey;

    @Column(name = "payment_attempt_id", length = 36)
    private String paymentAttemptId;

    @Column(name = "return_request_id", length = 36)
    private String returnRequestId;

    @Column(name = "failure_reason", columnDefinition = "TEXT")
    private String failureReason;

    @Column(name = "gateway_request_id", length = 32)
    private String gatewayRequestId;

    @Column(name = "gateway_requested_at")
    private Instant gatewayRequestedAt;

    @Column(name = "gateway_response_id", length = 100)
    private String gatewayResponseId;

    @Column(name = "gateway_refund_transaction_no", length = 100)
    private String gatewayRefundTransactionNo;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "completed_at")
    private Instant completedAt;

    public RefundRecord() {}

    public RefundRecord(String id, String orderId, BigDecimal amount, String reason,
                        String processedBy, String idempotencyKey) {
        this.id = id;
        this.orderId = orderId;
        this.amount = amount;
        this.reason = reason;
        this.processedBy = processedBy;
        this.idempotencyKey = idempotencyKey;
        this.status = PENDING;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getProcessedBy() { return processedBy; }
    public void setProcessedBy(String processedBy) { this.processedBy = processedBy; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }

    public String getPaymentAttemptId() { return paymentAttemptId; }
    public void setPaymentAttemptId(String paymentAttemptId) { this.paymentAttemptId = paymentAttemptId; }

    public String getReturnRequestId() { return returnRequestId; }
    public void setReturnRequestId(String returnRequestId) { this.returnRequestId = returnRequestId; }

    public String getFailureReason() { return failureReason; }
    public void setFailureReason(String failureReason) { this.failureReason = failureReason; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }

    public String getGatewayRequestId() { return gatewayRequestId; }
    public Instant getGatewayRequestedAt() { return gatewayRequestedAt; }
    public String getGatewayResponseId() { return gatewayResponseId; }
    public String getGatewayRefundTransactionNo() { return gatewayRefundTransactionNo; }

    public void beginGatewayRefund(String requestId, Instant requestedAt, String attemptId) {
        gatewayRequestId = requestId;
        gatewayRequestedAt = requestedAt;
        paymentAttemptId = attemptId;
        status = GATEWAY_UNKNOWN;
        failureReason = "Chưa xác minh được kết quả hoàn tiền VNPAY. Cần đối soát yêu cầu đã ghi nhận trước khi xử lý tiếp.";
    }

    public void completeGatewayRefund(String responseId, String refundTransactionNo, Instant confirmedAt) {
        gatewayResponseId = responseId;
        gatewayRefundTransactionNo = refundTransactionNo;
        status = REFUNDED_GATEWAY;
        completedAt = confirmedAt;
        failureReason = null;
    }
}
