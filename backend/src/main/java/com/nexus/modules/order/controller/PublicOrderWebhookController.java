package com.nexus.modules.order.controller;

import com.nexus.common.exception.BusinessException;
import com.nexus.modules.order.service.PaymentService;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/webhooks")
public class PublicOrderWebhookController {
    private final PaymentService paymentService;
    public PublicOrderWebhookController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/vnpay/ipn")
    public Map<String, String> ipn(@RequestParam MultiValueMap<String, String> parameters) {
        if (parameters.values().stream().anyMatch(values -> values.size() != 1)) {
            return Map.of("RspCode", "97", "Message", "Invalid parameters");
        }
        try {
            return paymentService.processVNPayIpn(parameters.toSingleValueMap(), null);
        } catch (BusinessException e) {
            return switch (e.getErrorCode()) {
                case ORDER_NOT_FOUND -> Map.of("RspCode", "01", "Message", "Order not found");
                case BAD_REQUEST -> Map.of("RspCode", "04", "Message", "Invalid amount");
                case ACCESS_DENIED -> Map.of("RspCode", "97", "Message", "Invalid signature");
                default -> Map.of("RspCode", "99", "Message", "Unable to process");
            };
        }
    }
}
