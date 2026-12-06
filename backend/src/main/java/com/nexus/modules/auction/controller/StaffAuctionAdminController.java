package com.nexus.modules.auction.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.auction.dto.AuctionCancelRequest;
import com.nexus.modules.auction.dto.AuctionCreateRequest;
import com.nexus.modules.auction.dto.AuctionResponseDTO;
import com.nexus.modules.auction.service.AuctionService;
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
@RequestMapping("/api/v1/staff/auction")
@PreAuthorize("hasRole('STAFF') or hasRole('ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Staff Auction Administration", description = "Quản lý phiên đấu giá: Lập lịch, Kích hoạt, Đóng phiên và Hủy phiên có kiểm soát")
public class StaffAuctionAdminController {

    private final AuctionService auctionService;

    public StaffAuctionAdminController(AuctionService auctionService) {
        this.auctionService = auctionService;
    }

    @PostMapping("/events/schedule")
    @PreAuthorize("@permissionGuard.can(authentication, 'AUCTION_SCHEDULE_MANAGE')")
    @Operation(summary = "Lập lịch phiên đấu giá mới từ hồ sơ ký gửi đã đạt chuẩn Scheduling Guard")
    public ResponseEntity<ApiResponse<AuctionResponseDTO>> scheduleAuction(
            @Valid @RequestBody AuctionCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        AuctionResponseDTO created = auctionService.scheduleAuction(principal.getId(), req);
        return ResponseEntity.ok(ApiResponse.ok("Lập lịch phiên đấu giá thành công", created));
    }

    @PostMapping("/{id}/activate")
    @PreAuthorize("@permissionGuard.can(authentication, 'AUCTION_SCHEDULE_MANAGE')")
    @Operation(summary = "Kích hoạt phiên đấu giá sang trạng thái LIVE để bắt đầu nhận cọc và đặt giá")
    public ResponseEntity<ApiResponse<AuctionResponseDTO>> activateAuction(
            @PathVariable String id,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        AuctionResponseDTO activated = auctionService.activateAuction(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Kích hoạt phiên đấu giá thành công", activated));
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("@permissionGuard.can(authentication, 'AUCTION_SCHEDULE_MANAGE')")
    @Operation(summary = "Đóng phiên đấu giá khi hết giờ (kiểm tra Reserve Price, xác định Winner hoặc UNSOLD)")
    public ResponseEntity<ApiResponse<AuctionResponseDTO>> closeAuction(
            @PathVariable String id
    ) {
        AuctionResponseDTO closed = auctionService.closeAuction(id, null);
        return ResponseEntity.ok(ApiResponse.ok("Đóng phiên đấu giá thành công", closed));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("@permissionGuard.can(authentication, 'AUCTION_CANCEL')")
    @Operation(summary = "Hủy phiên đấu giá do vi phạm quy chế (bắt buộc lý do >= 10 ký tự và bằng chứng)")
    public ResponseEntity<ApiResponse<AuctionResponseDTO>> cancelAuction(
            @PathVariable String id,
            @Valid @RequestBody AuctionCancelRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        AuctionResponseDTO cancelled = auctionService.cancelAuction(principal.getId(), id, req);
        return ResponseEntity.ok(ApiResponse.ok("Hủy phiên đấu giá thành công", cancelled));
    }
}
