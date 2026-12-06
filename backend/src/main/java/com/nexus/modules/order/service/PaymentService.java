package com.nexus.modules.order.service;

import com.nexus.modules.order.domain.RefundRecord;
import com.nexus.modules.order.dto.OrderResponseDTO;
import com.nexus.modules.order.dto.VNPayInitResponseDTO;
import com.nexus.modules.order.dto.VNPayReturnVerifyDTO;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

public interface PaymentService {
    VNPayInitResponseDTO initiateVNPayPayment(String buyerId, String orderId, String ipAddress, Instant testTime);
    OrderResponseDTO processVNPayCallback(Map<String, String> queryParams, Instant testTime);
    Map<String, String> processVNPayIpn(Map<String, String> queryParams, Instant testTime);
    VNPayReturnVerifyDTO verifyVNPayReturn(String buyerId, Map<String, String> queryParams, Instant testTime);
    OrderResponseDTO queryVnpay(String staffId, String orderId, String attemptId, String ip);
    RefundRecord syncGatewayRefund(String staffUserId, String refundId, String ipAddress);
    OrderResponseDTO processCodReconciliation(String staffUserId, String orderId, BigDecimal collectedAmount, String referenceNote);
    Map<String, Object> vnpayDiagnostics();
}
