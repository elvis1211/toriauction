package com.nexus.modules.product.dto;

import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.domain.ProductKind;
import com.nexus.modules.product.domain.ProductModeration;

import java.math.BigDecimal;
import java.time.Instant;
import com.nexus.modules.product.domain.ProductImages;
import java.util.Collections;
import java.util.List;

public class ProductInventoryDTO {

    private String id;
    private String name;
    private String description;
    private String condition;
    private String brand;
    private String serial;
    private String imageUrl;
    private List<String> images;
    private String categoryId;
    private String categoryName;
    private ProductKind kind;
    private BigDecimal price;
    private int stock;
    private int reserved;
    private int allocated;
    private int available;
    private int sold;
    private ProductModeration moderation;
    private String rejectionNote;
    private boolean paused;
    private String custody;
    private String custodyStatus;
    private Instant createdAt;

    public ProductInventoryDTO() {
    }

    public static ProductInventoryDTO fromEntity(Product p) {
        ProductInventoryDTO dto = new ProductInventoryDTO();
        dto.setId(p.getId());
        dto.setName(p.getName());
        dto.setDescription(p.getDescription());
        dto.setCondition(p.getCondition());
        dto.setBrand(p.getBrand());
        dto.setSerial(p.getSerial());
        dto.setImageUrl(p.getImageUrl());
        if (p.getImages() != null && !p.getImages().trim().isEmpty()) {
            dto.setImages(ProductImages.decode(p.getImages()));
        } else if (p.getImageUrl() != null) {
            dto.setImages(Collections.singletonList(p.getImageUrl()));
        } else {
            dto.setImages(Collections.emptyList());
        }
        dto.setCategoryId(p.getCategoryId());
        dto.setKind(p.getKind());
        dto.setPrice(p.getPrice());
        dto.setStock(p.getStock());
        dto.setReserved(p.getReserved());
        dto.setAllocated(p.getAllocated());
        dto.setAvailable(Math.max(0, p.getStock() - p.getReserved() - p.getAllocated() - p.getSold()));
        dto.setSold(p.getSold());
        dto.setModeration(p.getModeration());
        dto.setRejectionNote(p.getRejectionNote());
        dto.setPaused(p.isPaused());
        dto.setCustody(p.getCustody());
        dto.setCustodyStatus(p.getCustodyStatus());
        dto.setCreatedAt(p.getCreatedAt());
        return dto;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCondition() {
        return condition;
    }

    public void setCondition(String condition) {
        this.condition = condition;
    }

    public String getBrand() {
        return brand;
    }

    public void setBrand(String brand) {
        this.brand = brand;
    }

    public String getSerial() {
        return serial;
    }

    public void setSerial(String serial) {
        this.serial = serial;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public List<String> getImages() {
        return images;
    }

    public void setImages(List<String> images) {
        this.images = images;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public void setCategoryName(String categoryName) {
        this.categoryName = categoryName;
    }

    public int getAllocated() {
        return allocated;
    }

    public void setAllocated(int allocated) {
        this.allocated = allocated;
    }

    public String getRejectionNote() {
        return rejectionNote;
    }

    public void setRejectionNote(String rejectionNote) {
        this.rejectionNote = rejectionNote;
    }

    // Getters and Setters

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(String categoryId) {
        this.categoryId = categoryId;
    }

    public ProductKind getKind() {
        return kind;
    }

    public void setKind(ProductKind kind) {
        this.kind = kind;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public int getStock() {
        return stock;
    }

    public void setStock(int stock) {
        this.stock = stock;
    }

    public int getReserved() {
        return reserved;
    }

    public void setReserved(int reserved) {
        this.reserved = reserved;
    }

    public int getAvailable() {
        return available;
    }

    public void setAvailable(int available) {
        this.available = available;
    }

    public int getSold() {
        return sold;
    }

    public void setSold(int sold) {
        this.sold = sold;
    }

    public ProductModeration getModeration() {
        return moderation;
    }

    public void setModeration(ProductModeration moderation) {
        this.moderation = moderation;
    }

    public boolean isPaused() {
        return paused;
    }

    public void setPaused(boolean paused) {
        this.paused = paused;
    }

    public String getCustody() {
        return custody;
    }

    public void setCustody(String custody) {
        this.custody = custody;
    }

    public String getCustodyStatus() {
        return custodyStatus;
    }

    public void setCustodyStatus(String custodyStatus) {
        this.custodyStatus = custodyStatus;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
