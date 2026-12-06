package com.nexus.modules.consignment.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.consignment.dto.ConsignmentResponseDTO;
import com.nexus.modules.consignment.service.ConsignmentService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/staff/finance")
@PreAuthorize("hasRole('STAFF') or hasRole('ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Staff Finance Management", description = "Xác nhận đối soát và thu phí dịch vụ ký gửi")
public class StaffFinanceController {

    private final ConsignmentService consignmentService;

    public StaffFinanceController(ConsignmentService consignmentService) {
        this.consignmentService = consignmentService;
    }

    @PostMapping("/consignment-requests/{id}/fee-payment")
    @PreAuthorize("@permissionGuard.can(authentication, 'PAYMENT_RECONCILE')")
    @Operation(summary = "Xác nhận thanh toán phí dịch vụ ký gửi (FINANCE Staff hoặc Test-only Fixture)")
    public ResponseEntity<ApiResponse<ConsignmentResponseDTO>> recordFeePayment(
            @PathVariable String id,
            @RequestParam(required = false, defaultValue = "0") BigDecimal amount,
            @RequestParam(required = false) String note,
            @RequestParam(required = false, defaultValue = "false") boolean testFixture,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ConsignmentResponseDTO updated = consignmentService.recordServiceFeePayment(
                principal != null ? principal.getId() : "system-test",
                id,
                amount,
                note,
                testFixture
        );
        return ResponseEntity.ok(ApiResponse.ok("Ghi nhận thanh toán phí dịch vụ thành công", updated));
    }
}
