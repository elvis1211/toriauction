package com.nexus.modules.consignment.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.consignment.dto.*;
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

import java.util.List;

@RestController
@RequestMapping("/api/v1/seller/consignment-requests")
@PreAuthorize("hasRole('SELLER')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Seller Consignment Management", description = "Quản lý hồ sơ ký gửi đấu giá Online & Premium của Người bán")
public class SellerConsignmentController {

    private final ConsignmentService consignmentService;

    public SellerConsignmentController(ConsignmentService consignmentService) {
        this.consignmentService = consignmentService;
    }

    @GetMapping
    @Operation(summary = "Xem danh sách hồ sơ ký gửi đấu giá của Người bán")
    public ResponseEntity<ApiResponse<List<ConsignmentResponseDTO>>> getMyRequests(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        List<ConsignmentResponseDTO> list = consignmentService.getSellerConsignmentRequests(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Danh sách hồ sơ ký gửi đấu giá", list));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Xem chi tiết hồ sơ ký gửi đấu giá kèm đề xuất định giá")
    public ResponseEntity<ApiResponse<ConsignmentResponseDTO>> getRequestDetail(
            @PathVariable String id,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ConsignmentResponseDTO detail = consignmentService.getConsignmentRequestById(id, principal.getId(), false);
        return ResponseEntity.ok(ApiResponse.ok("Chi tiết hồ sơ ký gửi đấu giá", detail));
    }

    @GetMapping("/{id}/proposals")
    @Operation(summary = "Xem lịch sử các phiên bản đề xuất định giá (Proposal Versioning)")
    public ResponseEntity<ApiResponse<List<ProposalResponseDTO>>> getProposals(
            @PathVariable String id
    ) {
        List<ProposalResponseDTO> list = consignmentService.getProposalsByRequestId(id);
        return ResponseEntity.ok(ApiResponse.ok("Lịch sử đề xuất định giá", list));
    }

    @PostMapping("/{id}/proposals/{proposalId}/accept")
    @Operation(summary = "Người bán chấp thuận đề xuất định giá (Seller Consent)")
    public ResponseEntity<ApiResponse<ConsignmentResponseDTO>> acceptProposal(
            @PathVariable String id,
            @PathVariable String proposalId,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ConsignmentResponseDTO updated = consignmentService.respondToProposal(principal.getId(), id, proposalId, true, null);
        return ResponseEntity.ok(ApiResponse.ok("Đã chấp thuận đề xuất định giá thành công", updated));
    }

    @PostMapping("/{id}/proposals/{proposalId}/reject")
    @Operation(summary = "Người bán yêu cầu điều chỉnh đề xuất định giá kèm lý do (Request Revision)")
    public ResponseEntity<ApiResponse<ConsignmentResponseDTO>> rejectProposal(
            @PathVariable String id,
            @PathVariable String proposalId,
            @Valid @RequestBody ProposalFeedbackRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ConsignmentResponseDTO updated = consignmentService.respondToProposal(principal.getId(), id, proposalId, false, req.getFeedback());
        return ResponseEntity.ok(ApiResponse.ok("Đã gửi yêu cầu điều chỉnh đề xuất thành công", updated));
    }

    @PostMapping("/{id}/inbound-shipment")
    @Operation(summary = "Người bán cung cấp mã vận đơn gửi hiện vật về kho Premium (Inbound Shipment)")
    public ResponseEntity<ApiResponse<ConsignmentResponseDTO>> submitInboundShipment(
            @PathVariable String id,
            @Valid @RequestBody InboundShipmentRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ConsignmentResponseDTO updated = consignmentService.registerInboundShipment(principal.getId(), id, req);
        return ResponseEntity.ok(ApiResponse.ok("Đã ghi nhận thông tin gửi hàng thành công", updated));
    }
}
