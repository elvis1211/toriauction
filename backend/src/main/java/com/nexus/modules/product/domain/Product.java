package com.nexus.modules.product.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "products", indexes = {
        @Index(name = "idx_prod_cat_mod", columnList = "category_id, moderation, paused"),
        @Index(name = "idx_prod_seller_kind", columnList = "seller_id, kind")
})
public class Product {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "seller_id", nullable = false, length = 36)
    private String sellerId;

    @Column(name = "category_id", nullable = false, length = 36)
    private String categoryId;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "condition", length = 50)
    private String condition;

    @Column(length = 100)
    private String brand;

    @Column(length = 100)
    private String serial;

    @Column(name = "image_url", nullable = false, columnDefinition = "TEXT")
    private String imageUrl;

    @Column(columnDefinition = "TEXT")
    private String images; // Chuỗi JSON hoặc danh sách các ảnh (3-10 ảnh)

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private int stock = 1;

    @Column(nullable = false)
    private int reserved = 0;

    @Column(nullable = false)
    private int allocated = 0;

    @Column(nullable = false)
    private int sold = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductKind kind = ProductKind.FIXED;

    @Column(name = "requested_custody", length = 20)
    private String requestedCustody;

    @Column(length = 20)
    private String custody;

    @Column(name = "custody_status", nullable = false, length = 20)
    private String custodyStatus = "NONE";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductModeration moderation = ProductModeration.PENDING;

    @Column(name = "rejection_note", columnDefinition = "TEXT")
    private String rejectionNote;

    @Column(nullable = false)
    private boolean paused = false;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Product() {
        this.id = UUID.randomUUID().toString();
    }

    public Product(String sellerId, String categoryId, String name, String description,
                   String condition, String brand, String serial, String imageUrl,
                   String images, BigDecimal price, int stock, ProductKind kind) {
        this();
        this.sellerId = sellerId;
        this.categoryId = categoryId;
        this.name = name;
        this.description = description;
        this.condition = (condition != null && !condition.trim().isEmpty()) ? condition.trim() : "NEW";
        this.brand = brand;
        this.serial = serial;
        this.imageUrl = imageUrl;
        this.images = images;
        this.price = price;
        this.stock = stock;
        this.kind = kind;
        this.moderation = ProductModeration.PENDING;
        this.custody = kind == ProductKind.FIXED ? "SELLER" : "NEXUS";
        this.custodyStatus = kind == ProductKind.FIXED ? "NONE" : "REQUESTED";
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    // Getters and Setters

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getSellerId() {
        return sellerId;
    }

    public void setSellerId(String sellerId) {
        this.sellerId = sellerId;
    }

    public String getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(String categoryId) {
        this.categoryId = categoryId;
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

    public String getCondition() {
        return condition;
    }

    public void setCondition(String condition) {
        this.condition = (condition != null && !condition.trim().isEmpty()) ? condition.trim() : "NEW";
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

    public String getImages() {
        return images;
    }

    public void setImages(String images) {
        this.images = images;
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

    public int getAllocated() {
        return allocated;
    }

    public void setAllocated(int allocated) {
        this.allocated = allocated;
    }

    public int getSold() {
        return sold;
    }

    public void setSold(int sold) {
        this.sold = sold;
    }

    public ProductKind getKind() {
        return kind;
    }

    public void setKind(ProductKind kind) {
        this.kind = kind;
    }

    public String getRequestedCustody() {
        return requestedCustody;
    }

    public void setRequestedCustody(String requestedCustody) {
        this.requestedCustody = requestedCustody;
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

    public ProductModeration getModeration() {
        return moderation;
    }

    public void setModeration(ProductModeration moderation) {
        this.moderation = moderation;
    }

    public String getRejectionNote() {
        return rejectionNote;
    }

    public void setRejectionNote(String rejectionNote) {
        this.rejectionNote = rejectionNote;
    }

    public boolean isPaused() {
        return paused;
    }

    public void setPaused(boolean paused) {
        this.paused = paused;
    }

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
