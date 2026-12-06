package com.nexus.modules.order.service;

import com.nexus.modules.order.domain.*;
import com.nexus.modules.order.repository.*;
import com.nexus.modules.product.repository.ProductRepository;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.Comparator;

@Component
@Profile("!test")
@EnableScheduling
public class OrderMaintenance {
    private final OrderRepository orders;
    private final ProductRepository products;
    private final PaymentAttemptRepository attempts;
    private final OrderService orderService;
    private final TransactionTemplate transactions;

    public OrderMaintenance(OrderRepository orders, ProductRepository products, PaymentAttemptRepository attempts,
                            OrderService orderService, TransactionTemplate transactions) {
        this.orders = orders;
        this.products = products;
        this.attempts = attempts;
        this.orderService = orderService;
        this.transactions = transactions;
    }

    @Scheduled(fixedDelay = 30_000)
    public void refresh() {
        refresh(Instant.now());
    }

    public void refresh(Instant now) {
        orderService.autoConfirmExpiredOrders(now);
        for (String id : orders.findExpiredReservationIds(now)) {
            transactions.executeWithoutResult(status -> expire(id, now));
        }
    }

    void expire(String id, Instant now) {
        Order order = orders.findByIdForUpdate(id).orElseThrow();
        if (order.getStatus() != OrderStatus.PAYMENT_PENDING || order.getReservationStatus() != ReservationStatus.ACTIVE
                || order.getReservationExpiresAt().isAfter(now)) return;
        boolean needsReview = false;
        for (PaymentAttempt attempt : attempts.findByOrderIdOrderByCreatedAtDesc(id)) {
            if ("PENDING".equals(attempt.getStatus()) && !attempt.isReviewRequired()) {
                attempt.setReviewRequired(true);
                attempt.setFailureReason("Đã hết hạn giữ hàng. Chưa xác minh được kết quả thanh toán.");
                attempt.setUpdatedAt(now);
            }
            needsReview |= attempt.isReviewRequired();
        }

        for (OrderItem item : order.getItems().stream().sorted(Comparator.comparing(OrderItem::getProductId)).toList()) {
            var product = products.findByIdForUpdate(item.getProductId()).orElseThrow();
            if (product.getReserved() < item.getQuantity()) throw new IllegalStateException("Tồn kho giữ không khớp.");
            product.setReserved(product.getReserved() - item.getQuantity());
        }
        order.setReservationStatus(ReservationStatus.EXPIRED);
        order.setStatus(OrderStatus.CANCELLED);
        order.setSettlementStatus(needsReview ? "BLOCKED" : "VOID");
        if (needsReview) order.setPaymentStatus(PaymentStatus.PENDING);
        order.setCancelReason("Đã hết hạn giữ hàng.");
        order.setUpdatedAt(now);
    }
}
