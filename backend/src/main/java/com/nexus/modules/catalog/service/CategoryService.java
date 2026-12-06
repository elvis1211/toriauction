package com.nexus.modules.catalog.service;

import com.nexus.modules.catalog.dto.CategoryCreateRequest;
import com.nexus.modules.catalog.dto.CategoryDTO;
import com.nexus.modules.catalog.dto.CategoryUpdateRequest;

import java.util.List;

public interface CategoryService {

    List<CategoryDTO> getActiveCategories();

    List<CategoryDTO> getAllCategories();

    CategoryDTO getCategoryById(String id);

    CategoryDTO createCategory(CategoryCreateRequest request);

    CategoryDTO updateCategory(String id, CategoryUpdateRequest request);

    CategoryDTO toggleCategoryActive(String id, boolean active);
}
