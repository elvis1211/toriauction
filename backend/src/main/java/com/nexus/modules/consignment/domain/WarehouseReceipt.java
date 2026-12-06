package com.nexus.modules.consignment.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "warehouse_receipts")
public class WarehouseReceipt {

    @Id
    @Column(name = "id", length = 36)
    private String id;

    @Column(name = "consignment_request_id", nullable = false, length = 36)
    private String consignmentRequestId;

    @Column(name = "product_id", nullable = false, length = 36)
    private String productId;

    @Column(name = "received_by", nullable = false, length = 36)
    private String receivedBy;

    @Column(name = "condition_grade", nullable = false, length = 50)
    private String conditionGrade;

    @Column(name = "condition_notes", columnDefinition = "TEXT")
    private String conditionNotes;

    @Column(name = "accessories_notes", columnDefinition = "TEXT")
    private String accessoriesNotes;

    @Column(name = "photo_evidence_urls", columnDefinition = "TEXT")
    private String photoEvidenceUrls;

    @Column(name = "quantity", nullable = false)
    private int quantity = 1;

    @Column(name = "serial_number", length = 100)
    private String serialNumber;

    @Column(name = "discrepancy_notes", columnDefinition = "TEXT")
    private String discrepancyNotes;

    @Enumerated(EnumType.STRING)
    @Column(name = "receipt_status", nullable = false, length = 30)
    private WarehouseReceiptStatus receiptStatus = WarehouseReceiptStatus.COMPLETED;

    @Column(name = "received_at", nullable = false, updatable = false)
    private Instant receivedAt = Instant.now();

    public WarehouseReceipt() {}

    public WarehouseReceipt(String id, String consignmentRequestId, String productId, String receivedBy,
                            String conditionGrade, String conditionNotes, String accessoriesNotes,
                            String photoEvidenceUrls, int quantity, String serialNumber,
                            String discrepancyNotes, WarehouseReceiptStatus receiptStatus) {
        this.id = id;
        this.consignmentRequestId = consignmentRequestId;
        this.productId = productId;
        this.receivedBy = receivedBy;
        this.conditionGrade = conditionGrade;
        this.conditionNotes = conditionNotes;
        this.accessoriesNotes = accessoriesNotes;
        this.photoEvidenceUrls = photoEvidenceUrls;
        this.quantity = quantity;
        this.serialNumber = serialNumber;
        this.discrepancyNotes = discrepancyNotes;
        this.receiptStatus = receiptStatus != null ? receiptStatus : WarehouseReceiptStatus.COMPLETED;
        this.receivedAt = Instant.now();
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
