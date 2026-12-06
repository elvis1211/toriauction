package com.nexus.modules.product.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public class ProductRevisionRequest {

    @NotBlank(message = "Tên cập nhật không được để trống")
    @Size(min = 3, max = 255, message = "Tên từ 3 đến 255 ký tự")
    private String name;

    @NotBlank(message = "Mô tả cập nhật không được để trống")
    private String description;

    @NotNull(message = "Giá không được để trống")
    @DecimalMin(value = "0.0", message = "Giá không được âm")
    private BigDecimal price;

    private String condition;

    @NotNull(message = "Danh sách ảnh không được để trống")
    private List<String> images;

    public ProductRevisionRequest() {
    }

    public ProductRevisionRequest(String name, String description, BigDecimal price, String condition, List<String> images) {
        this.name = name;
        this.description = description;
        this.price = price;
        this.condition = condition;
        this.images = images;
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

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public String getCondition() {
        return condition;
    }

    public void setCondition(String condition) {
        this.condition = condition;
    }

    public List<String> getImages() {
        return images;
    }

    public void setImages(List<String> images) {
        this.images = images;
    }
}
