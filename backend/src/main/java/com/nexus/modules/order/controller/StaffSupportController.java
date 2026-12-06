package com.nexus.modules.order.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.order.domain.ReturnRequest;
import com.nexus.modules.order.dto.OrderResponseDTO;
import com.nexus.modules.order.dto.ReturnResponseDTO;
import com.nexus.modules.order.service.OrderService;
import com.nexus.modules.order.repository.ReturnRequestRepository;
import com.nexus.modules.order.service.ReturnRefundService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/staff/support")
@PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Staff Support & Mediation", description = "Thẩm định yêu cầu trả hàng, khiếu nại và giám sát đơn hàng SLA")
public class StaffSupportController {

    private final ReturnRequestRepository returnRequestRepository;
    private final OrderService orderService;
    private final ReturnRefundService returnRefundService;

    public StaffSupportController(
            ReturnRequestRepository returnRequestRepository,
            OrderService orderService,
            ReturnRefundService returnRefundService
    ) {
        this.returnRequestRepository = returnRequestRepository;
        this.orderService = orderService;
        this.returnRefundService = returnRefundService;
    }

    @GetMapping("/returns")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'SUPPORT') or @permissionGuard.hasGroup(authentication, 'OPERATIONS') or hasRole('ADMIN')")
    @Operation(summary = "Danh sách yêu cầu trả hàng và khiếu nại")
    public ApiResponse<List<ReturnResponseDTO>> listReturnRequests() {
        List<ReturnResponseDTO> list = returnRequestRepository.findAll().stream()
                .sorted(Comparator.comparing(ReturnRequest::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(ReturnResponseDTO::fromEntity)
                .collect(Collectors.toList());
        return ApiResponse.ok("Danh sách yêu cầu trả hàng", list);
    }

    @PostMapping("/returns/{returnId}/review")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'SUPPORT')")
    @Operation(summary = "Support Staff duyệt hoặc từ chối yêu cầu trả hàng")
    public ApiResponse<ReturnResponseDTO> reviewReturnRequest(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String returnId,
            @RequestBody Map<String, Object> body
    ) {
        boolean approve = Boolean.TRUE.equals(body.get("approve"));
        String note = body.get("note") != null ? body.get("note").toString() : "";
        ReturnResponseDTO res = returnRefundService.reviewReturnRequest(principal.getId(), returnId, approve, note);
        return ApiResponse.ok(approve ? "Đã chấp thuận yêu cầu trả hàng" : "Đã từ chối yêu cầu trả hàng", res);
    }

    @GetMapping("/orders")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'SUPPORT') or @permissionGuard.hasGroup(authentication, 'OPERATIONS') or hasRole('ADMIN')")
    @Operation(summary = "Tra cứu danh sách đơn hàng phục vụ hỗ trợ và vận hành")
    public ApiResponse<List<OrderResponseDTO>> listAllOrders() {
        List<OrderResponseDTO> list = orderService.getStaffOrders();
        return ApiResponse.ok("Danh sách đơn hàng hệ thống", list);
    }
}
