package com.nexus.modules.auction.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.auction.domain.WalletTransactionType;
import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import com.nexus.modules.auction.dto.*;
import com.nexus.modules.auction.service.AuctionService;
import com.nexus.modules.auction.service.WalletService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/buyer")
@PreAuthorize("hasAnyRole('BUYER', 'SELLER', 'ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Buyer Auction Actions", description = "Các thao tác đặt cọc, trả giá thủ công và mua ngay của Người mua")
public class BuyerAuctionController {

    private final AuctionService auctionService;
    private final WalletService walletService;

    public BuyerAuctionController(AuctionService auctionService, WalletService walletService) {
        this.auctionService = auctionService;
        this.walletService = walletService;
    }

    @PostMapping("/auctions/{id}/deposit")
    @Operation(summary = "Đặt cọc tham gia đấu giá (khóa đúng 10% giá khởi điểm trong ví cá nhân)")
    public ResponseEntity<ApiResponse<DepositResponseDTO>> lockDeposit(
            @PathVariable String id,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        DepositResponseDTO deposit = auctionService.lockDeposit(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Đặt cọc tham gia phiên đấu giá thành công", deposit));
    }

    @PostMapping("/auctions/{id}/bids")
    @PreAuthorize("hasRole('BUYER')")
    @Operation(summary = "Đặt giá thủ công (Manual Bidding, tuân thủ bước giá và Anti-sniping 10m/3m)")
    public ResponseEntity<ApiResponse<BidResponseDTO>> placeBid(
            @PathVariable String id,
            @Valid @RequestBody BidCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        BidResponseDTO bid = auctionService.placeManualBid(principal.getId(), id, req, null);
        return ResponseEntity.ok(ApiResponse.ok("Đặt giá thành công", bid));
    }

    @PostMapping("/auctions/{id}/buy-now")
    @Operation(summary = "Mua ngay (Buy Now - đóng phiên tức thì và xác lập Winner)")
    public ResponseEntity<ApiResponse<AuctionResponseDTO>> buyNow(
            @PathVariable String id,
            @RequestBody(required = false) BuyNowRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        AuctionResponseDTO result = auctionService.buyNow(principal.getId(), id, req != null ? req : new BuyNowRequest(true), null);
        return ResponseEntity.ok(ApiResponse.ok("Mua ngay thành công, phiên đấu giá đã kết thúc", result));
    }

    @GetMapping("/wallet")
    @Operation(summary = "Xem thông tin số dư ví khả dụng và số dư tạm khóa của cá nhân")
    public ResponseEntity<ApiResponse<WalletResponseDTO>> getWallet(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        WalletResponseDTO wallet = walletService.getWalletDTO(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Thông tin ví cá nhân", wallet));
    }

    @PostMapping("/wallet/topup")
    @PreAuthorize("hasRole('BUYER')")
    @Operation(summary = "Nạp tiền vào ví cá nhân (Mô phỏng nạp tiền phục vụ kiểm thử luồng cọc)")
    public ResponseEntity<ApiResponse<WalletResponseDTO>> topup(
            @RequestParam BigDecimal amount,
            @RequestParam(required = false) String referenceId,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        walletService.topup(principal.getId(), amount, referenceId);
        WalletResponseDTO updated = walletService.getWalletDTO(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Nạp tiền vào ví thành công", updated));
    }

    public record HistoryPage<T>(List<T> content, int page, int totalPages, long totalElements) {
        static <T> HistoryPage<T> from(Page<T> result) {
            return new HistoryPage<>(result.getContent(), result.getNumber(), result.getTotalPages(), result.getTotalElements());
        }
    }

    public record WalletEntry(String id, WalletTransactionType type, BigDecimal amount, BigDecimal availableDelta,
                              BigDecimal lockedDelta, String currency, Instant createdAt) {}

    @GetMapping("/wallet/transactions")
    @PreAuthorize("hasRole('BUYER')")
    public ApiResponse<HistoryPage<WalletEntry>> getWalletTransactions(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "25") int size,
            @AuthenticationPrincipal SecurityUserPrincipal principal) {
        var transactions = walletService.getTransactions(principal.getId(), historyPage(page, size))
                .map(tx -> new WalletEntry(tx.getId(), tx.getType(), tx.getAmount(), tx.getAvailableDelta(),
                        tx.getLockedDelta(), "VND", tx.getCreatedAt()));
        return ApiResponse.ok(HistoryPage.from(transactions));
    }

    @GetMapping("/deposits")
    @PreAuthorize("hasRole('BUYER')")
    public ApiResponse<HistoryPage<DepositResponseDTO>> getBuyerDeposits(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "25") int size,
            @AuthenticationPrincipal SecurityUserPrincipal principal) {
        return ApiResponse.ok(HistoryPage.from(auctionService.getBuyerDeposits(principal.getId(), historyPage(page, size))));
    }

    private static PageRequest historyPage(int page, int size) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Trang không hợp lệ. Mỗi trang có từ 1 đến 100 bản ghi.");
        }
        return PageRequest.of(page, size);
    }
}
