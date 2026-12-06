package com.nexus.modules.order.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.order.domain.PayoutRecord;
import com.nexus.modules.order.domain.RefundRecord;
import com.nexus.modules.order.dto.OrderResponseDTO;
import com.nexus.modules.order.dto.PayoutResponseDTO;
import com.nexus.modules.order.dto.ReturnResponseDTO;
import com.nexus.modules.order.service.OrderService;
import com.nexus.modules.order.repository.PaymentAttemptRepository;
import com.nexus.modules.order.repository.PayoutRecordRepository;
import com.nexus.modules.order.repository.RefundRecordRepository;
import com.nexus.modules.order.service.PaymentService;
import com.nexus.modules.order.service.PayoutService;
import com.nexus.modules.order.service.ReturnRefundService;
import com.nexus.security.SecurityUserPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/staff/finance")
@PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
public class StaffFinanceOrderController {

    @org.springframework.beans.factory.annotation.Value("${VNPAY_MERCHANT_API_IP:}")
    private String merchantApiIp;

    private final PaymentService paymentService;
    private final ReturnRefundService returnRefundService;
    private final PayoutService payoutService;
    private final OrderService orderService;
    private final PayoutRecordRepository payoutRecordRepository;
    private final RefundRecordRepository refundRecordRepository;
    private final PaymentAttemptRepository paymentAttempts;
    private final com.nexus.modules.order.repository.ApprovedFeePolicyRepository feePolicies;

    public StaffFinanceOrderController(
            PaymentService paymentService,
            ReturnRefundService returnRefundService,
            PayoutService payoutService,
            OrderService orderService,
            PayoutRecordRepository payoutRecordRepository,
            RefundRecordRepository refundRecordRepository,
            PaymentAttemptRepository paymentAttempts,
            com.nexus.modules.order.repository.ApprovedFeePolicyRepository feePolicies
    ) {
        this.paymentService = paymentService;
        this.returnRefundService = returnRefundService;
        this.payoutService = payoutService;
        this.orderService = orderService;
        this.payoutRecordRepository = payoutRecordRepository;
        this.refundRecordRepository = refundRecordRepository;
        this.paymentAttempts = paymentAttempts;
        this.feePolicies = feePolicies;
    }

