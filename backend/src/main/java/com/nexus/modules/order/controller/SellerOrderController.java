package com.nexus.modules.order.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.order.dto.OrderResponseDTO;
import com.nexus.modules.order.dto.PayoutResponseDTO;
import com.nexus.modules.order.dto.ReturnResponseDTO;
import com.nexus.modules.order.dto.SellerOrderActionRequest;
import com.nexus.modules.order.dto.ShipmentResponseDTO;
import com.nexus.modules.order.service.OrderService;
import com.nexus.modules.order.service.PayoutService;
import com.nexus.modules.order.service.ReturnRefundService;
import com.nexus.modules.order.service.ShippingService;
import com.nexus.security.SecurityUserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/seller/orders")
@PreAuthorize("hasRole('SELLER')")
public class SellerOrderController {

    private final OrderService orderService;
    private final ShippingService shippingService;
    private final ReturnRefundService returnRefundService;
    private final PayoutService payoutService;

    public SellerOrderController(
            OrderService orderService,
            ShippingService shippingService,
            ReturnRefundService returnRefundService,
            PayoutService payoutService
    ) {
        this.orderService = orderService;
        this.shippingService = shippingService;
        this.returnRefundService = returnRefundService;
        this.payoutService = payoutService;
    }

    @GetMapping
    public ApiResponse<List<OrderResponseDTO>> getSellerOrders(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        List<OrderResponseDTO> orders = orderService.getSellerOrders(principal.getId());
        return ApiResponse.ok("Danh sách đơn hàng bán của bạn", orders);
    }

    @GetMapping("/{id}")
    public ApiResponse<OrderResponseDTO> getSellerOrderDetail(
            @PathVariable String id, @AuthenticationPrincipal SecurityUserPrincipal principal) {
        return ApiResponse.ok("Chi tiết đơn bán", orderService.getOrderDetail(principal.getId(), id));
    }

    @PostMapping("/{id}/confirm")
    public ApiResponse<OrderResponseDTO> confirmOrder(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id,
            @Valid @RequestBody SellerOrderActionRequest req
    ) {
        OrderResponseDTO order = orderService.sellerConfirmOrder(principal.getId(), id, req);
        return ApiResponse.ok("Xử lý xác nhận đơn hàng thành công (BR-FP-01)", order);
    }

    @PostMapping("/{id}/shipment")
    public ApiResponse<ShipmentResponseDTO> createShipment(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id
    ) {
        ShipmentResponseDTO res = shippingService.createShippingLabel(principal.getId(), id, null);
        return ApiResponse.ok("Tạo mã vận đơn GHN thành công (SLA 48h/72h)", res);
    }

    @PostMapping("/{id}/shipment/sync")
    public ApiResponse<ShipmentResponseDTO> syncShipment(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id
    ) {
        ShipmentResponseDTO res = shippingService.syncShipmentStatus(principal.getId(), id, null);
        return ApiResponse.ok("Đồng bộ trạng thái vận đơn từ GHN thành công", res);
    }

    @PostMapping("/{id}/cancellation")
    public ApiResponse<OrderResponseDTO> processCancellation(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        boolean approve = Boolean.TRUE.equals(body.get("approve"));
        String reason = (String) body.get("reason");
        OrderResponseDTO order = orderService.processCancellation(principal.getId(), id, approve, reason);
        return ApiResponse.ok("Đã phản hồi yêu cầu hủy đơn hàng", order);
    }

    @GetMapping("/returns")
    public ApiResponse<List<ReturnResponseDTO>> getSellerReturns(@AuthenticationPrincipal SecurityUserPrincipal principal) {
        return ApiResponse.ok("Hồ sơ trả hàng về người bán", returnRefundService.getSellerReturns(principal.getId()));
    }

    @PostMapping("/returns/{returnId}/confirm-receipt")
    public ApiResponse<ReturnResponseDTO> confirmReturnReceipt(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String returnId
    ) {
        ReturnResponseDTO res = returnRefundService.confirmReturnReceipt(principal.getId(), returnId, null);
        return ApiResponse.ok("Xác nhận đã nhận hàng hoàn trả về kho người bán", res);
    }

    @GetMapping("/payouts")
    public ApiResponse<List<PayoutResponseDTO>> getSellerPayouts(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        List<PayoutResponseDTO> payouts = payoutService.getSellerPayouts(principal.getId());
        return ApiResponse.ok("Lịch sử giải ngân bán hàng của bạn", payouts);
    }
}
