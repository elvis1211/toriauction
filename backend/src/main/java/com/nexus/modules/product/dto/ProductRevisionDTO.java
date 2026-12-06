package com.nexus.modules.product.dto;

import com.nexus.modules.product.domain.ProductRevision;

import java.math.BigDecimal;
import java.time.Instant;
import com.nexus.modules.product.domain.ProductImages;
import java.util.Collections;
import java.util.List;

public class ProductRevisionDTO {

    private String id;
    private String productId;
    private int versionNumber;
    private String status;
    private String name;
    private String description;
    private List<String> images;
    private BigDecimal price;
    private String conditionGrade;
    private String rejectionReason;
    private String reviewedBy;
    private Instant reviewedAt;
    private Instant createdAt;

    public ProductRevisionDTO() {
    }

    public static ProductRevisionDTO fromEntity(ProductRevision rev) {
        ProductRevisionDTO dto = new ProductRevisionDTO();
        dto.setId(rev.getId());
        dto.setProductId(rev.getProductId());
        dto.setVersionNumber(rev.getVersionNumber());
        dto.setStatus(rev.getStatus());
        dto.setName(rev.getName());
        dto.setDescription(rev.getDescription());
        dto.setPrice(rev.getPrice());
        dto.setConditionGrade(rev.getConditionGrade());
        dto.setRejectionReason(rev.getRejectionReason());
        dto.setReviewedBy(rev.getReviewedBy());
        dto.setReviewedAt(rev.getReviewedAt());
        dto.setCreatedAt(rev.getCreatedAt());

        if (rev.getImages() != null && !rev.getImages().trim().isEmpty()) {
            dto.setImages(ProductImages.decode(rev.getImages()));
        } else {
            dto.setImages(Collections.emptyList());
        }

        return dto;
    }

    // Getters and Setters

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getProductId() {
        return productId;
    }

    public void setProductId(String productId) {
        this.productId = productId;
    }

    public int getVersionNumber() {
        return versionNumber;
    }

    public void setVersionNumber(int versionNumber) {
        this.versionNumber = versionNumber;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public List<String> getImages() {
        return images;
    }

    public void setImages(List<String> images) {
        this.images = images;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public String getConditionGrade() {
        return conditionGrade;
    }

    public void setConditionGrade(String conditionGrade) {
        this.conditionGrade = conditionGrade;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }

    public String getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(String reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(Instant reviewedAt) {
        this.reviewedAt = reviewedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
