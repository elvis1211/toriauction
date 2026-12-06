package com.nexus.modules.order.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.auction.domain.Auction;
import com.nexus.modules.auction.repository.AuctionRepository;
import com.nexus.modules.consignment.domain.ConsignmentRequest;
import com.nexus.modules.consignment.domain.ConsignmentServiceType;
import com.nexus.modules.consignment.repository.ConsignmentRequestRepository;
import com.nexus.modules.order.domain.*;
import com.nexus.modules.order.dto.ShipmentResponseDTO;
import com.nexus.modules.order.dto.ShippingFeeQuoteRequestDTO;
import com.nexus.modules.order.dto.ShippingFeeQuoteResponseDTO;
import com.nexus.modules.order.repository.OrderRepository;
import com.nexus.modules.order.repository.PayoutRecordRepository;
import com.nexus.modules.order.repository.ShipmentRepository;
import com.nexus.modules.order.shipping.ShippingProvider;
import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.repository.ProductRepository;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class ShippingServiceImpl implements ShippingService {

    private static final Logger log = LoggerFactory.getLogger(ShippingServiceImpl.class);
    private static final String SOURCE_SELLER_PICKUP = "SELLER_PICKUP";
    private static final String SOURCE_WAREHOUSE_PICKUP = "WAREHOUSE_PICKUP";

    @Value("${torii.test-carrier:false}")
    private boolean testCarrier;

    @Value("${GHN_SHOP_NAME:}")
    private String ghnShopName;
    @Value("${GHN_SHOP_PHONE:}")
    private String ghnShopPhone;
    @Value("${GHN_SHOP_ADDRESS:}")
    private String ghnShopAddress;
    @Value("${GHN_SHOP_DISTRICT_ID:0}")
    private int ghnShopDistrictId;
    @Value("${GHN_SHOP_WARD_CODE:}")
    private String ghnShopWardCode;

    @Value("${TORII_WAREHOUSE_NAME:}")
    private String warehouseName;
    @Value("${TORII_WAREHOUSE_PHONE:}")
    private String warehousePhone;
    @Value("${TORII_WAREHOUSE_ADDRESS:}")
    private String warehouseAddress;
    @Value("${TORII_WAREHOUSE_DISTRICT_ID:0}")
    private int warehouseDistrictId;
    @Value("${TORII_WAREHOUSE_WARD_CODE:}")
    private String warehouseWardCode;

    @Autowired
    private org.springframework.core.env.Environment runtime;
    @Autowired
    private ShippingProvider shippingProvider;
    @Autowired(required = false)
    private ProductRepository productRepository;
    @Autowired(required = false)
    private AuctionRepository auctionRepository;
    @Autowired(required = false)
    private ConsignmentRequestRepository consignmentRequestRepository;
    @Autowired(required = false)
    private UserRepository userRepository;
    @Autowired(required = false)
    @org.springframework.context.annotation.Lazy
    private com.nexus.modules.warehouse.service.WarehouseLifecycleHook warehouseLifecycleHook;

    private final OrderRepository orderRepository;
    private final ShipmentRepository shipmentRepository;
    private final PayoutRecordRepository payoutRecordRepository;
    private final StaffGroupMembershipRepository staffGroupMembershipRepository;

    public ShippingServiceImpl(
            OrderRepository orderRepository,
            ShipmentRepository shipmentRepository,
            PayoutRecordRepository payoutRecordRepository,
            StaffGroupMembershipRepository staffGroupMembershipRepository
    ) {
        this.orderRepository = orderRepository;
        this.shipmentRepository = shipmentRepository;
        this.payoutRecordRepository = payoutRecordRepository;
        this.staffGroupMembershipRepository = staffGroupMembershipRepository;
    }

    private record PickupOrigin(
            String sourceType,
            String fromName,
            String fromPhone,
            String fromAddress,
            Integer fromDistrictId,
            String fromWardCode
    ) {
        boolean hasFeeCoordinates() {
            return fromDistrictId != null && fromDistrictId > 0
                    && fromWardCode != null && !fromWardCode.isBlank();
        }

        boolean hasFullLabelAddress() {
            return hasFeeCoordinates()
                    && fromName != null && !fromName.isBlank()
                    && fromPhone != null && !fromPhone.isBlank()
                    && fromAddress != null && !fromAddress.isBlank();
        }
    }

    private static String firstNonBlank(String... candidates) {
        if (candidates == null) return "";
        for (String c : candidates) {
            if (c != null && !c.isBlank()) {
                return c.strip();
            }
        }
        return "";
    }

    private PickupOrigin buildWarehouseOrigin() {
        return new PickupOrigin(
                SOURCE_WAREHOUSE_PICKUP,
                firstNonBlank(warehouseName),
                firstNonBlank(warehousePhone),
                firstNonBlank(warehouseAddress),
                warehouseDistrictId > 0 ? warehouseDistrictId : null,
                firstNonBlank(warehouseWardCode)
        );
    }

    private PickupOrigin buildSellerOrigin(String sellerId) {
        User seller = (sellerId != null && !sellerId.isBlank() && userRepository != null)
                ? userRepository.findById(sellerId).orElse(null)
                : null;
        String sellerName = seller != null ? firstNonBlank(seller.getShopName(), seller.getFullName(), seller.getName()) : "";
        String sellerPhone = seller != null ? firstNonBlank(seller.getPhone()) : "";
        String sellerAddr = seller != null ? firstNonBlank(seller.getContactAddress()) : "";
        return new PickupOrigin(
                SOURCE_SELLER_PICKUP,
                firstNonBlank(ghnShopName, sellerName),
                firstNonBlank(ghnShopPhone, sellerPhone),
                firstNonBlank(ghnShopAddress, sellerAddr),
                ghnShopDistrictId > 0 ? ghnShopDistrictId : null,
                firstNonBlank(ghnShopWardCode)
        );
    }

    private PickupOrigin resolvePickupOriginForOrder(Order order) {
        if (order != null && order.getOrderType() == OrderType.PREMIUM_AUCTION) {
            return buildWarehouseOrigin();
        }
        return buildSellerOrigin(order != null ? order.getSellerId() : null);
    }

    private PickupOrigin resolvePickupOriginForQuote(ShippingFeeQuoteRequestDTO request) {
        if (request != null && request.getOrderId() != null && !request.getOrderId().isBlank()) {
            Order order = orderRepository.findById(request.getOrderId().strip())
                    .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng để ước tính phí vận chuyển."));
            return resolvePickupOriginForOrder(order);
        }
        if (request != null && request.getAuctionId() != null && !request.getAuctionId().isBlank() && auctionRepository != null) {
            Auction auction = auctionRepository.findById(request.getAuctionId().strip())
                    .orElseThrow(() -> new BusinessException(ErrorCode.AUCTION_NOT_FOUND, "Không tìm thấy phiên đấu giá để ước tính phí vận chuyển."));
            if (auction.getConsignmentRequestId() != null && consignmentRequestRepository != null) {
                Optional<ConsignmentRequest> crOpt = consignmentRequestRepository.findById(auction.getConsignmentRequestId());
                if (crOpt.isPresent() && (crOpt.get().getServiceType() == ConsignmentServiceType.PREMIUM || crOpt.get().isPhysicalCustody())) {
                    return buildWarehouseOrigin();
                }
            }
            String sellerId = (productRepository != null && auction.getProductId() != null)
                    ? productRepository.findById(auction.getProductId()).map(Product::getSellerId).orElse(null)
                    : null;
            return buildSellerOrigin(sellerId);
        }
        if (request != null && request.getProductId() != null && !request.getProductId().isBlank() && productRepository != null) {
            Product product = productRepository.findById(request.getProductId().strip())
                    .orElseThrow(() -> new BusinessException(ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm để ước tính phí vận chuyển."));
            if (consignmentRequestRepository != null) {
                Optional<ConsignmentRequest> crOpt = consignmentRequestRepository.findByProductId(product.getId());
                if (crOpt.isPresent() && (crOpt.get().getServiceType() == ConsignmentServiceType.PREMIUM || crOpt.get().isPhysicalCustody())) {
                    return buildWarehouseOrigin();
                }
            }
            return buildSellerOrigin(product.getSellerId());
        }
        return buildSellerOrigin(null);
    }

    private boolean isTestMockMode() {
        return testCarrier && runtime != null && runtime.matchesProfiles("test");
    }

    private void requireOriginConfigured(PickupOrigin origin, boolean requireFullLabelFields) {
        boolean ok = requireFullLabelFields ? origin.hasFullLabelAddress() : origin.hasFeeCoordinates();
        if (!ok) {
            String target = SOURCE_WAREHOUSE_PICKUP.equals(origin.sourceType())
                    ? "Kho kiểm định Torii (WAREHOUSE_PICKUP)"
                    : "Shop GHN / Người bán (SELLER_PICKUP)";
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "BLOCKED_BY_PROVIDER: " + target + " chưa cấu hình đầy đủ địa chỉ lấy hàng hợp lệ (from_district_id, from_ward_code"
                            + (requireFullLabelFields ? ", tên, số điện thoại, địa chỉ chi tiết" : "") + ")."
            );
        }
    }

    @Override
    @Transactional
    public ShipmentResponseDTO createShippingLabel(String userId, String orderId, Instant testTime) {
        boolean useTestMock = isTestMockMode();
        if (!useTestMock && (shippingProvider == null || !shippingProvider.isConfigured())) {
            throw new BusinessException(ErrorCode.CONFLICT, HttpStatus.SERVICE_UNAVAILABLE, "BLOCKED_BY_GHN_CREDENTIALS");
        }
        Instant now = testTime != null ? testTime : Instant.now();

        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));

        // D1. Phân quyền Shipping Actors:
        // - FIXED & ONLINE_AUCTION: Seller đóng gói và bàn giao
        // - PREMIUM_AUCTION: OPERATIONS Staff đóng gói và bàn giao từ kho vật lý Torii
        String fulfillmentActor = "SELLER";
        if (order.getOrderType() == OrderType.PREMIUM_AUCTION) {
            boolean isOperations = staffGroupMembershipRepository.existsByUserIdAndGroupCode(userId, StaffGroup.OPERATIONS);
            if (!isOperations) {
                throw new BusinessException(ErrorCode.ACCESS_DENIED,
                        "Đơn hàng đấu giá PREMIUM do nhân sự nhóm OPERATIONS xuất kho Torii và tạo vận đơn, người bán không được tự tạo.");
            }
            fulfillmentActor = "OPERATIONS";
        } else {
            if (!order.getSellerId().equals(userId)) {
                throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ người bán của đơn hàng mới có quyền tạo mã vận đơn.");
            }
        }

        // Idempotency: Không tạo trùng lặp shipment
        Optional<Shipment> existing = shipmentRepository.findByOrderId(orderId);
        if (existing.isPresent()) {
            return ShipmentResponseDTO.fromEntity(existing.get());
        }

        if (order.getStatus() != OrderStatus.CONFIRMED
                || (order.getMethod() == PaymentMethod.VNPAY && order.getPaymentStatus() != PaymentStatus.PAID)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng phải được xác nhận hoặc đã thanh toán trước khi tạo vận đơn.");
        }

        if (order.getOrderType() != OrderType.FIXED && ("0900000000".equals(order.getRecipientPhone())
                || "Địa chỉ mặc định".equals(order.getRecipientAddress()))) {
            throw new BusinessException(ErrorCode.CONFLICT, "Cần xác nhận lại địa chỉ giao hàng của người thắng.");
        }

        if (order.getOrderType() == OrderType.PREMIUM_AUCTION && warehouseLifecycleHook != null) {
            warehouseLifecycleHook.validatePremiumOrderReadyForShipping(order);
        }

        PickupOrigin origin = resolvePickupOriginForOrder(order);
        Instant slaMaxDeadline = now.plus(Duration.ofHours(72));
        String carrierCode;
        String trackingCode;
        String notes;

        if (useTestMock) {
            carrierCode = "MOCK_GHN";
            trackingCode = "MOCK-GHN-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
            notes = "PICKUP_SOURCE=" + origin.sourceType() + ";MOCK=true";
            log.info("Generating test carrier tracking code {} for order {} ({})", trackingCode, orderId, origin.sourceType());
        } else {
            requireOriginConfigured(origin, true);
            int codAmount = (order.getMethod() == PaymentMethod.COD && order.getPaymentStatus() != PaymentStatus.PAID)
                    ? CheckoutShipping.carrierCodAmount(order.getAmountDue())
                    : 0;
            int paymentTypeId = order.getMethod() == PaymentMethod.COD && order.getShippingFee() == null ? 2 : 1;
            var created = shippingProvider.createShippingOrder(new ShippingProvider.CreateOrderCommand(
                    order.getId(),
                    origin.fromName(),
                    origin.fromPhone(),
                    origin.fromAddress(),
                    origin.fromWardCode(),
                    origin.fromDistrictId(),
                    order.getRecipientName(),
                    order.getRecipientPhone(),
                    order.getRecipientAddress(),
                    order.getToWardCode(),
                    order.getToDistrictId(),
                    order.getShippingWeightGrams() == null ? 1000 : order.getShippingWeightGrams(),
                    codAmount,
                    CheckoutShipping.insuranceValue(order.getTotal()),
                    "Don hang Torii " + order.getId(),
                    "Torii fulfillment actor: " + fulfillmentActor + " (" + origin.sourceType() + ")",
                    paymentTypeId,
                    "KHONGCHOXEMHANG"
            ));
            carrierCode = "GHN";
            trackingCode = created.orderCode();
            notes = "GHN_ENV=" + shippingProvider.environment()
                    + ";pickup_source=" + origin.sourceType()
                    + ";client_order_code=" + order.getId();
        }

        String shipmentId = UUID.randomUUID().toString();
        Shipment shipment = new Shipment(
                shipmentId,
                orderId,
                carrierCode,
                trackingCode,
                ShippingStatus.LABEL_CREATED,
                fulfillmentActor
        );
        shipment.setLabelCreatedAt(now);
        shipment.setSlaDeadline(slaMaxDeadline);
        shipment.setNotes(notes);
        shipment.setCreatedAt(now);
        shipment.setUpdatedAt(now);

        order.setShippingStatus(ShippingStatus.LABEL_CREATED);
        order.setTrackingCode(trackingCode);
        order.setLabelCreatedAt(now);
        order.setSlaDeadline(slaMaxDeadline);
        order.setStatus(OrderStatus.SHIPPING);
        order.setUpdatedAt(now);

        orderRepository.save(order);
        Shipment saved = shipmentRepository.save(shipment);

        log.info("Created GHN shipping label for order {} (tracking: {}, carrier: {}, actor: {}, origin: {}, SLA: {})",
                orderId, trackingCode, carrierCode, fulfillmentActor, origin.sourceType(), slaMaxDeadline);
        return ShipmentResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public ShipmentResponseDTO syncShipmentStatus(String userId, String orderId, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));
        boolean isOperations = staffGroupMembershipRepository.existsByUserIdAndGroupCode(userId, StaffGroup.OPERATIONS);
        boolean isFinance = staffGroupMembershipRepository.existsByUserIdAndGroupCode(userId, StaffGroup.FINANCE);
        if (!order.getSellerId().equals(userId) && !isOperations && !isFinance) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không có quyền đồng bộ trạng thái vận đơn cho đơn hàng này.");
        }
        Shipment shipment = shipmentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Đơn hàng chưa có vận đơn để đồng bộ."));
        if (shippingProvider == null || !shippingProvider.isConfigured()) {
            throw new BusinessException(ErrorCode.CONFLICT, HttpStatus.SERVICE_UNAVAILABLE, "BLOCKED_BY_GHN_CREDENTIALS");
        }
        ShippingProvider.VerifiedStatus verified = shippingProvider.query(order.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "GHN chưa có dữ liệu cho mã đơn tham chiếu " + order.getId()));
        String auditNote = "GHN_ENV=" + shippingProvider.environment()
                + ";raw_status=" + verified.status()
                + ";client_order_code=" + verified.clientOrderCode();
        if ("cancel".equalsIgnoreCase(verified.status())) {
            if (shipment.getHandedOverAt() != null || order.getHandedOverAt() != null
                    || shipment.getDeliveredAt() != null || order.getDeliveredAt() != null) {
                throw new BusinessException(ErrorCode.CONFLICT, "GHN báo hủy sau bàn giao. Cần đối soát vận đơn.");
            }
            if (!Shipment.GHN_CANCEL_CONFIRMED.equals(shipment.getFailureReason())) {
                shipment.setStatus(ShippingStatus.DELIVERY_FAILED);
                shipment.setFailureReason(Shipment.GHN_CANCEL_CONFIRMED);
                shipment.setUpdatedAt(now);
                appendShipmentNote(shipment, auditNote + "@" + now);
            }
            return ShipmentResponseDTO.fromEntity(shipment);
        }
        if (order.getStatus() != OrderStatus.CANCELLED
                && Shipment.GHN_CANCEL_CONFIRMED.equals(shipment.getFailureReason())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Vận đơn GHN đã hủy. Cần đối soát trạng thái mới.");
        }
        ShippingStatus mappedStatus = ShippingProvider.mapGhnStatus(verified.status());
        if (order.getStatus() != OrderStatus.CANCELLED) order.setTrackingCode(verified.orderCode());
        shipment.setTrackingCode(verified.orderCode());
        return applyShippingTransition(order, shipment, mappedStatus, now, auditNote, true);
    }

    @Override
    public ShippingFeeQuoteResponseDTO estimateShippingFee(ShippingFeeQuoteRequestDTO request) {
        if (request != null && (request.getFromDistrictId() != null
                || (request.getFromWardCode() != null && !request.getFromWardCode().isBlank()))) {
            throw new BusinessException(
                    ErrorCode.BAD_REQUEST,
                    "Người mua không được phép tự chỉ định địa chỉ lấy hàng (fromDistrictId/fromWardCode). Hệ thống tự động xác định nguồn lấy hàng theo loại giao dịch."
            );
        }

        PickupOrigin origin = resolvePickupOriginForQuote(request);
        String env = shippingProvider != null ? shippingProvider.environment() : "staging";
        if (shippingProvider == null || !shippingProvider.isConfigured()) {
            return new ShippingFeeQuoteResponseDTO(
                    false, "GHN", env, null, null, null, origin.sourceType(),
                    "GHN chưa được cấu hình. Phí vận chuyển thực tế sẽ được cập nhật khi kết nối GHN."
            );
        }

        if (!isTestMockMode()) {
            requireOriginConfigured(origin, false);
        }

        ShippingFeeQuoteRequestDTO serverScopedRequest = new ShippingFeeQuoteRequestDTO();
        serverScopedRequest.setFromDistrictId(origin.fromDistrictId() != null ? origin.fromDistrictId() : 1442);
        serverScopedRequest.setFromWardCode(origin.fromWardCode() != null && !origin.fromWardCode().isBlank() ? origin.fromWardCode() : "20101");
        if (request != null) {
            serverScopedRequest.setToDistrictId(request.getToDistrictId());
            serverScopedRequest.setToWardCode(request.getToWardCode());
            serverScopedRequest.setWeight(request.getWeight());
            serverScopedRequest.setInsuranceValue(request.getInsuranceValue());
            serverScopedRequest.setServiceTypeId(request.getServiceTypeId());
        }

        ShippingProvider.FeeQuote quote = shippingProvider.calculateFee(serverScopedRequest);
        return new ShippingFeeQuoteResponseDTO(
                true, "GHN", env, quote.totalFee(), quote.serviceFee(), quote.insuranceFee(), origin.sourceType(),
                "Ước tính phí vận chuyển trực tiếp từ GHN (" + env + " · " + origin.sourceType() + ")."
        );
    }

    @Override
    @Transactional
    public ShipmentResponseDTO processCarrierEvent(String trackingCode, ShippingStatus newStatus, Instant eventTime) {
        if (!testCarrier || !runtime.matchesProfiles("test")) throw new BusinessException(ErrorCode.CONFLICT, "BLOCKED_BY_GHN_CREDENTIALS");
        Instant now = eventTime != null ? eventTime : Instant.now();

        Shipment shipment = shipmentRepository.findByTrackingCode(trackingCode)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vận đơn với mã: " + trackingCode));

        Order order = orderRepository.findByIdForUpdate(shipment.getOrderId())
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng cho vận đơn: " + trackingCode));

        return applyShippingTransition(order, shipment, newStatus, now, "CARRIER_EVENT=" + newStatus, false);
    }

    private void validateTransition(ShippingStatus current, ShippingStatus next) {
        if (current == next) {
            return;
        }
        if (current == ShippingStatus.DELIVERED || current == ShippingStatus.RETURNED) {
            throw new BusinessException(ErrorCode.CONFLICT,
                    "Vận đơn đã ở trạng thái kết thúc (" + current + "), không thể chuyển sang " + next + ".");
        }
        if (current == ShippingStatus.RETURNING && next != ShippingStatus.RETURNED) {
            throw new BusinessException(ErrorCode.CONFLICT,
                    "Vận đơn đang hoàn hàng (RETURNING) chỉ có thể chuyển sang đã hoàn (RETURNED).");
        }
        if (current == ShippingStatus.NONE || current == ShippingStatus.SHIPMENT_REQUESTED || current == ShippingStatus.LABEL_CREATED) {
            boolean allowed = next == ShippingStatus.LABEL_CREATED
                    || next == ShippingStatus.PICKUP_PENDING
                    || next == ShippingStatus.HANDED_OVER;
            if (!allowed) {
                throw new BusinessException(ErrorCode.CONFLICT,
                        "Vận đơn phải được bàn giao cho đơn vị vận chuyển (HANDED_OVER) trước khi chuyển từ " + current + " sang " + next + ".");
            }
            return;
        }
        if (current == ShippingStatus.PICKUP_PENDING) {
            if (next != ShippingStatus.HANDED_OVER) {
                throw new BusinessException(ErrorCode.CONFLICT,
                        "Vận đơn đang chờ lấy hàng (PICKUP_PENDING) chỉ có thể chuyển sang đã bàn giao (HANDED_OVER).");
            }
            return;
        }
        if (current == ShippingStatus.HANDED_OVER) {
            boolean allowed = next == ShippingStatus.IN_TRANSIT
                    || next == ShippingStatus.DELIVERED
                    || next == ShippingStatus.DELIVERY_FAILED
                    || next == ShippingStatus.RETURNING;
            if (!allowed) {
                throw new BusinessException(ErrorCode.CONFLICT,
                        "Không thể chuyển lùi hoặc chuyển không hợp lệ từ HANDED_OVER sang " + next + ".");
            }
            return;
        }
        if (current == ShippingStatus.IN_TRANSIT) {
            boolean allowed = next == ShippingStatus.DELIVERED
                    || next == ShippingStatus.DELIVERY_FAILED
                    || next == ShippingStatus.RETURNING;
            if (!allowed) {
                throw new BusinessException(ErrorCode.CONFLICT,
                        "Không thể chuyển lùi từ IN_TRANSIT sang " + next + ".");
            }
            return;
        }
        if (current == ShippingStatus.DELIVERY_FAILED) {
            boolean allowed = next == ShippingStatus.IN_TRANSIT
                    || next == ShippingStatus.DELIVERED
                    || next == ShippingStatus.RETURNING
                    || next == ShippingStatus.RETURNED;
            if (!allowed) {
                throw new BusinessException(ErrorCode.CONFLICT,
                        "Không thể chuyển lùi từ DELIVERY_FAILED sang " + next + ".");
            }
        }
    }

    private void appendShipmentNote(Shipment shipment, String entry) {
        if (entry == null || entry.isBlank()) return;
        String current = shipment.getNotes();
        if (current == null || current.isBlank()) {
            shipment.setNotes(entry.strip());
        } else {
            shipment.setNotes(current + " | " + entry.strip());
        }
    }

    private ShipmentResponseDTO applyShippingTransition(Order order, Shipment shipment, ShippingStatus newStatus, Instant now, String auditEntry, boolean verifiedSnapshot) {
        ShippingStatus currentStatus = shipment.getStatus() != null ? shipment.getStatus() : ShippingStatus.NONE;
        if (order.getStatus() == OrderStatus.CANCELLED) {
            if (currentStatus != newStatus) {
                shipment.setStatus(newStatus);
                shipment.setUpdatedAt(now);
                appendShipmentNote(shipment, "RECONCILIATION_CANCELLED_ORDER:" + auditEntry + "@" + now);
                shipmentRepository.save(shipment);
                log.warn("Carrier status {} received for cancelled order {}", newStatus, order.getId());
            }
            return ShipmentResponseDTO.fromEntity(shipment);
        }
        if (currentStatus == newStatus) return ShipmentResponseDTO.fromEntity(shipment);
        boolean beforeHandover = switch (currentStatus) {
            case NONE, SHIPMENT_REQUESTED, LABEL_CREATED, PICKUP_PENDING -> true;
            default -> false;
        };
        boolean observedAfterHandover = verifiedSnapshot && beforeHandover
                && (newStatus == ShippingStatus.IN_TRANSIT || newStatus == ShippingStatus.DELIVERED);
        if (!observedAfterHandover) validateTransition(currentStatus, newStatus);
        if (observedAfterHandover) {
            if (order.getHandedOverAt() == null) order.setHandedOverAt(now);
            if (shipment.getHandedOverAt() == null) shipment.setHandedOverAt(now);
            if (shipment.getSlaDeadline() != null && now.isAfter(shipment.getSlaDeadline())) {
                shipment.setSlaBreached(true);
                order.setSlaBreached(true);
            }
        }

        shipment.setStatus(newStatus);
        shipment.setUpdatedAt(now);
        appendShipmentNote(shipment, auditEntry + "@" + now);

        // BR-SHIP-01: Bàn giao chỉ được công nhận khi GHN quét nhận thực tế
        if (newStatus == ShippingStatus.PICKUP_PENDING || newStatus == ShippingStatus.SHIPMENT_REQUESTED || newStatus == ShippingStatus.LABEL_CREATED) {
            if (order.getShippingStatus() == ShippingStatus.NONE || order.getShippingStatus() == ShippingStatus.SHIPMENT_REQUESTED
                    || order.getShippingStatus() == ShippingStatus.LABEL_CREATED) {
                order.setShippingStatus(ShippingStatus.LABEL_CREATED);
            }
        } else if (newStatus == ShippingStatus.HANDED_OVER) {
            if (shipment.getHandedOverAt() == null) shipment.setHandedOverAt(now);
            if (order.getHandedOverAt() == null) order.setHandedOverAt(now);
            order.setShippingStatus(ShippingStatus.HANDED_OVER);

            if (shipment.getSlaDeadline() != null && now.isAfter(shipment.getSlaDeadline())) {
                shipment.setSlaBreached(true);
                order.setSlaBreached(true);
                log.warn("SLA BREACH: Shipment {} handed over at {} exceeding SLA deadline {}",
                        shipment.getTrackingCode(), now, shipment.getSlaDeadline());
            }
        } else if (newStatus == ShippingStatus.IN_TRANSIT) {
            if (shipment.getHandedOverAt() == null) shipment.setHandedOverAt(now);
            if (order.getHandedOverAt() == null) order.setHandedOverAt(now);
            if (order.getShippingStatus() == ShippingStatus.LABEL_CREATED
                    || order.getShippingStatus() == ShippingStatus.PICKUP_PENDING
                    || order.getShippingStatus() == ShippingStatus.NONE) {
                order.setShippingStatus(ShippingStatus.HANDED_OVER);
            }
        } else if (newStatus == ShippingStatus.DELIVERED) {
            if (shipment.getDeliveredAt() == null) shipment.setDeliveredAt(now);
            if (order.getDeliveredAt() == null) order.setDeliveredAt(now);
            order.setShippingStatus(ShippingStatus.DELIVERED);
            if (order.getStatus() != OrderStatus.COMPLETED && order.getStatus() != OrderStatus.RETURNED
                    && order.getStatus() != OrderStatus.CANCELLED) {
                order.setStatus(OrderStatus.DELIVERED);
            }

            // BR-FIN-01: Kích hoạt thời gian giữ tiền 7 ngày (168 giờ) - TUYỆT ĐỐI KHÔNG tự set COD PAID ở đây
            Optional<PayoutRecord> existingPayout = payoutRecordRepository.findByOrderId(order.getId());
            if (existingPayout.isEmpty()) {
                Instant holdUntil = now.plus(Duration.ofHours(168));
                BigDecimal gross = order.getTotal();
                BigDecimal platformFee = BigDecimal.ZERO;
                BigDecimal netPayout = gross.subtract(platformFee);

                PayoutRecord payout = new PayoutRecord(
                        UUID.randomUUID().toString(),
                        order.getId(),
                        order.getSellerId(),
                        gross,
                        platformFee,
                        BigDecimal.ZERO,
                        netPayout,
                        holdUntil
                );
                payout.setStatus(PayoutStatus.HOLDING_7_DAYS);
                payout.setFeePolicyStatus("BLOCKED_BY_POLICY");
                payout.setSettlementBlocked(true);
                payout.setFeePolicyNotes("Chính sách biểu phí hoa hồng chưa được Hội đồng phê duyệt (BR-FP-02). Tạm khóa quyết toán giải ngân (BLOCKED_BY_POLICY).");
                payoutRecordRepository.save(payout);
                log.info("Created 7-day Payout Hold for order {} (Seller: {}, Hold until: {})",
                        order.getId(), order.getSellerId(), holdUntil);
            }
        } else if (newStatus == ShippingStatus.DELIVERY_FAILED) {
            shipment.setFailureReason("Giao hàng không thành công sau các lần phát của GHN");
            order.setShippingStatus(ShippingStatus.DELIVERY_FAILED);
        } else if (newStatus == ShippingStatus.RETURNING || newStatus == ShippingStatus.RETURNED) {
            order.setShippingStatus(order.getDeliveredAt() != null ? ShippingStatus.DELIVERED : ShippingStatus.DELIVERY_FAILED);
        }

        order.setUpdatedAt(now);
        orderRepository.save(order);
        Shipment saved = shipmentRepository.save(shipment);
        log.info("Processed GHN carrier transition {} -> {} for tracking {}", currentStatus, newStatus, shipment.getTrackingCode());
        return ShipmentResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public int checkSlaBreaches(Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();
        List<Shipment> pendingHandover = shipmentRepository.findByStatus(ShippingStatus.LABEL_CREATED);

        int count = 0;
        for (Shipment s : pendingHandover) {
            if (s.getSlaDeadline() != null && now.isAfter(s.getSlaDeadline()) && !s.isSlaBreached()) {
                s.setSlaBreached(true);
                shipmentRepository.save(s);
                orderRepository.findById(s.getOrderId()).ifPresent(o -> {
                    o.setSlaBreached(true);
                    orderRepository.save(o);
                });
                count++;
                log.warn("Marked shipment {} as SLA BREACHED", s.getTrackingCode());
            }
        }
        return count;
    }

    @Override
    public Map<String, Object> pickupOriginDiagnostics() {
        Map<String, Object> root = new LinkedHashMap<>();
        root.put("sellerPickup", summarizeOriginStatus(
                ghnShopName, "GHN_SHOP_NAME",
                ghnShopPhone, "GHN_SHOP_PHONE",
                ghnShopAddress, "GHN_SHOP_ADDRESS",
                ghnShopDistrictId, "GHN_SHOP_DISTRICT_ID",
                ghnShopWardCode, "GHN_SHOP_WARD_CODE"
        ));
        root.put("warehousePickup", summarizeOriginStatus(
                warehouseName, "TORII_WAREHOUSE_NAME",
                warehousePhone, "TORII_WAREHOUSE_PHONE",
                warehouseAddress, "TORII_WAREHOUSE_ADDRESS",
                warehouseDistrictId, "TORII_WAREHOUSE_DISTRICT_ID",
                warehouseWardCode, "TORII_WAREHOUSE_WARD_CODE"
        ));
        return root;
    }

    private static Map<String, Object> summarizeOriginStatus(
            String name, String nameKey,
            String phone, String phoneKey,
            String address, String addressKey,
            int districtId, String districtKey,
            String wardCode, String wardKey
    ) {
        List<String> missing = new ArrayList<>();
        if (name == null || name.isBlank()) missing.add(nameKey);
        if (phone == null || phone.isBlank()) missing.add(phoneKey);
        if (address == null || address.isBlank()) missing.add(addressKey);
        if (districtId <= 0) missing.add(districtKey);
        if (wardCode == null || wardCode.isBlank()) missing.add(wardKey);
        boolean feeCoordinatesConfigured = districtId > 0 && wardCode != null && !wardCode.isBlank();
        boolean fullLabelAddressConfigured = missing.isEmpty();
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("feeCoordinatesConfigured", feeCoordinatesConfigured);
        summary.put("fullLabelAddressConfigured", fullLabelAddressConfigured);
        summary.put("missingFields", missing);
        return summary;
    }
}
