package com.nexus.modules.order.service;

import com.nexus.modules.order.dto.ReturnCreateRequest;
import com.nexus.modules.order.dto.ReturnResponseDTO;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public interface ReturnRefundService {
    ReturnResponseDTO submitReturnRequest(String buyerId, String orderId, ReturnCreateRequest req, Instant testTime);
    ReturnResponseDTO reviewReturnRequest(String staffUserId, String returnId, boolean approve, String staffNotes);
    ReturnResponseDTO confirmReturnReceipt(String userId, String returnId, Instant testTime);
    ReturnResponseDTO executeRefund(String staffUserId, String orderId, BigDecimal amount, String reason, String idempotencyKey);
    List<ReturnResponseDTO> getSellerReturns(String sellerId);

    List<ReturnResponseDTO> getBuyerReturns(String buyerId);
    ReturnResponseDTO getReturnDetail(String returnId);
}
