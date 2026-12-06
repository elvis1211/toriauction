package com.nexus.modules.order.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.order.dto.CartAddRequest;
import com.nexus.modules.order.dto.CartResponseDTO;
import com.nexus.modules.order.dto.CartUpdateRequest;
import com.nexus.modules.order.service.CartService;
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
@RequestMapping("/api/v1/buyer/cart")
@PreAuthorize("hasRole('BUYER') or hasRole('ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Buyer Cart", description = "Quản lý giỏ hàng lưu trữ bền vững trên PostgreSQL cho Người mua")
public class BuyerCartController {

    private final CartService cartService;

    public BuyerCartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    @Operation(summary = "Xem giỏ hàng hiện tại của Người mua", description = "Lấy danh sách sản phẩm trong giỏ hàng lưu tại PostgreSQL kèm trạng thái tồn kho và kiểm tra tính hợp lệ")
    public ResponseEntity<ApiResponse<CartResponseDTO>> getCart(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        CartResponseDTO cart = cartService.getCart(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Giỏ hàng của bạn", cart));
    }

    @PostMapping
    @Operation(summary = "Thêm sản phẩm vào giỏ hàng", description = "Thêm sản phẩm mua trực tiếp vào giỏ hàng và lưu vào cơ sở dữ liệu PostgreSQL")
    public ResponseEntity<ApiResponse<CartResponseDTO>> addToCart(
            @Valid @RequestBody CartAddRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        CartResponseDTO updatedCart = cartService.addToCart(principal.getId(), req);
        return ResponseEntity.ok(ApiResponse.ok("Đã thêm sản phẩm vào giỏ hàng", updatedCart));
    }

    @PutMapping("/items/{productId}")
    @Operation(summary = "Cập nhật số lượng vật phẩm trong giỏ", description = "Điều chỉnh số lượng đặt mua hoặc xóa nếu số lượng bằng 0")
    public ResponseEntity<ApiResponse<CartResponseDTO>> updateQuantity(
            @PathVariable String productId,
            @Valid @RequestBody CartUpdateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        CartResponseDTO updatedCart = cartService.updateQuantity(principal.getId(), productId, req.getQuantity());
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật giỏ hàng thành công", updatedCart));
    }

    @DeleteMapping("/items/{productId}")
    @Operation(summary = "Xóa sản phẩm khỏi giỏ hàng", description = "Loại bỏ sản phẩm khỏi giỏ hàng trong cơ sở dữ liệu PostgreSQL")
    public ResponseEntity<ApiResponse<CartResponseDTO>> removeFromCart(
            @PathVariable String productId,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        CartResponseDTO updatedCart = cartService.removeFromCart(principal.getId(), productId);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa sản phẩm khỏi giỏ hàng", updatedCart));
    }

    @DeleteMapping
    @Operation(summary = "Xóa toàn bộ giỏ hàng", description = "Dọn sạch các mặt hàng trong giỏ của người dùng")
    public ResponseEntity<ApiResponse<Void>> clearCart(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        cartService.clearCart(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Đã làm trống giỏ hàng", null));
    }
}
