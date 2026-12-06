package com.nexus.modules.consignment.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.consignment.domain.*;
import com.nexus.modules.consignment.dto.*;
import com.nexus.modules.consignment.repository.*;
import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.domain.ProductKind;
import com.nexus.modules.product.domain.ProductModeration;
import com.nexus.modules.product.repository.ProductRepository;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.domain.StaffTask;
import com.nexus.modules.task.domain.StaffTaskType;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import com.nexus.modules.task.repository.StaffTaskRepository;
import com.nexus.modules.task.service.StaffTaskService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

@Service
public class ConsignmentServiceImpl implements ConsignmentService {

    private static final Logger log = LoggerFactory.getLogger(ConsignmentServiceImpl.class);

    private final ConsignmentRequestRepository consignmentRequestRepository;
    private final AppraisalProposalRepository appraisalProposalRepository;
    private final WarehouseReceiptRepository warehouseReceiptRepository;
    private final WarehouseMovementRepository warehouseMovementRepository;
    private final ServiceFeePaymentRepository serviceFeePaymentRepository;
    private final ProductRepository productRepository;
    private final StaffTaskService staffTaskService;
    private final StaffTaskRepository staffTaskRepository;
    private final StaffGroupMembershipRepository staffGroupMembershipRepository;
    private final com.nexus.modules.user.repository.UserRepository userRepository;
    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.core.env.Environment runtime;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    @org.springframework.context.annotation.Lazy
    private com.nexus.modules.warehouse.service.WarehouseLifecycleHook warehouseLifecycleHook;

