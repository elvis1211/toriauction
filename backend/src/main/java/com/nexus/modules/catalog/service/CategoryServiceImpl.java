package com.nexus.modules.catalog.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.catalog.domain.Category;
import com.nexus.modules.catalog.dto.CategoryCreateRequest;
import com.nexus.modules.catalog.dto.CategoryDTO;
import com.nexus.modules.catalog.dto.CategoryUpdateRequest;
import com.nexus.modules.catalog.repository.CategoryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CategoryServiceImpl implements CategoryService {

    private static final Logger log = LoggerFactory.getLogger(CategoryServiceImpl.class);

    private final CategoryRepository categoryRepository;

    public CategoryServiceImpl(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategoryDTO> getActiveCategories() {
        return categoryRepository.findByActiveTrueOrderByNameAsc()
                .stream()
                .map(c -> CategoryDTO.fromEntity(c, 0))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategoryDTO> getAllCategories() {
        return categoryRepository.findAllByOrderByNameAsc()
                .stream()
                .map(c -> CategoryDTO.fromEntity(c, 0))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public CategoryDTO getCategoryById(String id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy danh mục với ID: " + id));
        return CategoryDTO.fromEntity(category, 0);
    }

    @Override
    @Transactional
    public CategoryDTO createCategory(CategoryCreateRequest request) {
        if (categoryRepository.existsByName(request.getName().trim())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Danh mục với tên '" + request.getName().trim() + "' đã tồn tại.");
        }

        Category category = new Category(
                "cat-" + UUID.randomUUID().toString().substring(0, 8),
                request.getName().trim(),
                request.getDescription() != null ? request.getDescription().trim() : null,
                request.getActive() != null ? request.getActive() : true
        );

        category = categoryRepository.save(category);
        log.info("Created category {} with name '{}'", category.getId(), category.getName());
        return CategoryDTO.fromEntity(category, 0);
    }

    @Override
    @Transactional
    public CategoryDTO updateCategory(String id, CategoryUpdateRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy danh mục với ID: " + id));

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            String trimmedName = request.getName().trim();
            if (categoryRepository.existsByNameAndIdNot(trimmedName, id)) {
                throw new BusinessException(ErrorCode.CONFLICT, "Danh mục với tên '" + trimmedName + "' đã tồn tại.");
            }
            category.setName(trimmedName);
        }

        if (request.getDescription() != null) {
            category.setDescription(request.getDescription().trim());
        }

        if (request.getActive() != null) {
            category.setActive(request.getActive());
        }

        category = categoryRepository.save(category);
        log.info("Updated category {}: active={}", category.getId(), category.isActive());
        return CategoryDTO.fromEntity(category, 0);
    }

    @Override
    @Transactional
    public CategoryDTO toggleCategoryActive(String id, boolean active) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy danh mục với ID: " + id));

        category.setActive(active);
        category = categoryRepository.save(category);
        log.info("Toggled category {} active state to {}", id, active);
        return CategoryDTO.fromEntity(category, 0);
    }
}
