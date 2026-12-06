package com.nexus.modules.consignment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public class WarehouseReceiptCreateRequest {

    @NotBlank(message = "Tình trạng phân hạng (Condition Grade) là bắt buộc.")
    private String conditionGrade;

    private String conditionNotes;

    private String accessoriesNotes;

    private String photoEvidenceUrls;

    @Positive(message = "Số lượng hiện vật phải lớn hơn 0.")
    private int quantity = 1;

    private String serialNumber;

    private boolean hasDiscrepancy = false;

    private String discrepancyNotes;

    public WarehouseReceiptCreateRequest() {}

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

    public boolean isHasDiscrepancy() { return hasDiscrepancy; }
    public void setHasDiscrepancy(boolean hasDiscrepancy) { this.hasDiscrepancy = hasDiscrepancy; }

    public String getDiscrepancyNotes() { return discrepancyNotes; }
    public void setDiscrepancyNotes(String discrepancyNotes) { this.discrepancyNotes = discrepancyNotes; }
}
