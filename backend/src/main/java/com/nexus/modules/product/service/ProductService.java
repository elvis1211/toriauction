package com.nexus.modules.product.service;

import com.nexus.modules.product.domain.ProductKind;
import com.nexus.modules.product.dto.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface ProductService {

    ProductResponseDTO createProduct(String sellerId, ProductCreateRequest req);

    ProductResponseDTO getProductById(String id);

    List<ProductInventoryDTO> getSellerInventory(String sellerId, ProductKind kind);

    Page<ProductResponseDTO> getPublicCatalog(String categoryId, Pageable pageable);

    Page<ProductResponseDTO> searchPublicCatalog(String categoryId, java.math.BigDecimal minPrice, java.math.BigDecimal maxPrice, String search, String condition, Pageable pageable);

    ProductResponseDTO resubmitRejectedProduct(String sellerId, String productId, ProductCreateRequest req);

    ProductResponseDTO getReviewSubject(String taskId);

    ProductResponseDTO reviewProduct(String taskId, String staffUserId, ProductReviewRequest req);

    ProductRevisionDTO submitProductRevision(String sellerId, String productId, ProductRevisionRequest req);

    ProductRevisionDTO reviewRevision(String taskId, String staffUserId, ProductReviewRequest req);

    void pauseProduct(String sellerId, String productId, boolean pause);

    String createConsignmentAuctionRequest(String sellerId, String productId);
}
