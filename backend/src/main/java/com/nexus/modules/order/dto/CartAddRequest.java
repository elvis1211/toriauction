package com.nexus.modules.order.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public class CartAddRequest {

    @NotBlank(message = "ID sản phẩm không được để trống")
    private String productId;

    @Min(value = 1, message = "Số lượng thêm vào giỏ tối thiểu là 1")
    private int quantity = 1;

    public CartAddRequest() {}

    public CartAddRequest(String productId, int quantity) {
        this.productId = productId;
        this.quantity = quantity;
    }

    public String getProductId() {
        return productId;
    }

    public void setProductId(String productId) {
        this.productId = productId;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }
}
