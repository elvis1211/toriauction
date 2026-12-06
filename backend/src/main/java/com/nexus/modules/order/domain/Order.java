package com.nexus.modules.order.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders", indexes = {
        @Index(name = "idx_orders_seller_status", columnList = "seller_id, status"),
        @Index(name = "idx_orders_buyer_status", columnList = "buyer_id, status"),
        @Index(name = "idx_orders_type_status", columnList = "order_type, status")
})
public class Order {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "buyer_id", length = 36, nullable = false)
    private String buyerId;

    @Column(name = "seller_id", length = 36, nullable = false)
    private String sellerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "order_type", length = 30, nullable = false)
    private OrderType orderType = OrderType.FIXED;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal total = BigDecimal.ZERO;

    @Column(name = "deposit_credit", nullable = false, precision = 15, scale = 2)
    private BigDecimal depositCredit = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentMethod method = PaymentMethod.COD;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private OrderStatus status = OrderStatus.PAYMENT_PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 20)
    private PaymentStatus paymentStatus = PaymentStatus.UNPAID;

    @Enumerated(EnumType.STRING)
    @Column(name = "reservation_status", nullable = false, length = 20)
    private ReservationStatus reservationStatus = ReservationStatus.NONE;

    @Column(name = "reservation_expires_at")
    private Instant reservationExpiresAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "shipping_status", nullable = false, length = 30)
    private ShippingStatus shippingStatus = ShippingStatus.NONE;

    @Column(name = "tracking_code", length = 100)
    private String trackingCode;

    @Column(name = "label_created_at")
    private Instant labelCreatedAt;

    @Column(name = "handed_over_at")
    private Instant handedOverAt;

    @Column(name = "delivered_at")
    private Instant deliveredAt;

    @Column(name = "sla_deadline")
    private Instant slaDeadline;

    @Column(name = "is_sla_breached", nullable = false)
    private boolean slaBreached = false;

    @Column(name = "cancellation_status", length = 20)
    private String cancellationStatus = "NONE";

    @Column(name = "cancel_reason", columnDefinition = "TEXT")
    private String cancelReason;

    @Column(name = "returns_status", length = 20)
    private String returnsStatus = "NONE";

    @Column(name = "return_reason", columnDefinition = "TEXT")
    private String returnReason;

    @Column(name = "return_description", columnDefinition = "TEXT")
    private String returnDescription;

    @Column(name = "return_evidence_url", columnDefinition = "TEXT")
    private String returnEvidenceUrl;

    @Column(name = "settlement_status", length = 20)
    private String settlementStatus = "HELD";

    @Column(name = "commission_rate", precision = 5, scale = 4)
    private BigDecimal commissionRate = BigDecimal.valueOf(0.05);

    @Column(name = "commission_amount", precision = 15, scale = 2)
    private BigDecimal commissionAmount = BigDecimal.ZERO;

    @Column(name = "net_payout_amount", precision = 15, scale = 2)
    private BigDecimal netPayoutAmount = BigDecimal.ZERO;

    @Column(name = "recipient_name", length = 150, nullable = false)
    private String recipientName;

    @Column(name = "recipient_phone", length = 20, nullable = false)
    private String recipientPhone;

    @Column(name = "recipient_address", columnDefinition = "TEXT", nullable = false)
    private String recipientAddress;

    @Column(name = "confirmed_by", length = 20)
    private String confirmedBy;

    @Column(name = "confirmed_at")
    private Instant confirmedAt;

    @Column(name = "auction_id", length = 36)
    private String auctionId;

    @Column(name = "shipping_fee", precision = 15, scale = 2)
    private BigDecimal shippingFee;
    @Column(name = "to_district_id")
    private Integer toDistrictId;
    @Column(name = "to_ward_code", length = 20)
    private String toWardCode;
    @Column(name = "shipping_weight_grams")
    private Integer shippingWeightGrams;
    @Column(name = "buyer_address_id", length = 36)
    private String buyerAddressId;

    public BigDecimal getShippingFee() { return shippingFee; }
    public Integer getToDistrictId() { return toDistrictId; }
    public String getToWardCode() { return toWardCode; }
    public Integer getShippingWeightGrams() { return shippingWeightGrams; }
    public String getBuyerAddressId() { return buyerAddressId; }
    public BigDecimal getTotalWithShipping() { return shippingFee == null ? total : total.add(shippingFee); }
    public BigDecimal getAmountDue() { return getTotalWithShipping().subtract(depositCredit); }
    public void setVerifiedShipping(String addressId, int district, String ward, int weight, BigDecimal fee) {
        buyerAddressId = addressId;
        toDistrictId = district;
        toWardCode = ward;
        shippingWeightGrams = weight;
        shippingFee = fee;
    }

    @Column(name = "idempotency_key", length = 100, nullable = false, unique = true)
    private String idempotencyKey;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<OrderItem> items = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    public Order() {}

    public Order(String id, String buyerId, String sellerId, OrderType orderType,
                 BigDecimal total, BigDecimal depositCredit, PaymentMethod method,
                 String recipientName, String recipientPhone, String recipientAddress,
                 String idempotencyKey) {
        this.id = id;
        this.buyerId = buyerId;
        this.sellerId = sellerId;
        this.orderType = orderType;
        this.total = total;
        this.depositCredit = depositCredit != null ? depositCredit : BigDecimal.ZERO;
        this.method = method;
        this.recipientName = recipientName;
        this.recipientPhone = recipientPhone;
        this.recipientAddress = recipientAddress;
        this.idempotencyKey = idempotencyKey;
        this.status = (method == PaymentMethod.VNPAY) ? OrderStatus.PAYMENT_PENDING : OrderStatus.AWAITING_SELLER;
        this.paymentStatus = PaymentStatus.UNPAID;
        this.shippingStatus = ShippingStatus.NONE;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
        this.version = 0L;
    }

    public void addItem(OrderItem item) {
        items.add(item);
        item.setOrder(this);
    }

    // Getters and Setters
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

    public String getReturnDescription() { return returnDescription; }
    public void setReturnDescription(String returnDescription) { this.returnDescription = returnDescription; }

    public String getReturnEvidenceUrl() { return returnEvidenceUrl; }
    public void setReturnEvidenceUrl(String returnEvidenceUrl) { this.returnEvidenceUrl = returnEvidenceUrl; }

    public String getSettlementStatus() { return settlementStatus; }
    public void setSettlementStatus(String settlementStatus) { this.settlementStatus = settlementStatus; }

    public BigDecimal getCommissionRate() { return commissionRate; }
    public void setCommissionRate(BigDecimal commissionRate) { this.commissionRate = commissionRate; }

    public BigDecimal getCommissionAmount() { return commissionAmount; }
    public void setCommissionAmount(BigDecimal commissionAmount) { this.commissionAmount = commissionAmount; }

    public BigDecimal getNetPayoutAmount() { return netPayoutAmount; }
    public void setNetPayoutAmount(BigDecimal netPayoutAmount) { this.netPayoutAmount = netPayoutAmount; }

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

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }

    public List<OrderItem> getItems() { return items; }
    public void setItems(List<OrderItem> items) { this.items = items; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
