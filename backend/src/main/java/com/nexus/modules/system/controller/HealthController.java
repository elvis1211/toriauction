package com.nexus.modules.system.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.order.service.PaymentService;
import com.nexus.modules.order.service.ShippingService;
import com.nexus.modules.order.shipping.ShippingProvider;
import com.nexus.modules.system.dto.HealthStatusDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Health & Diagnostics Controller
 */
@RestController
@RequestMapping("/api/v1/system")
@Tag(name = "System Diagnostics", description = "Kiểm tra trạng thái vận hành của máy chủ và kết nối cơ sở dữ liệu")
public class HealthController {

    private final DataSource dataSource;
    @Autowired(required = false)
    private PaymentService paymentService;
    @Autowired(required = false)
    private ShippingProvider shippingProvider;
    @Autowired(required = false)
    private ShippingService shippingService;

    @Value("${nexus.app.version:1.0.0-SNAPSHOT}")
    private String appVersion;

    @Value("${spring.profiles.active:default}")
    private String activeProfile;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping("/health")
    @Operation(summary = "Kiểm tra sức khỏe hệ thống (Health Check)", description = "Trả về trạng thái hoạt động của Backend và kết nối cơ sở dữ liệu")
    public ResponseEntity<ApiResponse<HealthStatusDTO>> checkHealth() {
        Map<String, Object> details = new HashMap<>();
        boolean dbHealthy = false;

        try (Connection connection = dataSource.getConnection()) {
            dbHealthy = connection.isValid(2);
            details.put("database", dbHealthy ? "UP" : "DOWN");
            details.put("databaseProduct", connection.getMetaData().getDatabaseProductName());
        } catch (Exception e) {
            details.put("database", "DOWN");
            details.put("databaseError", e.getMessage());
        }

        String overallStatus = dbHealthy ? "UP" : "DEGRADED";
        HealthStatusDTO statusDTO = new HealthStatusDTO(overallStatus, appVersion, activeProfile, details);

        return ResponseEntity.ok(ApiResponse.ok("Hệ thống hoạt động bình thường", statusDTO));
    }

    @GetMapping("/providers")
    @Operation(summary = "Trạng thái cấu hình cổng thanh toán VNPAY và vận chuyển GHN")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getProviderDiagnostics(
            @RequestParam(defaultValue = "false") boolean verifyRemote,
            Authentication authentication
    ) {
        if (verifyRemote && !canVerifyRemoteProviders(authentication)) {
            throw new BusinessException(
                    ErrorCode.ACCESS_DENIED,
                    "Chỉ Quản trị viên hoặc Nhân sự vận hành mới có quyền kiểm tra kết nối trực tiếp đến nhà cung cấp."
            );
        }
        Map<String, Object> providers = new LinkedHashMap<>();
        providers.put("vnpay", paymentService != null ? paymentService.vnpayDiagnostics() : Map.of("configured", false));
        providers.put("ghn", shippingProvider != null ? shippingProvider.diagnostics(verifyRemote) : Map.of("configured", false));
        providers.put("pickupOrigins", shippingService != null ? shippingService.pickupOriginDiagnostics() : Map.of());
        providers.put("profile", activeProfile);
        return ResponseEntity.ok(ApiResponse.ok("Trạng thái tích hợp VNPAY & GHN", providers));
    }

    private static boolean canVerifyRemoteProviders(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getAuthorities() == null) {
            return false;
        }
        return authentication.getAuthorities().stream()
                .map(a -> a.getAuthority())
                .anyMatch(role -> "ROLE_ADMIN".equals(role) || "ROLE_STAFF".equals(role));
    }
}
