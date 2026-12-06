package com.nexus.modules.consignment.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "service_fee_payments")
public class ServiceFeePayment {

    @Id
    @Column(name = "id", length = 36)
    private String id;

    @Column(name = "consignment_request_id", nullable = false, length = 36)
    private String consignmentRequestId;

    @Column(name = "fee_type", nullable = false, length = 50)
    private String feeType;

    @Column(name = "amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(name = "status", nullable = false, length = 30)
    private String status = "PENDING";

    @Column(name = "payment_method", nullable = false, length = 50)
    private String paymentMethod = "SANDBOX";

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public ServiceFeePayment() {}

    public ServiceFeePayment(String id, String consignmentRequestId, String feeType, BigDecimal amount, String status) {
        this.id = id;
        this.consignmentRequestId = consignmentRequestId;
        this.feeType = feeType;
        this.amount = amount;
        this.status = status;
        this.paymentMethod = "SANDBOX";
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getConsignmentRequestId() { return consignmentRequestId; }
    public void setConsignmentRequestId(String consignmentRequestId) { this.consignmentRequestId = consignmentRequestId; }

    public String getFeeType() { return feeType; }
    public void setFeeType(String feeType) { this.feeType = feeType; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public Instant getPaidAt() { return paidAt; }
    public void setPaidAt(Instant paidAt) { this.paidAt = paidAt; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
