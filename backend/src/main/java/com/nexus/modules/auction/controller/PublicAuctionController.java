package com.nexus.modules.auction.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.auction.domain.AuctionStatus;
import com.nexus.modules.auction.dto.AuctionResponseDTO;
import com.nexus.modules.auction.dto.BidResponseDTO;
import com.nexus.modules.auction.service.AuctionService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/auctions")
@Tag(name = "Public Auctions", description = "Xem danh sách và chi tiết các phiên đấu giá công khai")
public class PublicAuctionController {

    private final AuctionService auctionService;

    public PublicAuctionController(AuctionService auctionService) {
        this.auctionService = auctionService;
    }

    @GetMapping
    @Operation(summary = "Xem danh sách các phiên đấu giá công khai (lọc theo trạng thái)")
    public ResponseEntity<ApiResponse<List<AuctionResponseDTO>>> getAuctions(
            @RequestParam(required = false) AuctionStatus status,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        String currentUserId = principal != null ? principal.getId() : null;
        List<AuctionResponseDTO> list = auctionService.getAuctions(status, currentUserId);
        return ResponseEntity.ok(ApiResponse.ok("Danh sách phiên đấu giá", list));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Xem chi tiết phiên đấu giá, giá hiện tại và bước giá")
    public ResponseEntity<ApiResponse<AuctionResponseDTO>> getAuctionDetail(
            @PathVariable String id,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        String currentUserId = principal != null ? principal.getId() : null;
        AuctionResponseDTO detail = auctionService.getAuctionDetail(id, currentUserId);
        return ResponseEntity.ok(ApiResponse.ok("Chi tiết phiên đấu giá", detail));
    }

    @GetMapping("/{id}/bids")
    @Operation(summary = "Xem lịch sử các bước giá đã đặt (tên người đặt được che ẩn danh)")
    public ResponseEntity<ApiResponse<List<BidResponseDTO>>> getAuctionBids(
            @PathVariable String id,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        String currentUserId = principal != null ? principal.getId() : null;
        List<BidResponseDTO> bids = auctionService.getAuctionBids(id, currentUserId);
        return ResponseEntity.ok(ApiResponse.ok("Lịch sử trả giá", bids));
    }
}
