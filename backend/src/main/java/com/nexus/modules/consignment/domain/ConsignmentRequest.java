package com.nexus.modules.consignment.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "consignment_requests")
public class ConsignmentRequest {

    @Id
    @Column(name = "id", length = 36)
    private String id;

    @Column(name = "product_id", nullable = false, unique = true, length = 36)
    private String productId;

    @Column(name = "seller_id", nullable = false, length = 36)
    private String sellerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "service_type", nullable = false, length = 20)
    private ConsignmentServiceType serviceType;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private ConsignmentStatus status;

    @Column(name = "target_price", precision = 15, scale = 2)
    private BigDecimal targetPrice;

    @Column(name = "inspection_fee", precision = 15, scale = 2)
    private BigDecimal inspectionFee = BigDecimal.ZERO;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "inbound_tracking_number", length = 100)
    private String inboundTrackingNumber;

    @Column(name = "inbound_carrier", length = 50)
    private String inboundCarrier;

    @Column(name = "physical_custody", nullable = false)
    private boolean physicalCustody = false;

    @Column(name = "premium_title", length = 255)
    private String premiumTitle;

    @Column(name = "premium_description", columnDefinition = "TEXT")
    private String premiumDescription;

    @Column(name = "scheduling_eligible", nullable = false)
    private boolean schedulingEligible = false;

    @Column(name = "fee_policy_status", nullable = false, length = 30)
    private String feePolicyStatus = "PENDING_POLICY";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public ConsignmentRequest() {}

    public ConsignmentRequest(String id, String productId, String sellerId, ConsignmentServiceType serviceType, BigDecimal targetPrice, String notes) {
        this.id = id;
        this.productId = productId;
        this.sellerId = sellerId;
        this.serviceType = serviceType;
        this.status = ConsignmentStatus.SUBMITTED;
        this.targetPrice = targetPrice;
        this.notes = notes;
        this.inspectionFee = BigDecimal.ZERO;
        this.physicalCustody = false;
        this.schedulingEligible = false;
        this.feePolicyStatus = "PENDING_POLICY";
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getSellerId() { return sellerId; }
    public void setSellerId(String sellerId) { this.sellerId = sellerId; }

    public ConsignmentServiceType getServiceType() { return serviceType; }
    public void setServiceType(ConsignmentServiceType serviceType) { this.serviceType = serviceType; }

    public ConsignmentStatus getStatus() { return status; }
    public void setStatus(ConsignmentStatus status) { this.status = status; }

    public BigDecimal getTargetPrice() { return targetPrice; }
    public void setTargetPrice(BigDecimal targetPrice) { this.targetPrice = targetPrice; }

    public BigDecimal getInspectionFee() { return inspectionFee; }
    public void setInspectionFee(BigDecimal inspectionFee) { this.inspectionFee = inspectionFee; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getInboundTrackingNumber() { return inboundTrackingNumber; }
    public void setInboundTrackingNumber(String inboundTrackingNumber) { this.inboundTrackingNumber = inboundTrackingNumber; }

    public String getInboundCarrier() { return inboundCarrier; }
    public void setInboundCarrier(String inboundCarrier) { this.inboundCarrier = inboundCarrier; }

    public boolean isPhysicalCustody() { return physicalCustody; }
    public void setPhysicalCustody(boolean physicalCustody) { this.physicalCustody = physicalCustody; }

    public String getPremiumTitle() { return premiumTitle; }
    public void setPremiumTitle(String premiumTitle) { this.premiumTitle = premiumTitle; }

    public String getPremiumDescription() { return premiumDescription; }
    public void setPremiumDescription(String premiumDescription) { this.premiumDescription = premiumDescription; }

    public boolean isSchedulingEligible() { return schedulingEligible; }
    public void setSchedulingEligible(boolean schedulingEligible) { this.schedulingEligible = schedulingEligible; }

    public String getFeePolicyStatus() { return feePolicyStatus; }
    public void setFeePolicyStatus(String feePolicyStatus) { this.feePolicyStatus = feePolicyStatus; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
