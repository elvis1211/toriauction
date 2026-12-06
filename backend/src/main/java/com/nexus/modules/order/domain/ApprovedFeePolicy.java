package com.nexus.modules.order.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "approved_fee_policies")
public class ApprovedFeePolicy {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "policy_code", length = 50, nullable = false, unique = true)
    private String policyCode;

    @Column(name = "service_type", length = 50, nullable = false)
    private String serviceType;

    @Column(name = "commission_rate", precision = 5, scale = 4, nullable = false)
    private BigDecimal commissionRate;

    @Column(name = "fixed_fee", precision = 15, scale = 2)
    private BigDecimal fixedFee = BigDecimal.ZERO;

    @Column(name = "effective_date", nullable = false)
    private Instant effectiveDate = Instant.now();

    @Column(name = "expiry_date")
    private Instant expiryDate;

    @Column(nullable = false, length = 50)
    private String status = "ACTIVE";

    @Column(name = "approved_by", length = 36, nullable = false)
    private String approvedBy;

    @Column(name = "approval_ref", length = 100)
    private String approvalRef;

    @Column(name = "approval_notes", columnDefinition = "TEXT")
    private String approvalNotes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public ApprovedFeePolicy() {}

    public ApprovedFeePolicy(String id, String policyCode, String serviceType, BigDecimal commissionRate,
                             BigDecimal fixedFee, String approvedBy, String approvalRef, String approvalNotes) {
        this.id = id;
        this.policyCode = policyCode;
        this.serviceType = serviceType;
        this.commissionRate = commissionRate;
        this.fixedFee = fixedFee != null ? fixedFee : BigDecimal.ZERO;
        this.status = "ACTIVE";
        this.approvedBy = approvedBy;
        this.approvalRef = approvalRef;
        this.approvalNotes = approvalNotes;
        this.effectiveDate = Instant.now();
        this.createdAt = Instant.now();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getPolicyCode() {
        return policyCode;
    }

    public void setPolicyCode(String policyCode) {
        this.policyCode = policyCode;
    }

    public String getServiceType() {
        return serviceType;
    }

    public void setServiceType(String serviceType) {
        this.serviceType = serviceType;
    }

    public BigDecimal getCommissionRate() {
        return commissionRate;
    }

    public void setCommissionRate(BigDecimal commissionRate) {
        this.commissionRate = commissionRate;
    }

    public BigDecimal getFixedFee() {
        return fixedFee;
    }

    public void setFixedFee(BigDecimal fixedFee) {
        this.fixedFee = fixedFee;
    }

    public Instant getEffectiveDate() {
        return effectiveDate;
    }

    public void setEffectiveDate(Instant effectiveDate) {
        this.effectiveDate = effectiveDate;
    }

    public Instant getExpiryDate() {
        return expiryDate;
    }

    public void setExpiryDate(Instant expiryDate) {
        this.expiryDate = expiryDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getApprovedBy() {
        return approvedBy;
    }

    public void setApprovedBy(String approvedBy) {
        this.approvedBy = approvedBy;
    }

    public String getApprovalRef() {
        return approvalRef;
    }

    public void setApprovalRef(String approvalRef) {
        this.approvalRef = approvalRef;
    }

    public String getApprovalNotes() {
        return approvalNotes;
    }

    public void setApprovalNotes(String approvalNotes) {
        this.approvalNotes = approvalNotes;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