    public ConsignmentServiceImpl(
            ConsignmentRequestRepository consignmentRequestRepository,
            AppraisalProposalRepository appraisalProposalRepository,
            WarehouseReceiptRepository warehouseReceiptRepository,
            WarehouseMovementRepository warehouseMovementRepository,
            ServiceFeePaymentRepository serviceFeePaymentRepository,
            ProductRepository productRepository,
            StaffTaskService staffTaskService,
            StaffTaskRepository staffTaskRepository,
            StaffGroupMembershipRepository staffGroupMembershipRepository,
            com.nexus.modules.user.repository.UserRepository userRepository
    ) {
        this.consignmentRequestRepository = consignmentRequestRepository;
        this.appraisalProposalRepository = appraisalProposalRepository;
        this.warehouseReceiptRepository = warehouseReceiptRepository;
        this.warehouseMovementRepository = warehouseMovementRepository;
        this.serviceFeePaymentRepository = serviceFeePaymentRepository;
        this.productRepository = productRepository;
        this.staffTaskService = staffTaskService;
        this.staffTaskRepository = staffTaskRepository;
        this.staffGroupMembershipRepository = staffGroupMembershipRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public ConsignmentResponseDTO createConsignmentRequest(String sellerId, String productId, ConsignmentCreateRequest req) {
        if (userRepository != null) {
            com.nexus.modules.user.domain.User seller = userRepository.findById(sellerId).orElse(null);
            if (seller != null && !seller.getRoles().contains(com.nexus.modules.user.domain.Role.SELLER)) {
                throw new BusinessException(ErrorCode.ACCESS_DENIED, "Tài khoản Người mua (Buyer) không có quyền tạo hồ sơ ký gửi đấu giá theo quy tắc Akatsuki v0.7.");
            }
        }

        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy sản phẩm."));

        if (!product.getSellerId().equals(sellerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải chủ sở hữu của sản phẩm này.");
        }

        if (product.getKind() != ProductKind.CONSIGNMENT) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Chỉ sản phẩm thuộc Kho ký gửi (CONSIGNMENT) mới có thể đăng ký dịch vụ đấu giá."
            );
        }

        if (product.getModeration() != ProductModeration.APPROVED) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Chỉ sản phẩm ký gửi đã được phê duyệt hồ sơ (APPROVED) mới có thể đăng ký dịch vụ đấu giá."
            );
        }

        if (consignmentRequestRepository.existsByProductId(productId)) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Sản phẩm này đã có một yêu cầu ký gửi đấu giá đang được xử lý trong hệ thống."
            );
        }

        String requestId = UUID.randomUUID().toString();
        ConsignmentRequest entity = new ConsignmentRequest(
                requestId,
                productId,
                sellerId,
                req.getServiceType(),
                req.getExpectedPrice(),
                req.getNote()
        );

        ConsignmentRequest saved = consignmentRequestRepository.save(entity);
        log.info("Persisted ConsignmentRequest {} in DB for product {} (Mode: {})", saved.getId(), productId, req.getServiceType());

        // Sinh task cho AUCTION Staff Queue (KHÔNG tạo task REVIEW)
        StaffTaskType taskType = req.getServiceType() == ConsignmentServiceType.ONLINE
                ? StaffTaskType.ONLINE_APPRAISAL
                : StaffTaskType.PREMIUM_APPRAISAL;

        try {
            staffTaskService.createTask(
                    taskType,
                    saved.getId(),
                    StaffGroup.AUCTION,
                    "AUCTION_APPRAISAL",
                    1
            );
            log.info("Dispatched AUCTION task {} for consignment request {}", taskType, saved.getId());
        } catch (Exception e) {
            log.warn("Could not dispatch AUCTION task automatically: {}", e.getMessage());
        }

        return ConsignmentResponseDTO.fromEntity(saved, null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ConsignmentResponseDTO> getSellerConsignmentRequests(String sellerId) {
        List<ConsignmentRequest> list = consignmentRequestRepository.findBySellerIdOrderByCreatedAtDesc(sellerId);
        List<ConsignmentResponseDTO> result = new ArrayList<>();
        for (ConsignmentRequest cr : list) {
            ProposalResponseDTO latest = appraisalProposalRepository
                    .findTopByConsignmentRequestIdOrderByVersionNumberDesc(cr.getId())
                    .map(ProposalResponseDTO::fromEntity)
                    .orElse(null);
            result.add(ConsignmentResponseDTO.fromEntity(cr, latest));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public ConsignmentResponseDTO getConsignmentRequestById(String id, String actorId, boolean isStaff) {
        ConsignmentRequest cr = consignmentRequestRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));

        if (!isStaff && !cr.getSellerId().equals(actorId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không có quyền xem hồ sơ ký gửi này.");
        }

        ProposalResponseDTO latest = appraisalProposalRepository
                .findTopByConsignmentRequestIdOrderByVersionNumberDesc(cr.getId())
                .map(ProposalResponseDTO::fromEntity)
                .orElse(null);

        return ConsignmentResponseDTO.fromEntity(cr, latest);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ConsignmentResponseDTO> getAllConsignmentRequestsForStaff() {
        List<ConsignmentRequest> all = consignmentRequestRepository.findAll();
        var receiptStatuses = new HashMap<String, WarehouseReceiptStatus>();
        warehouseReceiptRepository.findByConsignmentRequestIdIn(all.stream().map(ConsignmentRequest::getId).toList())
                .forEach(receipt -> receiptStatuses.put(receipt.getConsignmentRequestId(), receipt.getReceiptStatus()));
        List<ConsignmentResponseDTO> result = new ArrayList<>();
        for (ConsignmentRequest cr : all) {
            ProposalResponseDTO latest = appraisalProposalRepository
                    .findTopByConsignmentRequestIdOrderByVersionNumberDesc(cr.getId())
                    .map(ProposalResponseDTO::fromEntity)
                    .orElse(null);
            ConsignmentResponseDTO request = ConsignmentResponseDTO.fromEntity(cr, latest);
            request.setWarehouseReceiptStatus(receiptStatuses.get(cr.getId()));
            result.add(request);
        }
        return result;
    }

    @Override
    @Transactional
    public ProposalResponseDTO createAppraisalProposal(String staffUserId, String consignmentRequestId, ProposalCreateRequest req) {
        ConsignmentRequest cr = consignmentRequestRepository.lockById(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));

        // Guard: Chỉ nhân sự nhóm AUCTION mới có quyền tạo đề xuất định giá (Part A5 RBAC)
        boolean isAuction = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.AUCTION);
        if (!isAuction) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân viên nhóm AUCTION mới có quyền tạo đề xuất thẩm định giá.");
        }

        if (cr.getStatus() != ConsignmentStatus.SUBMITTED && cr.getStatus() != ConsignmentStatus.PROPOSAL_PENDING) {
            throw new BusinessException(ErrorCode.CONFLICT, "Không thể thay đổi đề xuất sau khi người bán đã chấp thuận.");
        }
        var appraisalTask = staffTaskRepository.findByResourceId(cr.getId()).stream()
                .filter(t -> t.getTaskType() == StaffTaskType.ONLINE_APPRAISAL || t.getTaskType() == StaffTaskType.PREMIUM_APPRAISAL)
                .filter(t -> t.getStatus() != com.nexus.modules.task.domain.StaffTaskStatus.COMPLETED)
                .findFirst().flatMap(t -> staffTaskRepository.findByIdForUpdate(t.getId()))
                .orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT, "Không có nhiệm vụ thẩm định đang mở."));
        if (!staffUserId.equals(appraisalTask.getAssignedTo()) || appraisalTask.isLeaseExpired()
                || !Set.of(com.nexus.modules.task.domain.StaffTaskStatus.IN_PROGRESS,
                        com.nexus.modules.task.domain.StaffTaskStatus.REASSIGNED).contains(appraisalTask.getStatus())) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Hãy nhận nhiệm vụ thẩm định còn hiệu lực.");
        }

        // Guard: Logic giá khởi điểm, giá bảo lưu và định giá thị trường
        if (req.getStartingPrice().compareTo(req.getReservePrice()) > 0) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Giá khởi điểm không được lớn hơn Giá bảo lưu.");
        }
        if (req.getReservePrice().compareTo(req.getMarketValuation()) > 0) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Giá bảo lưu không được vượt quá Định giá thị trường thẩm định.");
        }
        if (req.getBuyNowPrice() != null && req.getBuyNowPrice().compareTo(req.getReservePrice()) <= 0) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Giá mua ngay phải lớn hơn Giá bảo lưu.");
        }

        // Lấy version hiện tại
        Optional<AppraisalProposal> latestOpt = appraisalProposalRepository.findTopByConsignmentRequestIdOrderByVersionNumberDesc(consignmentRequestId);
        int newVersion = 1;
        if (latestOpt.isPresent()) {
            AppraisalProposal prev = latestOpt.get();
            if (prev.getStatus() == ProposalStatus.SUBMITTED) {
                // Đánh dấu phiên bản trước là SUPERSEDED khi chuyên viên cập nhật đề xuất mới
                prev.setStatus(ProposalStatus.SUPERSEDED);
                appraisalProposalRepository.save(prev);
            }
            newVersion = prev.getVersionNumber() + 1;
        }

        // Service fee placeholder: Tính theo Market Valuation (BR-FEE-01)
        // Lưu ý: Biểu phí chính thức chưa được phê duyệt nên ghi nhận 0 / placeholder
        BigDecimal serviceFee = BigDecimal.ZERO;

        String proposalId = UUID.randomUUID().toString();
        AppraisalProposal proposal = new AppraisalProposal(
                proposalId,
                consignmentRequestId,
                newVersion,
                req.getMarketValuation(),
                req.getStartingPrice(),
                req.getReservePrice(),
                req.getBuyNowPrice(),
                serviceFee,
                staffUserId,
                req.getAppraiserNotes()
        );

        staffTaskService.completeTask(appraisalTask.getId(), staffUserId, "SUBMIT_PROPOSAL", req.getAppraiserNotes());
        AppraisalProposal saved = appraisalProposalRepository.save(proposal);

        // Cập nhật trạng thái ConsignmentRequest sang PROPOSAL_PENDING
        cr.setStatus(ConsignmentStatus.PROPOSAL_PENDING);
        consignmentRequestRepository.save(cr);

        log.info("Appraisal Proposal v{} created for consignment request {} by staff {}", newVersion, consignmentRequestId, staffUserId);
        return ProposalResponseDTO.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProposalResponseDTO> getProposalsByRequestId(String consignmentRequestId) {
        List<AppraisalProposal> list = appraisalProposalRepository.findByConsignmentRequestIdOrderByVersionNumberDesc(consignmentRequestId);
        List<ProposalResponseDTO> result = new ArrayList<>();
        for (AppraisalProposal p : list) {
            result.add(ProposalResponseDTO.fromEntity(p));
        }
        return result;
    }

    @Override
    @Transactional
    public ConsignmentResponseDTO respondToProposal(String sellerId, String consignmentRequestId, String proposalId, boolean accept, String feedback) {
        ConsignmentRequest cr = consignmentRequestRepository.lockById(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));

        if (!cr.getSellerId().equals(sellerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không có quyền phản hồi đề xuất cho hồ sơ này.");
        }

        AppraisalProposal proposal = appraisalProposalRepository.findById(proposalId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy đề xuất thẩm định."));

        if (!proposal.getConsignmentRequestId().equals(consignmentRequestId)) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Đề xuất không thuộc hồ sơ ký gửi này.");
        }

        if (proposal.getStatus() != ProposalStatus.SUBMITTED) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Không thể phản hồi đề xuất này vì trạng thái hiện tại là " + proposal.getStatus() + " (chỉ có thể phản hồi đề xuất mới nhất đang chờ duyệt)."
            );
        }

        if (accept) {
            proposal.setStatus(ProposalStatus.ACCEPTED);
            proposal.setRespondedAt(Instant.now());
            appraisalProposalRepository.save(proposal);

            cr.setStatus(ConsignmentStatus.PROPOSAL_ACCEPTED);
            cr.setFeePolicyStatus("PENDING_POLICY"); // Chờ phê duyệt biểu phí và điều kiện thanh toán
            consignmentRequestRepository.save(cr);

            log.info("Seller {} ACCEPTED Proposal v{} for consignment request {}", sellerId, proposal.getVersionNumber(), consignmentRequestId);
        } else {
            if (feedback == null || feedback.trim().length() < 10) {
                throw new BusinessException(
                        ErrorCode.INVALID_REQUEST_PAYLOAD,
                        "Lý do yêu cầu điều chỉnh phải có độ dài tối thiểu 10 ký tự."
                );
            }

            proposal.setStatus(ProposalStatus.REJECTED);
            proposal.setSellerFeedback(feedback.trim());
            proposal.setRespondedAt(Instant.now());
            appraisalProposalRepository.save(proposal);

            cr.setStatus(ConsignmentStatus.SUBMITTED); // Quay về hàng đợi thẩm định của AUCTION
            consignmentRequestRepository.save(cr);

            // Sinh task để AUCTION Staff thẩm định phiên bản kế tiếp
            StaffTaskType taskType = cr.getServiceType() == ConsignmentServiceType.ONLINE
                    ? StaffTaskType.ONLINE_APPRAISAL
                    : StaffTaskType.PREMIUM_APPRAISAL;
            try {
                staffTaskService.createTask(
                        taskType,
                        cr.getId(),
                        StaffGroup.AUCTION,
                        "AUCTION_APPRAISAL",
                        2 // Priority cao hơn cho trường hợp chỉnh sửa
                );
            } catch (Exception e) {
                log.warn("Could not dispatch revision AUCTION task: {}", e.getMessage());
            }

            log.info("Seller {} REJECTED Proposal v{} for consignment request {} with feedback: {}",
                    sellerId, proposal.getVersionNumber(), consignmentRequestId, feedback);
        }

        ProposalResponseDTO latest = ProposalResponseDTO.fromEntity(proposal);
        return ConsignmentResponseDTO.fromEntity(cr, latest);
    }

    @Override
    @Transactional
    public ConsignmentResponseDTO registerInboundShipment(String sellerId, String consignmentRequestId, InboundShipmentRequest req) {
        ConsignmentRequest cr = consignmentRequestRepository.lockById(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));

        if (!cr.getSellerId().equals(sellerId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không có quyền gửi vận đơn cho hồ sơ này.");
        }

        if (cr.getServiceType() != ConsignmentServiceType.PREMIUM) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Chỉ hình thức PREMIUM mới cần gửi hiện vật về kho Akatsuki.");
        }

        // Guard A2: Bắt buộc phải có Fee Policy hợp lệ và đã thanh toán phí dịch vụ (PAID) trước khi tạo Inbound Shipment
        if (!"PAID".equals(cr.getFeePolicyStatus()) || cr.getStatus() != ConsignmentStatus.FEE_PAID) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Chỉ có thể tạo vận đơn khi Người bán đã hoàn tất thanh toán phí dịch vụ kiểm định kho (Tình trạng phí hiện tại: " + cr.getFeePolicyStatus() + ")."
            );
        }

        // Idempotency: Nếu vận đơn trùng đã được ghi nhận trước đó, trả về kết quả hiện tại tránh duplicate movements/tasks
        if (req.getTrackingNumber().equals(cr.getInboundTrackingNumber())) {
            log.info("Inbound shipment {} already registered for consignment request {}. Idempotent return.",
                    req.getTrackingNumber(), consignmentRequestId);
            ProposalResponseDTO latest = appraisalProposalRepository
                    .findTopByConsignmentRequestIdOrderByVersionNumberDesc(cr.getId())
                    .map(ProposalResponseDTO::fromEntity)
                    .orElse(null);
            return ConsignmentResponseDTO.fromEntity(cr, latest);
        }

        if (cr.getInboundTrackingNumber() != null || cr.isPhysicalCustody()) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hồ sơ đã có vận đơn hoặc đã lưu kho.");
        }
        if (req.getCarrier().trim().toUpperCase(java.util.Locale.ROOT).startsWith("MOCK")) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Hãy khai báo đơn vị vận chuyển thực tế.");
        }

        cr.setInboundTrackingNumber(req.getTrackingNumber());
        cr.setInboundCarrier(req.getCarrier());
        consignmentRequestRepository.save(cr);

        // Ghi nhận vào bảng warehouse_movements
        String movementId = UUID.randomUUID().toString();
        WarehouseMovement movement = new WarehouseMovement(
                movementId,
                cr.getProductId(),
                "INBOUND_PREMIUM",
                cr.getId(),
                sellerId,
                req.getTrackingNumber(),
                req.getCarrier(),
                req.getNotes()
        );
        warehouseMovementRepository.save(movement);

        // Sinh task cho OPERATIONS Staff tiếp nhận kho (chống tạo task trùng)
        List<StaffTask> existingTasks = staffTaskRepository.findByResourceId(cr.getId());
        boolean alreadyHasReceivingTask = existingTasks.stream()
                .anyMatch(t -> t.getTaskType() == StaffTaskType.WAREHOUSE_RECEIVING);
        if (!alreadyHasReceivingTask) {
            try {
                staffTaskService.createTask(
                        StaffTaskType.WAREHOUSE_RECEIVING,
                        cr.getId(),
                        StaffGroup.OPERATIONS,
                        "WAREHOUSE_INBOUND",
                        1
                );
                log.info("Dispatched OPERATIONS task for inbound receiving of shipment {}", req.getTrackingNumber());
            } catch (Exception e) {
                log.warn("Could not dispatch OPERATIONS task: {}", e.getMessage());
            }
        }

        ProposalResponseDTO latest = appraisalProposalRepository
                .findTopByConsignmentRequestIdOrderByVersionNumberDesc(cr.getId())
                .map(ProposalResponseDTO::fromEntity)
                .orElse(null);

        return ConsignmentResponseDTO.fromEntity(cr, latest);
    }

    @Override
    @Transactional
    public WarehouseReceiptResponseDTO createWarehouseReceipt(String staffUserId, String consignmentRequestId, WarehouseReceiptCreateRequest req) {
        ConsignmentRequest cr = consignmentRequestRepository.lockById(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));

        if (cr.getServiceType() != ConsignmentServiceType.PREMIUM) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Chỉ ký gửi PREMIUM mới tiếp nhận tại kho vật lý.");
        }

        if (cr.getInboundTrackingNumber() == null) {
            throw new BusinessException(ErrorCode.RETURN_RECEIPT_REQUIRES_SHIPMENT, "Chưa có thông tin vận đơn gửi hàng từ Người bán.");
        }

        // Guard: Chỉ nhân sự thuộc nhóm OPERATIONS mới có quyền tiếp nhận kho
        boolean isOps = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.OPERATIONS);
        if (!isOps) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân sự nhóm OPERATIONS (Vận hành Kho) mới có quyền lập biên bản nhập kho.");
        }

        if (warehouseReceiptRepository.findByConsignmentRequestId(consignmentRequestId).isPresent()) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hồ sơ đã có biên bản. Cần xử lý biên bản hiện tại.");
        }
        if (cr.getStatus() != ConsignmentStatus.FEE_PAID || !"PAID".equals(cr.getFeePolicyStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chưa xác nhận phí ký gửi.");
        }

        boolean hasDiscrepancyNotes = req.getDiscrepancyNotes() != null && !req.getDiscrepancyNotes().isBlank();
        if (req.isHasDiscrepancy() != hasDiscrepancyNotes) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Hãy đánh dấu và mô tả sai khác nếu có.");
        }
        WarehouseReceiptStatus status = req.isHasDiscrepancy() ? WarehouseReceiptStatus.ON_HOLD : WarehouseReceiptStatus.COMPLETED;

        String receiptId = UUID.randomUUID().toString();
        WarehouseReceipt receipt = new WarehouseReceipt(
                receiptId,
                consignmentRequestId,
                cr.getProductId(),
                staffUserId,
                req.getConditionGrade(),
                req.getConditionNotes(),
                req.getAccessoriesNotes(),
                req.getPhotoEvidenceUrls(),
                req.getQuantity(),
                req.getSerialNumber(),
                req.getDiscrepancyNotes(),
                status
        );

        WarehouseReceipt savedReceipt = warehouseReceiptRepository.save(receipt);

        if (status == WarehouseReceiptStatus.COMPLETED) {
            // Xác nhận Physical Custody
            cr.setPhysicalCustody(true);
            consignmentRequestRepository.save(cr);

            // Sinh task cho AUCTION Staff để chụp ảnh studio và biên tập lot
            try {
                staffTaskService.createTask(
                        StaffTaskType.PREMIUM_STUDIO_LOT,
                        cr.getId(),
                        StaffGroup.AUCTION,
                        "AUCTION_APPRAISAL",
                        1
                );
            } catch (Exception e) {
                log.warn("Could not dispatch PREMIUM_STUDIO_LOT task: {}", e.getMessage());
            }

            log.info("Warehouse Receipt COMPLETED for request {}. Physical custody confirmed.", consignmentRequestId);
        } else {
            // Sai khác nghiêm trọng: Giữ hàng ON_HOLD, không cấp physical custody
            cr.setPhysicalCustody(false);
            cr.setSchedulingEligible(false);
            consignmentRequestRepository.save(cr);
            log.warn("Warehouse Receipt ON_HOLD for request {} due to discrepancy: {}", consignmentRequestId, req.getDiscrepancyNotes());
        }

        if (warehouseLifecycleHook != null) {
            warehouseLifecycleHook.onConsignmentReceiptRecorded(cr, savedReceipt, staffUserId);
        }

        return WarehouseReceiptResponseDTO.fromEntity(savedReceipt);
    }

    @Override
    @Transactional(readOnly = true)
    public WarehouseReceiptResponseDTO getWarehouseReceipt(String consignmentRequestId) {
        return warehouseReceiptRepository.findByConsignmentRequestId(consignmentRequestId)
                .map(WarehouseReceiptResponseDTO::fromEntity)
                .orElse(null);
    }

    @Override
    @Transactional
    public ConsignmentResponseDTO updatePremiumContent(String staffUserId, String consignmentRequestId, PremiumContentRequest req) {
        ConsignmentRequest cr = consignmentRequestRepository.findById(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));

        // Guard: Chỉ nhân sự nhóm AUCTION mới có quyền biên tập nội dung Premium (Part A5 RBAC)
        boolean isAuction = staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.AUCTION);
        if (!isAuction) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân viên nhóm AUCTION mới có quyền biên tập nội dung Premium.");
        }

        if (cr.getServiceType() != ConsignmentServiceType.PREMIUM) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Chỉ ký gửi PREMIUM mới có nội dung biên tập đặc quyền.");
        }

        if (!cr.isPhysicalCustody()) {
            throw new BusinessException(ErrorCode.CUSTODY_VERIFICATION_REQUIRED, "Hiện vật chưa nghiệm thu nhập kho thực tế, không thể biên tập nội dung Premium.");
        }

        cr.setPremiumTitle(req.getPremiumTitle());
        cr.setPremiumDescription(req.getPremiumDescription());
        ConsignmentRequest saved = consignmentRequestRepository.save(cr);

        ProposalResponseDTO latest = appraisalProposalRepository
                .findTopByConsignmentRequestIdOrderByVersionNumberDesc(cr.getId())
                .map(ProposalResponseDTO::fromEntity)
                .orElse(null);

        return ConsignmentResponseDTO.fromEntity(saved, latest);
    }

    @Override
    @Transactional(readOnly = true)
    public SchedulingEligibilityDTO checkSchedulingEligibility(String consignmentRequestId) {
        ConsignmentRequest cr = consignmentRequestRepository.findById(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));

        List<String> blockers = new ArrayList<>();

        // Điều kiện 0: Sản phẩm liên quan phải được REVIEW APPROVED
        Product product = productRepository.findById(cr.getProductId()).orElse(null);
        if (product == null || product.getModeration() != ProductModeration.APPROVED) {
            blockers.add("Vật phẩm chưa được duyệt.");
        }

        // Điều kiện 1: Đề xuất định giá phải được Seller chấp thuận và giá hợp lệ
        Optional<AppraisalProposal> latestProposalOpt = appraisalProposalRepository.findTopByConsignmentRequestIdOrderByVersionNumberDesc(consignmentRequestId);
        if (latestProposalOpt.isEmpty() || latestProposalOpt.get().getStatus() != ProposalStatus.ACCEPTED) {
            blockers.add("Người bán chưa chấp thuận đề xuất thẩm định mới nhất.");
        } else {
            AppraisalProposal p = latestProposalOpt.get();
            if (p.getStartingPrice() == null || p.getStartingPrice().compareTo(BigDecimal.ZERO) <= 0) {
                blockers.add("Giá khởi điểm trong đề xuất phải lớn hơn 0.");
            }
            if (p.getReservePrice() == null || p.getStartingPrice() == null
                    || p.getReservePrice().compareTo(p.getStartingPrice()) < 0) {
                blockers.add("Giá bảo lưu bắt buộc phải lớn hơn hoặc bằng Giá khởi điểm.");
            }
        }

        // Điều kiện 2: Điều kiện phí ký gửi (BR-FEE-01, BR-FEE-02)
        if (!"PAID".equals(cr.getFeePolicyStatus())
                || serviceFeePaymentRepository.findByConsignmentRequestIdOrderByCreatedAtDesc(cr.getId()).stream()
                        .noneMatch(payment -> "PAID".equals(payment.getStatus()) && payment.getPaidAt() != null
                                && payment.getAmount().signum() > 0
                                && (!"TEST_FIXTURE".equals(payment.getPaymentMethod()) || runtime.matchesProfiles("test")))) {
            blockers.add("Chưa có bản ghi đối soát phí ký gửi hợp lệ.");
        }

        // Điều kiện 3: Không trong trạng thái đã hủy hoặc rút hồ sơ
        if (cr.getStatus() == ConsignmentStatus.CANCELLED || cr.getStatus() == ConsignmentStatus.WITHDRAWN) {
            blockers.add("Hồ sơ ký gửi đã bị hủy hoặc người bán đã rút (Status: " + cr.getStatus() + ").");
        }

        // Điều kiện 4: Kho và Lưu ký vật lý
        if (cr.getServiceType() == ConsignmentServiceType.ONLINE) {
            // Online: Không lưu ký kho Akatsuki, Seller tự bảo quản
            if (cr.isPhysicalCustody()) {
                blockers.add("Hồ sơ ONLINE không được có cờ lưu ký kho vật lý.");
            }
        } else if (cr.getServiceType() == ConsignmentServiceType.PREMIUM) {
            // Premium: Bắt buộc đã có vận đơn chuyển hàng
            if (cr.getInboundTrackingNumber() == null || cr.getInboundTrackingNumber().isBlank()) {
                blockers.add("Chưa có thông tin vận đơn gửi hàng về kho Premium.");
            }
            // Bắt buộc đã nhập kho thực tế và nghiệm thu thành công
            if (!cr.isPhysicalCustody()) {
                blockers.add("Hiện vật ký gửi Premium chưa được nghiệm thu thực tế tại kho Akatsuki.");
            }
            Optional<WarehouseReceipt> receiptOpt = warehouseReceiptRepository.findByConsignmentRequestId(consignmentRequestId);
            if (receiptOpt.isEmpty() || receiptOpt.get().getReceiptStatus() != WarehouseReceiptStatus.COMPLETED) {
                blockers.add("Biên bản nhập kho chưa hoàn tất hoặc đang bị tạm dừng (ON_HOLD).");
            } else if (receiptOpt.get().getDiscrepancyNotes() != null && !receiptOpt.get().getDiscrepancyNotes().isBlank()) {
                blockers.add("Hiện vật đang có ghi chú sai lệch hiện trạng chưa được giải quyết.");
            }
            if (cr.getPremiumTitle() == null || cr.getPremiumTitle().isBlank()) {
                blockers.add("Chưa hoàn tất biên tập tiêu đề và nội dung đặc quyền Premium.");
            }
            if (warehouseLifecycleHook != null) {
                blockers.addAll(warehouseLifecycleHook.getSchedulingBlockers(consignmentRequestId));
            }
        }

        boolean eligible = blockers.isEmpty();
        return new SchedulingEligibilityDTO(
                consignmentRequestId,
                cr.getServiceType(),
                cr.getStatus(),
                eligible,
                cr.isPhysicalCustody(),
                cr.getFeePolicyStatus(),
                blockers
        );
    }

    @Override
    @Transactional
    public ConsignmentResponseDTO recordServiceFeePayment(String staffUserId, String consignmentRequestId, BigDecimal amount, String referenceNote, boolean isTestFixture) {
        ConsignmentRequest cr = consignmentRequestRepository.lockById(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));

        if (!staffGroupMembershipRepository.existsByUserIdAndGroupCode(staffUserId, StaffGroup.FINANCE)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED);
        }
        if (!isTestFixture || !runtime.matchesProfiles("test")) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chưa có biểu phí ký gửi và nguồn đối soát được xác nhận.");
        }
        if ((cr.getStatus() != ConsignmentStatus.PROPOSAL_ACCEPTED && cr.getStatus() != ConsignmentStatus.FEE_PAID)
                || amount == null || amount.signum() <= 0
                || referenceNote == null || referenceNote.isBlank()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Hồ sơ phí thử nghiệm chưa đủ điều kiện.");
        }

        // Idempotency: Không cho phép xác nhận trùng nếu đã PAID
        if ("PAID".equals(cr.getFeePolicyStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hồ sơ ký gửi này đã được xác nhận thanh toán phí dịch vụ trước đó.");
        }

        String paymentId = UUID.randomUUID().toString();
        String feeType = cr.getServiceType() == ConsignmentServiceType.ONLINE ? "ONLINE_SERVICE_FEE" : "PREMIUM_SERVICE_FEE";
        ServiceFeePayment payment = new ServiceFeePayment(paymentId, consignmentRequestId, feeType, amount, "PAID");
        payment.setPaymentMethod("TEST_FIXTURE");
        payment.setPaidAt(Instant.now());
        serviceFeePaymentRepository.save(payment);

        cr.setFeePolicyStatus("PAID");
        cr.setStatus(ConsignmentStatus.FEE_PAID);
        ConsignmentRequest saved = consignmentRequestRepository.save(cr);

        log.info("Recorded Service Fee Payment {} of {} VNĐ for request {}", paymentId, amount, consignmentRequestId);

        ProposalResponseDTO latest = appraisalProposalRepository
                .findTopByConsignmentRequestIdOrderByVersionNumberDesc(cr.getId())
                .map(ProposalResponseDTO::fromEntity)
                .orElse(null);

        return ConsignmentResponseDTO.fromEntity(saved, latest);
    }
}
