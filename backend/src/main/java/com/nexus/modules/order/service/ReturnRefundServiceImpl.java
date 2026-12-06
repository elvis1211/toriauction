package com.nexus.modules.order.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.order.domain.*;
import com.nexus.modules.order.dto.ReturnCreateRequest;
import com.nexus.modules.order.dto.ReturnResponseDTO;
import com.nexus.modules.order.repository.OrderRepository;
import com.nexus.modules.order.repository.PayoutRecordRepository;
import com.nexus.modules.order.repository.RefundRecordRepository;
import com.nexus.modules.order.repository.ReturnRequestRepository;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ReturnRefundServiceImpl implements ReturnRefundService {

    private static final Logger log = LoggerFactory.getLogger(ReturnRefundServiceImpl.class);

    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.task.service.StaffTaskService tasks;
    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.task.repository.StaffTaskRepository taskRepository;
    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.order.repository.PaymentAttemptRepository paymentAttemptRepository;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    @org.springframework.context.annotation.Lazy
    private com.nexus.modules.warehouse.service.WarehouseLifecycleHook warehouseLifecycleHook;

    private final ReturnRequestRepository returnRequestRepository;
    private final OrderRepository orderRepository;
    private final PayoutRecordRepository payoutRecordRepository;
    private final RefundRecordRepository refundRecordRepository;
    private final StaffGroupMembershipRepository staffGroupMembershipRepository;

    public ReturnRefundServiceImpl(
            ReturnRequestRepository returnRequestRepository,
            OrderRepository orderRepository,
            PayoutRecordRepository payoutRecordRepository,
            RefundRecordRepository refundRecordRepository,
            StaffGroupMembershipRepository staffGroupMembershipRepository
    ) {
        this.returnRequestRepository = returnRequestRepository;
        this.orderRepository = orderRepository;
        this.payoutRecordRepository = payoutRecordRepository;
        this.refundRecordRepository = refundRecordRepository;
        this.staffGroupMembershipRepository = staffGroupMembershipRepository;
    }

    @Override
    @Transactional
    public ReturnResponseDTO submitReturnRequest(String buyerId, String orderId, ReturnCreateRequest req, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();

        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));

        if (!order.getBuyerId().equals(buyerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải là người mua của đơn hàng này.");
        }

        if (order.getShippingStatus() != ShippingStatus.DELIVERED || order.getDeliveredAt() == null) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chỉ có thể khiếu nại đổi trả sau khi đơn vị vận chuyển đã giao hàng thành công.");
        }

        // BR-RET-01: Cửa sổ 7 ngày (168 giờ) đổi trả tính từ Delivered timestamp
        Instant deadline = order.getDeliveredAt().plus(Duration.ofHours(168));
        if (now.isAfter(deadline)) {
            throw new BusinessException(ErrorCode.RETURN_WINDOW_EXPIRED,
                    "Đã quá thời hạn 7 ngày (168 giờ) đổi trả kể từ khi giao hàng thành công (Hạn: " + deadline + ").");
        }

        // BR-RET-02: Bắt buộc lý do hợp lệ
        if (req.getReason() == null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Lý do đổi trả không được để trống.");
        }

        if (req.getDescription() == null || req.getDescription().trim().length() < 10) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Mô tả lý do khiếu nại phải có độ dài tối thiểu 10 ký tự.");
        }

        // Kiểm tra xem đã có yêu cầu đổi trả nào đang mở hay chưa
        if (returnRequestRepository.findByOrderIdAndStatusNot(orderId, ReturnStatus.REJECTED).isPresent()) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng này đã có một yêu cầu đổi trả đang được xử lý.");
        }

        // BR-RET-03: Phân định nơi nhận hàng hoàn:
        // - PREMIUM_AUCTION: Operations Staff nhận hàng hoàn tại kho Akatsuki
        // - FIXED & ONLINE_AUCTION: Seller nhận hàng hoàn
        String recipientType = (order.getOrderType() == OrderType.PREMIUM_AUCTION) ? "OPERATIONS" : "SELLER";

        String returnId = UUID.randomUUID().toString();
        ReturnRequest returnRequest = new ReturnRequest(
                returnId,
                orderId,
                buyerId,
                req.getReason(),
                req.getDescription(),
                req.getEvidenceUrls(),
                recipientType
        );
        returnRequest.setCreatedAt(now);
        returnRequest.setUpdatedAt(now);

        // BR-FIN-01: Khóa giải ngân (HOLD Payout) ngay lập tức, kể cả bước sang ngày thứ 8
        payoutRecordRepository.findByOrderId(orderId)
                .filter(payout -> payout.getStatus() != PayoutStatus.PAID && payout.getStatus() != PayoutStatus.CANCELLED)
                .ifPresent(payout -> {
            payout.setStatus(PayoutStatus.DISPUTE_LOCKED);
            payout.setDisputeReason("Khiếu nại đổi trả đang chờ xử lý: " + req.getDescription());
            payoutRecordRepository.save(payout);
            log.warn("Locked Seller Payout for order {} due to return dispute (BR-FIN-01)", orderId);
        });

        order.setReturnsStatus("PENDING");
        order.setReturnReason(req.getReason().name());
        order.setReturnDescription(req.getDescription());
        order.setReturnEvidenceUrl(req.getEvidenceUrls());
        order.setUpdatedAt(now);
        orderRepository.save(order);

        ReturnRequest saved = returnRequestRepository.save(returnRequest);
        tasks.createTask(com.nexus.modules.task.domain.StaffTaskType.RETURN_REVIEW, returnId, StaffGroup.SUPPORT, null, 0);
        log.info("Submitted return request {} for order {} by buyer {} (Reason: {}, Recipient: {})",
                saved.getId(), orderId, buyerId, req.getReason(), recipientType);
        return ReturnResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public ReturnResponseDTO reviewReturnRequest(String staffUserId, String returnId, boolean approve, String staffNotes) {
        boolean isSupport = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.SUPPORT);
        if (!isSupport) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân sự nhóm SUPPORT mới có quyền duyệt khiếu nại đổi trả.");
        }

        if (staffNotes == null || staffNotes.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Cần lý do xét duyệt yêu cầu trả hàng.");
        }
        String orderId = returnRequestRepository.findOrderIdByReturnId(returnId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy yêu cầu đổi trả."));
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));
        ReturnRequest req = returnRequestRepository.findById(returnId).orElseThrow();
        if (req.getStatus() != ReturnStatus.REQUESTED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hồ sơ đã được xét duyệt.");
        }
        var task = taskRepository.findByResourceId(returnId).stream()
                .filter(t -> t.getTaskType() == com.nexus.modules.task.domain.StaffTaskType.RETURN_REVIEW)
                .findFirst().flatMap(t -> taskRepository.findByIdForUpdate(t.getId()))
                .orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT, "Chưa có nhiệm vụ xét duyệt."));
        if (!staffUserId.equals(task.getAssignedTo()) || task.isLeaseExpired()
                || !(task.getStatus() == com.nexus.modules.task.domain.StaffTaskStatus.IN_PROGRESS
                || task.getStatus() == com.nexus.modules.task.domain.StaffTaskStatus.REASSIGNED)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Hãy nhận nhiệm vụ xét duyệt còn hiệu lực trước.");
        }
        tasks.completeTask(task.getId(), staffUserId, approve ? "APPROVE" : "REJECT", staffNotes.strip());
        order.setReturnsStatus(approve ? "APPROVED" : "REJECTED");
        order.setUpdatedAt(Instant.now());

        Instant now = Instant.now();
        req.setReviewedBy(staffUserId);
        req.setReviewedAt(now);
        req.setStaffNotes(staffNotes);

        if (approve) {
            req.setStatus(ReturnStatus.APPROVED);
            log.info("Support staff {} APPROVED return request {}", staffUserId, returnId);
        } else {
            req.setStatus(ReturnStatus.REJECTED);
            // Mở khóa payout nếu từ chối khiếu nại
            payoutRecordRepository.findByOrderId(req.getOrderId())
                    .filter(payout -> payout.getStatus() == PayoutStatus.DISPUTE_LOCKED).ifPresent(payout -> {
                payout.setStatus(PayoutStatus.HOLDING_7_DAYS);
                payout.setDisputeReason(null);
                payoutRecordRepository.save(payout);
                log.info("Unlocked Seller Payout for order {} after return rejected", req.getOrderId());
            });
            log.info("Support staff {} REJECTED return request {}", staffUserId, returnId);
        }

        req.setUpdatedAt(now);
        ReturnRequest saved = returnRequestRepository.save(req);
        return ReturnResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public ReturnResponseDTO confirmReturnReceipt(String userId, String returnId, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();

        String orderId = returnRequestRepository.findOrderIdByReturnId(returnId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy yêu cầu đổi trả."));
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));
        ReturnRequest req = returnRequestRepository.findById(returnId).orElseThrow();

        // D3: Phân quyền xác nhận nhận hàng hoàn:
        // - PREMIUM: Operations Staff nhận hàng tại kho
        // - FIXED & ONLINE: Seller nhận hàng
        if ("OPERATIONS".equalsIgnoreCase(req.getRecipientType())) {
            boolean isOperations = staffGroupMembershipRepository.existsByUserIdAndGroupCode(userId, StaffGroup.OPERATIONS);
            if (!isOperations) {
                throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân sự nhóm OPERATIONS mới có quyền xác nhận nhận hàng hoàn cho đơn Premium.");
            }
        } else {
            if (!order.getSellerId().equals(userId)) {
                throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ người bán mới có quyền xác nhận nhận hàng hoàn cho đơn hàng này.");
            }
        }

        if (req.getStatus() == ReturnStatus.RECEIVED) return ReturnResponseDTO.fromEntity(req);
        if (req.getStatus() != ReturnStatus.APPROVED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Support phải duyệt hồ sơ trước khi xác nhận nhận hàng.");
        }

        req.setStatus(ReturnStatus.RECEIVED);
        req.setReceivedAt(now);
        req.setInspectionPassed(true);
        req.setInspectedBy(userId);
        req.setInspectedAt(now);
        req.setInspectionNotes("Kiểm định hiện vật hoàn trả đạt yêu cầu, sẵn sàng hoàn tiền.");
        req.setUpdatedAt(now);

        order.setReturnsStatus("RECEIVED");
        order.setUpdatedAt(now);
        orderRepository.save(order);

        ReturnRequest saved = returnRequestRepository.save(req);
        if (warehouseLifecycleHook != null && "OPERATIONS".equalsIgnoreCase(req.getRecipientType())) {
            warehouseLifecycleHook.onBuyerReturnReceived(order, saved, userId);
        }
        log.info("Confirmed receipt of returned goods for return {} by user {}", returnId, userId);
        return ReturnResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public ReturnResponseDTO executeRefund(String staffUserId, String orderId, BigDecimal amount, String reason, String idempotencyKey) {
        // Chỉ FINANCE Staff mới có quyền thực hiện hoàn tiền
        boolean isFinance = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.FINANCE);
        if (!isFinance) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân viên nhóm FINANCE mới có quyền thực hiện hoàn tiền.");
        }

        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));

        ReturnRequest req = returnRequestRepository.findByOrderIdAndStatusNot(orderId, ReturnStatus.REJECTED).orElse(null);
        if (req == null && !returnRequestRepository.existsByOrderId(orderId)) {
            throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy yêu cầu đổi trả cho đơn hàng này.");
        }

        if (req == null || req.getStatus() != ReturnStatus.RECEIVED || order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chỉ có thể ghi nhận hoàn tiền sau khi hàng hoàn đã được tiếp nhận và kiểm định hợp lệ.");
        }

        PaymentAttempt captured = order.getMethod() == PaymentMethod.VNPAY
                ? paymentAttemptRepository.findTopByOrderIdAndMethodAndStatusOrderByCreatedAtDesc(orderId, "VNPAY", "PAID")
                        .filter(attempt -> attempt.getGatewayTransactionNo() != null && !attempt.getGatewayTransactionNo().isBlank())
                        .orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT, "Chưa có giao dịch VNPAY đã xác nhận để ghi hồ sơ hoàn tiền."))
                : null;
        boolean hasWalletDeposit = order.getDepositCredit() != null && order.getDepositCredit().signum() > 0;
        if (captured != null && amount == null && hasWalletDeposit) {
            throw new BusinessException(ErrorCode.CONFLICT,
                    "Đơn có tiền cọc đã cấn trừ. Cần quyết định xử lý tiền cọc trước khi hoàn toàn bộ.");
        }
        BigDecimal maximum = captured != null ? captured.getAmount() : order.getTotal();
        BigDecimal refundAmount = amount == null ? maximum : amount;
        if (refundAmount.signum() <= 0 || refundAmount.stripTrailingZeros().scale() > 2) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Số tiền yêu cầu hoàn không hợp lệ.");
        }
        if (refundAmount.compareTo(maximum) > 0) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Số tiền yêu cầu hoàn vượt quá số tiền đã thu qua phương thức thanh toán này.");
        }
        var priorRefunds = refundRecordRepository.findByOrderId(orderId);
        if (!priorRefunds.isEmpty()) {
            if (idempotencyKey != null && priorRefunds.stream().anyMatch(r -> idempotencyKey.equals(r.getIdempotencyKey()) && refundAmount.compareTo(r.getAmount()) == 0)) {
                return ReturnResponseDTO.fromEntity(req);
            }
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng đã có hồ sơ hoàn tiền.");
        }

        Instant now = Instant.now();
        if (payoutRecordRepository.findByOrderId(orderId).filter(p -> p.getStatus() == PayoutStatus.PAID).isPresent()) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn đã giải ngân. Cần quyết định đối soát trước khi hoàn tiền.");
        }
        String refundId = UUID.randomUUID().toString();
        String idemKey = idempotencyKey == null || idempotencyKey.isBlank() ? UUID.randomUUID().toString() : idempotencyKey;

        RefundRecord refund = new RefundRecord(
                refundId,
                orderId,
                refundAmount,
                reason != null ? reason : "Hoàn tiền theo phán quyết chấp thuận đổi trả",
                staffUserId,
                idemKey
        );
        refund.setReturnRequestId(req.getId());
        if (captured != null) {
            refund.setPaymentAttemptId(captured.getId());
        }

        refundRecordRepository.save(refund);

        req.setUpdatedAt(now);
        returnRequestRepository.save(req);

        order.setSettlementStatus("BLOCKED");
        order.setReturnsStatus("RECEIVED");
        order.setUpdatedAt(now);
        orderRepository.save(order);

        log.info("Finance staff {} recorded pending refund {} VND for order {} (Refund ID: {})",
                staffUserId, refundAmount, orderId, refundId);
        return ReturnResponseDTO.fromEntity(req);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReturnResponseDTO> getSellerReturns(String sellerId) {
        return returnRequestRepository.findSellerReturns(sellerId).stream().map(ReturnResponseDTO::fromEntity).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReturnResponseDTO> getBuyerReturns(String buyerId) {
        return returnRequestRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId).stream()
                .map(ReturnResponseDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ReturnResponseDTO getReturnDetail(String returnId) {
        ReturnRequest req = returnRequestRepository.findById(returnId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy yêu cầu đổi trả."));
        return ReturnResponseDTO.fromEntity(req);
    }
}
