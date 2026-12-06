package com.nexus.modules.order.shipping;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.order.domain.ShippingStatus;
import com.nexus.modules.order.dto.ShippingFeeQuoteRequestDTO;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

public interface ShippingProvider {
    record VerifiedStatus(String orderCode, String clientOrderCode, String status) {}
    record CreateOrderCommand(
            String clientOrderCode,
            String fromName,
            String fromPhone,
            String fromAddress,
            String fromWardCode,
            Integer fromDistrictId,
            String toName,
            String toPhone,
            String toAddress,
            String toWardCode,
            Integer toDistrictId,
            int weightGrams,
            int codAmount,
            int insuranceValue,
            String content,
            String note,
            int paymentTypeId,
            String requiredNote
    ) {}
    record CreatedOrder(String orderCode, String clientOrderCode, String status, String sortCode, BigDecimal totalFee, Instant expectedDeliveryTime) {}
    record FeeQuote(BigDecimal totalFee, BigDecimal serviceFee, BigDecimal insuranceFee) {}
    record ShopVerifyResult(boolean verified, String shopName, String message) {}

    boolean isConfigured();
    String environment();
    boolean isProductionCreateAllowed();
    Map<String, Object> diagnostics(boolean verifyRemoteShop);
    Optional<VerifiedStatus> query(String clientOrderCode);
    CreatedOrder createShippingOrder(CreateOrderCommand command);
    FeeQuote calculateFee(ShippingFeeQuoteRequestDTO request);
    ShopVerifyResult verifyShop();

    static ShippingStatus mapGhnStatus(String ghnStatus) {
        if (ghnStatus == null || ghnStatus.isBlank()) {
            throw new BusinessException(ErrorCode.CONFLICT, "GHN chưa trả về trạng thái vận đơn.");
        }
        return switch (ghnStatus.trim().toLowerCase(Locale.ROOT)) {
            case "ready_to_pick" -> ShippingStatus.LABEL_CREATED;
            case "picking", "money_collect_picking" -> ShippingStatus.PICKUP_PENDING;
            case "picked" -> ShippingStatus.HANDED_OVER;
            case "storing", "transporting", "sorting", "delivering", "money_collect_delivering" -> ShippingStatus.IN_TRANSIT;
            case "delivered" -> ShippingStatus.DELIVERED;
            case "delivery_fail", "waiting_to_return", "exception", "damage", "lost" -> ShippingStatus.DELIVERY_FAILED;
            case "return", "return_transporting", "return_sorting", "returning", "return_fail" -> ShippingStatus.RETURNING;
            case "returned" -> ShippingStatus.RETURNED;
            default -> throw new BusinessException(ErrorCode.CONFLICT, "Trạng thái GHN chưa được hỗ trợ: " + ghnStatus);
        };
    }
}
