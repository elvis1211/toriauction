package com.nexus.modules.order.shipping;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.order.dto.ShippingFeeQuoteRequestDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Component
public class GhnShippingProvider implements ShippingProvider {
    private static final String STAGING_BASE_URL = "https://dev-online-gateway.ghn.vn";
    private static final String PRODUCTION_BASE_URL = "https://online-gateway.ghn.vn";
    private static final String DETAIL_PATH = "/shiip/public-api/v2/shipping-order/detail-by-client-code";
    private static final String CREATE_PATH = "/shiip/public-api/v2/shipping-order/create";
    private static final String FEE_PATH = "/shiip/public-api/v2/shipping-order/fee";
    private static final String SHOP_ALL_PATH = "/shiip/public-api/v2/shop/all";

    private final HttpClient http;
    private final ObjectMapper json;
    private final String token;
    private final String shopId;
    private final boolean enabled;
    private final String env;
    private final boolean envValid;
    private final String baseUrl;
    private final boolean allowProductionCreate;
    private final boolean testProfileActive;

    public record AddressOption(String code, String name) {}

    public List<AddressOption> addressOptions(String level, Integer parentId) {
        requireConfigured();
        String prefix = "/shiip/public-api/master-data/";
        JsonNode data;
        String codeField;
        String nameField;
        switch (level) {
            case "province" -> {
                HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + prefix + "province"))
                        .timeout(Duration.ofSeconds(10)).header("Token", token).GET().build();
                data = sendAndExtractData(request, false);
                codeField = "ProvinceID";
                nameField = "ProvinceName";
            }
            case "district" -> {
                if (parentId == null || parentId <= 0) throw new BusinessException(ErrorCode.BAD_REQUEST, "Hãy chọn tỉnh trước.");
                data = postJson(prefix + "district", Map.of("province_id", parentId), false);
                codeField = "DistrictID";
                nameField = "DistrictName";
            }
            case "ward" -> {
                if (parentId == null || parentId <= 0) throw new BusinessException(ErrorCode.BAD_REQUEST, "Hãy chọn quận trước.");
                data = postJson(prefix + "ward", Map.of("district_id", parentId), false);
                codeField = "WardCode";
                nameField = "WardName";
            }
            default -> throw new BusinessException(ErrorCode.BAD_REQUEST, "Cấp địa chỉ không hợp lệ.");
        }
        if (data == null || !data.isArray()) throw unavailable();
        List<AddressOption> options = new ArrayList<>();
        for (JsonNode row : data) {
            String code = row.path(codeField).asText();
            String name = row.path(nameField).asText();
            if (!code.isBlank() && !name.isBlank()) options.add(new AddressOption(code, name));
        }
        return options;
    }

    GhnShippingProvider(ObjectMapper json, String token, String shopId, boolean enabled) {
        this(json, token, shopId, enabled, "staging", "", false, null);
    }

    public GhnShippingProvider(
            ObjectMapper json,
            String token,
            String shopId,
            boolean enabled,
            String env,
            String baseUrl,
            boolean allowProductionCreate
    ) {
        this(json, token, shopId, enabled, env, baseUrl, allowProductionCreate, null);
    }

    @Autowired
    public GhnShippingProvider(
            ObjectMapper json,
            @Value("${GHN_TOKEN:}") String token,
            @Value("${GHN_SHOP_ID:}") String shopId,
            @Value("${GHN_ENABLED:false}") boolean enabled,
            @Value("${GHN_ENV:staging}") String env,
            @Value("${GHN_API_BASE_URL:}") String baseUrl,
            @Value("${GHN_ALLOW_PRODUCTION_CREATE:false}") boolean allowProductionCreate,
            org.springframework.core.env.Environment runtime
    ) {
        this.json = json;
        this.token = token != null ? token.strip() : "";
        this.shopId = shopId != null ? shopId.strip() : "";
        this.enabled = enabled;
        this.testProfileActive = runtime != null && runtime.matchesProfiles("test");

        String normalizedEnv = env != null ? env.strip().toLowerCase(Locale.ROOT) : "";
        if ("staging".equals(normalizedEnv) || "production".equals(normalizedEnv)) {
            this.env = normalizedEnv;
            this.envValid = true;
        } else {
            this.env = normalizedEnv.isBlank() ? "invalid" : normalizedEnv;
            this.envValid = false;
        }

        String defaultBase = "production".equals(this.env)
                ? PRODUCTION_BASE_URL
                : ("staging".equals(this.env) ? STAGING_BASE_URL : "");
        String resolved = (baseUrl != null && !baseUrl.isBlank()) ? baseUrl.strip() : defaultBase;
        while (resolved.endsWith("/")) {
            resolved = resolved.substring(0, resolved.length() - 1);
        }
        this.baseUrl = resolved;
        this.allowProductionCreate = allowProductionCreate;
        this.http = isConfigured()
                ? HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build()
                : null;
    }

    private static boolean isLoopbackHttp(String url) {
        try {
            URI uri = URI.create(url);
            return "http".equals(uri.getScheme())
                    && ("localhost".equals(uri.getHost()) || "127.0.0.1".equals(uri.getHost()))
                    && uri.getUserInfo() == null
                    && uri.getFragment() == null;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private boolean validBaseUrlForEnv() {
        if (!envValid || baseUrl == null || baseUrl.isBlank()) {
            return false;
        }
        if (testProfileActive && isLoopbackHttp(baseUrl)) {
            return true;
        }
        if ("staging".equals(env)) {
            return STAGING_BASE_URL.equalsIgnoreCase(baseUrl);
        }
        if ("production".equals(env)) {
            return PRODUCTION_BASE_URL.equalsIgnoreCase(baseUrl);
        }
        return false;
    }

    private boolean targetsProduction() {
        return "production".equals(env) || PRODUCTION_BASE_URL.equalsIgnoreCase(baseUrl);
    }

    @Override
    public boolean isConfigured() {
        return enabled && envValid && !token.isBlank() && shopId.matches("[0-9]+") && validBaseUrlForEnv();
    }

    @Override
    public String environment() {
        return env;
    }

    @Override
    public boolean isProductionCreateAllowed() {
        return !targetsProduction() || allowProductionCreate;
    }

    @Override
    public Map<String, Object> diagnostics(boolean verifyRemoteShop) {
        List<String> missing = new ArrayList<>();
        boolean tokenOk = !token.isBlank();
        boolean shopOk = shopId.matches("[0-9]+");
        boolean urlOk = validBaseUrlForEnv();
        if (!enabled) missing.add("GHN_ENABLED=true");
        if (!envValid) missing.add("GHN_ENV (chỉ chấp nhận staging hoặc production)");
        if (!tokenOk) missing.add("GHN_TOKEN");
        if (!shopOk) missing.add("GHN_SHOP_ID (dạng số)");
        if (!urlOk) missing.add("GHN_API_BASE_URL (phải khớp chính xác môi trường " + env + ")");

        Map<String, Object> info = new LinkedHashMap<>();
        info.put("configured", isConfigured());
        info.put("enabled", enabled);
        info.put("env", env);
        info.put("envValid", envValid);
        info.put("baseUrl", baseUrl);
        info.put("baseUrlAllowed", urlOk);
        info.put("tokenConfigured", tokenOk);
        info.put("shopIdConfigured", shopOk);
        info.put("allowProductionCreate", allowProductionCreate);
        info.put("productionCreateBlocked", targetsProduction() && !allowProductionCreate);
        info.put("blockedReason", missing.isEmpty() ? null : "GHN chưa sẵn sàng: thiếu hoặc không khớp " + String.join(", ", missing));
        if (verifyRemoteShop && isConfigured()) {
            info.put("shopVerification", verifyShop());
        }
        return info;
    }

    private void requireConfigured() {
        if (!isConfigured()) {
            throw new BusinessException(ErrorCode.CONFLICT, HttpStatus.SERVICE_UNAVAILABLE, "BLOCKED_BY_GHN_CREDENTIALS");
        }
    }

    @Override
    public Optional<VerifiedStatus> query(String clientOrderCode) {
        requireConfigured();
        if (clientOrderCode == null || !clientOrderCode.matches("[A-Za-z0-9_-]{1,100}")) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Mã đơn vận chuyển không hợp lệ.");
        }
        HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + DETAIL_PATH + "?client_order_code="
                        + URLEncoder.encode(clientOrderCode, StandardCharsets.UTF_8)))
                .timeout(Duration.ofSeconds(10))
                .header("Token", token)
                .header("ShopId", shopId)
                .GET()
                .build();
        JsonNode data = sendAndExtractData(request, true);
        if (data == null || data.isMissingNode() || data.isNull()) {
            return Optional.empty();
        }
        if (!clientOrderCode.equals(data.path("client_order_code").asText())
                || !shopId.equals(data.path("shop_id").asText())
                || data.path("order_code").asText().isBlank()
                || data.path("status").asText().isBlank()) {
            throw unavailable();
        }
        return Optional.of(new VerifiedStatus(data.path("order_code").asText(), clientOrderCode, data.path("status").asText()));
    }

    @Override
    public CreatedOrder createShippingOrder(CreateOrderCommand command) {
        requireConfigured();
        if (!isProductionCreateAllowed()) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    HttpStatus.FORBIDDEN,
                    "Chặn an toàn Production: GHN_ENV=production nhưng GHN_ALLOW_PRODUCTION_CREATE=false nên không cho phép tạo vận đơn thật."
            );
        }
        if (command == null || command.clientOrderCode() == null || command.clientOrderCode().isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Thiếu mã tham chiếu đơn hàng cho GHN.");
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("payment_type_id", command.paymentTypeId() > 0 ? command.paymentTypeId() : 2);
        payload.put("note", command.note() != null ? command.note() : "");
        payload.put("required_note", command.requiredNote() != null ? command.requiredNote() : "KHONGCHOXEMHANG");
        payload.put("client_order_code", command.clientOrderCode());
        if (command.fromName() != null && !command.fromName().isBlank()) payload.put("from_name", command.fromName());
        if (command.fromPhone() != null && !command.fromPhone().isBlank()) payload.put("from_phone", command.fromPhone());
        if (command.fromAddress() != null && !command.fromAddress().isBlank()) payload.put("from_address", command.fromAddress());
        if (command.fromWardCode() != null && !command.fromWardCode().isBlank()) payload.put("from_ward_code", command.fromWardCode());
        if (command.fromDistrictId() != null) payload.put("from_district_id", command.fromDistrictId());
        payload.put("to_name", command.toName());
        payload.put("to_phone", command.toPhone());
        payload.put("to_address", command.toAddress());
        if (command.toWardCode() != null && !command.toWardCode().isBlank()) payload.put("to_ward_code", command.toWardCode());
        if (command.toDistrictId() != null) payload.put("to_district_id", command.toDistrictId());
        payload.put("cod_amount", Math.max(0, command.codAmount()));
        payload.put("content", command.content() != null && !command.content().isBlank() ? command.content() : "Don hang Torii");
        payload.put("weight", Math.max(100, command.weightGrams()));
        payload.put("insurance_value", Math.max(0, command.insuranceValue()));
        payload.put("service_type_id", 2);
        payload.put("items", List.of(Map.of(
                "name", command.content() != null && !command.content().isBlank() ? command.content() : "San pham Torii",
                "quantity", 1,
                "weight", Math.max(100, command.weightGrams())
        )));

        JsonNode data = postJson(CREATE_PATH, payload, true);
        String orderCode = data.path("order_code").asText("");
        if (orderCode.isBlank()) {
            throw unavailable();
        }
        String sortCode = data.path("sort_code").asText(null);
        BigDecimal totalFee = data.hasNonNull("total_fee") ? data.path("total_fee").decimalValue() : null;
        Instant expectedTime = null;
        String expectedRaw = data.path("expected_delivery_time").asText("");
        if (!expectedRaw.isBlank()) {
            try {
                expectedTime = Instant.parse(expectedRaw);
            } catch (Exception ignored) {
            }
        }
        return new CreatedOrder(orderCode, command.clientOrderCode(), "ready_to_pick", sortCode, totalFee, expectedTime);
    }

    @Override
    public FeeQuote calculateFee(ShippingFeeQuoteRequestDTO request) {
        requireConfigured();
        if (request == null || request.getToDistrictId() == null || request.getToDistrictId() <= 0
                || request.getToWardCode() == null || request.getToWardCode().isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Vui lòng cung cấp đầy đủ quận/huyện và phường/xã nhận hàng (GHN District ID / Ward Code).");
        }
        int weight = request.getWeight() != null && request.getWeight() > 0 ? request.getWeight() : 1000;
        int insuranceValue = request.getInsuranceValue() != null && request.getInsuranceValue() >= 0 ? request.getInsuranceValue() : 0;
        int serviceTypeId = request.getServiceTypeId() != null && request.getServiceTypeId() > 0 ? request.getServiceTypeId() : 2;

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("service_type_id", serviceTypeId);
        if (request.getFromDistrictId() != null && request.getFromDistrictId() > 0) {
            payload.put("from_district_id", request.getFromDistrictId());
        }
        if (request.getFromWardCode() != null && !request.getFromWardCode().isBlank()) {
            payload.put("from_ward_code", request.getFromWardCode().strip());
        }
        payload.put("to_district_id", request.getToDistrictId());
        payload.put("to_ward_code", request.getToWardCode().strip());
        payload.put("weight", weight);
        payload.put("insurance_value", insuranceValue);

        JsonNode data = postJson(FEE_PATH, payload, true);
        if (data == null || !data.isObject()) throw unavailable();
        BigDecimal total = quoteAmount(data.path("total"));
        BigDecimal serviceFee = data.hasNonNull("service_fee") ? quoteAmount(data.path("service_fee")) : total;
        BigDecimal insuranceFee = data.hasNonNull("insurance_fee") ? quoteAmount(data.path("insurance_fee")) : BigDecimal.ZERO;
        return new FeeQuote(total, serviceFee, insuranceFee);
    }

    private BigDecimal quoteAmount(JsonNode node) {
        if (!node.isNumber()) throw unavailable();
        BigDecimal amount = node.decimalValue();
        if (amount.signum() < 0 || amount.stripTrailingZeros().scale() > 0) throw unavailable();
        return amount;
    }

    @Override
    public ShopVerifyResult verifyShop() {
        if (!isConfigured()) {
            return new ShopVerifyResult(false, null, "BLOCKED_BY_GHN_CREDENTIALS");
        }
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + SHOP_ALL_PATH))
                    .timeout(Duration.ofSeconds(10))
                    .header("Token", token)
                    .GET()
                    .build();
            var response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                return new ShopVerifyResult(false, null, "GHN /shop/all trả về HTTP " + response.statusCode());
            }
            JsonNode root = json.readTree(response.body());
            if (root.path("code").asInt() != 200) {
                return new ShopVerifyResult(false, null, root.path("message").asText("GHN từ chối xác thực Shop."));
            }
            JsonNode data = root.path("data");
            JsonNode shops = data.has("shops") ? data.path("shops") : data;
            if (shops.isArray()) {
                for (JsonNode s : shops) {
                    if (shopId.equals(s.path("_id").asText())) {
                        String shopName = s.path("name").asText("Shop #" + shopId);
                        int districtId = s.path("district_id").asInt(0);
                        String wardCode = s.path("ward_code").asText("");
                        String msg = (districtId > 0 && !wardCode.isBlank())
                                ? "Đã xác thực Shop GHN (" + env.toUpperCase(Locale.ROOT) + ") thành công với địa chỉ lấy hàng mặc định (district_id=" + districtId + ", ward_code=\"" + wardCode + "\")."
                                : "Đã xác thực GHN Shop ID " + shopId + " (" + env.toUpperCase(Locale.ROOT) + "), nhưng Shop trên GHN chưa có địa chỉ lấy hàng mặc định (district_id=" + districtId + ", ward_code=\"" + wardCode + "\"). Cần truyền đầy đủ from_* khi tạo vận đơn.";
                        return new ShopVerifyResult(true, shopName, msg);
                    }
                }
            }
            return new ShopVerifyResult(false, null, "Token hợp lệ nhưng không tìm thấy ShopId khớp trong danh sách GHN.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return new ShopVerifyResult(false, null, "Kiểm tra Shop GHN bị gián đoạn.");
        } catch (IOException e) {
            return new ShopVerifyResult(false, null, "Không kết nối được tới cổng GHN /shop/all.");
        }
    }

    private JsonNode postJson(String path, Map<String, Object> payload, boolean includeShopId) {
        try {
            String body = json.writeValueAsString(payload);
            HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(baseUrl + path))
                    .timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .header("Token", token);
            if (includeShopId) {
                builder.header("ShopId", shopId);
            }
            HttpRequest request = builder.POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8)).build();
            return sendAndExtractData(request, false);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw unavailable();
        }
    }

    private JsonNode sendAndExtractData(HttpRequest request, boolean allowNullData) {
        try {
            var response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 500 || response.statusCode() == 401 || response.statusCode() == 403) {
                throw unavailable();
            }
            JsonNode result = json.readTree(response.body());
            if (response.statusCode() != 200 || result.path("code").asInt() != 200) {
                String ghnMsg = result.path("code_message_value").asText(result.path("message").asText(""));
                if (!ghnMsg.isBlank()) {
                    throw new BusinessException(ErrorCode.CONFLICT, "GHN từ chối yêu cầu: " + ghnMsg);
                }
                throw unavailable();
            }
            JsonNode data = result.path("data");
            if (!allowNullData && (data.isMissingNode() || data.isNull())) {
                throw unavailable();
            }
            return data;
        } catch (BusinessException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw unavailable();
        } catch (IOException e) {
            throw unavailable();
        }
    }

    private static BusinessException unavailable() {
        return new BusinessException(ErrorCode.CONFLICT, "Chưa xác minh được trạng thái vận chuyển với GHN.");
    }
}
