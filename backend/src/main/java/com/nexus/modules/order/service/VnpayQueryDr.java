package com.nexus.modules.order.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

final class VnpayQueryDr {
    private static final String ENDPOINT = "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction";
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyyMMddHHmmss")
            .withZone(ZoneId.of("Asia/Ho_Chi_Minh"));
    private static final List<String> RESPONSE_FIELDS = List.of("vnp_ResponseId", "vnp_Command",
            "vnp_ResponseCode", "vnp_Message", "vnp_TmnCode", "vnp_TxnRef", "vnp_Amount", "vnp_BankCode",
            "vnp_PayDate", "vnp_TransactionNo", "vnp_TransactionType", "vnp_TransactionStatus", "vnp_OrderInfo",
            "vnp_PromotionCode", "vnp_PromotionAmount");
    private static final List<String> REFUND_RESPONSE_FIELDS = List.of("vnp_ResponseId", "vnp_Command",
            "vnp_ResponseCode", "vnp_Message", "vnp_TmnCode", "vnp_TxnRef", "vnp_Amount", "vnp_BankCode",
            "vnp_PayDate", "vnp_TransactionNo", "vnp_TransactionType", "vnp_TransactionStatus", "vnp_OrderInfo");

    private VnpayQueryDr() {}

    static Map<String, String> query(String merchant, String secret, String reference, Instant created,
                                     Instant now, String ip, String amount) {
        return query(ENDPOINT, merchant, secret, reference, created, now, ip, amount);
    }

    static Map<String, String> query(String endpoint, String merchant, String secret, String reference, Instant created,
                                     Instant now, String ip, String amount) {
        String target = (endpoint == null || endpoint.isBlank()) ? ENDPOINT : endpoint.strip();
        Map<String, String> request = new LinkedHashMap<>();
        request.put("vnp_RequestId", UUID.randomUUID().toString().replace("-", ""));
        request.put("vnp_Version", "2.1.0");
        request.put("vnp_Command", "querydr");
        request.put("vnp_TmnCode", merchant);
        request.put("vnp_TxnRef", reference);
        request.put("vnp_TransactionDate", DATE.format(created));
        request.put("vnp_CreateDate", DATE.format(now));
        request.put("vnp_IpAddr", ip);
        request.put("vnp_OrderInfo", "Tra cuu giao dich " + reference);
        request.put("vnp_SecureHash", PaymentServiceImpl.hmacSHA512(secret, String.join("|", request.values())));
        Map<String, Object> response = postMerchantApi(target, request);
        if (response != null) {
            String responseCode = scalar(response.get("vnp_ResponseCode"));
            if (responseCode.matches("02|03|91|94|97|99")) {
                throw new BusinessException(ErrorCode.CONFLICT,
                        "VNPAY từ chối tra cứu (mã " + responseCode + "). Chưa xác minh được giao dịch.");
            }
        }
        return verify(response, merchant, secret, reference, amount);
    }

    static Map<String, String> refund(String endpoint, String merchant, String secret, String requestId, String transactionType,
                                      String reference, String amount, String transactionNo, Instant transactionDate,
                                      String createBy, Instant now, String ip, String orderInfo) {
        String target = (endpoint == null || endpoint.isBlank()) ? ENDPOINT : endpoint.strip();
        Map<String, String> request = new LinkedHashMap<>();
        request.put("vnp_RequestId", requestId);
        request.put("vnp_Version", "2.1.0");
        request.put("vnp_Command", "refund");
        request.put("vnp_TmnCode", merchant);
        request.put("vnp_TransactionType", transactionType);
        request.put("vnp_TxnRef", reference);
        request.put("vnp_Amount", amount);
        request.put("vnp_TransactionNo", transactionNo != null ? transactionNo : "");
        request.put("vnp_TransactionDate", DATE.format(transactionDate));
        request.put("vnp_CreateBy", createBy);
        request.put("vnp_CreateDate", DATE.format(now));
        request.put("vnp_IpAddr", ip);
        request.put("vnp_OrderInfo", orderInfo);
        request.put("vnp_SecureHash", PaymentServiceImpl.hmacSHA512(secret, String.join("|", request.values())));
        Map<String, String> response = verifyRefund(postMerchantApi(target, request), merchant, secret, reference, amount);
        if (!transactionType.equals(response.get("vnp_TransactionType"))
                || !response.get("vnp_ResponseId").matches("[A-Za-z0-9._-]{1,100}")
                || !response.get("vnp_TransactionNo").matches("[0-9]{1,30}")) {
            throw unresolved();
        }
        return response;
    }

    private static Map<String, Object> postMerchantApi(String endpoint, Map<String, String> request) {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(8000);
        try {
            return RestClient.builder().requestFactory(factory).build().post()
                    .uri(endpoint).contentType(MediaType.APPLICATION_JSON).body(request).retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});
        } catch (RestClientException e) {
            throw unresolved();
        }
    }

    static Map<String, String> verify(Map<String, Object> response, String merchant, String secret,
                                      String reference, String amount) {
        Map<String, String> fields = verifyCommonResponse(
                response, RESPONSE_FIELDS, merchant, secret, reference, amount, "querydr");
        if (!"01".equals(fields.get("vnp_TransactionType"))) throw unresolved();
        String status = fields.get("vnp_TransactionStatus");
        if (!"00".equals(status) && !"02".equals(status)) throw unresolved();
        return fields;
    }

    static Map<String, String> verifyRefund(Map<String, Object> response, String merchant, String secret,
                                            String reference, String amount) {
        Map<String, String> fields = verifyCommonResponse(
                response, REFUND_RESPONSE_FIELDS, merchant, secret, reference, amount, "refund");
        if (!"00".equals(fields.get("vnp_TransactionStatus"))) {
            throw new BusinessException(ErrorCode.CONFLICT, "VNPAY chưa hoàn tất yêu cầu hoàn tiền (mã trạng thái: "
                    + fields.get("vnp_TransactionStatus") + ").");
        }
        return fields;
    }

    private static Map<String, String> verifyCommonResponse(
            Map<String, Object> response, List<String> schemaFields, String merchant, String secret,
            String reference, String amount, String expectedCommand
    ) {
        if (response == null) throw unresolved();
        Map<String, String> fields = new LinkedHashMap<>();
        schemaFields.forEach(key -> fields.put(key, scalar(response.get(key))));
        String digest = PaymentServiceImpl.hmacSHA512(secret,
                schemaFields.stream().map(fields::get).collect(Collectors.joining("|")));
        String signature = scalar(response.get("vnp_SecureHash"));
        if (!signature.matches("[0-9a-fA-F]{128}") || !MessageDigest.isEqual(
                digest.getBytes(StandardCharsets.US_ASCII), signature.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.US_ASCII))
                || !expectedCommand.equals(fields.get("vnp_Command"))
                || !"00".equals(fields.get("vnp_ResponseCode"))
                || !merchant.equals(fields.get("vnp_TmnCode")) || !reference.equals(fields.get("vnp_TxnRef"))
                || !amount.equals(fields.get("vnp_Amount"))
                || fields.get("vnp_ResponseId").isBlank()) {
            throw unresolved();
        }
        return fields;
    }

    private static String scalar(Object value) {
        if (value == null) return "";
        if (value instanceof String || value instanceof Number) return value.toString();
        throw unresolved();
    }

    private static BusinessException unresolved() {
        return new BusinessException(ErrorCode.CONFLICT, "Chưa xác minh được trạng thái giao dịch từ VNPAY.");
    }
}
