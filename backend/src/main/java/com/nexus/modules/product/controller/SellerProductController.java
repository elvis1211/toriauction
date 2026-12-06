package com.nexus.modules.product.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.consignment.domain.ConsignmentServiceType;
import com.nexus.modules.consignment.dto.ConsignmentCreateRequest;
import com.nexus.modules.consignment.dto.ConsignmentResponseDTO;
import com.nexus.modules.consignment.service.ConsignmentService;
import com.nexus.modules.product.domain.ProductKind;
import com.nexus.modules.product.dto.*;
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

import java.util.List;

@RestController
@RequestMapping("/api/v1/seller/products")
@PreAuthorize("hasRole('SELLER')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Seller Product & Inventory", description = "Quản lý sản phẩm và 2 kho độc lập của Người bán")
public class SellerProductController {

    private final ProductService productService;
    private final ConsignmentService consignmentService;

    public SellerProductController(ProductService productService, ConsignmentService consignmentService) {
        this.productService = productService;
        this.consignmentService = consignmentService;
    }

    @PostMapping
    @Operation(summary = "Đăng ký sản phẩm mới (Kho bán trực tiếp hoặc Kho ký gửi)")
    public ResponseEntity<ApiResponse<ProductResponseDTO>> createProduct(
            @Valid @RequestBody ProductCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ProductResponseDTO created = productService.createProduct(principal.getId(), req);
        return ResponseEntity.ok(ApiResponse.ok("Tạo sản phẩm thành công. Đã gửi hồ sơ vào hàng đợi kiểm duyệt.", created));
    }

    @GetMapping("/inventory")
    @Operation(summary = "Xem tồn kho sản phẩm theo kho độc lập (FIXED hoặc CONSIGNMENT)")
    public ResponseEntity<ApiResponse<List<ProductInventoryDTO>>> getInventory(
            @RequestParam(required = false) ProductKind kind,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        List<ProductInventoryDTO> inventory = productService.getSellerInventory(principal.getId(), kind);
        return ResponseEntity.ok(ApiResponse.ok("Danh sách tồn kho người bán", inventory));
    }

    @PutMapping("/{id}/resubmit")
    @Operation(summary = "Chỉnh sửa và gửi duyệt lại sản phẩm bị từ chối")
    public ResponseEntity<ApiResponse<ProductResponseDTO>> resubmitRejectedProduct(
            @PathVariable String id,
            @Valid @RequestBody ProductCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ProductResponseDTO updated = productService.resubmitRejectedProduct(principal.getId(), id, req);
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật hồ sơ sản phẩm và gửi vào hàng đợi kiểm duyệt lại.", updated));
    }

    @PostMapping("/{id}/revision")
    @Operation(summary = "Gửi bản chỉnh sửa thông tin cho sản phẩm đã duyệt (BR-MOD-02)")
    public ResponseEntity<ApiResponse<ProductRevisionDTO>> submitRevision(
            @PathVariable String id,
            @Valid @RequestBody ProductRevisionRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        ProductRevisionDTO revision = productService.submitProductRevision(principal.getId(), id, req);
        return ResponseEntity.ok(ApiResponse.ok("Gửi bản sửa đổi thành công. Sản phẩm hiện tại vẫn duy trì hiển thị trên sàn.", revision));
    }

    @PatchMapping("/{id}/pause")
    @Operation(summary = "Tạm dừng hoặc tiếp tục bán sản phẩm")
    public ResponseEntity<ApiResponse<String>> pauseProduct(
            @PathVariable String id,
            @RequestParam boolean pause,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        productService.pauseProduct(principal.getId(), id, pause);
        return ResponseEntity.ok(ApiResponse.ok(pause ? "Đã tạm dừng bán sản phẩm" : "Đã mở bán lại sản phẩm"));
    }

    @PostMapping("/{id}/consignment-request")
    @Operation(summary = "Đăng ký dịch vụ đấu giá cho sản phẩm ký gửi đã duyệt (Persist thật vào DB)")
    public ResponseEntity<ApiResponse<ConsignmentResponseDTO>> createConsignmentRequest(
            @PathVariable String id,
            @RequestBody(required = false) ConsignmentCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        if (req == null) {
            req = new ConsignmentCreateRequest(ConsignmentServiceType.ONLINE, null, null);
        }
        ConsignmentResponseDTO created = consignmentService.createConsignmentRequest(principal.getId(), id, req);
        return ResponseEntity.ok(ApiResponse.ok("Đăng ký dịch vụ đấu giá thành công. Mã yêu cầu: " + created.getId(), created));
    }
}
