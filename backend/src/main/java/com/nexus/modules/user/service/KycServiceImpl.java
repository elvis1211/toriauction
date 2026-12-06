package com.nexus.modules.user.service;

import com.nexus.common.api.ApiResponse;
import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.domain.StaffTaskStatus;
import com.nexus.modules.task.domain.StaffTaskType;
import com.nexus.modules.task.repository.StaffTaskRepository;
import com.nexus.modules.task.service.StaffTaskService;
import com.nexus.modules.user.repository.UserActionPermissionRepository;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import com.nexus.modules.user.domain.IdentityProfile;
import com.nexus.modules.user.domain.Role;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.dto.IdentityReviewRequest;
import com.nexus.modules.user.dto.IdentitySubmitRequest;
import com.nexus.modules.user.dto.KycProfileSummaryDTO;
import com.nexus.modules.user.repository.IdentityProfileRepository;
import com.nexus.modules.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class KycServiceImpl implements KycService {

    private final IdentityProfileRepository identityProfileRepository;
    private final UserRepository userRepository;
    private final StaffGroupMembershipRepository membershipRepository;
    private final StaffTaskRepository tasks;
    private final StaffTaskService taskService;
    private final UserActionPermissionRepository permissions;

    public KycServiceImpl(IdentityProfileRepository identityProfileRepository,
                          UserRepository userRepository,
                          StaffGroupMembershipRepository membershipRepository, StaffTaskRepository tasks,
                          StaffTaskService taskService, UserActionPermissionRepository permissions) {
        this.identityProfileRepository = identityProfileRepository;
        this.userRepository = userRepository;
        this.membershipRepository = membershipRepository;
        this.tasks = tasks;
        this.taskService = taskService;
        this.permissions = permissions;
    }

    @Override
    @Transactional
    public ApiResponse<IdentityProfile> submitIdentity(String userId, IdentitySubmitRequest req) {
        User user = userRepository.lockCheckoutBuyer(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));

        if (!user.isActive() || !user.isVerified()) {
            throw new BusinessException(ErrorCode.ACCOUNT_INACTIVE);
        }

        if ("VERIFIED".equals(user.getIdentityStatus())) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Danh tính của bạn đã được xác minh trước đó.");
        }

        Optional<IdentityProfile> existingOpt = identityProfileRepository.findByUserId(userId);
        IdentityProfile profile;

        if (existingOpt.isPresent()) {
            profile = existingOpt.get();
            if ("PENDING".equals(profile.getStatus())) {
                throw new BusinessException(ErrorCode.CONFLICT, "Hồ sơ đang chờ xét duyệt.");
            }
            profile.setReviewedBy(null);
            profile.setReviewedAt(null);
            profile.setFullName(req.getFullName().trim());
            profile.setAddress(req.getAddress().trim());
            profile.setDocumentType(req.getDocumentType().trim());
            profile.setDocumentNumber(req.getDocumentNumber().trim());
            profile.setEvidenceUrl(req.getEvidenceUrl().trim());
            profile.setStatus("PENDING");
            profile.setRejectionReason(null);
            profile.setSubmittedAt(Instant.now());
        } else {
            profile = new IdentityProfile(
                    UUID.randomUUID().toString(),
                    userId,
                    req.getFullName().trim(),
                    req.getAddress().trim(),
                    req.getDocumentType().trim(),
                    req.getDocumentNumber().trim(),
                    req.getEvidenceUrl().trim()
            );
        }

        identityProfileRepository.save(profile);
        taskService.createTask(StaffTaskType.SELLER_KYC_REVIEW, profile.getId(), StaffGroup.REVIEW, null, 0);
        user.setIdentityStatus("PENDING");
        userRepository.save(user);

        return ApiResponse.ok("Nộp hồ sơ định danh KYC thành công. Vui lòng chờ nhân viên kiểm duyệt.", profile);
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<IdentityProfile> getMyIdentity(String userId) {
        IdentityProfile profile = identityProfileRepository.findByUserId(userId).orElse(null);
        return ApiResponse.ok("Thông tin hồ sơ danh tính KYC", profile);
    }

    @Override
    @Transactional
    public ApiResponse<String> reviewIdentity(String staffId, IdentityReviewRequest req) {
        User staff = userRepository.findById(staffId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy thông tin nhân viên xét duyệt."));

        String permission = Boolean.TRUE.equals(req.getApprove()) ? "SELLER_REVIEW_APPROVE" : "SELLER_REVIEW_REJECT";
        if (!staff.isActive() || !membershipRepository.existsByUserIdAndGroupCode(staffId, StaffGroup.REVIEW)
                || permissions.findByUserIdAndPermissionCode(staffId, permission).filter(p -> p.isRevoked()).isPresent()) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân viên thuộc nhóm chuyên môn REVIEW mới có quyền xét duyệt hồ sơ định danh KYC.");
        }

        User user = userRepository.lockCheckoutBuyer(req.getUserId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng cần xét duyệt."));

        IdentityProfile profile = identityProfileRepository.findByUserId(req.getUserId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Người dùng chưa nộp hồ sơ định danh KYC."));

        if (!"PENDING".equals(profile.getStatus())) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Hồ sơ này không ở trạng thái chờ duyệt (PENDING).");
        }

        var task = tasks.findByResourceId(profile.getId()).stream()
                .filter(t -> t.getTaskType() == StaffTaskType.SELLER_KYC_REVIEW && t.getStatus() != StaffTaskStatus.COMPLETED)
                .findFirst().flatMap(t -> tasks.findByIdForUpdate(t.getId()))
                .orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT, "Hồ sơ chưa có nhiệm vụ xét duyệt."));
        if (!staffId.equals(task.getAssignedTo()) || task.isLeaseExpired()
                || (task.getStatus() != StaffTaskStatus.IN_PROGRESS && task.getStatus() != StaffTaskStatus.REASSIGNED)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Hãy nhận nhiệm vụ còn hiệu lực trước khi xét duyệt.");
        }
        taskService.completeTask(task.getId(), staffId, Boolean.TRUE.equals(req.getApprove()) ? "APPROVE" : "REJECT", req.getReason());

        Instant now = Instant.now();
        profile.setReviewedAt(now);
        profile.setReviewedBy(staffId);

        if (Boolean.TRUE.equals(req.getApprove())) {
            profile.setStatus("VERIFIED");
            profile.setRejectionReason(null);
            user.setIdentityStatus("VERIFIED");
            // Akatsuki v0.7: Phân lập nghiêm ngặt - Duyệt KYC không chuyển Buyer thành Seller (Overriding SELL-ON-02)
        } else {
            profile.setStatus("REJECTED");
            profile.setRejectionReason(req.getReason().trim());
            user.setIdentityStatus("REJECTED");
        }

        identityProfileRepository.save(profile);
        userRepository.save(user);

        String msg = Boolean.TRUE.equals(req.getApprove())
                ? "Duyệt hồ sơ KYC thành công. Đã xác thực danh tính cho tài khoản."
                : "Đã từ chối hồ sơ KYC với lý do: " + req.getReason();
        return ApiResponse.ok(msg);
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<KycProfileSummaryDTO>> listKycProfiles(String staffId, String status) {
        User staff = userRepository.findById(staffId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy thông tin nhân viên."));
        boolean isAdmin = staff.getRoles().contains(Role.ADMIN);
        boolean isReviewStaff = membershipRepository.existsByUserIdAndGroupCode(staffId, StaffGroup.REVIEW);
        if (!isAdmin && !isReviewStaff) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân viên nhóm REVIEW mới có quyền xem danh sách hồ sơ KYC.");
        }

        List<IdentityProfile> profiles = identityProfileRepository.findAll();
        Map<String, User> users = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getId, u -> u, (a, b) -> a));

        String filterStatus = status != null ? status.trim().toUpperCase() : "";
        List<KycProfileSummaryDTO> result = profiles.stream()
                .filter(p -> filterStatus.isEmpty() || "ALL".equals(filterStatus) || filterStatus.equalsIgnoreCase(p.getStatus()))
                .sorted((a, b) -> b.getSubmittedAt().compareTo(a.getSubmittedAt()))
                .map(p -> KycProfileSummaryDTO.from(p, users.get(p.getUserId())))
                .collect(Collectors.toList());
        return ApiResponse.ok("Danh sách hồ sơ KYC", result);
    }
}
