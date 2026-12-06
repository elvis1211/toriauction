package com.nexus.modules.order.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.order.dto.*;
import com.nexus.modules.order.service.OrderService;
import com.nexus.modules.order.service.PaymentService;
import com.nexus.modules.order.service.ReturnRefundService;
import com.nexus.modules.order.service.ShippingService;
import org.springframework.beans.factory.annotation.Autowired;
import com.nexus.security.SecurityUserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/buyer/orders")
@PreAuthorize("hasRole('BUYER') or hasRole('ADMIN')")
public class BuyerOrderController {

    private final OrderService orderService;
    private final PaymentService paymentService;
    private final ReturnRefundService returnRefundService;
    @Autowired
    private ShippingService shippingService;
    @Autowired
    private com.nexus.modules.order.service.CheckoutShipping checkoutShipping;
    @Autowired
    private com.nexus.modules.order.shipping.GhnShippingProvider ghnShipping;

    public BuyerOrderController(
            OrderService orderService,
            PaymentService paymentService,
            ReturnRefundService returnRefundService
    ) {
        this.orderService = orderService;
        this.paymentService = paymentService;
        this.returnRefundService = returnRefundService;
    }

    @PostMapping("/checkout")
    public ApiResponse<OrderResponseDTO> checkoutFixedPrice(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @Valid @RequestBody CheckoutRequest req
    ) {
        OrderResponseDTO order = orderService.createFixedPriceOrder(principal.getId(), req, null);
        return ApiResponse.ok("Tạo đơn hàng mua trực tiếp thành công", order);
    }

    @GetMapping("/checkout/{key}")
    public ApiResponse<OrderResponseDTO> findCheckout(@AuthenticationPrincipal SecurityUserPrincipal principal,
                                                      @PathVariable String key) {
        return ApiResponse.ok("Đơn đã tạo", orderService.findCheckout(principal.getId(), key));
    }

    @PostMapping("/auction/{auctionId}/checkout")
    public ApiResponse<OrderResponseDTO> checkoutAuctionWinner(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String auctionId,
            @RequestBody(required = false) CheckoutRequest req
    ) {
        OrderResponseDTO order = orderService.createAuctionWinnerOrder(principal.getId(), auctionId, req);
        return ApiResponse.ok("Tạo đơn hàng người thắng đấu giá thành công", order);
    }

    @GetMapping
    public ApiResponse<List<OrderResponseDTO>> getMyOrders(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        List<OrderResponseDTO> orders = orderService.getBuyerOrders(principal.getId());
        return ApiResponse.ok("Danh sách đơn hàng của bạn", orders);
    }

    @PostMapping("/shipping-fee")
    public ApiResponse<ShippingFeeQuoteResponseDTO> estimateShippingFee(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @RequestBody(required = false) ShippingFeeQuoteRequestDTO req
    ) {
        ShippingFeeQuoteResponseDTO quote;
        if (req != null && (req.getBuyerAddressId() != null || req.getItems() != null)
                && req.getFromDistrictId() == null && req.getFromWardCode() == null) {
            quote = checkoutShipping.quote(principal.getId(), req.getBuyerAddressId(), req.getItems()).fee();
        } else {
            quote = shippingService.estimateShippingFee(req != null ? req : new ShippingFeeQuoteRequestDTO());
        }
        return ApiResponse.ok(quote.getMessage(), quote);
    }

    @GetMapping("/shipping-addresses/{level}")
    public ApiResponse<List<com.nexus.modules.order.shipping.GhnShippingProvider.AddressOption>> shippingAddresses(
            @PathVariable String level, @RequestParam(required = false) Integer parentId) {
        return ApiResponse.ok("Danh mục địa chỉ GHN", ghnShipping.addressOptions(level, parentId));
    }

    @GetMapping("/{id}")
    public ApiResponse<OrderResponseDTO> getOrderDetail(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id
    ) {
        OrderResponseDTO order = orderService.getOrderDetail(principal.getId(), id);
        return ApiResponse.ok("Chi tiết đơn hàng", order);
    }

    @PostMapping("/{id}/vnpay-init")
    public ApiResponse<VNPayInitResponseDTO> initVNPayPayment(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id,
            HttpServletRequest request
    ) {
        String clientIp = request.getRemoteAddr();
        VNPayInitResponseDTO res = paymentService.initiateVNPayPayment(principal.getId(), id, clientIp, null);
        return ApiResponse.ok("Khởi tạo liên kết thanh toán VNPAY thành công", res);
    }

    @PostMapping("/vnpay-return/verify")
    public ApiResponse<VNPayReturnVerifyDTO> verifyVNPayReturn(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @RequestBody Map<String, String> queryParams
    ) {
        VNPayReturnVerifyDTO res = paymentService.verifyVNPayReturn(principal.getId(), queryParams, null);
        return ApiResponse.ok(res.getMessage(), res);
    }

    @PostMapping("/{id}/cancel")
    public ApiResponse<OrderResponseDTO> cancelPreHandover(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id,
            @RequestBody Map<String, String> body
    ) {
        String reason = body.getOrDefault("reason", "Người mua yêu cầu hủy đơn trước khi giao");
        OrderResponseDTO order = orderService.requestCancellationPreHandover(principal.getId(), id, reason);
        return ApiResponse.ok("Đã gửi yêu cầu hủy đơn hàng trước bàn giao (BR-CAN-01)", order);
    }

    @PostMapping("/{id}/returns")
    public ApiResponse<ReturnResponseDTO> submitReturn(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id,
            @Valid @RequestBody ReturnCreateRequest req
    ) {
        ReturnResponseDTO res = returnRefundService.submitReturnRequest(principal.getId(), id, req, null);
        return ApiResponse.ok("Đã tạo yêu cầu khiếu nại đổi trả thành công (BR-RET-01)", res);
    }

    @GetMapping("/returns")
    public ApiResponse<List<ReturnResponseDTO>> getMyReturns(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        List<ReturnResponseDTO> list = returnRefundService.getBuyerReturns(principal.getId());
        return ApiResponse.ok("Danh sách yêu cầu đổi trả", list);
    }
}
