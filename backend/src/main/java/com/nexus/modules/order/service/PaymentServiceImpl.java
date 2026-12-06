package com.nexus.modules.order.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.modules.auction.domain.*;
import com.nexus.modules.auction.repository.*;
import com.nexus.modules.auction.service.WalletService;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.order.domain.*;
import com.nexus.modules.order.dto.OrderResponseDTO;
import com.nexus.modules.order.dto.VNPayInitResponseDTO;
import com.nexus.modules.order.dto.VNPayReturnVerifyDTO;
import com.nexus.modules.order.repository.OrderItemRepository;
import com.nexus.modules.order.repository.OrderRepository;
import com.nexus.modules.order.repository.PaymentAttemptRepository;
import com.nexus.modules.order.repository.PayoutRecordRepository;
import com.nexus.modules.order.repository.RefundRecordRepository;
import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.repository.ProductRepository;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URI;
import java.security.MessageDigest;
import org.springframework.http.HttpStatus;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class PaymentServiceImpl implements PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentServiceImpl.class);

    @Value("${VNPAY_TMN_CODE:}")
    private String vnpTmnCode;
    @Value("${VNPAY_HASH_SECRET:}")
    private String vnpHashSecret;
    @Value("${VNPAY_PAYMENT_URL:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}")
    private String vnpPaymentUrl;
    @Value("${VNPAY_API_URL:https://sandbox.vnpayment.vn/merchant_webapi/api/transaction}")
    private String vnpApiUrl;
    @Value("${VNPAY_RETURN_URL:}")
    private String vnpReturnUrl;
    @Value("${VNPAY_IPN_URL:}")
    private String vnpIpnUrl;

    private static final String CANONICAL_VNPAY_IPN_PATH = "/api/v1/webhooks/vnpay/ipn";

    private boolean configured() {
        return vnpTmnCode.matches("[A-Za-z0-9]{8}") && !vnpHashSecret.isBlank()
                && "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html".equals(vnpPaymentUrl)
                && returnUrlValid(vnpReturnUrl)
                && ipnUrlValid();
    }

    private boolean ipnUrlValid() {
        return httpsUrl(vnpIpnUrl, CANONICAL_VNPAY_IPN_PATH);
    }

    private static boolean returnUrlValid(String value) {
        if (httpsUrl(value, null)) return true;
        try {
            URI uri = URI.create(value);
            return "http".equals(uri.getScheme())
                    && ("localhost".equals(uri.getHost()) || "127.0.0.1".equals(uri.getHost()))
                    && uri.getUserInfo() == null && uri.getFragment() == null;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static boolean httpsUrl(String value, String path) {
        try {
            URI uri = URI.create(value);
            return "https".equals(uri.getScheme()) && uri.getHost() != null
                    && uri.getUserInfo() == null && uri.getFragment() == null
                    && (path == null || path.equals(uri.getPath()));
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private void requireConfiguration() {
        if (!configured()) {
            String message = ipnUrlValid()
                    ? "VNPAY Sandbox chưa được cấu hình đầy đủ."
                    : "VNPAY Sandbox chưa cấu hình địa chỉ IPN HTTPS để xác nhận giao dịch.";
            throw new BusinessException(ErrorCode.CONFLICT, HttpStatus.SERVICE_UNAVAILABLE, message);
        }
    }

    private final AuctionRepository auctions;
    private final WinnerPaymentObligationRepository obligations;
    private final DepositRepository deposits;
    private final WalletService wallets;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final PaymentAttemptRepository paymentAttemptRepository;
    private final ProductRepository productRepository;
    private final StaffGroupMembershipRepository staffGroupMembershipRepository;
    private final com.nexus.modules.order.repository.ShipmentRepository shipments;
    private final org.springframework.core.env.Environment runtime;
    @org.springframework.beans.factory.annotation.Autowired
    private PayoutRecordRepository payoutRecordRepository;
    @org.springframework.beans.factory.annotation.Autowired
    private RefundRecordRepository refundRecordRepository;

    private TransactionTemplate refundTransactions;

    @org.springframework.beans.factory.annotation.Autowired
    void configureRefundTransactions(PlatformTransactionManager manager) {
        refundTransactions = new TransactionTemplate(manager);
        refundTransactions.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public PaymentServiceImpl(
            AuctionRepository auctions, WinnerPaymentObligationRepository obligations, DepositRepository deposits, WalletService wallets,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            PaymentAttemptRepository paymentAttemptRepository,
            ProductRepository productRepository,
            StaffGroupMembershipRepository staffGroupMembershipRepository,
            com.nexus.modules.order.repository.ShipmentRepository shipments,
            org.springframework.core.env.Environment runtime
    ) {
        this.auctions = auctions;
        this.obligations = obligations;
        this.deposits = deposits;
        this.wallets = wallets;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.paymentAttemptRepository = paymentAttemptRepository;
        this.productRepository = productRepository;
        this.staffGroupMembershipRepository = staffGroupMembershipRepository;
        this.shipments = shipments;
        this.runtime = runtime;
    }

    @Override
    @Transactional
    public VNPayInitResponseDTO initiateVNPayPayment(String buyerId, String orderId, String ipAddress, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();

        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));

        if (!order.getBuyerId().equals(buyerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải là chủ sở hữu của đơn hàng này.");
        }

        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng này đã được thanh toán thành công trước đó.");
        }

        requireConfiguration();
        boolean fixed = order.getOrderType() == OrderType.FIXED;
        Auction auction = fixed ? null : auctions.findByIdForUpdate(order.getAuctionId()).orElseThrow();
        var obligation = fixed ? null : obligations.findByAuctionId(auction.getId()).orElseThrow();
        Instant expires = fixed ? order.getReservationExpiresAt() : obligation.getPaymentDeadline();
        BigDecimal charge = fixed ? order.getAmountDue() : obligation.getRemainingAmount();
        if (order.getMethod() != PaymentMethod.VNPAY || order.getStatus() != OrderStatus.PAYMENT_PENDING
                || expires == null || !now.isBefore(expires) || charge.signum() <= 0
                || (fixed && order.getReservationStatus() != ReservationStatus.ACTIVE)
                || (!fixed && (auction.getStatus() != AuctionStatus.SOLD
                        || obligation.getStatus() != ObligationStatus.PENDING || !buyerId.equals(obligation.getWinnerId())))
                || "PENDING".equals(order.getCancellationStatus())
                || paymentAttemptRepository.findByOrderIdOrderByCreatedAtDesc(orderId).stream().anyMatch(PaymentAttempt::isReviewRequired)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng không còn đủ điều kiện thanh toán.");
        }
        Optional<PaymentAttempt> pending = paymentAttemptRepository.findTopByOrderIdAndStatusOrderByCreatedAtDesc(orderId, "PENDING");
        // Tạo bản ghi PaymentAttempt
        String attemptId = pending.map(PaymentAttempt::getId).orElseGet(() -> UUID.randomUUID().toString().replace("-", ""));
        PaymentAttempt attempt = new PaymentAttempt(
                attemptId,
                order.getId(),
                "VNPAY",
                charge,
                "PENDING"
        );
        if (pending.isEmpty()) {
            attempt.setCreatedAt(now);
            paymentAttemptRepository.save(attempt);
        } else {
            attempt = pending.get();
        }

        // Xây dựng tham số VNPay URL
        long amountInVndCents = charge.movePointRight(2).longValueExact();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyyMMddHHmmss").withZone(ZoneId.of("Asia/Ho_Chi_Minh"));
        String createDate = formatter.format(attempt.getCreatedAt());

        Map<String, String> vnpParams = new TreeMap<>();
        vnpParams.put("vnp_Version", "2.1.0");
        vnpParams.put("vnp_Command", "pay");
        vnpParams.put("vnp_TmnCode", vnpTmnCode);
        vnpParams.put("vnp_Amount", String.valueOf(amountInVndCents));
        vnpParams.put("vnp_CurrCode", "VND");
        vnpParams.put("vnp_TxnRef", attemptId);
        vnpParams.put("vnp_OrderInfo", "Thanh toan don hang Torii " + order.getId());
        vnpParams.put("vnp_OrderType", "other");
        vnpParams.put("vnp_Locale", "vn");
        vnpParams.put("vnp_ReturnUrl", vnpReturnUrl);
        vnpParams.put("vnp_IpAddr", ipAddress != null ? ipAddress : "127.0.0.1");
        vnpParams.put("vnp_CreateDate", createDate);
        vnpParams.put("vnp_ExpireDate", formatter.format(expires));

        // Sinh chuỗi hash HMAC SHA512
        String queryUrl = buildQueryUrl(vnpParams);
        String vnpSecureHash = hmacSHA512(vnpHashSecret, buildRawHashData(vnpParams));
        String finalPaymentUrl = vnpPaymentUrl + "?" + queryUrl + "&vnp_SecureHash=" + vnpSecureHash;

        log.info("Initiated VNPay sandbox URL for order {} (attempt: {})", orderId, attemptId);
        return new VNPayInitResponseDTO(orderId, attemptId, finalPaymentUrl, expires);
    }

    private Map<String, String> verifySignedCallbackParams(Map<String, String> queryParams) {
        requireConfiguration();
        String signature = queryParams != null ? queryParams.getOrDefault("vnp_SecureHash", "") : "";
        Map<String, String> fields = new TreeMap<>();
        if (queryParams != null) {
            queryParams.forEach((key, value) -> {
                if (key != null && key.startsWith("vnp_") && !key.equals("vnp_SecureHash")
                        && !key.equals("vnp_SecureHashType") && value != null && !value.isEmpty()) {
                    fields.put(key, value);
                }
            });
        }
        String expected = hmacSHA512(vnpHashSecret, buildRawHashData(fields));
        if (!signature.matches("[0-9a-fA-F]{128}") || !MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.US_ASCII),
                signature.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.US_ASCII))
                || !vnpTmnCode.equals(fields.get("vnp_TmnCode"))) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chữ ký hoặc mã đơn vị VNPAY không hợp lệ.");
        }
        return fields;
    }

    private record CallbackOutcome(OrderResponseDTO order, boolean alreadyConfirmed) {}

    @Override
    @Transactional
    public OrderResponseDTO processVNPayCallback(Map<String, String> queryParams, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();
        return applyVerifiedResultInternal(verifySignedCallbackParams(queryParams), now).order();
    }

    @Override
    @Transactional
    public Map<String, String> processVNPayIpn(Map<String, String> queryParams, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();
        CallbackOutcome outcome = applyVerifiedResultInternal(verifySignedCallbackParams(queryParams), now);
        if (outcome.alreadyConfirmed()) {
            return Map.of("RspCode", "02", "Message", "Order already confirmed");
        }
        return Map.of("RspCode", "00", "Message", "Confirm Success");
    }

    @Override
    @Transactional
    public VNPayReturnVerifyDTO verifyVNPayReturn(String buyerId, Map<String, String> queryParams, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();
        Map<String, String> fields = verifySignedCallbackParams(queryParams);
        String attemptId = fields.getOrDefault("vnp_TxnRef", "");
        if (!attemptId.matches("[0-9a-f]{32}")) {
            throw new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy mã giao dịch VNPAY hợp lệ.");
        }
        String orderId = paymentAttemptRepository.findOrderIdByAttemptId(attemptId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy giao dịch VNPAY."));
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));
        if (!order.getBuyerId().equals(buyerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải là chủ sở hữu của đơn hàng này.");
        }
        PaymentAttempt attempt = paymentAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy lần thanh toán VNPAY."));
        String amount = fields.getOrDefault("vnp_Amount", "");
        if (!amount.matches("[0-9]{1,15}")
                || Long.parseLong(amount) != attempt.getAmount().movePointRight(2).longValueExact()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Số tiền thanh toán VNPAY không khớp.");
        }
        String code = fields.getOrDefault("vnp_ResponseCode", "");
        String txStatus = fields.getOrDefault("vnp_TransactionStatus", "");
        if ("00".equals(code) && "00".equals(txStatus)) {
            if (order.getPaymentStatus() == PaymentStatus.PAID && "PAID".equals(attempt.getStatus())) {
                return new VNPayReturnVerifyDTO(
                        order.getId(), order.getId(), attemptId, true, code, txStatus,
                        order.getPaymentStatus(), order.getStatus(), order.getReservationStatus(),
                        attempt.isReviewRequired(), "PAYMENT_SUCCESS",
                        "Thanh toán VNPAY đã được xác nhận."
                );
            }
            boolean fixed = order.getOrderType() == OrderType.FIXED;
            Instant expires = fixed
                    ? order.getReservationExpiresAt()
                    : (order.getAuctionId() == null ? null
                            : obligations.findByAuctionId(order.getAuctionId())
                                    .map(WinnerPaymentObligation::getPaymentDeadline)
                                    .orElse(null));
            if (attempt.isReviewRequired() || expires == null || !now.isBefore(expires)) {
                attempt.setReviewRequired(true);
                attempt.setUpdatedAt(now);
                if (fixed && order.getPaymentStatus() != PaymentStatus.PAID) {
                    order.setSettlementStatus("BLOCKED");
                    order.setPaymentStatus(PaymentStatus.PENDING);
                    order.setUpdatedAt(now);
                }
                return new VNPayReturnVerifyDTO(
                        order.getId(), order.getId(), attemptId, true, code, txStatus,
                        order.getPaymentStatus(), order.getStatus(), order.getReservationStatus(),
                        true, "RECONCILIATION_REQUIRED",
                        "Phản hồi VNPAY đến sau thời hạn giữ chỗ; đơn hàng đã chuyển sang trạng thái chờ đối soát QueryDR/IPN."
                );
            }
            // Không đánh dấu PAID từ Browser Return; chờ Server-to-Server IPN hoặc QueryDR xác nhận.
            return new VNPayReturnVerifyDTO(
                    order.getId(), order.getId(), attemptId, true, code, txStatus,
                    order.getPaymentStatus(), order.getStatus(), order.getReservationStatus(),
                    false, "PAYMENT_PENDING",
                    "Chữ ký Return URL hợp lệ. Đơn hàng đang chờ xác nhận Server-to-Server (IPN / QueryDR) từ VNPAY trước khi ghi nhận thanh toán thành công."
            );
        }
        if ("02".equals(txStatus) || "24".equals(code)) {
            if ("PENDING".equals(attempt.getStatus()) && order.getPaymentStatus() != PaymentStatus.PAID
                    && !attempt.isReviewRequired() && order.getReservationStatus() != ReservationStatus.EXPIRED) {
                attempt.setStatus("FAILED");
                attempt.setFailureReason("VNPAY: " + code + "/" + txStatus);
                attempt.setUpdatedAt(now);
                if (order.getStatus() == OrderStatus.PAYMENT_PENDING) {
                    order.setPaymentStatus(PaymentStatus.FAILED);
                    order.setUpdatedAt(now);
                }
            }
            String failedMsg = "24".equals(code)
                    ? "Bạn đã hủy giao dịch thanh toán trên cổng VNPAY."
                    : "Giao dịch VNPAY đã bị hủy hoặc thất bại (" + code + ").";
            return new VNPayReturnVerifyDTO(
                    order.getId(), order.getId(), attemptId, true, code, txStatus,
                    order.getPaymentStatus(), order.getStatus(), order.getReservationStatus(),
                    attempt.isReviewRequired(), "PAYMENT_FAILED", failedMsg
            );
        }
        String pendingLifecycle = attempt.isReviewRequired()
                ? "RECONCILIATION_REQUIRED"
                : ("01".equals(code) || "01".equals(txStatus)) ? "PAYMENT_PENDING" : "PAYMENT_UNKNOWN";
        return new VNPayReturnVerifyDTO(
                order.getId(), order.getId(), attemptId, true, code, txStatus,
                order.getPaymentStatus(), order.getStatus(), order.getReservationStatus(),
                attempt.isReviewRequired(),
                pendingLifecycle,
                "Giao dịch đang chờ xử lý từ cổng VNPAY hoặc chờ xác nhận IPN (mã phản hồi: "
                        + (code.isBlank() ? "N/A" : code) + ")."
        );
    }

    @Override
    @Transactional
    public OrderResponseDTO queryVnpay(String staffId, String orderId, String attemptId, String ip) {
        if (!staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffId, StaffGroup.FINANCE)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED);
        }
        requireConfiguration();
        var attempt = paymentAttemptRepository.findById(attemptId)
                .filter(a -> orderId.equals(a.getOrderId()) && "VNPAY".equals(a.getMethod()))
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));
        var fields = VnpayQueryDr.query(vnpApiUrl, vnpTmnCode, vnpHashSecret, attemptId, attempt.getCreatedAt(),
                Instant.now(), ip, attempt.getAmount().movePointRight(2).toBigIntegerExact().toString());
        // Refresh after the network request, before the transactional reducer reads the attempt.
        entityManager.detach(attempt);
        return applyVerifiedResultInternal(fields, Instant.now()).order();
    }

    @Override
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public RefundRecord syncGatewayRefund(String staffUserId, String refundId, String ipAddress) {
        RefundDispatch dispatch = refundTransactions.execute(status -> prepareGatewayRefund(staffUserId, refundId));
        RefundRecord refund = dispatch.refund();
        PaymentAttempt attempt = dispatch.attempt();
        if (attempt == null) return refund;

        String txType = refund.getAmount().compareTo(attempt.getAmount()) == 0 ? "02" : "03";
        String clientIp = (ipAddress != null && !ipAddress.isBlank()) ? ipAddress : "127.0.0.1";
        Map<String, String> providerResult;
        try {
            providerResult = VnpayQueryDr.refund(vnpApiUrl, vnpTmnCode, vnpHashSecret, refund.getGatewayRequestId(), txType,
                    attempt.getId(), refund.getAmount().movePointRight(2).toBigIntegerExact().toString(),
                    attempt.getGatewayTransactionNo(), attempt.getCreatedAt(), staffUserId, refund.getGatewayRequestedAt(), clientIp,
                    "Hoan tien don hang Torii " + refund.getOrderId());
        } catch (BusinessException unresolved) {
            log.warn("Refund {} needs VNPay reconciliation after request {}", refundId, refund.getGatewayRequestId());
            throw gatewayRefundNeedsReconciliation();
        }
        return refundTransactions.execute(status -> confirmGatewayRefund(dispatch, providerResult));
    }

    private record RefundDispatch(RefundRecord refund, PaymentAttempt attempt) {}

    private RefundDispatch prepareGatewayRefund(String staffUserId, String refundId) {
        if (!staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.FINANCE)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân sự nhóm FINANCE mới có quyền đồng bộ hoàn tiền VNPAY.");
        }
        String orderId = refundRecordRepository.findOrderIdByRefundId(refundId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ hoàn tiền."));
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));
        RefundRecord refund = refundRecordRepository.findById(refundId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ hoàn tiền."));
        if (RefundRecord.REFUNDED_GATEWAY.equals(refund.getStatus())) {
            return new RefundDispatch(refund, null);
        }
        if (!RefundRecord.PENDING.equals(refund.getStatus()) || refund.getGatewayRequestId() != null) {
            throw gatewayRefundNeedsReconciliation();
        }
        if ("SETTLED".equalsIgnoreCase(order.getSettlementStatus())
                || (payoutRecordRepository != null && payoutRecordRepository.findByOrderId(order.getId())
                        .filter(p -> p.getStatus() == PayoutStatus.PAID).isPresent())) {
            throw new BusinessException(ErrorCode.CONFLICT,
                    "Không thể hoàn tiền tự động qua VNPAY cho đơn hàng đã quyết toán hoặc đã giải ngân cho người bán.");
        }
        if (order.getMethod() != PaymentMethod.VNPAY) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Đơn hàng thanh toán COD không hỗ trợ đồng bộ hoàn tiền tự động qua cổng VNPAY.");
        }
        if (!configured()) {
            throw new BusinessException(ErrorCode.CONFLICT, HttpStatus.SERVICE_UNAVAILABLE,
                    "BLOCKED_BY_PROVIDER: VNPAY Sandbox chưa được cấu hình đầy đủ để gửi yêu cầu hoàn tiền.");
        }
        if (order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng chưa có thanh toán đã xác nhận để hoàn tiền.");
        }
        PaymentAttempt attempt = (refund.getPaymentAttemptId() != null
                ? paymentAttemptRepository.findById(refund.getPaymentAttemptId())
                : paymentAttemptRepository.findTopByOrderIdAndMethodAndStatusOrderByCreatedAtDesc(orderId, "VNPAY", "PAID"))
                .filter(a -> orderId.equals(a.getOrderId()) && "VNPAY".equals(a.getMethod()) && "PAID".equals(a.getStatus())
                        && a.getGatewayTransactionNo() != null && !a.getGatewayTransactionNo().isBlank())
                .orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT,
                        "Không tìm thấy giao dịch VNPAY đã thanh toán hợp lệ để hoàn tiền."));
        if (refund.getAmount() == null || refund.getAmount().signum() <= 0
                || refund.getAmount().compareTo(attempt.getAmount()) > 0) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Số tiền hoàn vượt quá số tiền đã thanh toán qua VNPAY.");
        }
        boolean alreadyDispatched = refundRecordRepository.findByOrderId(orderId).stream()
                .filter(other -> !refundId.equals(other.getId()))
                .anyMatch(other -> other.getGatewayRequestId() != null || RefundRecord.GATEWAY_UNKNOWN.equals(other.getStatus())
                        || RefundRecord.REFUNDED_GATEWAY.equals(other.getStatus()));
        if (alreadyDispatched) throw gatewayRefundNeedsReconciliation();

        Instant now = Instant.now();
        refund.beginGatewayRefund(UUID.randomUUID().toString().replace("-", ""), now, attempt.getId());
        order.setSettlementStatus("BLOCKED");
        order.setUpdatedAt(now);
        return new RefundDispatch(refund, attempt);
    }

    private RefundRecord confirmGatewayRefund(RefundDispatch dispatch, Map<String, String> providerResult) {
        Order order = orderRepository.findByIdForUpdate(dispatch.refund().getOrderId())
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));
        RefundRecord refund = refundRecordRepository.findById(dispatch.refund().getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ hoàn tiền."));
        if (!RefundRecord.GATEWAY_UNKNOWN.equals(refund.getStatus())
                || !dispatch.refund().getGatewayRequestId().equals(refund.getGatewayRequestId())) {
            throw gatewayRefundNeedsReconciliation();
        }

        Instant now = Instant.now();
        refund.completeGatewayRefund(providerResult.get("vnp_ResponseId"), providerResult.get("vnp_TransactionNo"), now);

        // V1 schema check constraint on orders.payment_status allows UNPAID/PENDING/FAILED/PAID;
        // refund completion is tracked via refund.status = REFUNDED_GATEWAY and order.settlementStatus = VOID.
        order.setSettlementStatus("VOID");
        order.setUpdatedAt(now);
        orderRepository.save(order);

        if (payoutRecordRepository != null) {
            payoutRecordRepository.findByOrderId(order.getId()).ifPresent(payout -> {
                if (payout.getStatus() != PayoutStatus.PAID) {
                    payout.setStatus(PayoutStatus.CANCELLED);
                    payout.setSettlementBlocked(true);
                    payoutRecordRepository.save(payout);
                }
            });
        }
        log.info("Confirmed VNPay gateway refund {} for order {}", refund.getId(), order.getId());
        return refund;
    }

    private static BusinessException gatewayRefundNeedsReconciliation() {
        return new BusinessException(ErrorCode.CONFLICT,
                "RECONCILIATION_REQUIRED: Cần đối soát yêu cầu hoàn tiền VNPAY đã ghi nhận trước khi thực hiện tiếp.");
    }

    @Override
    public Map<String, Object> vnpayDiagnostics() {
        List<String> missing = new ArrayList<>();
        boolean tmnOk = vnpTmnCode != null && vnpTmnCode.matches("[A-Za-z0-9]{8}");
        boolean secretOk = vnpHashSecret != null && !vnpHashSecret.isBlank();
        boolean payUrlOk = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html".equals(vnpPaymentUrl);
        boolean returnOk = returnUrlValid(vnpReturnUrl);
        boolean ipnOk = ipnUrlValid();
        if (!tmnOk) missing.add("VNPAY_TMN_CODE (8 ký tự)");
        if (!secretOk) missing.add("VNPAY_HASH_SECRET");
        if (!payUrlOk) missing.add("VNPAY_PAYMENT_URL");
        if (!returnOk) missing.add("VNPAY_RETURN_URL");
        if (!ipnOk) missing.add("VNPAY_IPN_URL (HTTPS kết thúc bằng " + CANONICAL_VNPAY_IPN_PATH + ")");

        Map<String, Object> info = new LinkedHashMap<>();
        info.put("configured", configured());
        info.put("tmnCodeConfigured", tmnOk);
        info.put("hashSecretConfigured", secretOk);
        info.put("paymentUrl", vnpPaymentUrl);
        info.put("apiUrl", vnpApiUrl);
        info.put("returnUrlConfigured", returnOk);
        info.put("returnUrlIsHttps", httpsUrl(vnpReturnUrl, null));
        info.put("ipnUrlConfigured", ipnOk);
        info.put("blockedReason", missing.isEmpty() ? null : "Thiếu hoặc sai định dạng cấu hình VNPAY: " + String.join(", ", missing));
        return info;
    }

    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager entityManager;

    private CallbackOutcome applyVerifiedResultInternal(Map<String, String> fields, Instant now) {
        String attemptId = fields.getOrDefault("vnp_TxnRef", "");
        if (!attemptId.matches("[0-9a-f]{32}")) {
            throw new BusinessException(ErrorCode.ORDER_NOT_FOUND);
        }
        String orderId = paymentAttemptRepository.findOrderIdByAttemptId(attemptId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));
        PaymentAttempt attempt = paymentAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));
        boolean fixed = order.getOrderType() == OrderType.FIXED;
        Auction auction = fixed ? null : auctions.findByIdForUpdate(order.getAuctionId()).orElseThrow();
        WinnerPaymentObligation obligation = fixed ? null : obligations.findByAuctionId(auction.getId()).orElseThrow();
        BigDecimal charge = fixed ? order.getAmountDue() : obligation.getRemainingAmount();
        Instant expires = fixed ? order.getReservationExpiresAt() : obligation.getPaymentDeadline();
        String amount = fields.getOrDefault("vnp_Amount", "");
        if (!amount.matches("[0-9]{1,15}") || Long.parseLong(amount) != attempt.getAmount().movePointRight(2).longValueExact()
                || attempt.getAmount().compareTo(charge) != 0 || order.getMethod() != PaymentMethod.VNPAY) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Số tiền thanh toán VNPAY không khớp.");
        }
        String code = fields.getOrDefault("vnp_ResponseCode", "");
        String status = fields.getOrDefault("vnp_TransactionStatus", "");
        String transactionNo = fields.getOrDefault("vnp_TransactionNo", "");
        boolean paid = "00".equals(code) && "00".equals(status);
        if (!code.matches("[0-9]{2}") || !status.matches("[0-9]{2}")
                || (paid && !transactionNo.matches("[1-9][0-9]{0,14}"))) {
            throw new BusinessException(ErrorCode.CONFLICT, "Trạng thái giao dịch VNPAY chưa hợp lệ.");
        }
        if (!paid && !"02".equals(status)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chưa xác minh được kết quả giao dịch VNPAY.");
        }
        boolean expiredAttemptNeedsReview = fixed && order.getReservationStatus() == ReservationStatus.EXPIRED
                && attempt.isReviewRequired();
        boolean failureAlreadyHandled = !paid && "FAILED".equals(attempt.getStatus()) && !expiredAttemptNeedsReview;
        if ("PAID".equals(attempt.getStatus())
                || (attempt.isReviewRequired() && attempt.getGatewayTransactionNo() != null)
                || failureAlreadyHandled) {
            return new CallbackOutcome(OrderResponseDTO.fromEntity(order), true);
        }
        attempt.setUpdatedAt(now);
        if (paid) {
            attempt.setGatewayTransactionNo(transactionNo);
            if ("APPROVED".equals(order.getCancellationStatus()) || !"PENDING".equals(attempt.getStatus()) || order.getStatus() != OrderStatus.PAYMENT_PENDING
                    || (fixed && order.getReservationStatus() != ReservationStatus.ACTIVE)
                    || (!fixed && (auction.getStatus() != AuctionStatus.SOLD
                            || obligation.getStatus() != ObligationStatus.PENDING
                            || !order.getBuyerId().equals(obligation.getWinnerId())))
                    || expires == null || !now.isBefore(expires)) {
                attempt.setReviewRequired(true);
                attempt.setFailureReason("Đã xác minh giao dịch đến muộn. Finance cần đối soát.");
                if (fixed && order.getPaymentStatus() != PaymentStatus.PAID) {
                    order.setSettlementStatus("BLOCKED");
                    order.setPaymentStatus(PaymentStatus.PENDING);
                    order.setUpdatedAt(now);
                }
                log.warn("Giao dịch VNPAY cần đối soát, attempt {}", attemptId);
                return new CallbackOutcome(OrderResponseDTO.fromEntity(order), false);
            }
            if (fixed) for (OrderItem item : order.getItems().stream().sorted(Comparator.comparing(OrderItem::getProductId)).toList()) {
                Product product = productRepository.findByIdForUpdate(item.getProductId()).orElseThrow();
                if (product.getReserved() < item.getQuantity()) {
                    throw new IllegalStateException("Tồn kho giữ không khớp với đơn hàng.");
                }
                product.setReserved(product.getReserved() - item.getQuantity());
                product.setAllocated(product.getAllocated() + item.getQuantity());
            }
            attempt.setStatus("PAID");
            order.setPaymentStatus(PaymentStatus.PAID);
            if (fixed) {
                order.setStatus(OrderStatus.AWAITING_SELLER);
            } else {
                Deposit deposit = deposits.findByAuctionIdAndBuyerId(auction.getId(), order.getBuyerId()).orElseThrow();
                if (deposit.getStatus() != DepositStatus.LOCKED) throw new IllegalStateException("Tiền cọc không còn khả dụng.");
                wallets.applyDeposit(order.getBuyerId(), auction.getId(), deposit.getAmount());
                deposit.setStatus(DepositStatus.APPLIED);
                obligation.setStatus(ObligationStatus.PAID);
                obligation.setPaidAt(now);
                auction.setPaid(true);
                auction.setUpdatedAt(now);
                order.setStatus(OrderStatus.CONFIRMED);
                order.setConfirmedAt(now);
                order.setConfirmedBy("SYSTEM");
            }
            order.setReservationStatus(ReservationStatus.COMMITTED);
        } else {
            attempt.setStatus("FAILED");
            attempt.setReviewRequired(false);
            if (expiredAttemptNeedsReview
                    && paymentAttemptRepository.findByOrderIdOrderByCreatedAtDesc(orderId).stream()
                        .noneMatch(PaymentAttempt::isReviewRequired)) {
                order.setPaymentStatus(PaymentStatus.FAILED);
                order.setSettlementStatus("VOID");
            }
            attempt.setFailureReason("VNPAY: " + code + "/" + status);
            if (order.getStatus() == OrderStatus.PAYMENT_PENDING) order.setPaymentStatus(PaymentStatus.FAILED);
        }
        order.setUpdatedAt(now);
        return new CallbackOutcome(OrderResponseDTO.fromEntity(order), false);
    }

    @Override
    @Transactional
    public OrderResponseDTO processCodReconciliation(String staffUserId, String orderId, BigDecimal collectedAmount, String referenceNote) {
        boolean isFinance = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.FINANCE);
        if (!isFinance) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân viên nhóm FINANCE mới có quyền đối soát thu hộ COD.");
        }

        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));

        if (order.getMethod() != PaymentMethod.COD) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Đơn hàng này không sử dụng phương thức thanh toán COD.");
        }

        if (order.getShippingStatus() != ShippingStatus.DELIVERED || shipments.findByOrderId(orderId)
                .filter(s -> s.confirmsDelivery(runtime.matchesProfiles("test")))
                .isEmpty()) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chỉ có thể đối soát COD khi đơn vị vận chuyển đã giao hàng thành công (DELIVERED).");
        }

        if (collectedAmount == null || collectedAmount.compareTo(order.getAmountDue()) != 0 || referenceNote == null || referenceNote.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Số tiền và chứng từ COD phải khớp đơn hàng.");
        }
        String reference = referenceNote.strip();
        if (reference.length() > 100 || collectedAmount.signum() <= 0) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Chứng từ hoặc số tiền COD không hợp lệ.");
        }
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            if (paymentAttemptRepository.findByOrderIdOrderByCreatedAtDesc(orderId).stream()
                    .anyMatch(a -> "COD".equals(a.getMethod()) && reference.equals(a.getGatewayTransactionNo()))) {
                return OrderResponseDTO.fromEntity(order);
            }
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn đã được đối soát.");
        }
        if (paymentAttemptRepository.existsByMethodAndGatewayTransactionNo("COD", reference)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chứng từ này đã được sử dụng.");
        }

        PaymentAttempt attempt = new PaymentAttempt(UUID.randomUUID().toString(), orderId, "COD", collectedAmount, "PAID");
        attempt.setGatewayTransactionNo(reference);
        paymentAttemptRepository.save(attempt);
        order.setPaymentStatus(PaymentStatus.PAID);
        order.setUpdatedAt(Instant.now());
        Order saved = orderRepository.save(order);
        log.info("Finance staff {} reconciled COD for order {}", staffUserId, orderId);
        return OrderResponseDTO.fromEntity(saved);
    }

    private String buildQueryUrl(Map<String, String> params) {
        StringBuilder sb = new StringBuilder();
        for (Iterator<Map.Entry<String, String>> it = params.entrySet().iterator(); it.hasNext(); ) {
            Map.Entry<String, String> entry = it.next();
            sb.append(URLEncoder.encode(entry.getKey(), StandardCharsets.US_ASCII))
                    .append("=")
                    .append(URLEncoder.encode(entry.getValue(), StandardCharsets.US_ASCII));
            if (it.hasNext()) sb.append("&");
        }
        return sb.toString();
    }

    public static String buildRawHashData(Map<String, String> params) {
        StringBuilder sb = new StringBuilder();
        for (Iterator<Map.Entry<String, String>> it = params.entrySet().iterator(); it.hasNext(); ) {
            Map.Entry<String, String> entry = it.next();
            sb.append(URLEncoder.encode(entry.getKey(), StandardCharsets.US_ASCII))
                    .append("=").append(URLEncoder.encode(entry.getValue(), StandardCharsets.US_ASCII));
            if (it.hasNext()) sb.append("&");
        }
        return sb.toString();
    }

    public static String hmacSHA512(String key, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            SecretKeySpec secretKeySpec = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA512");
            mac.init(secretKeySpec);
            byte[] hmacBytes = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder result = new StringBuilder();
            for (byte b : hmacBytes) {
                result.append(String.format("%02x", b));
            }
            return result.toString();
        } catch (Exception e) {
            log.error("Error computing HmacSHA512", e);
            return "";
        }
    }
}
