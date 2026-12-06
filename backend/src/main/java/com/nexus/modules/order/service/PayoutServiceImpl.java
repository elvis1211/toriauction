package com.nexus.modules.order.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.modules.order.domain.ShippingStatus;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.auction.domain.Wallet;
import com.nexus.modules.auction.domain.WalletTransaction;
import com.nexus.modules.auction.domain.WalletTransactionType;
import com.nexus.modules.auction.repository.WalletRepository;
import com.nexus.modules.auction.repository.WalletTransactionRepository;
import com.nexus.modules.auction.service.WalletService;
import com.nexus.modules.order.domain.Order;
import com.nexus.modules.order.domain.OrderStatus;
import com.nexus.modules.order.domain.PaymentStatus;
import com.nexus.modules.order.domain.PayoutRecord;
import com.nexus.modules.order.domain.PayoutStatus;
import com.nexus.modules.order.dto.PayoutResponseDTO;
import com.nexus.modules.order.repository.OrderRepository;
import com.nexus.modules.order.repository.PayoutRecordRepository;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PayoutServiceImpl implements PayoutService {

    private static final Logger log = LoggerFactory.getLogger(PayoutServiceImpl.class);

    private final PayoutRecordRepository payoutRecordRepository;
    private final OrderRepository orderRepository;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final WalletService walletService;
    private final StaffGroupMembershipRepository staffGroupMembershipRepository;
    private final com.nexus.modules.order.repository.ApprovedFeePolicyRepository feePolicyRepository;

    public PayoutServiceImpl(
            PayoutRecordRepository payoutRecordRepository,
            OrderRepository orderRepository,
            WalletRepository walletRepository,
            WalletTransactionRepository walletTransactionRepository,
            WalletService walletService,
            StaffGroupMembershipRepository staffGroupMembershipRepository,
            com.nexus.modules.order.repository.ApprovedFeePolicyRepository feePolicyRepository
    ) {
        this.payoutRecordRepository = payoutRecordRepository;
        this.orderRepository = orderRepository;
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.walletService = walletService;
        this.staffGroupMembershipRepository = staffGroupMembershipRepository;
        this.feePolicyRepository = feePolicyRepository;
    }

    @org.springframework.beans.factory.annotation.Autowired
    private com.nexus.modules.order.repository.ShipmentRepository shipments;
    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.core.env.Environment runtime;

    private boolean verifiedDelivery(Order order) {
        return order.getStatus() != OrderStatus.CANCELLED
                && order.getDeliveredAt() != null && shipments.findByOrderId(order.getId())
                .filter(shipment -> shipment.confirmsDelivery(runtime.matchesProfiles("test")))
                .isPresent();
    }

    private static boolean isReturnBlockingPayout(Order order) {
        return order.getStatus() == OrderStatus.CANCELLED || "BLOCKED".equals(order.getSettlementStatus())
                || java.util.Set.of("PENDING", "APPROVED", "RECEIVED").contains(order.getReturnsStatus());
    }

    @Override
    @Transactional(readOnly = true)
    public boolean checkPayoutEligibility(String orderId, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();

        PayoutRecord payout = payoutRecordRepository.findByOrderId(orderId).orElse(null);
        if (payout == null) return false;

        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) return false;

        // BR-FIN-02: Điều kiện giải ngân:
        // 1. Order Delivered
        // 2. Đã đủ 7 ngày kể từ Delivered timestamp
        // 3. Không có tranh chấp đang mở (DISPUTE_LOCKED)
        // 4. Payment đã PAID (COD đã đối soát nếu là COD)
        // 5. Chính sách biểu phí đã được phê duyệt (A1: Không tự coi phí chưa chốt là 0%)
        boolean isDelivered = verifiedDelivery(order);
        boolean isHoldPeriodExpired = now.isAfter(payout.getHoldUntil());
        boolean isNotDisputed = !isReturnBlockingPayout(order) && payout.getStatus() != PayoutStatus.DISPUTE_LOCKED
                && payout.getStatus() != PayoutStatus.PAID && payout.getStatus() != PayoutStatus.CANCELLED;
        boolean isPaid = order.getPaymentStatus() == PaymentStatus.PAID;
        boolean isFeePolicyApproved = !payout.isSettlementBlocked()
                && !"BLOCKED_BY_POLICY".equalsIgnoreCase(payout.getFeePolicyStatus())
                && !"PENDING_FEE_POLICY".equalsIgnoreCase(payout.getFeePolicyStatus())
                && hasApprovedFeeSnapshot(order, payout);

        return isDelivered && isHoldPeriodExpired && isNotDisputed && isPaid && isFeePolicyApproved
                && payout.getNetPayoutAmount().signum() >= 0;
    }

    private static String policyServiceType(Order order) {
        return switch (order.getOrderType()) {
            case FIXED -> "FIXED_PRICE";
            case ONLINE_AUCTION -> "ONLINE_CONSIGNMENT";
            case PREMIUM_AUCTION -> "PREMIUM_CONSIGNMENT";
        };
    }

    private boolean hasApprovedFeeSnapshot(Order order, PayoutRecord payout) {
        if (payout.getFeePolicyId() == null || payout.getFeePolicyCode() == null) return false;
        var policy = feePolicyRepository.findById(payout.getFeePolicyId()).orElse(null);
        return policy != null && policy.getPolicyCode().equals(payout.getFeePolicyCode())
                && policy.getServiceType().equals(policyServiceType(order))
                && payout.getPlatformFeeAmount().signum() >= 0
                && payout.getGrossAmount().subtract(payout.getPlatformFeeAmount())
                        .compareTo(payout.getNetPayoutAmount()) == 0;
    }

    @Override
    @Transactional
    public PayoutResponseDTO applyApprovedFeePolicy(
            String staffUserId, String payoutId,
            BigDecimal commissionRate, BigDecimal fixedFee, String policyRef
    ) {
        boolean isFinance = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.FINANCE);
        if (!isFinance) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân sự nhóm FINANCE mới có quyền áp dụng biểu phí hoa hồng đã duyệt.");
        }

        String orderId = payoutRecordRepository.findOrderIdByPayoutId(payoutId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ giải ngân."));
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));
        PayoutRecord payout = payoutRecordRepository.findById(payoutId).orElseThrow();
        if (isReturnBlockingPayout(order) || payout.getStatus() == PayoutStatus.DISPUTE_LOCKED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Giải ngân đang bị khóa do khiếu nại hoặc hồ sơ trả hàng.");
        }

        if (payout.getStatus() == PayoutStatus.PAID || payout.getStatus() == PayoutStatus.CANCELLED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hồ sơ giải ngân không thể áp dụng biểu phí ở trạng thái hiện tại.");
        }

        String serviceType = policyServiceType(order);
        String requestedCode = policyRef == null ? "" : policyRef.strip();
        var policy = feePolicyRepository.findEffectivePolicies().stream()
                .filter(candidate -> requestedCode.equals(candidate.getPolicyCode())
                        && serviceType.equals(candidate.getServiceType()))
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT,
                        "Cần chọn biểu phí đang hiệu lực và phù hợp với loại đơn hàng."));
        BigDecimal rate = policy.getCommissionRate();
        BigDecimal fix = policy.getFixedFee();
        String appliedPolicyCode = policy.getPolicyCode();
        BigDecimal platformFee = payout.getGrossAmount().multiply(rate).setScale(2, RoundingMode.HALF_UP).add(fix);
        BigDecimal net = payout.getGrossAmount().subtract(platformFee);
        if (rate.signum() < 0 || rate.compareTo(BigDecimal.ONE) > 0 || fix.signum() < 0 || net.signum() < 0) {
            throw new BusinessException(ErrorCode.CONFLICT, "Biểu phí tạo ra số tiền giải ngân không hợp lệ.");
        }
        payout.setFeePolicyId(policy.getId());
        payout.setFeePolicyCode(appliedPolicyCode);

        payout.setPlatformFeeAmount(platformFee);
        payout.setFixedFeeAmount(fix);
        payout.setNetPayoutAmount(net);
        payout.setFeePolicyStatus("SETTLEMENT_APPROVED");
        payout.setSettlementBlocked(false);
        payout.setFeePolicyNotes("Đã áp dụng biểu phí được phê duyệt theo căn cứ: " + appliedPolicyCode + " (Rate: " + rate + ", Fixed: " + fix + ")");
        payout.setStatus(PayoutStatus.APPROVED);

        PayoutRecord saved = payoutRecordRepository.save(payout);
        log.info("Finance staff {} applied approved fee policy to payout {}: PlatformFee={}, NetPayout={}, Policy={}",
                staffUserId, payoutId, platformFee, net, appliedPolicyCode);
        return PayoutResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional
    public PayoutResponseDTO approveAndReleasePayout(String staffUserId, String payoutId, Instant testTime) {
        Instant now = testTime != null ? testTime : Instant.now();

        // BR-FIN-03 & RBAC: Chỉ nhân viên FINANCE mới có quyền giải ngân
        boolean isFinance = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.FINANCE);
        if (!isFinance) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân sự nhóm FINANCE mới có quyền phê duyệt giải ngân (Payout).");
        }

        String orderId = payoutRecordRepository.findOrderIdByPayoutId(payoutId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ giải ngân."));
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng."));
        PayoutRecord payout = payoutRecordRepository.findById(payoutId).orElseThrow();

        if (payout.getStatus() == PayoutStatus.PAID) {
            log.info("Payout {} already paid. Returning current record.", payoutId);
            return PayoutResponseDTO.fromEntity(payout);
        }

        if (isReturnBlockingPayout(order) || payout.getStatus() == PayoutStatus.DISPUTE_LOCKED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hồ sơ giải ngân đang bị khóa do có khiếu nại tranh chấp (BR-FIN-01).");
        }

        if (payout.getStatus() == PayoutStatus.CANCELLED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hồ sơ giải ngân đã bị hủy (do đơn hàng đã hoàn tiền).");
        }

        // A1: Chặn final settlement nếu chính sách phí chưa phê duyệt (BLOCKED_BY_POLICY)
        if (payout.isSettlementBlocked() || "BLOCKED_BY_POLICY".equalsIgnoreCase(payout.getFeePolicyStatus()) || "PENDING_FEE_POLICY".equalsIgnoreCase(payout.getFeePolicyStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT,
                    "Chính sách biểu phí hoa hồng chưa được phê duyệt chính thức (BLOCKED_BY_POLICY). Tuyệt đối không tự động coi phí là 0% và không được giải ngân 100% khi chưa xác định nghĩa vụ phí sàn.");
        }

        if (!hasApprovedFeeSnapshot(order, payout)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Cần áp dụng lại biểu phí đã duyệt cho hồ sơ giải ngân này.");
        }
        if (payout.getNetPayoutAmount().signum() < 0) {
            throw new BusinessException(ErrorCode.CONFLICT, "Số tiền giải ngân cần được đối soát.");
        }

        // BR-FIN-01 & BR-FIN-02: Phải đủ 7 ngày (168 giờ)
        if (now.isBefore(payout.getHoldUntil())) {
            throw new BusinessException(ErrorCode.CONFLICT,
                    "Chưa hết thời hạn giữ tiền 7 ngày kể từ khi giao hàng thành công (Hạn: " + payout.getHoldUntil() + ").");
        }

        if (!verifiedDelivery(order)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chưa có xác nhận giao hàng đủ điều kiện giải ngân.");
        }

        if (order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng chưa hoàn tất thanh toán hoặc chưa đối soát COD (Status: " + order.getPaymentStatus() + ").");
        }

        // Chuyển tiền vào ví Seller
        Wallet sellerWallet = walletRepository.findByUserIdForUpdate(payout.getSellerId())
                .orElseGet(() -> walletService.getOrCreateWallet(payout.getSellerId()));

        sellerWallet.setAvailableBalance(sellerWallet.getAvailableBalance().add(payout.getNetPayoutAmount()));
        walletRepository.save(sellerWallet);

        String txId = UUID.randomUUID().toString();
        WalletTransaction tx = new WalletTransaction(
                txId,
                sellerWallet.getId(),
                payout.getNetPayoutAmount(),
                WalletTransactionType.SETTLEMENT_PAYOUT,
                "ORDER_ESCROW_RELEASE",
                order.getId()
        );
        walletTransactionRepository.save(tx);

        payout.setStatus(PayoutStatus.PAID);
        payout.setApprovedBy(staffUserId);
        payout.setPaidAt(now);
        PayoutRecord saved = payoutRecordRepository.save(payout);

        order.setStatus(OrderStatus.COMPLETED);
        order.setSettlementStatus("SETTLED");
        orderRepository.save(order);

        log.info("Finance staff {} approved and released payout of {} VND to seller {} for order {}",
                staffUserId, payout.getNetPayoutAmount(), payout.getSellerId(), order.getId());
        return PayoutResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PayoutResponseDTO> getSellerPayouts(String sellerId) {
        return payoutRecordRepository.findBySellerIdOrderByCreatedAtDesc(sellerId).stream()
                .map(PayoutResponseDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PayoutResponseDTO> getPendingPayouts() {
        return payoutRecordRepository.findByStatus(PayoutStatus.HOLDING_7_DAYS).stream()
                .map(PayoutResponseDTO::fromEntity)
                .collect(Collectors.toList());
    }
}
