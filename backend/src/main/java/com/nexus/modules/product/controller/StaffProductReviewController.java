package com.nexus.modules.product.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.product.dto.ProductResponseDTO;
import com.nexus.modules.product.dto.ProductReviewRequest;
import com.nexus.modules.product.dto.ProductRevisionDTO;
import com.nexus.modules.product.service.ProductService;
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
@RequestMapping("/api/v1/staff/products")
@PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Staff Product Moderation", description = "Quy trình kiểm duyệt sản phẩm và bản chỉnh sửa (Review Staff)")
public class StaffProductReviewController {

    private final ProductService productService;

    public StaffProductReviewController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/tasks/{taskId}/subject")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'REVIEW') or hasRole('ADMIN')")
    public ApiResponse<ProductResponseDTO> getReviewSubject(@PathVariable String taskId) {
        return ApiResponse.ok("Thông tin hiện vật cần kiểm duyệt", productService.getReviewSubject(taskId));
    }

    @PostMapping("/tasks/{taskId}/review")
    @PreAuthorize("@permissionGuard.can(authentication, 'PRODUCT_REVIEW_APPROVE')")
    @Operation(summary = "Kiểm duyệt sản phẩm mới (Phê duyệt hoặc Từ chối kèm lý do)")
    public ResponseEntity<ApiResponse<ProductResponseDTO>> reviewProduct(
            @PathVariable String taskId,
            @Valid @RequestBody ProductReviewRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal staffPrincipal
    ) {
        ProductResponseDTO reviewed = productService.reviewProduct(taskId, staffPrincipal.getId(), req);
        String msg = "APPROVE".equalsIgnoreCase(req.getAction())
                ? "Phê duyệt sản phẩm thành công. Sản phẩm đã sẵn sàng mở bán trên sàn."
                : "Đã từ chối duyệt sản phẩm.";
        return ResponseEntity.ok(ApiResponse.ok(msg, reviewed));
    }

    @PostMapping("/tasks/{taskId}/review-revision")
    @PreAuthorize("@permissionGuard.can(authentication, 'PRODUCT_REVISION_REVIEW')")
    @Operation(summary = "Kiểm duyệt bản cập nhật thông tin sản phẩm (BR-MOD-02)")
    public ResponseEntity<ApiResponse<ProductRevisionDTO>> reviewRevision(
            @PathVariable String taskId,
            @Valid @RequestBody ProductReviewRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal staffPrincipal
    ) {
        ProductRevisionDTO reviewed = productService.reviewRevision(taskId, staffPrincipal.getId(), req);
        String msg = "APPROVE".equalsIgnoreCase(req.getAction())
                ? "Phê duyệt bản cập nhật thành công. Thông tin mới đã được cập nhật nguyên tử lên sàn."
                : "Đã từ chối bản cập nhật. Sản phẩm hiện tại trên sàn vẫn giữ nguyên.";
        return ResponseEntity.ok(ApiResponse.ok(msg, reviewed));
    }
}
