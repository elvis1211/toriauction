package com.nexus.modules.catalog.dto;

import jakarta.validation.constraints.Size;

public class CategoryUpdateRequest {

    @Size(min = 2, max = 100, message = "Tên danh mục từ 2 đến 100 ký tự")
    private String name;

    @Size(max = 500, message = "Mô tả danh mục tối đa 500 ký tự")
    private String description;

    private Boolean active;

    public CategoryUpdateRequest() {
    }

    public CategoryUpdateRequest(String name, String description, Boolean active) {
        this.name = name;
        this.description = description;
        this.active = active;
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

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}
