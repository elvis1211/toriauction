package com.nexus.modules.consignment.dto;

import com.nexus.modules.consignment.domain.ConsignmentRequest;
import com.nexus.modules.consignment.domain.ConsignmentServiceType;
import com.nexus.modules.consignment.domain.ConsignmentStatus;
import com.nexus.modules.consignment.domain.WarehouseReceiptStatus;
import java.math.BigDecimal;
import java.time.Instant;

public class ConsignmentResponseDTO {

    private String id;
    private String productId;
    private String sellerId;
    private ConsignmentServiceType serviceType;
    private ConsignmentStatus status;
    private BigDecimal targetPrice;
    private BigDecimal inspectionFee;
    private String notes;
    private String inboundTrackingNumber;
    private String inboundCarrier;
    private boolean physicalCustody;
    private WarehouseReceiptStatus warehouseReceiptStatus;
    private String premiumTitle;
    private String premiumDescription;
    private boolean schedulingEligible;
    private String feePolicyStatus;
    private ProposalResponseDTO latestProposal;
    private Instant createdAt;
    private Instant updatedAt;

    public ConsignmentResponseDTO() {}

    public static ConsignmentResponseDTO fromEntity(ConsignmentRequest entity, ProposalResponseDTO latestProposal) {
        ConsignmentResponseDTO dto = new ConsignmentResponseDTO();
        dto.setId(entity.getId());
        dto.setProductId(entity.getProductId());
        dto.setSellerId(entity.getSellerId());
        dto.setServiceType(entity.getServiceType());
        dto.setStatus(entity.getStatus());
        dto.setTargetPrice(entity.getTargetPrice());
        dto.setInspectionFee(entity.getInspectionFee());
        dto.setNotes(entity.getNotes());
        dto.setInboundTrackingNumber(entity.getInboundTrackingNumber());
        dto.setInboundCarrier(entity.getInboundCarrier());
        dto.setPhysicalCustody(entity.isPhysicalCustody());
        dto.setPremiumTitle(entity.getPremiumTitle());
        dto.setPremiumDescription(entity.getPremiumDescription());
        dto.setSchedulingEligible(entity.isSchedulingEligible());
        dto.setFeePolicyStatus(entity.getFeePolicyStatus());
        dto.setLatestProposal(latestProposal);
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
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

    public WarehouseReceiptStatus getWarehouseReceiptStatus() { return warehouseReceiptStatus; }
    public void setWarehouseReceiptStatus(WarehouseReceiptStatus status) { this.warehouseReceiptStatus = status; }

    public String getPremiumTitle() { return premiumTitle; }
    public void setPremiumTitle(String premiumTitle) { this.premiumTitle = premiumTitle; }

    public String getPremiumDescription() { return premiumDescription; }
    public void setPremiumDescription(String premiumDescription) { this.premiumDescription = premiumDescription; }

    public boolean isSchedulingEligible() { return schedulingEligible; }
    public void setSchedulingEligible(boolean schedulingEligible) { this.schedulingEligible = schedulingEligible; }

    public String getFeePolicyStatus() { return feePolicyStatus; }
    public void setFeePolicyStatus(String feePolicyStatus) { this.feePolicyStatus = feePolicyStatus; }

    public ProposalResponseDTO getLatestProposal() { return latestProposal; }
    public void setLatestProposal(ProposalResponseDTO latestProposal) { this.latestProposal = latestProposal; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
