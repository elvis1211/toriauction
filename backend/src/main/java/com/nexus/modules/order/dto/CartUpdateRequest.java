package com.nexus.modules.order.dto;

import jakarta.validation.constraints.Min;

public class CartUpdateRequest {

    @Min(value = 0, message = "Số lượng không được âm")
    private int quantity;

    public CartUpdateRequest() {}

    public CartUpdateRequest(int quantity) {
        this.quantity = quantity;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }
}
