package com.nexus.modules.order.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.auction.domain.Auction;
import com.nexus.modules.auction.domain.AuctionStatus;
import com.nexus.modules.auction.repository.AuctionRepository;
import com.nexus.modules.consignment.domain.ConsignmentRequest;
import com.nexus.modules.consignment.domain.ConsignmentServiceType;
import com.nexus.modules.consignment.repository.ConsignmentRequestRepository;
import com.nexus.modules.order.domain.*;
import com.nexus.modules.order.dto.CheckoutRequest;
import com.nexus.modules.order.dto.OrderResponseDTO;
import com.nexus.modules.order.dto.SellerOrderActionRequest;
import com.nexus.modules.order.repository.OrderItemRepository;
import com.nexus.modules.order.repository.OrderRepository;
import com.nexus.modules.order.repository.RefundRecordRepository;
import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.domain.ProductModeration;
import com.nexus.modules.product.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.core.env.Environment;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class OrderServiceImpl implements OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderServiceImpl.class);

    private final OrderRepository orderRepository;
    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.user.repository.UserRepository checkoutUsers;
    private final OrderItemRepository orderItemRepository;
    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.order.repository.CartItemRepository cartItems;
    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.auction.repository.WinnerPaymentObligationRepository winnerObligations;
    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.order.repository.PaymentAttemptRepository paymentAttempts;
    @org.springframework.beans.factory.annotation.Autowired
    private CheckoutShipping checkoutShipping;
    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager entityManager;
    private final ProductRepository productRepository;
    private final AuctionRepository auctionRepository;
    private final ConsignmentRequestRepository consignmentRequestRepository;
    private final RefundRecordRepository refundRecordRepository;
    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.order.repository.ShipmentRepository shipments;
    @org.springframework.beans.factory.annotation.Autowired
    private Environment runtime;

    public OrderServiceImpl(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            ProductRepository productRepository,
            AuctionRepository auctionRepository,
            ConsignmentRequestRepository consignmentRequestRepository,
            RefundRecordRepository refundRecordRepository
    ) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.auctionRepository = auctionRepository;
        this.consignmentRequestRepository = consignmentRequestRepository;
        this.refundRecordRepository = refundRecordRepository;
    }

    @Override
    @Transactional
    public OrderResponseDTO createFixedPriceOrder(String buyerId, CheckoutRequest req, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();

        var items = req.getItems() == null
                ? List.of(new CheckoutRequest.Line(req.getProductId(), req.getQuantity())) : req.getItems();
        if (items.isEmpty() || items.size() > 100) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Đơn hàng cần từ 1 đến 100 dòng sản phẩm.");
        }
        var quantities = new java.util.TreeMap<String, Integer>();
        for (var line : items) {
            if (line == null || line.productId() == null || line.productId().isBlank() || line.quantity() < 1
                    || quantities.putIfAbsent(line.productId(), line.quantity()) != null) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "Sản phẩm hoặc số lượng không hợp lệ, hoặc bị trùng.");
            }
        }
        checkoutUsers.lockCheckoutBuyer(buyerId).orElseThrow(() -> new BusinessException(ErrorCode.ACCESS_DENIED));
        String idemKey = req.getIdempotencyKey() == null || req.getIdempotencyKey().isBlank()
                ? UUID.randomUUID().toString()
                : checkoutKey(buyerId, req.getIdempotencyKey());
        Optional<Order> existing = orderRepository.findByIdempotencyKey(idemKey);
        if (existing.isPresent()) {
            Order prior = existing.get();
            var priorQuantities = prior.getItems().stream().collect(Collectors.toMap(OrderItem::getProductId, OrderItem::getQuantity));
            if (!prior.getBuyerId().equals(buyerId) || prior.getMethod() != req.getMethod()
                    || !quantities.equals(priorQuantities)
                    || !java.util.Objects.equals(prior.getRecipientName(), req.getRecipientName())
                    || !java.util.Objects.equals(prior.getRecipientPhone(), req.getRecipientPhone())
                    || !java.util.Objects.equals(prior.getRecipientAddress(), req.getRecipientAddress())
                    || (prior.getBuyerAddressId() != null && !prior.getBuyerAddressId().equals(req.getBuyerAddressId()))) {
                throw new BusinessException(ErrorCode.CONFLICT, "Mã yêu cầu đã được dùng cho đơn khác.");
            }
            return OrderResponseDTO.fromEntity(prior);
        }
        CheckoutShipping.Quote shippingQuote = null;
        if (checkoutShipping.required()) {
            shippingQuote = checkoutShipping.quote(buyerId, req.getBuyerAddressId(), items);
            if (!shippingQuote.recipientAddress().equals(req.getRecipientAddress())
                    || !shippingQuote.address().getRecipientName().equals(req.getRecipientName())
                    || !shippingQuote.address().getPhone().equals(req.getRecipientPhone())) {
                throw new BusinessException(ErrorCode.CONFLICT, "Địa chỉ nhận hàng đã thay đổi. Hãy chọn lại địa chỉ đã lưu.");
            }
            checkoutShipping.verifyExpectedFee(shippingQuote, req.getExpectedShippingFee());
        }
        var products = new java.util.ArrayList<Product>();
        BigDecimal total = BigDecimal.ZERO;
        String seller = null;
        for (var line : quantities.entrySet()) {
            Product product = productRepository.findByIdForUpdate(line.getKey())
                    .orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm."));
            if (shippingQuote != null) entityManager.refresh(product, jakarta.persistence.LockModeType.PESSIMISTIC_WRITE);
            if (product.getKind() != com.nexus.modules.product.domain.ProductKind.FIXED
                    || product.getModeration() != ProductModeration.APPROVED || product.isPaused()
                    || product.getSellerId().equals(buyerId)) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "Sản phẩm không đủ điều kiện mua.");
            }
            if (seller != null && !seller.equals(product.getSellerId())) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "Vui lòng thanh toán riêng từng người bán.");
            }
            seller = product.getSellerId();
            int available = product.getStock() - product.getReserved() - product.getAllocated() - product.getSold();
            if (available < line.getValue()) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "Số lượng khả dụng không đủ cho " + product.getName() + ".");
            }
            products.add(product);
            total = total.add(product.getPrice().multiply(BigDecimal.valueOf(line.getValue())));
        }
        Order order = new Order(UUID.randomUUID().toString(), buyerId, seller, OrderType.FIXED, total, BigDecimal.ZERO,
                req.getMethod(), req.getRecipientName(), req.getRecipientPhone(), req.getRecipientAddress(), idemKey);
        if (shippingQuote != null) {
            if (shippingQuote.insuranceValue() != CheckoutShipping.insuranceValue(total)) {
                throw new BusinessException(ErrorCode.CONFLICT, "Giá sản phẩm đã thay đổi. Hãy lấy lại phí giao hàng.");
            }
            shippingQuote.applyTo(order);
            if (order.getMethod() == PaymentMethod.COD) CheckoutShipping.carrierCodAmount(order.getAmountDue());
        }
        order.setCreatedAt(now);
        order.setUpdatedAt(now);
        boolean vnpay = req.getMethod() == PaymentMethod.VNPAY;
        order.setReservationStatus(vnpay ? ReservationStatus.ACTIVE : ReservationStatus.COMMITTED);
        order.setStatus(vnpay ? OrderStatus.PAYMENT_PENDING : OrderStatus.AWAITING_SELLER);
        order.setPaymentStatus(PaymentStatus.UNPAID);
        if (vnpay) order.setReservationExpiresAt(now.plus(Duration.ofMinutes(15)));
        for (Product product : products) {
            int quantity = quantities.get(product.getId());
            if (vnpay) product.setReserved(product.getReserved() + quantity);
            else product.setAllocated(product.getAllocated() + quantity);
            order.addItem(new OrderItem(UUID.randomUUID().toString(), product.getId(), product.getName(),
                    quantity, product.getPrice(), product.getImageUrl()));
        }

        if (req.isFromCart()) {
            for (var line : quantities.entrySet()) {
                var cartItem = cartItems.findByUserIdAndProductId(buyerId, line.getKey())
                        .filter(item -> item.getQuantity() == line.getValue())
                        .orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT, "Giỏ hàng đã thay đổi. Hãy tải lại và kiểm tra số lượng."));
                cartItems.delete(cartItem);
            }
        }
        Order saved = orderRepository.save(order);
        log.info("Created FIXED order {} for buyer {} (method: {}, total: {} VND)",
                saved.getId(), buyerId, req.getMethod(), total);
        return OrderResponseDTO.fromEntity(saved);
    }

    private static String checkoutKey(String buyerId, String key) {
        return UUID.nameUUIDFromBytes((buyerId + ":" + key).getBytes(java.nio.charset.StandardCharsets.UTF_8)).toString();
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponseDTO findCheckout(String buyerId, String key) {
        return orderRepository.findByIdempotencyKey(checkoutKey(buyerId, key))
                .filter(order -> order.getBuyerId().equals(buyerId) && order.getOrderType() == OrderType.FIXED)
                .map(OrderResponseDTO::fromEntity)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));
    }

    @Override
    @Transactional
    public OrderResponseDTO createAuctionWinnerOrder(String buyerId, String auctionId, CheckoutRequest req) {
        Auction auction = auctionRepository.findByIdForUpdate(auctionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá."));
        if (auction.getStatus() != AuctionStatus.SOLD) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Phiên đấu giá chưa kết thúc với người thắng cuộc (Status: " + auction.getStatus() + ").");
        }

        if (auction.getWinnerId() == null || !auction.getWinnerId().equals(buyerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải là người chiến thắng phiên đấu giá này.");
        }

        List<Order> previousOrders = orderRepository.findByAuctionIdOrderByCreatedAtDesc(auctionId);
        Optional<Order> activeOrder = previousOrders.stream()
                .filter(order -> order.getStatus() != OrderStatus.CANCELLED)
                .findFirst();
        if (activeOrder.isPresent()) return OrderResponseDTO.fromEntity(activeOrder.get());
        for (Order previous : previousOrders) {
            if (previous.getPaymentStatus() == PaymentStatus.PAID
                    || paymentAttempts.findByOrderIdOrderByCreatedAtDesc(previous.getId()).stream()
                    .anyMatch(attempt -> attempt.isReviewRequired()
                            || "PAID".equals(attempt.getStatus()) || "PENDING".equals(attempt.getStatus()))) {
                throw new BusinessException(ErrorCode.CONFLICT, "Cần đối soát đơn đấu giá đã hủy trước khi thanh toán lại.");
            }
        }

        var obligation = winnerObligations.findByAuctionId(auctionId)
                .filter(value -> buyerId.equals(value.getWinnerId()))
                .orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT, "Chưa có nghĩa vụ thanh toán của người thắng."));
        if (obligation.getStatus() != com.nexus.modules.auction.domain.ObligationStatus.PENDING
                || obligation.getPaymentDeadline() == null || !Instant.now().isBefore(obligation.getPaymentDeadline())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đã hết thời hạn hoặc nghĩa vụ thanh toán đã được xử lý.");
        }
        if (req == null || req.getRecipientName() == null || req.getRecipientName().isBlank()
                || req.getRecipientName().length() > 150 || req.getRecipientPhone() == null
                || !req.getRecipientPhone().strip().matches("0[0-9]{9}")
                || req.getRecipientAddress() == null || req.getRecipientAddress().isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Hãy xác nhận tên, số điện thoại và địa chỉ nhận hàng hợp lệ.");
        }

        Product product = productRepository.findById(auction.getProductId())
                .orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm đấu giá."));

        // Determine if ONLINE_AUCTION or PREMIUM_AUCTION
        OrderType orderType = OrderType.ONLINE_AUCTION;
        if (auction.getConsignmentRequestId() != null) {
            Optional<ConsignmentRequest> crOpt = consignmentRequestRepository.findById(auction.getConsignmentRequestId());
            if (crOpt.isPresent() && crOpt.get().getServiceType() == ConsignmentServiceType.PREMIUM) {
                orderType = OrderType.PREMIUM_AUCTION;
            }
        }

        BigDecimal depositCredit = obligation.getDepositCredited();
        BigDecimal finalPrice = obligation.getWinningPrice();

        String orderId = UUID.randomUUID().toString();
        String retryScope = previousOrders.isEmpty() ? "" : ":" + previousOrders.getFirst().getId();
        String idemKey = (req.getIdempotencyKey() != null && !req.getIdempotencyKey().isBlank())
                ? checkoutKey(buyerId, "auction:" + auctionId + ":" + req.getIdempotencyKey() + retryScope)
                : UUID.randomUUID().toString();

        Order order = new Order(
                orderId,
                buyerId,
                product.getSellerId(),
                orderType,
                finalPrice,
                depositCredit,
                PaymentMethod.VNPAY,
                req.getRecipientName().strip(),
                req.getRecipientPhone().strip(),
                req.getRecipientAddress().strip(),
                idemKey
        );
        order.setAuctionId(auctionId);
        order.setReservationExpiresAt(obligation.getPaymentDeadline());

        // If auction payment obligation was already confirmed as PAID
        if (auction.isPaid()) {
            order.setStatus(OrderStatus.CONFIRMED);
            order.setPaymentStatus(PaymentStatus.PAID);
            order.setReservationStatus(ReservationStatus.COMMITTED);
        } else {
            order.setStatus(OrderStatus.PAYMENT_PENDING);
            order.setPaymentStatus(PaymentStatus.UNPAID);
        }

        OrderItem item = new OrderItem(
                UUID.randomUUID().toString(),
                product.getId(),
                product.getName(),
                1,
                finalPrice,
                product.getImageUrl()
        );
        order.addItem(item);

        Order saved = orderRepository.save(order);
        log.info("Created AUCTION WINNER order {} for auction {} (Type: {}, FinalPrice: {} VND)",
                saved.getId(), auctionId, orderType, finalPrice);
        return OrderResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponseDTO getOrderDetail(String userId, String orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));

        // Only the buyer and seller of this order can view it here.
        if (!order.getBuyerId().equals(userId) && !order.getSellerId().equals(userId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không có quyền truy cập đơn hàng này.");
        }
        var response = OrderResponseDTO.fromEntity(order);
        shipments.findByOrderId(orderId)
                .ifPresent(shipment -> response.applyShipment(shipment, runtime.matchesProfiles("test")));
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponseDTO> getBuyerOrders(String buyerId) {
        return withShipmentDetails(orderRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponseDTO> getSellerOrders(String sellerId) {
        return withShipmentDetails(orderRepository.findBySellerIdOrderByCreatedAtDesc(sellerId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponseDTO> getStaffOrders() {
        return withShipmentDetails(orderRepository.findAllWithItems());
    }

    private List<OrderResponseDTO> withShipmentDetails(List<Order> orders) {
        if (orders.isEmpty()) return List.of();
        boolean allowTestCarrier = runtime.matchesProfiles("test");
        var byOrderId = shipments.findByOrderIdIn(orders.stream().map(Order::getId).toList()).stream()
                .collect(Collectors.toMap(Shipment::getOrderId, shipment -> shipment));
        return orders.stream().map(order -> {
            var response = OrderResponseDTO.fromEntity(order);
            var shipment = byOrderId.get(order.getId());
            if (shipment != null) {
                response.applyShipment(shipment, allowTestCarrier);
            }
            return response;
        }).toList();
    }

    @Override
    @Transactional
    public OrderResponseDTO sellerConfirmOrder(String sellerId, String orderId, SellerOrderActionRequest req) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));

        if (!order.getSellerId().equals(sellerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ người bán của đơn hàng mới có quyền thao tác.");
        }

        if (order.getStatus() != OrderStatus.AWAITING_SELLER) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng không ở trạng thái chờ người bán xác nhận (Status: " + order.getStatus() + ").");
        }

        Instant now = Instant.now();
        if ("CONFIRM".equalsIgnoreCase(req.getAction())) {
            order.setStatus(OrderStatus.CONFIRMED);
            order.setConfirmedBy("SELLER");
            order.setConfirmedAt(now);
            // BR-PAY-01: In COD, confirmed does NOT mean paid
            log.info("Seller {} confirmed order {}", sellerId, orderId);
        } else if ("REJECT".equalsIgnoreCase(req.getAction())) {
            cancelOrder(order, req.getReason() != null ? req.getReason() : "Người bán từ chối nhận đơn");
            order.setConfirmedBy("SELLER");
            order.setConfirmedAt(now);
            log.info("Seller {} rejected order {}. Reason: {}", sellerId, orderId, req.getReason());
        }

        order.setUpdatedAt(now);
        Order saved = orderRepository.save(order);
        return OrderResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public int autoConfirmExpiredOrders(Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();
        Instant cutoff = now.minus(Duration.ofMinutes(30));

        // BR-FP-01: 30 minutes Seller confirmation timeout
        List<Order> expiredOrders = orderRepository.findByStatusAndConfirmedByIsNullAndUpdatedAtLessThanEqual(
                OrderStatus.AWAITING_SELLER, cutoff);

        int count = 0;
        for (Order o : expiredOrders) {
            // Lock order for update to prevent race conditions with Seller
            Optional<Order> lockedOpt = orderRepository.findByIdForUpdate(o.getId());
            if (lockedOpt.isPresent()) {
                Order order = lockedOpt.get();
                if (order.getStatus() == OrderStatus.AWAITING_SELLER && order.getConfirmedBy() == null
                        && !"PENDING".equals(order.getCancellationStatus()) && !order.getUpdatedAt().isAfter(cutoff)) {
                    order.setStatus(OrderStatus.CONFIRMED);
                    order.setConfirmedBy("SYSTEM");
                    order.setConfirmedAt(order.getUpdatedAt().plus(Duration.ofMinutes(30)));
                    order.setUpdatedAt(now);
                    orderRepository.save(order);
                    count++;
                    log.info("Auto-confirmed order {} after 30 minutes timeout (BR-FP-01)", order.getId());
                }
            }
        }
        return count;
    }

    @Override
    @Transactional
    public OrderResponseDTO requestCancellationPreHandover(String buyerId, String orderId, String reason) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));

        if (!order.getBuyerId().equals(buyerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải là người mua của đơn hàng này.");
        }

        requireCancellable(order);
        if ("PENDING".equals(order.getCancellationStatus())) return OrderResponseDTO.fromEntity(order);

        order.setCancellationStatus("PENDING");
        order.setCancelReason(reason);
        order.setUpdatedAt(Instant.now());
        Order saved = orderRepository.save(order);
        log.info("Buyer {} requested cancellation for order {}. Reason: {}", buyerId, orderId, reason);
        return OrderResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public OrderResponseDTO processCancellation(String sellerId, String orderId, boolean approve, String reason) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));

        if (!order.getSellerId().equals(sellerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ người bán mới có quyền duyệt yêu cầu hủy.");
        }

        if (!"PENDING".equalsIgnoreCase(order.getCancellationStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng không có yêu cầu hủy đang chờ duyệt.");
        }

        requireCancellable(order);

        Instant now = Instant.now();
        if (approve) {
            cancelOrder(order, reason != null ? reason : order.getCancelReason());
            order.setCancellationStatus("APPROVED");
        } else {
            order.setCancellationStatus("REJECTED");
        }

        order.setUpdatedAt(now);
        Order saved = orderRepository.save(order);
        return OrderResponseDTO.fromEntity(saved);
    }

    private void requireCancellable(Order order) {
        boolean open = switch (order.getStatus()) {
            case PAYMENT_PENDING, AWAITING_SELLER, CONFIRMED, SHIPPING -> true;
            default -> false;
        };
        if (!open) throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng đã kết thúc, không thể hủy.");
        switch (order.getShippingStatus()) {
            case HANDED_OVER, IN_TRANSIT, DELIVERED, DELIVERY_FAILED, RETURNING, RETURNED ->
                    throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng đã vào quá trình giao nhận, không thể hủy.");
            default -> { }
        }
    }

    private void cancelOrder(Order order, String reason) {
        if (shipments.findByOrderId(order.getId())
                .filter(shipment -> "GHN".equals(shipment.getCarrier()))
                .filter(shipment -> !com.nexus.modules.order.domain.Shipment.GHN_CANCEL_CONFIRMED.equals(shipment.getFailureReason()))
                .isPresent()) {
            throw new BusinessException(ErrorCode.CONFLICT,
                    "GHN cần xác nhận hủy vận đơn trước khi Torii hủy đơn và hoàn tiền.");
        }
        var attempts = paymentAttempts.findByOrderIdOrderByCreatedAtDesc(order.getId());
        if (attempts.stream().anyMatch(a -> "PENDING".equals(a.getStatus()) || a.isReviewRequired())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Cần đối soát thanh toán trước khi hủy đơn.");
        }

        ReservationStatus reservation = order.getReservationStatus();
        if (order.getOrderType() == OrderType.FIXED
                && (reservation == ReservationStatus.ACTIVE || reservation == ReservationStatus.COMMITTED)) {
            for (OrderItem item : order.getItems().stream().sorted(java.util.Comparator.comparing(OrderItem::getProductId)).toList()) {
                Product product = productRepository.findByIdForUpdate(item.getProductId()).orElseThrow();
                boolean reserved = reservation == ReservationStatus.ACTIVE;
                int quantity = reserved ? product.getReserved() : product.getAllocated();
                if (quantity < item.getQuantity()) {
                    throw new BusinessException(ErrorCode.CONFLICT, "Tồn kho của đơn cần được đối soát trước khi hủy.");
                }
                if (reserved) product.setReserved(quantity - item.getQuantity());
                else product.setAllocated(quantity - item.getQuantity());
            }
        }
        order.setStatus(OrderStatus.CANCELLED);
        order.setCancelReason(reason);
        order.setReservationStatus(ReservationStatus.RELEASED);
        boolean prepaid = order.getMethod() == PaymentMethod.VNPAY && order.getPaymentStatus() == PaymentStatus.PAID;
        order.setSettlementStatus(prepaid ? "BLOCKED" : "VOID");
        if (prepaid && refundRecordRepository.findByOrderId(order.getId()).isEmpty()) {
            PaymentAttempt attempt = attempts.stream()
                    .filter(a -> "VNPAY".equals(a.getMethod()) && "PAID".equals(a.getStatus()))
                    .findFirst().orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT,
                            "Cần xác định giao dịch VNPAY đã thu tiền trước khi hủy đơn."));
            RefundRecord refund = new RefundRecord(UUID.randomUUID().toString(), order.getId(), attempt.getAmount(),
                    "Hủy đơn trước bàn giao: " + reason, null, "cancel-" + order.getId());
            refund.setPaymentAttemptId(attempt.getId());
            refundRecordRepository.save(refund);
        }
    }
}
