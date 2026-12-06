package com.nexus.modules.product.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.product.domain.ProductModeration;
import com.nexus.modules.user.domain.Role;
import com.nexus.security.SecurityUserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.nexus.modules.product.dto.ProductResponseDTO;
import com.nexus.modules.product.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/products")
@Tag(name = "Public Product Catalog", description = "Xem và tìm kiếm sản phẩm trên sàn (Công khai)")
public class PublicProductController {

    private final ProductService productService;

    public PublicProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    @Operation(summary = "Xem danh sách sản phẩm công khai trên sàn (Chỉ hiển thị sản phẩm đã APPROVED)")
    public ResponseEntity<ApiResponse<Page<ProductResponseDTO>>> getPublicProducts(
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String condition,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<ProductResponseDTO> products = productService.searchPublicCatalog(categoryId, minPrice, maxPrice, search, condition, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Danh sách sản phẩm đang bán", products));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Xem chi tiết một sản phẩm công khai")
    public ResponseEntity<ApiResponse<ProductResponseDTO>> getProductById(@PathVariable("id") String id,
                               @AuthenticationPrincipal SecurityUserPrincipal principal) {
        ProductResponseDTO product = productService.getProductById(id);
        boolean privileged = principal != null && (principal.getId().equals(product.getSellerId())
                || principal.getRoles().contains(Role.STAFF) || principal.getRoles().contains(Role.ADMIN));
        if (!privileged && (product.getModeration() != ProductModeration.APPROVED || product.isPaused())) {
            throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy sản phẩm.");
        }
        return ResponseEntity.ok(ApiResponse.ok("Chi tiết sản phẩm", product));
    }
}
