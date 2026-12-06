package com.nexus.modules.order.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.order.dto.ReturnResponseDTO;
import com.nexus.modules.order.dto.ShipmentResponseDTO;
import com.nexus.modules.order.service.ReturnRefundService;
import com.nexus.modules.order.service.ShippingService;
import com.nexus.security.SecurityUserPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/staff/operations")
@PreAuthorize("hasRole('STAFF')")
public class StaffOperationsShippingController {

    private final ShippingService shippingService;
    private final ReturnRefundService returnRefundService;

    public StaffOperationsShippingController(
            ShippingService shippingService,
            ReturnRefundService returnRefundService
    ) {
        this.shippingService = shippingService;
        this.returnRefundService = returnRefundService;
    }

    @PostMapping("/orders/{id}/shipment")
    @PreAuthorize("@permissionGuard.can(authentication, 'SHIPMENT_CREATE')")
    public ApiResponse<ShipmentResponseDTO> createPremiumShipment(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id
    ) {
        ShipmentResponseDTO res = shippingService.createShippingLabel(principal.getId(), id, null);
        return ApiResponse.ok("OPERATIONS Staff xuất kho và tạo vận đơn GHN cho gói PREMIUM thành công", res);
    }

    @PostMapping("/orders/{id}/shipment/sync")
    @PreAuthorize("@permissionGuard.can(authentication, 'SHIPMENT_CREATE') or @permissionGuard.hasGroup(authentication, 'OPERATIONS')")
    public ApiResponse<ShipmentResponseDTO> syncPremiumShipment(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id
    ) {
        ShipmentResponseDTO res = shippingService.syncShipmentStatus(principal.getId(), id, null);
        return ApiResponse.ok("Đồng bộ trạng thái vận đơn GHN thành công", res);
    }

    @PostMapping("/returns/{returnId}/confirm-receipt")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_RETURN_RECEIVE')")
    public ApiResponse<ReturnResponseDTO> confirmWarehouseReturnReceipt(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String returnId
    ) {
        ReturnResponseDTO res = returnRefundService.confirmReturnReceipt(principal.getId(), returnId, null);
        return ApiResponse.ok("OPERATIONS Staff xác nhận nhận hàng hoàn về kho vật lý Akatsuki", res);
    }
}
