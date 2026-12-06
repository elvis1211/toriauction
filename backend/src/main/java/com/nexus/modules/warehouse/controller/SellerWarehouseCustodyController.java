package com.nexus.modules.warehouse.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.warehouse.dto.WarehouseResponseDTOs.SellerCustodyViewDTO;
import com.nexus.modules.warehouse.service.WarehouseService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/seller/consignment-requests")
@PreAuthorize("hasRole('SELLER')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Seller Consignment Custody", description = "Theo dõi tiến độ lưu ký và ảnh kiểm định được phép chia sẻ cho Người bán")
public class SellerWarehouseCustodyController {

    private final WarehouseService warehouseService;

    public SellerWarehouseCustodyController(WarehouseService warehouseService) {
        this.warehouseService = warehouseService;
    }

    @GetMapping("/{consignmentRequestId}/warehouse-custody")
    @Operation(summary = "Xem tiến độ lưu ký kho và ảnh kiểm định được phép của hồ sơ ký gửi thuộc quyền sở hữu")
    public ResponseEntity<ApiResponse<SellerCustodyViewDTO>> getOwnCustodyView(
            @PathVariable String consignmentRequestId,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Thông tin lưu ký hiện vật",
                warehouseService.getSellerCustodyView(principal.getId(), consignmentRequestId)
        ));
    }
}
