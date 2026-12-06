package com.nexus.modules.warehouse.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.warehouse.dto.WarehouseRequestDTOs.*;
import com.nexus.modules.warehouse.dto.WarehouseResponseDTOs.*;
import com.nexus.modules.warehouse.service.WarehouseConfigService;
import com.nexus.modules.warehouse.service.WarehouseService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/warehouses")
@PreAuthorize("@permissionGuard.isActiveAdmin(authentication)")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Admin Warehouse Configuration", description = "Quản trị cấu hình Kho hàng, Khu vực danh mục, Kệ, Tầng, Ô lưu trữ (ADMIN)")
public class AdminWarehouseController {

    private final WarehouseConfigService configService;
    private final WarehouseService warehouseService;

    public AdminWarehouseController(WarehouseConfigService configService, WarehouseService warehouseService) {
        this.configService = configService;
        this.warehouseService = warehouseService;
    }

    @GetMapping
    @Operation(summary = "Danh sách toàn bộ kho hàng và chỉ số cấu hình")
    public ResponseEntity<ApiResponse<List<WarehouseSummaryDTO>>> listWarehouses() {
        return ResponseEntity.ok(ApiResponse.ok("Danh sách kho hàng", configService.listWarehouses()));
    }

    @PostMapping
    @Operation(summary = "Tạo mới một kho lưu ký")
    public ResponseEntity<ApiResponse<WarehouseSummaryDTO>> createWarehouse(
            @Valid @RequestBody WarehouseCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Tạo kho hàng thành công", configService.createWarehouse(principal.getId(), req)));
    }

    @PutMapping("/{warehouseId}")
    @Operation(summary = "Cập nhật thông tin hoặc trạng thái hoạt động kho hàng")
    public ResponseEntity<ApiResponse<WarehouseSummaryDTO>> updateWarehouse(
            @PathVariable String warehouseId,
            @Valid @RequestBody WarehouseUpdateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật kho hàng thành công", configService.updateWarehouse(principal.getId(), warehouseId, req)));
    }

    @PostMapping("/{warehouseId}/zones")
    @Operation(summary = "Tạo mới khu vực/gian hàng gắn danh mục sản phẩm trong kho")
    public ResponseEntity<ApiResponse<WarehouseZoneDTO>> createZone(
            @PathVariable String warehouseId,
            @Valid @RequestBody ZoneCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Tạo khu vực kho thành công", configService.createZone(principal.getId(), warehouseId, req)));
    }

    @PutMapping("/zones/{zoneId}")
    @Operation(summary = "Cập nhật khu vực kho hoặc danh mục được phép lưu trữ")
    public ResponseEntity<ApiResponse<WarehouseZoneDTO>> updateZone(
            @PathVariable String zoneId,
            @Valid @RequestBody ZoneUpdateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật khu vực kho thành công", configService.updateZone(principal.getId(), zoneId, req)));
    }

    @PostMapping("/zones/{zoneId}/locations")
    @Operation(summary = "Tạo mới một ô lưu trữ (Kệ / Tầng / Ô)")
    public ResponseEntity<ApiResponse<StorageLocationDTO>> createLocation(
            @PathVariable String zoneId,
            @Valid @RequestBody LocationCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Tạo ô lưu trữ thành công", configService.createLocation(principal.getId(), zoneId, req)));
    }

    @PostMapping("/zones/{zoneId}/locations/batch")
    @Operation(summary = "Tạo hàng loạt các tầng và ô lưu trữ cho một kệ")
    public ResponseEntity<ApiResponse<List<StorageLocationDTO>>> createLocationsBatch(
            @PathVariable String zoneId,
            @Valid @RequestBody LocationBatchCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Tạo hàng loạt ô lưu trữ thành công", configService.createLocationsBatch(principal.getId(), zoneId, req)));
    }

    @PatchMapping("/locations/{locationId}/status")
    @Operation(summary = "Cập nhật trạng thái ô lưu trữ (AVAILABLE / RESERVED / UNAVAILABLE)")
    public ResponseEntity<ApiResponse<StorageLocationDTO>> updateLocationStatus(
            @PathVariable String locationId,
            @Valid @RequestBody LocationStatusUpdateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái ô lưu trữ thành công", configService.updateLocationStatus(principal.getId(), locationId, req)));
    }

    @GetMapping("/audit-events")
    @Operation(summary = "Xem nhật ký kiểm toán toàn hệ thống kho WMS")
    public ResponseEntity<ApiResponse<PageResponseDTO<AuditEventDTO>>> getAuditEvents(
            @RequestParam(required = false) String warehouseId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Nhật ký kiểm toán kho", warehouseService.getAuditEvents(warehouseId, page, size)));
    }
}