    @GetMapping("/orders")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'FINANCE') or hasRole('ADMIN')")
    public ApiResponse<List<OrderResponseDTO>> getFinanceOrders() {
        List<OrderResponseDTO> list = orderService.getStaffOrders();
        return ApiResponse.ok("Danh sách đơn hàng phục vụ đối soát tài chính", list);
    }

    @GetMapping("/payouts")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'FINANCE') or hasRole('ADMIN')")
    public ApiResponse<List<PayoutResponseDTO>> getAllPayouts() {
        List<PayoutResponseDTO> list = payoutRecordRepository.findAll().stream()
                .sorted(Comparator.comparing(PayoutRecord::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(PayoutResponseDTO::fromEntity)
                .collect(Collectors.toList());
        return ApiResponse.ok("Danh sách toàn bộ hồ sơ giải ngân", list);
    }

    @GetMapping("/refunds")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'FINANCE') or hasRole('ADMIN')")
    public ApiResponse<List<RefundRecord>> getAllRefunds() {
        List<RefundRecord> list = refundRecordRepository.findAll().stream()
                .sorted(Comparator.comparing(RefundRecord::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());
        return ApiResponse.ok("Danh sách bản ghi hoàn tiền", list);
    }

    public record CodEvidence(BigDecimal amount, String note) {}

    @PostMapping("/orders/{id}/cod-reconcile")
    @PreAuthorize("@permissionGuard.can(authentication, 'PAYMENT_RECONCILE')")
    public ApiResponse<OrderResponseDTO> reconcileCod(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id,
            @RequestBody CodEvidence body
    ) {
        BigDecimal amount = body.amount();
        String note = body.note();
        OrderResponseDTO order = paymentService.processCodReconciliation(principal.getId(), id, amount, note);
        return ApiResponse.ok("Đối soát thu hộ COD thành công, chuyển trạng thái đơn hàng sang PAID", order);
    }

    public record VnpayAttempt(String id, BigDecimal amount, String status,
                               java.time.Instant createdAt, boolean reviewRequired) {}

    @GetMapping("/orders/{id}/vnpay-attempts")
    @PreAuthorize("@permissionGuard.can(authentication, 'PAYMENT_RECONCILE') and @permissionGuard.hasGroup(authentication, 'FINANCE')")
    public ApiResponse<List<VnpayAttempt>> getVnpayAttempts(@PathVariable String id) {
        return ApiResponse.ok("Danh sách giao dịch VNPAY", paymentAttempts.findByOrderIdOrderByCreatedAtDesc(id)
                .stream().filter(a -> "VNPAY".equals(a.getMethod()))
                .map(a -> new VnpayAttempt(a.getId(), a.getAmount(), a.getStatus(), a.getCreatedAt(), a.isReviewRequired()))
                .toList());
    }

    @PostMapping("/orders/{id}/vnpay-attempts/{attemptId}/query")
    @PreAuthorize("@permissionGuard.can(authentication, 'PAYMENT_RECONCILE')")
    public ApiResponse<OrderResponseDTO> queryVnpay(@AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id, @PathVariable String attemptId, jakarta.servlet.http.HttpServletRequest request) {
        return ApiResponse.ok("Đã kiểm tra giao dịch VNPAY", paymentService.queryVnpay(
                principal.getId(), id, attemptId, merchantApiAddress(request)));
    }

    private String merchantApiAddress(jakarta.servlet.http.HttpServletRequest request) {
        if (!merchantApiIp.isBlank()) {
            if (!merchantApiIp.matches("(?:[0-9]{1,3}[.]){3}[0-9]{1,3}")
                    && !(merchantApiIp.contains(":") && merchantApiIp.matches("[0-9a-fA-F:.]+"))) {
                throw new com.nexus.common.exception.BusinessException(com.nexus.common.exception.ErrorCode.CONFLICT,
                        "Địa chỉ IP máy chủ VNPAY cần được cấu hình đúng.");
            }
            try {
                return java.net.InetAddress.getByName(merchantApiIp).getHostAddress();
            } catch (java.net.UnknownHostException invalidIp) {
                throw new com.nexus.common.exception.BusinessException(com.nexus.common.exception.ErrorCode.CONFLICT,
                        "Địa chỉ IP máy chủ VNPAY cần được cấu hình đúng.");
            }
        }
        String localAddress = request.getLocalAddr();
        return "0:0:0:0:0:0:0:1".equals(localAddress) || "::1".equals(localAddress) ? "127.0.0.1" : localAddress;
    }

    @PostMapping("/orders/{id}/refund")
    @PreAuthorize("@permissionGuard.can(authentication, 'REFUND_EXECUTE')")
    public ApiResponse<ReturnResponseDTO> executeRefund(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        BigDecimal amount = (body.get("amount") != null) ? new BigDecimal(body.get("amount").toString()) : null;
        String reason = (String) body.getOrDefault("reason", "Hoàn tiền theo phê duyệt đổi trả");
        String idempotencyKey = (String) body.get("idempotencyKey");
        ReturnResponseDTO res = returnRefundService.executeRefund(principal.getId(), id, amount, reason, idempotencyKey);
        return ApiResponse.ok("Đã ghi hồ sơ chờ hoàn tiền", res);
    }

    @PostMapping("/refunds/{refundId}/gateway-sync")
    @PreAuthorize("@permissionGuard.can(authentication, 'PAYMENT_RECONCILE') or @permissionGuard.can(authentication, 'REFUND_EXECUTE')")
    public ApiResponse<RefundRecord> syncGatewayRefund(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String refundId,
            jakarta.servlet.http.HttpServletRequest request
    ) {
        RefundRecord updated = paymentService.syncGatewayRefund(principal.getId(), refundId, merchantApiAddress(request));
        return ApiResponse.ok("Đồng bộ hoàn tiền qua cổng VNPAY thành công", updated);
    }

    @GetMapping("/payouts/pending")
    @PreAuthorize("@permissionGuard.can(authentication, 'PAYOUT_VIEW')")
    public ApiResponse<List<PayoutResponseDTO>> getPendingPayouts(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        List<PayoutResponseDTO> list = payoutService.getPendingPayouts();
        return ApiResponse.ok("Danh sách các khoản Payout đang giữ 7 ngày (BR-FIN-01)", list);
    }

    public record FeePolicyOption(String policyCode, String serviceType, BigDecimal commissionRate, BigDecimal fixedFee) {}

    @GetMapping("/fee-policies")
    @PreAuthorize("@permissionGuard.can(authentication, 'PAYOUT_VIEW')")
    public ApiResponse<List<FeePolicyOption>> getFeePolicies() {
        var options = feePolicies.findEffectivePolicies().stream()
                .sorted(Comparator.comparing(com.nexus.modules.order.domain.ApprovedFeePolicy::getPolicyCode))
                .map(policy -> new FeePolicyOption(policy.getPolicyCode(), policy.getServiceType(),
                        policy.getCommissionRate(), policy.getFixedFee()))
                .toList();
        return ApiResponse.ok("Biểu phí giải ngân đang hiệu lực", options);
    }

    public record FeePolicyRequest(String policyRef) {}

    @PostMapping("/payouts/{id}/fee-policy")
    @PreAuthorize("@permissionGuard.can(authentication, 'PAYOUT_APPROVE')")
    public ApiResponse<PayoutResponseDTO> applyFeePolicy(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id,
            @RequestBody FeePolicyRequest body
    ) {
        PayoutResponseDTO res = payoutService.applyApprovedFeePolicy(principal.getId(), id, null, null, body.policyRef());
        return ApiResponse.ok("Áp dụng biểu phí hoa hồng được phê duyệt thành công", res);
    }

    @PostMapping("/payouts/{id}/release")
    @PreAuthorize("@permissionGuard.can(authentication, 'PAYOUT_APPROVE')")
    public ApiResponse<PayoutResponseDTO> releasePayout(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable String id
    ) {
        PayoutResponseDTO res = payoutService.approveAndReleasePayout(principal.getId(), id, null);
        return ApiResponse.ok("FINANCE phê duyệt giải ngân Payout thành công cho Người bán (BR-FIN-02)", res);
    }
}
