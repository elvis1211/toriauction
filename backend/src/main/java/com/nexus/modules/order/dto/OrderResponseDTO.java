package com.nexus.modules.order.dto;

import com.nexus.modules.order.domain.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

public class OrderResponseDTO {
    private String id;
    private String buyerId;
    private String sellerId;
    private OrderType orderType;
    private BigDecimal total;
    private BigDecimal depositCredit;
    private BigDecimal shippingFee;
    private BigDecimal totalAmount;
    private BigDecimal amountDue;
    private Integer toDistrictId;
    private String toWardCode;
    private PaymentMethod method;
    private OrderStatus status;
    private PaymentStatus paymentStatus;
    private ReservationStatus reservationStatus;
    private Instant reservationExpiresAt;
    private ShippingStatus shippingStatus;
    private String trackingCode;
    private String carrierCode;
    private boolean carrierDeliveryConfirmed;
    private Instant labelCreatedAt;
    private Instant handedOverAt;
    private Instant deliveredAt;
    private Instant slaDeadline;
    private boolean slaBreached;
    private String cancellationStatus;
    private String cancelReason;
    private String returnsStatus;
    private String returnReason;
    private String recipientName;
    private String recipientPhone;
    private String recipientAddress;
    private String confirmedBy;
    private Instant confirmedAt;
    private String auctionId;
    private Instant createdAt;
    private List<OrderItemDTO> items;

    public OrderResponseDTO() {}

    public static OrderResponseDTO fromEntity(Order order) {
        OrderResponseDTO dto = new OrderResponseDTO();
        dto.id = order.getId();
        dto.buyerId = order.getBuyerId();
        dto.sellerId = order.getSellerId();
        dto.orderType = order.getOrderType();
        dto.total = order.getTotal();
        dto.depositCredit = order.getDepositCredit();
        dto.shippingFee = order.getShippingFee();
        dto.totalAmount = order.getTotalWithShipping();
        dto.amountDue = order.getAmountDue();
        dto.toDistrictId = order.getToDistrictId();
        dto.toWardCode = order.getToWardCode();
        dto.method = order.getMethod();
        dto.status = order.getStatus();
        dto.paymentStatus = order.getPaymentStatus();
        dto.reservationStatus = order.getReservationStatus();
        dto.reservationExpiresAt = order.getReservationExpiresAt();
        dto.shippingStatus = order.getShippingStatus();
        dto.trackingCode = order.getTrackingCode();
        dto.labelCreatedAt = order.getLabelCreatedAt();
        dto.handedOverAt = order.getHandedOverAt();
        dto.deliveredAt = order.getDeliveredAt();
        dto.slaDeadline = order.getSlaDeadline();
        dto.slaBreached = order.isSlaBreached();
        dto.cancellationStatus = order.getCancellationStatus();
        dto.cancelReason = order.getCancelReason();
        dto.returnsStatus = order.getReturnsStatus();
        dto.returnReason = order.getReturnReason();
        dto.recipientName = order.getRecipientName();
        dto.recipientPhone = order.getRecipientPhone();
        dto.recipientAddress = order.getRecipientAddress();
        dto.confirmedBy = order.getConfirmedBy();
        dto.confirmedAt = order.getConfirmedAt();
        dto.auctionId = order.getAuctionId();
        dto.createdAt = order.getCreatedAt();
        if (order.getItems() != null) {
            dto.items = order.getItems().stream().map(OrderItemDTO::fromEntity).collect(Collectors.toList());
        }
        return dto;
    }

    public String getCarrierCode() { return carrierCode; }

    public boolean isCarrierDeliveryConfirmed() { return carrierDeliveryConfirmed; }

