package com.nexus.modules.order.service;

import com.nexus.modules.order.domain.ShippingStatus;
import com.nexus.modules.order.dto.ShipmentResponseDTO;
import com.nexus.modules.order.dto.ShippingFeeQuoteRequestDTO;
import com.nexus.modules.order.dto.ShippingFeeQuoteResponseDTO;

import java.time.Instant;
import java.util.Map;

public interface ShippingService {
    ShipmentResponseDTO createShippingLabel(String userId, String orderId, Instant testTime);
    ShipmentResponseDTO syncShipmentStatus(String userId, String orderId, Instant testTime);
    ShippingFeeQuoteResponseDTO estimateShippingFee(ShippingFeeQuoteRequestDTO request);
    ShipmentResponseDTO processCarrierEvent(String trackingCode, ShippingStatus status, Instant eventTime);
    int checkSlaBreaches(Instant testTime);
    Map<String, Object> pickupOriginDiagnostics();
}
