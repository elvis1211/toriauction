package com.nexus.modules.order.service;

import com.nexus.modules.order.dto.CheckoutRequest;
import com.nexus.modules.order.dto.OrderResponseDTO;
import com.nexus.modules.order.dto.SellerOrderActionRequest;

import java.time.Instant;
import java.util.List;

public interface OrderService {
    OrderResponseDTO createFixedPriceOrder(String buyerId, CheckoutRequest req, Instant testTime);
    OrderResponseDTO findCheckout(String buyerId, String key);
    OrderResponseDTO createAuctionWinnerOrder(String buyerId, String auctionId, CheckoutRequest req);
    OrderResponseDTO getOrderDetail(String userId, String orderId);
    List<OrderResponseDTO> getBuyerOrders(String buyerId);
    List<OrderResponseDTO> getSellerOrders(String sellerId);
    List<OrderResponseDTO> getStaffOrders();
    OrderResponseDTO sellerConfirmOrder(String sellerId, String orderId, SellerOrderActionRequest req);
    int autoConfirmExpiredOrders(Instant testTime);
    OrderResponseDTO requestCancellationPreHandover(String buyerId, String orderId, String reason);
    OrderResponseDTO processCancellation(String sellerId, String orderId, boolean approve, String reason);
}
