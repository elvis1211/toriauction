package com.nexus.modules.order.service;

import com.nexus.modules.order.dto.CartAddRequest;
import com.nexus.modules.order.dto.CartResponseDTO;

public interface CartService {

    CartResponseDTO getCart(String userId);

    CartResponseDTO addToCart(String userId, CartAddRequest req);

    CartResponseDTO updateQuantity(String userId, String productId, int quantity);

    CartResponseDTO removeFromCart(String userId, String productId);

    void clearCart(String userId);
}
