package com.nexus.modules.consignment.dto;

import com.nexus.modules.consignment.domain.WarehouseReceipt;
import com.nexus.modules.consignment.domain.WarehouseReceiptStatus;
import java.time.Instant;

public class WarehouseReceiptResponseDTO {

    private String id;
    private String consignmentRequestId;
    private String productId;
    private String receivedBy;
    private String conditionGrade;
    private String conditionNotes;
    private String accessoriesNotes;
    private String photoEvidenceUrls;
    private int quantity;
    private String serialNumber;
    private String discrepancyNotes;
    private WarehouseReceiptStatus receiptStatus;
    private Instant receivedAt;

    public WarehouseReceiptResponseDTO() {}

    public static WarehouseReceiptResponseDTO fromEntity(WarehouseReceipt entity) {
        WarehouseReceiptResponseDTO dto = new WarehouseReceiptResponseDTO();
        dto.setId(entity.getId());
        dto.setConsignmentRequestId(entity.getConsignmentRequestId());
        dto.setProductId(entity.getProductId());
        dto.setReceivedBy(entity.getReceivedBy());
        dto.setConditionGrade(entity.getConditionGrade());
        dto.setConditionNotes(entity.getConditionNotes());
        dto.setAccessoriesNotes(entity.getAccessoriesNotes());
        dto.setPhotoEvidenceUrls(entity.getPhotoEvidenceUrls());
        dto.setQuantity(entity.getQuantity());
        dto.setSerialNumber(entity.getSerialNumber());
        dto.setDiscrepancyNotes(entity.getDiscrepancyNotes());
        dto.setReceiptStatus(entity.getReceiptStatus());
        dto.setReceivedAt(entity.getReceivedAt());
        return dto;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getConsignmentRequestId() { return consignmentRequestId; }
    public void setConsignmentRequestId(String consignmentRequestId) { this.consignmentRequestId = consignmentRequestId; }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getReceivedBy() { return receivedBy; }
    public void setReceivedBy(String receivedBy) { this.receivedBy = receivedBy; }

    public String getConditionGrade() { return conditionGrade; }
    public void setConditionGrade(String conditionGrade) { this.conditionGrade = conditionGrade; }

    public String getConditionNotes() { return conditionNotes; }
    public void setConditionNotes(String conditionNotes) { this.conditionNotes = conditionNotes; }

    public String getAccessoriesNotes() { return accessoriesNotes; }
    public void setAccessoriesNotes(String accessoriesNotes) { this.accessoriesNotes = accessoriesNotes; }

    public String getPhotoEvidenceUrls() { return photoEvidenceUrls; }
    public void setPhotoEvidenceUrls(String photoEvidenceUrls) { this.photoEvidenceUrls = photoEvidenceUrls; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public String getSerialNumber() { return serialNumber; }
    public void setSerialNumber(String serialNumber) { this.serialNumber = serialNumber; }

    public String getDiscrepancyNotes() { return discrepancyNotes; }
    public void setDiscrepancyNotes(String discrepancyNotes) { this.discrepancyNotes = discrepancyNotes; }

    public WarehouseReceiptStatus getReceiptStatus() { return receiptStatus; }
    public void setReceiptStatus(WarehouseReceiptStatus receiptStatus) { this.receiptStatus = receiptStatus; }

    public Instant getReceivedAt() { return receivedAt; }
    public void setReceivedAt(Instant receivedAt) { this.receivedAt = receivedAt; }
}
