package com.nexus.modules.order.dto;

import java.math.BigDecimal;

public class CartItemResponseDTO {

    private String id;
    private String productId;
    private String productName;
    private String imageUrl;
    private BigDecimal price;
    private int quantity;
    private int availableStock;
    private String sellerId;
    private String sellerName;
    private boolean valid;
    private String validationMessage;

    public CartItemResponseDTO() {}

    public CartItemResponseDTO(String id, String productId, String productName, String imageUrl,
                               BigDecimal price, int quantity, int availableStock,
                               String sellerId, String sellerName, boolean valid, String validationMessage) {
        this.id = id;
        this.productId = productId;
        this.productName = productName;
        this.imageUrl = imageUrl;
        this.price = price;
        this.quantity = quantity;
        this.availableStock = availableStock;
        this.sellerId = sellerId;
        this.sellerName = sellerName;
        this.valid = valid;
        this.validationMessage = validationMessage;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public int getAvailableStock() { return availableStock; }
    public void setAvailableStock(int availableStock) { this.availableStock = availableStock; }

    public String getSellerId() { return sellerId; }
    public void setSellerId(String sellerId) { this.sellerId = sellerId; }

    public String getSellerName() { return sellerName; }
    public void setSellerName(String sellerName) { this.sellerName = sellerName; }

    public boolean isValid() { return valid; }
    public void setValid(boolean valid) { this.valid = valid; }

    public String getValidationMessage() { return validationMessage; }
    public void setValidationMessage(String validationMessage) { this.validationMessage = validationMessage; }
}
