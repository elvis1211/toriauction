package com.nexus.modules.catalog.dto;

import com.nexus.modules.catalog.domain.Category;
import java.time.Instant;

public class CategoryDTO {

    private String id;
    private String name;
    private String description;
    private boolean active;
    private Instant createdAt;
    private long productCount;

    public CategoryDTO() {
    }

    public CategoryDTO(String id, String name, String description, boolean active, Instant createdAt, long productCount) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.active = active;
        this.createdAt = createdAt;
        this.productCount = productCount;
    }

    public static CategoryDTO fromEntity(Category category, long productCount) {
        return new CategoryDTO(
                category.getId(),
                category.getName(),
                category.getDescription(),
                category.isActive(),
                category.getCreatedAt(),
                productCount
        );
    }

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

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public long getProductCount() {
        return productCount;
    }

    public void setProductCount(long productCount) {
        this.productCount = productCount;
    }
}