    public void applyShipment(Shipment shipment, boolean allowTestCarrier) {
        this.carrierCode = shipment.getCarrier();
        this.trackingCode = shipment.getTrackingCode();
        this.carrierDeliveryConfirmed = shipment.confirmsDelivery(allowTestCarrier);
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getBuyerId() { return buyerId; }
    public void setBuyerId(String buyerId) { this.buyerId = buyerId; }

    public String getSellerId() { return sellerId; }
    public void setSellerId(String sellerId) { this.sellerId = sellerId; }

    public OrderType getOrderType() { return orderType; }
    public void setOrderType(OrderType orderType) { this.orderType = orderType; }

    public BigDecimal getTotal() { return total; }
    public void setTotal(BigDecimal total) { this.total = total; }

    public BigDecimal getDepositCredit() { return depositCredit; }
    public BigDecimal getShippingFee() { return shippingFee; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public BigDecimal getAmountDue() { return amountDue; }
    public Integer getToDistrictId() { return toDistrictId; }
    public String getToWardCode() { return toWardCode; }
    public void setDepositCredit(BigDecimal depositCredit) { this.depositCredit = depositCredit; }

    public PaymentMethod getMethod() { return method; }
    public void setMethod(PaymentMethod method) { this.method = method; }

    public OrderStatus getStatus() { return status; }
    public void setStatus(OrderStatus status) { this.status = status; }

    public PaymentStatus getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(PaymentStatus paymentStatus) { this.paymentStatus = paymentStatus; }

    public ReservationStatus getReservationStatus() { return reservationStatus; }
    public void setReservationStatus(ReservationStatus reservationStatus) { this.reservationStatus = reservationStatus; }

    public Instant getReservationExpiresAt() { return reservationExpiresAt; }
    public void setReservationExpiresAt(Instant reservationExpiresAt) { this.reservationExpiresAt = reservationExpiresAt; }

    public ShippingStatus getShippingStatus() { return shippingStatus; }
    public void setShippingStatus(ShippingStatus shippingStatus) { this.shippingStatus = shippingStatus; }

    public String getTrackingCode() { return trackingCode; }
    public void setTrackingCode(String trackingCode) { this.trackingCode = trackingCode; }

    public Instant getLabelCreatedAt() { return labelCreatedAt; }
    public void setLabelCreatedAt(Instant labelCreatedAt) { this.labelCreatedAt = labelCreatedAt; }

    public Instant getHandedOverAt() { return handedOverAt; }
    public void setHandedOverAt(Instant handedOverAt) { this.handedOverAt = handedOverAt; }

    public Instant getDeliveredAt() { return deliveredAt; }
    public void setDeliveredAt(Instant deliveredAt) { this.deliveredAt = deliveredAt; }

    public Instant getSlaDeadline() { return slaDeadline; }
    public void setSlaDeadline(Instant slaDeadline) { this.slaDeadline = slaDeadline; }

    public boolean isSlaBreached() { return slaBreached; }
    public void setSlaBreached(boolean slaBreached) { this.slaBreached = slaBreached; }

    public String getCancellationStatus() { return cancellationStatus; }
    public void setCancellationStatus(String cancellationStatus) { this.cancellationStatus = cancellationStatus; }

    public String getCancelReason() { return cancelReason; }
    public void setCancelReason(String cancelReason) { this.cancelReason = cancelReason; }

    public String getReturnsStatus() { return returnsStatus; }
    public void setReturnsStatus(String returnsStatus) { this.returnsStatus = returnsStatus; }

    public String getReturnReason() { return returnReason; }
    public void setReturnReason(String returnReason) { this.returnReason = returnReason; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getRecipientPhone() { return recipientPhone; }
    public void setRecipientPhone(String recipientPhone) { this.recipientPhone = recipientPhone; }

    public String getRecipientAddress() { return recipientAddress; }
    public void setRecipientAddress(String recipientAddress) { this.recipientAddress = recipientAddress; }

    public String getConfirmedBy() { return confirmedBy; }
    public void setConfirmedBy(String confirmedBy) { this.confirmedBy = confirmedBy; }

    public Instant getConfirmedAt() { return confirmedAt; }
    public void setConfirmedAt(Instant confirmedAt) { this.confirmedAt = confirmedAt; }

    public String getAuctionId() { return auctionId; }
    public void setAuctionId(String auctionId) { this.auctionId = auctionId; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public List<OrderItemDTO> getItems() { return items; }
    public void setItems(List<OrderItemDTO> items) { this.items = items; }
}
