package com.nexus.modules.catalog.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.catalog.dto.CategoryDTO;
import com.nexus.modules.catalog.service.CategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/catalog")
@Tag(name = "Catalog & Categories", description = "Danh mục ngành hàng tiêu chuẩn 15 danh mục hệ thống")
public class CatalogController {

    private final CategoryService categoryService;

    public CatalogController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping("/categories")
    @Operation(summary = "Lấy danh sách danh mục đang kích hoạt (Công khai)")
    public ResponseEntity<ApiResponse<List<CategoryDTO>>> getActiveCategories() {
        return ResponseEntity.ok(ApiResponse.ok("Danh sách danh mục hoạt động", categoryService.getActiveCategories()));
    }

    @GetMapping("/categories/{id}")
    @Operation(summary = "Xem chi tiết một danh mục")
    public ResponseEntity<ApiResponse<CategoryDTO>> getCategoryById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.ok("Chi tiết danh mục", categoryService.getCategoryById(id)));
    }
}
