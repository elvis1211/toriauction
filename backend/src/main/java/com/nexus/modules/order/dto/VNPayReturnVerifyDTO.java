package com.nexus.modules.order.dto;

import com.nexus.modules.order.domain.OrderStatus;
import com.nexus.modules.order.domain.PaymentStatus;
import com.nexus.modules.order.domain.ReservationStatus;

public class VNPayReturnVerifyDTO {
    private String orderId;
    private String orderCode;
    private String attemptId;
    private boolean signatureValid;
    private String gatewayResponseCode;
    private String gatewayTransactionStatus;
    private PaymentStatus paymentStatus;
    private OrderStatus orderStatus;
    private ReservationStatus reservationStatus;
    private boolean reviewRequired;
    private String lifecycleState;
    private String message;

    public VNPayReturnVerifyDTO() {}

    public VNPayReturnVerifyDTO(
            String orderId,
            String orderCode,
            String attemptId,
            boolean signatureValid,
            String gatewayResponseCode,
            String gatewayTransactionStatus,
            PaymentStatus paymentStatus,
            OrderStatus orderStatus,
            ReservationStatus reservationStatus,
            boolean reviewRequired,
            String message
    ) {
        this(orderId, orderCode, attemptId, signatureValid, gatewayResponseCode, gatewayTransactionStatus,
                paymentStatus, orderStatus, reservationStatus, reviewRequired, null, message);
    }

    public VNPayReturnVerifyDTO(
            String orderId,
            String orderCode,
            String attemptId,
            boolean signatureValid,
            String gatewayResponseCode,
            String gatewayTransactionStatus,
            PaymentStatus paymentStatus,
            OrderStatus orderStatus,
            ReservationStatus reservationStatus,
            boolean reviewRequired,
            String lifecycleState,
            String message
    ) {
        this.orderId = orderId;
        this.orderCode = orderCode;
        this.attemptId = attemptId;
        this.signatureValid = signatureValid;
        this.gatewayResponseCode = gatewayResponseCode;
        this.gatewayTransactionStatus = gatewayTransactionStatus;
        this.paymentStatus = paymentStatus;
        this.orderStatus = orderStatus;
        this.reservationStatus = reservationStatus;
        this.reviewRequired = reviewRequired;
        this.lifecycleState = lifecycleState;
        this.message = message;
    }

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }

    public String getAttemptId() { return attemptId; }
    public void setAttemptId(String attemptId) { this.attemptId = attemptId; }

    public boolean isSignatureValid() { return signatureValid; }
    public void setSignatureValid(boolean signatureValid) { this.signatureValid = signatureValid; }

    public String getGatewayResponseCode() { return gatewayResponseCode; }
    public void setGatewayResponseCode(String gatewayResponseCode) { this.gatewayResponseCode = gatewayResponseCode; }

    public String getGatewayTransactionStatus() { return gatewayTransactionStatus; }
    public void setGatewayTransactionStatus(String gatewayTransactionStatus) { this.gatewayTransactionStatus = gatewayTransactionStatus; }

    public PaymentStatus getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(PaymentStatus paymentStatus) { this.paymentStatus = paymentStatus; }

    public OrderStatus getOrderStatus() { return orderStatus; }
    public void setOrderStatus(OrderStatus orderStatus) { this.orderStatus = orderStatus; }

    public ReservationStatus getReservationStatus() { return reservationStatus; }
    public void setReservationStatus(ReservationStatus reservationStatus) { this.reservationStatus = reservationStatus; }

    public boolean isReviewRequired() { return reviewRequired; }
    public void setReviewRequired(boolean reviewRequired) { this.reviewRequired = reviewRequired; }

    public String getLifecycleState() { return lifecycleState; }
    public void setLifecycleState(String lifecycleState) { this.lifecycleState = lifecycleState; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
