package com.nexus.modules.order.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class CartResponseDTO {

    private List<CartItemResponseDTO> items = new ArrayList<>();
    private int totalItems = 0;
    private BigDecimal totalAmount = BigDecimal.ZERO;
    private boolean hasInvalidItems = false;

    public CartResponseDTO() {}

    public CartResponseDTO(List<CartItemResponseDTO> items, int totalItems, BigDecimal totalAmount, boolean hasInvalidItems) {
        this.items = items;
        this.totalItems = totalItems;
        this.totalAmount = totalAmount;
        this.hasInvalidItems = hasInvalidItems;
    }

    public List<CartItemResponseDTO> getItems() { return items; }
    public void setItems(List<CartItemResponseDTO> items) { this.items = items; }

    public int getTotalItems() { return totalItems; }
    public void setTotalItems(int totalItems) { this.totalItems = totalItems; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public boolean isHasInvalidItems() { return hasInvalidItems; }
    public void setHasInvalidItems(boolean hasInvalidItems) { this.hasInvalidItems = hasInvalidItems; }
}
