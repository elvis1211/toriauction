package com.nexus.modules.product.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.catalog.domain.Category;
import com.nexus.modules.catalog.repository.CategoryRepository;
import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.domain.ProductImages;
import com.nexus.modules.product.domain.ProductKind;
import com.nexus.modules.product.domain.ProductModeration;
import com.nexus.modules.product.domain.ProductRevision;
import com.nexus.modules.product.dto.*;
import com.nexus.modules.product.repository.ProductRepository;
import com.nexus.modules.product.repository.ProductRevisionRepository;
import com.nexus.modules.product.validator.ProductImageValidator;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.domain.StaffTask;
import com.nexus.modules.task.domain.StaffTaskType;
import com.nexus.modules.task.repository.StaffTaskRepository;
import com.nexus.modules.task.service.StaffTaskService;
import com.nexus.modules.user.domain.Role;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageImpl;

@Service
public class ProductServiceImpl implements ProductService {

    private static final Logger log = LoggerFactory.getLogger(ProductServiceImpl.class);

    private final ProductRepository productRepository;
    private final ProductRevisionRepository revisionRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final StaffTaskService taskService;
    private final StaffTaskRepository taskRepository;
    private final ProductImageValidator imageValidator;

    public ProductServiceImpl(ProductRepository productRepository,
                              ProductRevisionRepository revisionRepository,
                              CategoryRepository categoryRepository,
                              UserRepository userRepository,
                              StaffTaskService taskService,
                              StaffTaskRepository taskRepository,
                              ProductImageValidator imageValidator) {
        this.productRepository = productRepository;
        this.revisionRepository = revisionRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.taskService = taskService;
        this.taskRepository = taskRepository;
        this.imageValidator = imageValidator;
    }

    @Override
    @Transactional
    public ProductResponseDTO createProduct(String sellerId, ProductCreateRequest req) {
        // 1. Kiểm tra tài khoản Người bán và trạng thái KYC (V04-KYC & BR-CAT-01)
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người bán."));

        // Kiểm tra vai trò Seller (Akatsuki v0.7: Chỉ tài khoản Người bán mới có quyền đăng sản phẩm)
        if (!seller.getRoles().contains(com.nexus.modules.user.domain.Role.SELLER)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Tài khoản Người mua (Buyer) không có quyền đăng bán sản phẩm theo chính sách Akatsuki v0.7.");
        }

        if (!seller.isActive() || !seller.isVerified()) {
            throw new BusinessException(ErrorCode.ACCOUNT_INACTIVE, "Tài khoản người bán đang bị khóa hoặc chưa kích hoạt.");
        }

        if (!"VERIFIED".equals(seller.getIdentityStatus())) {
            throw new BusinessException(ErrorCode.ACCOUNT_INACTIVE, "Người bán phải hoàn tất xác minh định danh KYC trước khi đăng bán sản phẩm.");
        }

        // 2. Kiểm tra danh mục hệ thống
        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy danh mục: " + req.getCategoryId()));

        if (!category.isActive()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Danh mục này hiện đang ngừng hoạt động.");
        }

        // 3. Kiểm tra số lượng và định dạng ảnh (3-10 ảnh, max 2MB, JPEG/PNG/WebP/TIFF)
        imageValidator.validateImages(req.getImages());

        // 4. Kiểm tra độ dài mô tả theo nghiệp vụ (BR-CAT-02: 25..250 ký tự cho Kho bán trực tiếp)
        String description = req.getDescription().trim();
        if (req.getKind() == ProductKind.FIXED) {
            if (description.length() < 25 || description.length() > 250) {
                throw new BusinessException(
                        ErrorCode.INVALID_REQUEST_PAYLOAD,
                        "Mô tả sản phẩm bán trực tiếp phải từ 25 đến 250 ký tự (Hiện tại: " + description.length() + " ký tự)"
                );
            }
        }

        // 5. Kiểm tra tính hợp lệ của sản phẩm ký gửi (BR-CAT-03: Bắt buộc có Condition)
        if (req.getKind() == ProductKind.CONSIGNMENT) {
            if (req.getCondition() == null || req.getCondition().trim().isEmpty()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Tình trạng hiện vật (condition) là bắt buộc đối với sản phẩm ký gửi.");
            }
        }

        // 6. Kiểm tra Serial duy nhất & Ràng buộc Stock = 1 (V04-BR-PRD-02)
        String serial = req.getSerial() != null && !req.getSerial().trim().isEmpty() ? req.getSerial().trim() : null;
        if (serial != null) {
            if (req.getStock() != null && req.getStock() > 1) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Sản phẩm có số serial định danh duy nhất bắt buộc số lượng tồn kho bằng 1.");
            }
            if (productRepository.existsBySerial(serial)) {
                throw new BusinessException(ErrorCode.CONFLICT, "Số serial '" + serial + "' đã tồn tại trong hệ thống.");
            }
        }

