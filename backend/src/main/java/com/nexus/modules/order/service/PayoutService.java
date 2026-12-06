package com.nexus.modules.order.service;

import com.nexus.modules.order.dto.PayoutResponseDTO;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public interface PayoutService {
    boolean checkPayoutEligibility(String orderId, Instant testTime);
    PayoutResponseDTO applyApprovedFeePolicy(String staffUserId, String payoutId, BigDecimal commissionRate, BigDecimal fixedFee, String policyRef);
    PayoutResponseDTO approveAndReleasePayout(String staffUserId, String payoutId, Instant testTime);
    List<PayoutResponseDTO> getSellerPayouts(String sellerId);
    List<PayoutResponseDTO> getPendingPayouts();
}
