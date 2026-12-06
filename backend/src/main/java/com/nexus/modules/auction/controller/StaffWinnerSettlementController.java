package com.nexus.modules.auction.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.auction.domain.WinnerPaymentObligation;
import com.nexus.modules.auction.dto.WinnerPaymentResponseDTO;
import com.nexus.modules.auction.repository.WinnerPaymentObligationRepository;
import com.nexus.modules.auction.service.AuctionService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/staff/finance/auctions")
@PreAuthorize("hasRole('STAFF') or hasRole('ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Staff Winner Settlement", description = "Quản lý quyết toán người thắng và xử lý chế tài bùng cọc theo BR-REP-01")
public class StaffWinnerSettlementController {

    private final AuctionService auctionService;
    private final WinnerPaymentObligationRepository obligationRepository;

    public StaffWinnerSettlementController(AuctionService auctionService, WinnerPaymentObligationRepository obligationRepository) {
        this.auctionService = auctionService;
        this.obligationRepository = obligationRepository;
    }

    @GetMapping("/obligations")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'FINANCE') or @permissionGuard.hasGroup(authentication, 'AUCTION') or hasRole('ADMIN')")
    @Operation(summary = "Danh sách nghĩa vụ thanh toán 24 giờ của người thắng đấu giá")
    public ResponseEntity<ApiResponse<List<WinnerPaymentObligation>>> getWinnerObligations() {
        List<WinnerPaymentObligation> list = obligationRepository.findAll().stream()
                .sorted(Comparator.comparing(WinnerPaymentObligation::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.ok("Danh sách nghĩa vụ thanh toán đấu giá", list));
    }

    @PostMapping("/{id}/winner-payment")
    @PreAuthorize("@permissionGuard.can(authentication, 'DEPOSIT_MANAGE')")
    @Operation(summary = "Xác nhận Winner hoàn tất thanh toán phần tiền còn lại trong hạn 24 giờ")
    public ResponseEntity<ApiResponse<WinnerPaymentResponseDTO>> confirmWinnerPayment(
            @PathVariable String id,
            @RequestParam BigDecimal amount,
            @RequestParam(required = false) String note,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        WinnerPaymentResponseDTO result = auctionService.recordWinnerPayment(principal.getId(), id, amount, note);
        return ResponseEntity.ok(ApiResponse.ok("Xác nhận thanh toán Winner thành công", result));
    }

    @PostMapping("/{id}/forfeit-default")
    @PreAuthorize("@permissionGuard.can(authentication, 'DEPOSIT_MANAGE')")
    @Operation(summary = "Xử lý chế tài Winner bùng cọc quá hạn 24 giờ (tịch thu cọc: 70% Seller, 30% Sàn; trừ 20 điểm uy tín)")
    public ResponseEntity<ApiResponse<WinnerPaymentResponseDTO>> processWinnerDefault(
            @PathVariable String id,
            @RequestParam(required = false) String note,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        WinnerPaymentResponseDTO result = auctionService.processWinnerDefault(principal.getId(), id, note, null);
        return ResponseEntity.ok(ApiResponse.ok("Xử lý chế tài bùng cọc thành công", result));
    }
}
