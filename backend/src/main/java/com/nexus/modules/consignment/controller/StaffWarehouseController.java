package com.nexus.modules.consignment.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.consignment.dto.WarehouseReceiptCreateRequest;
import com.nexus.modules.consignment.dto.WarehouseReceiptResponseDTO;
import com.nexus.modules.consignment.service.ConsignmentService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/staff/operations")
@PreAuthorize("hasRole('STAFF') or hasRole('ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Staff Warehouse Operations", description = "Nghiệp vụ tiếp nhận kho vật lý và nghiệm thu lưu ký Akatsuki")
public class StaffWarehouseController {

    private final ConsignmentService consignmentService;

    public StaffWarehouseController(ConsignmentService consignmentService) {
        this.consignmentService = consignmentService;
    }

    @PostMapping("/warehouse-receipts/{consignmentRequestId}")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_RECEIVE')")
    @Operation(summary = "Chuyên viên OPERATIONS lập biên bản nghiệm thu nhập kho vật lý (Warehouse Receipt)")
    public ResponseEntity<ApiResponse<WarehouseReceiptResponseDTO>> createReceipt(
            @PathVariable String consignmentRequestId,
            @Valid @RequestBody WarehouseReceiptCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        WarehouseReceiptResponseDTO receipt = consignmentService.createWarehouseReceipt(principal.getId(), consignmentRequestId, req);
        return ResponseEntity.ok(ApiResponse.ok("Lập biên bản nhập kho thành công", receipt));
    }

    @GetMapping("/warehouse-receipts/{consignmentRequestId}")
    @Operation(summary = "Xem thông tin biên bản nhập kho của hồ sơ ký gửi")
    public ResponseEntity<ApiResponse<WarehouseReceiptResponseDTO>> getReceipt(
            @PathVariable String consignmentRequestId
    ) {
        WarehouseReceiptResponseDTO receipt = consignmentService.getWarehouseReceipt(consignmentRequestId);
        return ResponseEntity.ok(ApiResponse.ok("Thông tin biên bản nhập kho", receipt));
    }
}
