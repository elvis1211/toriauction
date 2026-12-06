package com.nexus.modules.order.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.order.domain.CartItem;
import com.nexus.modules.order.dto.CartAddRequest;
import com.nexus.modules.order.dto.CartItemResponseDTO;
import com.nexus.modules.order.dto.CartResponseDTO;
import com.nexus.modules.order.repository.CartItemRepository;
import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.domain.ProductKind;
import com.nexus.modules.product.domain.ProductModeration;
import com.nexus.modules.product.repository.ProductRepository;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

@Service
public class CartServiceImpl implements CartService {

    private static final Logger log = LoggerFactory.getLogger(CartServiceImpl.class);

    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public CartServiceImpl(
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            UserRepository userRepository
    ) {
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public CartResponseDTO getCart(String userId) {
        List<CartItem> items = cartItemRepository.findByUserIdOrderByCreatedAtDesc(userId);
        List<CartItemResponseDTO> itemDTOs = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;
        boolean hasInvalid = false;

        for (CartItem item : items) {
            Optional<Product> prodOpt = productRepository.findById(item.getProductId());
            if (prodOpt.isEmpty()) {
                hasInvalid = true;
                itemDTOs.add(new CartItemResponseDTO(
                        item.getId(), item.getProductId(), "Sản phẩm không còn tồn tại", "",
                        BigDecimal.ZERO, item.getQuantity(), 0, "", "N/A", false, "Sản phẩm này đã bị xóa khỏi sàn."
                ));
                continue;
            }

            Product product = prodOpt.get();
            int available = Math.max(0, product.getStock() - product.getReserved() - product.getAllocated() - product.getSold());
            String sellerName = "Người bán";
            if (userRepository != null) {
                sellerName = userRepository.findById(product.getSellerId()).map(User::getName).orElse("Người bán");
            }

            boolean isPausedOrUnapproved = product.isPaused() || product.getModeration() != ProductModeration.APPROVED;
            boolean isOutOfStock = available < item.getQuantity();
            boolean isOwnItem = product.getSellerId().equals(userId);

            boolean valid = !isPausedOrUnapproved && !isOutOfStock && !isOwnItem;
            String valMsg = null;
            if (isOwnItem) {
                valMsg = "Không thể tự mua sản phẩm của chính mình.";
                hasInvalid = true;
            } else if (isPausedOrUnapproved) {
                valMsg = "Sản phẩm đang tạm dừng bán hoặc chưa được duyệt.";
                hasInvalid = true;
            } else if (isOutOfStock) {
                valMsg = "Chỉ còn " + available + " sản phẩm khả dụng trong kho.";
                hasInvalid = true;
            }

            BigDecimal itemTotal = product.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
            totalAmount = totalAmount.add(itemTotal);

            itemDTOs.add(new CartItemResponseDTO(
                    item.getId(),
                    product.getId(),
                    product.getName(),
                    product.getImageUrl(),
                    product.getPrice(),
                    item.getQuantity(),
                    available,
                    product.getSellerId(),
                    sellerName,
                    valid,
                    valMsg
            ));
        }

        return new CartResponseDTO(itemDTOs, itemDTOs.size(), totalAmount, hasInvalid);
    }

    @Override
    @Transactional
    public CartResponseDTO addToCart(String userId, CartAddRequest req) {
        userRepository.lockCheckoutBuyer(userId).orElseThrow(() -> new BusinessException(ErrorCode.ACCESS_DENIED));
        Product product = productRepository.findById(req.getProductId())
                .orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm."));

        if (product.getSellerId().equals(userId)) {
            throw new BusinessException(ErrorCode.SELF_PURCHASE_FORBIDDEN, "Người bán không được phép tự mua hoặc thêm sản phẩm của chính mình vào giỏ.");
        }

        if (product.getKind() != ProductKind.FIXED) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Chỉ sản phẩm bán trực tiếp (Fixed Price) mới có thể thêm vào giỏ hàng.");
        }

        if (product.getModeration() != ProductModeration.APPROVED || product.isPaused()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Sản phẩm này hiện chưa sẵn sàng để mở bán.");
        }

        int available = Math.max(0, product.getStock() - product.getReserved() - product.getAllocated() - product.getSold());
        if (available <= 0) {
            throw new BusinessException(ErrorCode.OUT_OF_STOCK, "Sản phẩm đã hết hàng trong kho khả dụng.");
        }

        Optional<CartItem> existingOpt = cartItemRepository.findByUserIdAndProductId(userId, req.getProductId());
        if (existingOpt.isPresent()) {
            CartItem existing = existingOpt.get();
            int newQty = existing.getQuantity() + req.getQuantity();
            if (newQty > available) {
                newQty = available;
            }
            existing.setQuantity(newQty);
            existing.setUpdatedAt(Instant.now());
            cartItemRepository.save(existing);
        } else {
            int initialQty = Math.min(req.getQuantity(), available);
            CartItem newItem = new CartItem(UUID.randomUUID().toString(), userId, req.getProductId(), initialQty);
            cartItemRepository.save(newItem);
        }

        log.info("User {} added product {} (qty: {}) to cart", userId, req.getProductId(), req.getQuantity());
        return getCart(userId);
    }

    @Override
    @Transactional
    public CartResponseDTO updateQuantity(String userId, String productId, int quantity) {
        userRepository.lockCheckoutBuyer(userId).orElseThrow(() -> new BusinessException(ErrorCode.ACCESS_DENIED));
        if (quantity <= 0) {
            cartItemRepository.deleteByUserIdAndProductId(userId, productId);
        } else {
            CartItem item = cartItemRepository.findByUserIdAndProductId(userId, productId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.CART_ITEM_NOT_FOUND, "Sản phẩm không có trong giỏ hàng."));

            productRepository.findById(productId).ifPresent(p -> {
                int available = Math.max(0, p.getStock() - p.getReserved() - p.getAllocated());
                item.setQuantity(Math.min(quantity, Math.max(1, available)));
                item.setUpdatedAt(Instant.now());
                cartItemRepository.save(item);
            });
        }
        return getCart(userId);
    }

    @Override
    @Transactional
    public CartResponseDTO removeFromCart(String userId, String productId) {
        userRepository.lockCheckoutBuyer(userId).orElseThrow(() -> new BusinessException(ErrorCode.ACCESS_DENIED));
        cartItemRepository.deleteByUserIdAndProductId(userId, productId);
        log.info("User {} removed product {} from cart", userId, productId);
        return getCart(userId);
    }

    @Override
    @Transactional
    public void clearCart(String userId) {
        userRepository.lockCheckoutBuyer(userId).orElseThrow(() -> new BusinessException(ErrorCode.ACCESS_DENIED));
        cartItemRepository.deleteByUserId(userId);
        log.info("Cleared cart for user {}", userId);
    }
}
