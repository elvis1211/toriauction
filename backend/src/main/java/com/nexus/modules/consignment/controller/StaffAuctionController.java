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
@RequestMapping("/api/v1/staff/auction")
@PreAuthorize("hasRole('STAFF') or hasRole('ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Staff Auction Workspace", description = "Không gian làm việc của chuyên viên AUCTION: Thẩm định giá, Proposal Versioning, Biên tập Premium và Kiểm tra Scheduling")
public class StaffAuctionController {

    private final ConsignmentService consignmentService;

    public StaffAuctionController(ConsignmentService consignmentService) {
        this.consignmentService = consignmentService;
    }

    @GetMapping("/consignment-requests")
    @Operation(summary = "Xem toàn bộ hồ sơ ký gửi đấu giá cần thẩm định hoặc điều phối")
    public ResponseEntity<ApiResponse<List<ConsignmentResponseDTO>>> getAllRequests() {
        List<ConsignmentResponseDTO> list = consignmentService.getAllConsignmentRequestsForStaff();
        return ResponseEntity.ok(ApiResponse.ok("Danh sách hồ sơ ký gửi", list));
    }

    @GetMapping("/consignment-requests/{id}")
    @Operation(summary = "Xem chi tiết hồ sơ ký gửi cho chuyên viên thẩm định")
    public ResponseEntity<ApiResponse<ConsignmentResponseDTO>> getRequestDetail(
            @PathVariable String id,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ConsignmentResponseDTO detail = consignmentService.getConsignmentRequestById(id, principal.getId(), true);
        return ResponseEntity.ok(ApiResponse.ok("Chi tiết hồ sơ ký gửi", detail));
    }

    @PostMapping("/consignment-requests/{id}/proposals")
    @PreAuthorize("@permissionGuard.can(authentication, 'CONSIGNMENT_APPRAISE')")
    @Operation(summary = "Chuyên viên AUCTION tạo/cập nhật Đề xuất thẩm định giá có version (Starting Price, Reserve Price, 10% Deposit)")
    public ResponseEntity<ApiResponse<ProposalResponseDTO>> createProposal(
            @PathVariable String id,
            @Valid @RequestBody ProposalCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ProposalResponseDTO proposal = consignmentService.createAppraisalProposal(principal.getId(), id, req);
        return ResponseEntity.ok(ApiResponse.ok("Tạo đề xuất thẩm định giá v" + proposal.getVersionNumber() + " thành công", proposal));
    }

    @GetMapping("/consignment-requests/{id}/proposals")
    @Operation(summary = "Xem toàn bộ lịch sử các phiên bản đề xuất thẩm định")
    public ResponseEntity<ApiResponse<List<ProposalResponseDTO>>> getProposals(
            @PathVariable String id
    ) {
        List<ProposalResponseDTO> list = consignmentService.getProposalsByRequestId(id);
        return ResponseEntity.ok(ApiResponse.ok("Lịch sử đề xuất thẩm định", list));
    }

    @PostMapping("/consignment-requests/{id}/premium-content")
    @PreAuthorize("@permissionGuard.can(authentication, 'PREMIUM_CONTENT_EDIT')")
    @Operation(summary = "Chuyên viên AUCTION biên tập tiêu đề & mô tả studio đặc quyền cho sản phẩm Premium đã lưu kho")
    public ResponseEntity<ApiResponse<ConsignmentResponseDTO>> updatePremiumContent(
            @PathVariable String id,
            @Valid @RequestBody PremiumContentRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ConsignmentResponseDTO updated = consignmentService.updatePremiumContent(principal.getId(), id, req);
        return ResponseEntity.ok(ApiResponse.ok("Biên tập nội dung Premium thành công", updated));
    }

    @GetMapping("/consignment-requests/{id}/scheduling-eligibility")
    @Operation(summary = "Kiểm tra điều kiện hợp lệ để lập lịch đấu giá (Scheduling Guards)")
    public ResponseEntity<ApiResponse<SchedulingEligibilityDTO>> checkScheduling(
            @PathVariable String id
    ) {
        SchedulingEligibilityDTO result = consignmentService.checkSchedulingEligibility(id);
        return ResponseEntity.ok(ApiResponse.ok("Kết quả kiểm tra điều kiện lập lịch", result));
    }
}