        // 7. Tạo thực thể Product
        String primaryImage = req.getImages().get(0);
        String allImagesJoined = ProductImages.encode(req.getImages());

        Product product = new Product(
                sellerId,
                category.getId(),
                req.getName().trim(),
                description,
                req.getCondition() != null ? req.getCondition().trim() : null,
                req.getBrand() != null ? req.getBrand().trim() : null,
                serial,
                primaryImage,
                allImagesJoined,
                req.getPrice(),
                req.getStock(),
                req.getKind()
        );

        product = productRepository.save(product);
        log.info("Created product {} (Kind: {}) for seller {}", product.getId(), product.getKind(), sellerId);

        // 8. Tự động phát sinh nhiệm vụ kiểm duyệt vào Hàng đợi chung (REVIEW Queue)
        StaffTaskType taskType = (product.getKind() == ProductKind.FIXED)
                ? StaffTaskType.PRODUCT_FIXED_REVIEW
                : StaffTaskType.PRODUCT_CONSIGNMENT_REVIEW;

        taskService.createTask(
                taskType,
                product.getId(),
                StaffGroup.REVIEW,
                "PRODUCT_REVIEW_APPROVE",
                5 // Ưu tiên trung bình
        );

        return ProductResponseDTO.fromEntity(product);
    }

    private ProductResponseDTO enrichProductResponse(Product p) {
        ProductResponseDTO dto = ProductResponseDTO.fromEntity(p);
        if (p.getCategoryId() != null) {
            categoryRepository.findById(p.getCategoryId()).ifPresent(cat -> dto.setCategoryName(cat.getName()));
        }
        if (p.getSellerId() != null) {
            userRepository.findById(p.getSellerId()).ifPresent(u -> {
                dto.setSellerName(u.getName());
                dto.setSellerShopName(u.getShopName() != null && !u.getShopName().isBlank() ? u.getShopName() : u.getName());
                dto.setSellerScore(u.getSellerScore());
            });
        }
        return dto;
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponseDTO getProductById(String id) {
        return enrichProductResponse(productRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy sản phẩm.")));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductInventoryDTO> getSellerInventory(String sellerId, ProductKind kind) {
        List<Product> products = (kind != null)
                ? productRepository.findBySellerIdAndKindOrderByCreatedAtDesc(sellerId, kind)
                : productRepository.findBySellerIdOrderByCreatedAtDesc(sellerId);

        Map<String, String> categoryMap = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(Category::getId, Category::getName, (a, b) -> a));

        return products.stream()
                .map(p -> {
                    ProductInventoryDTO dto = ProductInventoryDTO.fromEntity(p);
                    if (p.getCategoryId() != null) {
                        dto.setCategoryName(categoryMap.get(p.getCategoryId()));
                    }
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponseDTO> getPublicCatalog(String categoryId, Pageable pageable) {
        Page<Product> page = (categoryId != null && !categoryId.trim().isEmpty())
                ? productRepository.findByCategoryIdAndModerationAndPausedFalseOrderByCreatedAtDesc(categoryId, ProductModeration.APPROVED, pageable)
                : productRepository.findByModerationAndPausedFalseOrderByCreatedAtDesc(ProductModeration.APPROVED, pageable);

        return page.map(this::enrichProductResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponseDTO> searchPublicCatalog(String categoryId, BigDecimal minPrice, BigDecimal maxPrice, String search, String condition, Pageable pageable) {
        boolean hasFilter = (minPrice != null || maxPrice != null || (search != null && !search.isBlank()) || (condition != null && !condition.isBlank()));
        if (!hasFilter) {
            return getPublicCatalog(categoryId, pageable);
        }
        List<Product> allApproved = productRepository.findByModerationAndPausedFalseOrderByCreatedAtDesc(
                ProductModeration.APPROVED,
                Pageable.unpaged()
        ).getContent();

        String q = search != null ? search.trim().toLowerCase() : "";
        String cat = categoryId != null ? categoryId.trim() : "";
        String cond = condition != null ? condition.trim().toUpperCase() : "";

        List<ProductResponseDTO> filtered = allApproved.stream()
                .filter(p -> cat.isEmpty() || cat.equals(p.getCategoryId()))
                .filter(p -> minPrice == null || (p.getPrice() != null && p.getPrice().compareTo(minPrice) >= 0))
                .filter(p -> maxPrice == null || (p.getPrice() != null && p.getPrice().compareTo(maxPrice) <= 0))
                .filter(p -> cond.isEmpty() || cond.equalsIgnoreCase(p.getCondition()))
                .filter(p -> q.isEmpty()
                        || (p.getName() != null && p.getName().toLowerCase().contains(q))
                        || (p.getBrand() != null && p.getBrand().toLowerCase().contains(q))
                        || (p.getDescription() != null && p.getDescription().toLowerCase().contains(q)))
                .map(this::enrichProductResponse)
                .collect(Collectors.toList());

        int total = filtered.size();
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), total);
        List<ProductResponseDTO> content = start >= total ? List.of() : filtered.subList(start, end);
        return new PageImpl<>(content, pageable, total);
    }

    @Override
    @Transactional
    public ProductResponseDTO resubmitRejectedProduct(String sellerId, String productId, ProductCreateRequest req) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy sản phẩm."));
        if (!product.getSellerId().equals(sellerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không có quyền chỉnh sửa sản phẩm này.");
        }
        if (product.getModeration() != ProductModeration.REJECTED && product.getModeration() != ProductModeration.PENDING) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Chỉ sản phẩm đang chờ duyệt hoặc bị từ chối mới có thể gửi duyệt lại trực tiếp.");
        }

        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy danh mục: " + req.getCategoryId()));
        if (!category.isActive()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Danh mục này hiện đang ngừng hoạt động.");
        }

        imageValidator.validateImages(req.getImages());
        String description = req.getDescription().trim();
        if (req.getKind() == ProductKind.FIXED && (description.length() < 25 || description.length() > 250)) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Mô tả sản phẩm bán trực tiếp phải từ 25 đến 250 ký tự (Hiện tại: " + description.length() + " ký tự)");
        }
        if (req.getKind() == ProductKind.CONSIGNMENT && (req.getCondition() == null || req.getCondition().trim().isEmpty())) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Tình trạng hiện vật (condition) là bắt buộc đối với sản phẩm ký gửi.");
        }

        String serial = req.getSerial() != null && !req.getSerial().trim().isEmpty() ? req.getSerial().trim() : null;
        if (serial != null) {
            if (req.getStock() != null && req.getStock() > 1) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Sản phẩm có số serial định danh duy nhất bắt buộc số lượng tồn kho bằng 1.");
            }
            if (!serial.equals(product.getSerial()) && productRepository.existsBySerial(serial)) {
                throw new BusinessException(ErrorCode.CONFLICT, "Số serial '" + serial + "' đã tồn tại trong hệ thống.");
            }
        }

        product.setCategoryId(category.getId());
        product.setName(req.getName().trim());
        product.setDescription(description);
        product.setCondition(req.getCondition() != null && !req.getCondition().isBlank() ? req.getCondition().trim() : "NEW");
        product.setBrand(req.getBrand() != null ? req.getBrand().trim() : null);
        product.setSerial(serial);
        product.setImageUrl(req.getImages().get(0));
        product.setImages(ProductImages.encode(req.getImages()));
        product.setPrice(req.getPrice());
        product.setStock(req.getStock());
        product.setModeration(ProductModeration.PENDING);
        product.setRejectionNote(null);

        product = productRepository.save(product);

        StaffTaskType taskType = (product.getKind() == ProductKind.FIXED)
                ? StaffTaskType.PRODUCT_FIXED_REVIEW
                : StaffTaskType.PRODUCT_CONSIGNMENT_REVIEW;
        taskService.createTask(
                taskType,
                product.getId(),
                StaffGroup.REVIEW,
                "PRODUCT_REVIEW_APPROVE",
                5
        );

        log.info("Seller {} resubmitted rejected product {} back to REVIEW queue", sellerId, product.getId());
        return enrichProductResponse(product);
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponseDTO getReviewSubject(String taskId) {
        StaffTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
        return switch (task.getTaskType()) {
            case PRODUCT_FIXED_REVIEW, PRODUCT_CONSIGNMENT_REVIEW -> getProductById(task.getResourceId());
            case PRODUCT_REVISION_REVIEW -> {
                var revision = revisionRepository.findById(task.getResourceId())
                        .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
                var proposed = ProductRevisionDTO.fromEntity(revision);
                var product = getProductById(proposed.getProductId());
                product.setName(proposed.getName());
                product.setDescription(proposed.getDescription());
                product.setPrice(proposed.getPrice());
                product.setCondition(proposed.getConditionGrade());
                product.setImages(proposed.getImages());
                yield product;
            }
            default -> throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND);
        };
    }

    @Override
    @Transactional
    public ProductResponseDTO reviewProduct(String taskId, String staffUserId, ProductReviewRequest req) {
        StaffTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy nhiệm vụ"));

        Product product = productRepository.findById(task.getResourceId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy sản phẩm cần xét duyệt"));

        String action = req.getAction().trim().toUpperCase();
        if ("APPROVE".equals(action)) {
            product.setModeration(ProductModeration.APPROVED);
            product.setRejectionNote(null);
            log.info("Staff {} approved product {}", staffUserId, product.getId());
        } else if ("REJECT".equals(action)) {
            if (req.getReason() == null || req.getReason().trim().isEmpty()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Lý do từ chối sản phẩm là bắt buộc.");
            }
            product.setModeration(ProductModeration.REJECTED);
            product.setRejectionNote(req.getReason().trim());
            log.info("Staff {} rejected product {}: {}", staffUserId, product.getId(), req.getReason());
        } else {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Hành động xét duyệt không hợp lệ: " + action);
        }

        product = productRepository.save(product);

        // Hoàn tất task và ghi lịch sử
        taskService.completeTask(taskId, staffUserId, action, req.getReason());

        return ProductResponseDTO.fromEntity(product);
    }

    @Override
    @Transactional
    public ProductRevisionDTO submitProductRevision(String sellerId, String productId, ProductRevisionRequest req) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy sản phẩm."));

        if (!product.getSellerId().equals(sellerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không có quyền chỉnh sửa sản phẩm này.");
        }

        // BR-MOD-02: Chỉ sản phẩm đang APPROVED mới tạo revision tách biệt
        if (product.getModeration() != ProductModeration.APPROVED) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Chỉ sản phẩm đã được phê duyệt mới có thể gửi yêu cầu chỉnh sửa thông tin.");
        }

        // Validate images & description
        imageValidator.validateImages(req.getImages());
        if (product.getKind() == ProductKind.FIXED) {
            String desc = req.getDescription().trim();
            if (desc.length() < 25 || desc.length() > 250) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Mô tả sản phẩm bán trực tiếp phải từ 25 đến 250 ký tự.");
            }
        }

        int latestVersion = revisionRepository.findTopByProductIdOrderByVersionNumberDesc(productId)
                .map(ProductRevision::getVersionNumber)
                .orElse(0);

        String imagesJoined = ProductImages.encode(req.getImages());
        ProductRevision revision = new ProductRevision(
                productId,
                latestVersion + 1,
                req.getName().trim(),
                req.getDescription().trim(),
                imagesJoined,
                req.getPrice(),
                req.getCondition() != null ? req.getCondition().trim() : null
        );

        revision = revisionRepository.save(revision);

        // Tạo StaffTask PRODUCT_REVISION_REVIEW vào hàng đợi REVIEW
        taskService.createTask(
                StaffTaskType.PRODUCT_REVISION_REVIEW,
                revision.getId(),
                StaffGroup.REVIEW,
                "PRODUCT_REVISION_REVIEW",
                5
        );

        log.info("Seller {} submitted revision {} for approved product {}", sellerId, revision.getId(), productId);
        return ProductRevisionDTO.fromEntity(revision);
    }

    @Override
    @Transactional
    public ProductRevisionDTO reviewRevision(String taskId, String staffUserId, ProductReviewRequest req) {
        StaffTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy nhiệm vụ"));

        ProductRevision revision = revisionRepository.findById(task.getResourceId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy bản sửa đổi revision"));

        Product product = productRepository.findById(revision.getProductId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy sản phẩm gốc"));

        String action = req.getAction().trim().toUpperCase();
        if ("APPROVE".equals(action)) {
            // Atomic switch: Cập nhật thông tin mới vào thực thể Product
            product.setName(revision.getName());
            product.setDescription(revision.getDescription());
            product.setImages(revision.getImages());
            product.setImageUrl(ProductImages.decode(revision.getImages()).getFirst());
            product.setPrice(revision.getPrice());
            if (revision.getConditionGrade() != null) {
                product.setCondition(revision.getConditionGrade());
            }
            productRepository.save(product);

            revision.setStatus("APPROVED");
            revision.setReviewedBy(staffUserId);
            revision.setReviewedAt(java.time.Instant.now());
            log.info("Staff {} approved revision {} and atomically updated product {}", staffUserId, revision.getId(), product.getId());
        } else if ("REJECT".equals(action)) {
            if (req.getReason() == null || req.getReason().trim().isEmpty()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Lý do từ chối bản chỉnh sửa là bắt buộc.");
            }
            revision.setStatus("REJECTED");
            revision.setRejectionReason(req.getReason().trim());
            revision.setReviewedBy(staffUserId);
            revision.setReviewedAt(java.time.Instant.now());
            // Sản phẩm gốc giữ nguyên 100%!
            log.info("Staff {} rejected revision {} (Original product {} preserved)", staffUserId, revision.getId(), product.getId());
        } else {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Hành động xét duyệt không hợp lệ: " + action);
        }

        revision = revisionRepository.save(revision);
        taskService.completeTask(taskId, staffUserId, action, req.getReason());

        return ProductRevisionDTO.fromEntity(revision);
    }

    @Override
    @Transactional
    public void pauseProduct(String sellerId, String productId, boolean pause) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy sản phẩm."));

        if (!product.getSellerId().equals(sellerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không có quyền thao tác trên sản phẩm này.");
        }

        product.setPaused(pause);
        productRepository.save(product);
        log.info("Seller {} set paused={} on product {}", sellerId, pause, productId);
    }

    @Override
    @Transactional
    public String createConsignmentAuctionRequest(String sellerId, String productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy sản phẩm."));

        if (!product.getSellerId().equals(sellerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải chủ sở hữu của sản phẩm này.");
        }

        // Guard: Chỉ sản phẩm CONSIGNMENT và đã APPROVED mới được đăng ký dịch vụ đấu giá
        if (product.getKind() != ProductKind.CONSIGNMENT) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Chỉ sản phẩm thuộc Kho ký gửi (CONSIGNMENT) mới có thể đăng ký dịch vụ đấu giá."
            );
        }

        if (product.getModeration() != ProductModeration.APPROVED) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Chỉ sản phẩm ký gửi đã được phê duyệt hồ sơ (APPROVED) mới có thể đăng ký dịch vụ đấu giá."
            );
        }

        String requestId = "csr-" + UUID.randomUUID().toString().substring(0, 8);
        log.info("Created consignment auction request {} for product {}", requestId, productId);
        return requestId;
    }
}
