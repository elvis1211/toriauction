package com.nexus.modules.order.dto;

import com.nexus.modules.order.domain.OrderItem;
import java.math.BigDecimal;

public class OrderItemDTO {
    private String id;
    private String productId;
    private String productName;
    private int quantity;
    private BigDecimal price;
    private String imageUrl;

    public OrderItemDTO() {}

    public static OrderItemDTO fromEntity(OrderItem entity) {
        OrderItemDTO dto = new OrderItemDTO();
        dto.id = entity.getId();
        dto.productId = entity.getProductId();
        dto.productName = entity.getProductName();
        dto.quantity = entity.getQuantity();
        dto.price = entity.getPrice();
        dto.imageUrl = entity.getImageUrl();
        return dto;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
}
