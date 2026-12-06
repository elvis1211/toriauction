package com.nexus.modules.order.dto;

import com.nexus.modules.order.domain.PaymentMethod;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class CheckoutRequest {

    private String productId;
    private boolean fromCart;
    private String buyerAddressId;
    private java.math.BigDecimal expectedShippingFee;

    public String getBuyerAddressId() { return buyerAddressId; }
    public void setBuyerAddressId(String value) { buyerAddressId = value; }
    public java.math.BigDecimal getExpectedShippingFee() { return expectedShippingFee; }
    public void setExpectedShippingFee(java.math.BigDecimal value) { expectedShippingFee = value; }

    public boolean isFromCart() { return fromCart; }
    public void setFromCart(boolean fromCart) { this.fromCart = fromCart; }
    private java.util.List<Line> items;

    public record Line(String productId, int quantity) {}
    public java.util.List<Line> getItems() { return items; }
    public void setItems(java.util.List<Line> items) { this.items = items; }

    @Min(value = 1, message = "Số lượng mua tối thiểu là 1.")
    private int quantity = 1;

    @NotNull(message = "Phương thức thanh toán bắt buộc.")
    private PaymentMethod method = PaymentMethod.COD;

    @NotBlank(message = "Tên người nhận không được để trống.")
    private String recipientName;

    @NotBlank(message = "Số điện thoại người nhận không được để trống.")
    private String recipientPhone;

    @NotBlank(message = "Địa chỉ nhận hàng không được để trống.")
    private String recipientAddress;

    private String idempotencyKey;

    public CheckoutRequest() {}

    public CheckoutRequest(String productId, int quantity, PaymentMethod method,
                           String recipientName, String recipientPhone, String recipientAddress,
                           String idempotencyKey) {
        this.productId = productId;
        this.quantity = quantity;
        this.method = method;
        this.recipientName = recipientName;
        this.recipientPhone = recipientPhone;
        this.recipientAddress = recipientAddress;
        this.idempotencyKey = idempotencyKey;
    }

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public PaymentMethod getMethod() { return method; }
    public void setMethod(PaymentMethod method) { this.method = method; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getRecipientPhone() { return recipientPhone; }
    public void setRecipientPhone(String recipientPhone) { this.recipientPhone = recipientPhone; }

    public String getRecipientAddress() { return recipientAddress; }
    public void setRecipientAddress(String recipientAddress) { this.recipientAddress = recipientAddress; }

    public String getShippingAddress() { return recipientAddress; }
    public void setShippingAddress(String shippingAddress) {
        if (this.recipientAddress == null || this.recipientAddress.isBlank()) {
            this.recipientAddress = shippingAddress;
        }
    }

    public PaymentMethod getPaymentMethod() { return method; }
    public void setPaymentMethod(PaymentMethod paymentMethod) {
        if (paymentMethod != null) {
            this.method = paymentMethod;
        }
    }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
}
