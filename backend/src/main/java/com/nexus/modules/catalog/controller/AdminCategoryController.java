package com.nexus.modules.catalog.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.catalog.dto.CategoryCreateRequest;
import com.nexus.modules.catalog.dto.CategoryDTO;
import com.nexus.modules.catalog.dto.CategoryUpdateRequest;
import com.nexus.modules.catalog.service.CategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/categories")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Admin Catalog Management", description = "Quản lý 15 danh mục hệ thống (Chỉ Admin)")
public class AdminCategoryController {

    private final CategoryService categoryService;

    public AdminCategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    @Operation(summary = "Lấy toàn bộ danh mục hệ thống kể cả ngừng hoạt động (Admin Only)")
    public ResponseEntity<ApiResponse<List<CategoryDTO>>> getAllCategories() {
        return ResponseEntity.ok(ApiResponse.ok("Toàn bộ danh mục hệ thống", categoryService.getAllCategories()));
    }

    @PostMapping
    @Operation(summary = "Tạo danh mục mới (Admin Only)")
    public ResponseEntity<ApiResponse<CategoryDTO>> createCategory(@Valid @RequestBody CategoryCreateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Tạo danh mục thành công", categoryService.createCategory(request)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật danh mục (Admin Only)")
    public ResponseEntity<ApiResponse<CategoryDTO>> updateCategory(
            @PathVariable String id,
            @Valid @RequestBody CategoryUpdateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật danh mục thành công", categoryService.updateCategory(id, request)));
    }

    @PatchMapping("/{id}/active")
    @Operation(summary = "Bật/Tắt trạng thái kích hoạt danh mục (Admin Only)")
    public ResponseEntity<ApiResponse<CategoryDTO>> toggleActive(
            @PathVariable String id,
            @RequestParam boolean active
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái kích hoạt thành công", categoryService.toggleCategoryActive(id, active)));
    }
}
