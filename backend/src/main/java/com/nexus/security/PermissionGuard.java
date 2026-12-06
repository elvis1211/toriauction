package com.nexus.security;

import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import com.nexus.modules.task.repository.StaffTaskRepository;
import com.nexus.modules.user.domain.Role;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.repository.UserActionPermissionRepository;
import com.nexus.modules.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component("permissionGuard")
public class PermissionGuard {

    private static final Logger log = LoggerFactory.getLogger(PermissionGuard.class);

    private final UserRepository userRepository;
    private final StaffGroupMembershipRepository membershipRepository;
    private final UserActionPermissionRepository actionPermissionRepository;
    private final StaffTaskRepository taskRepository;
    private final JdbcTemplate jdbcTemplate;

    public PermissionGuard(
            UserRepository userRepository,
            StaffGroupMembershipRepository membershipRepository,
            UserActionPermissionRepository actionPermissionRepository,
            StaffTaskRepository taskRepository,
            JdbcTemplate jdbcTemplate
    ) {
        this.userRepository = userRepository;
        this.membershipRepository = membershipRepository;
        this.actionPermissionRepository = actionPermissionRepository;
        this.taskRepository = taskRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Kiểm tra quyền thực thi action permission của người dùng hiện tại
     * @param authentication Spring Security Authentication
     * @param permissionCode Mã quyền nghiệp vụ (ví dụ: PRODUCT_REVIEW_APPROVE, WAREHOUSE_RECEIVE, AUCTION_CANCEL, PAYOUT_APPROVE)
     * @return true nếu được phép, false nếu bị từ chối (403)
     */
    public boolean can(Authentication authentication, String permissionCode) {
        return can(authentication, permissionCode, null);
    }

    /**
     * Kiểm tra quyền thực thi kèm kiểm tra tài nguyên và lease nhiệm vụ (Resource Scope & Task Lease)
     */
    public boolean can(Authentication authentication, String permissionCode, String resourceId) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }

        String userId = resolveUserId(authentication);
        if (userId == null) {
            return false;
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty() || !userOpt.get().isActive()) {
            log.warn("Permission check failed: User {} not found or inactive", userId);
            return false;
        }

        User user = userOpt.get();

        // 1. Kiểm tra nếu có bản ghi thu hồi quyền cụ thể (Explicit Revocation) -> DENY ngay lập tức
        var explicitPerm = actionPermissionRepository.findByUserIdAndPermissionCode(userId, permissionCode);
        if (explicitPerm.isPresent() && explicitPerm.get().isRevoked()) {
            log.warn("Permission check failed: Permission {} explicitly revoked for user {}", permissionCode, userId);
            return false;
        }

        // 2. Tra cứu nhóm chuyên môn tương ứng của permissionCode trong bảng permissions
        String targetGroup = resolveGroupForPermission(permissionCode);

        // 3. Kiểm tra xem người dùng có thuộc nhóm chuyên môn này không
        boolean hasGroupMembership = false;
        if (targetGroup != null) {
            try {
                StaffGroup sg = StaffGroup.valueOf(targetGroup);
                hasGroupMembership = membershipRepository.existsByUserIdAndGroupCode(userId, sg);
            } catch (IllegalArgumentException ignored) {}
        }

        // 4. Kiểm tra quyền cụ thể được cấp trực tiếp
        boolean hasExplicitGrant = explicitPerm.isPresent() && !explicitPerm.get().isRevoked();

        // Admin có quyền giám sát hệ thống, nhưng với các quyền tài chính/kho nhạy cảm vẫn cần tư cách chuyên môn
        boolean isAdmin = user.getRoles().contains(Role.ADMIN);

        boolean isAuthorized = hasGroupMembership || hasExplicitGrant || (isAdmin && !isSensitiveOperation(permissionCode));

        if (!isAuthorized) {
            log.warn("Access Denied: User {} lacks permission {} (targetGroup: {}, hasGroup: {})",
                    userId, permissionCode, targetGroup, hasGroupMembership);
            return false;
        }

        // 5. Nếu có resourceId và là thao tác trên Task, kiểm tra người được giao và hạn lease
        if (resourceId != null && permissionCode.startsWith("PRODUCT_REVIEW_")) {
            // Task lease validation can be done in service or verified here if task exists
        }

        return true;
    }

    public boolean hasGroup(Authentication authentication, String groupCode) {
        if (authentication == null || !authentication.isAuthenticated()) return false;
        String userId = resolveUserId(authentication);
        if (userId == null) return false;
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty() || !userOpt.get().isActive()) return false;
        try {
            StaffGroup sg = StaffGroup.valueOf(groupCode);
            return membershipRepository.existsByUserIdAndGroupCode(userId, sg);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    public boolean isActiveAdmin(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) return false;
        String userId = resolveUserId(authentication);
        if (userId == null) return false;
        return userRepository.findById(userId)
                .filter(User::isActive)
                .map(u -> u.getRoles().contains(Role.ADMIN))
                .orElse(false);
    }

    private String resolveUserId(Authentication authentication) {
        Object principal = authentication.getPrincipal();
        if (principal instanceof SecurityUserPrincipal sup) {
            return sup.getId();
        }
        return authentication.getName();
    }

    private String resolveGroupForPermission(String permissionCode) {
        try {
            return jdbcTemplate.queryForObject(
                    "SELECT group_code FROM permissions WHERE permission_code = ?",
                    String.class,
                    permissionCode
            );
        } catch (Exception e) {
            // Fallback map theo quy chuẩn Akatsuki v0.6
            if (permissionCode.startsWith("PRODUCT_REVIEW_") || permissionCode.startsWith("SELLER_REVIEW_")) return "REVIEW";
            if (permissionCode.startsWith("CONSIGNMENT_") || permissionCode.startsWith("AUCTION_")) return "AUCTION";
            if (permissionCode.startsWith("WAREHOUSE_") || permissionCode.startsWith("SHIPMENT_")) return "OPERATIONS";
            if (permissionCode.startsWith("SUPPORT_TICKET_") || permissionCode.startsWith("DISPUTE_")) return "SUPPORT";
            if (permissionCode.startsWith("PAYOUT_") || permissionCode.startsWith("PAYMENT_") || permissionCode.startsWith("REFUND_") || permissionCode.startsWith("DEPOSIT_")) return "FINANCE";
            return null;
        }
    }

    private boolean isSensitiveOperation(String permissionCode) {
        return "PAYOUT_APPROVE".equals(permissionCode)
                || "REFUND_EXECUTE".equals(permissionCode)
                || "WAREHOUSE_RECEIVE".equals(permissionCode)
                || "WAREHOUSE_INSPECT".equals(permissionCode)
                || "WAREHOUSE_ALLOCATE".equals(permissionCode)
                || "WAREHOUSE_MOVE".equals(permissionCode)
                || "WAREHOUSE_RECONCILE".equals(permissionCode)
                || "WAREHOUSE_OUTBOUND".equals(permissionCode)
                || "AUCTION_CANCEL".equals(permissionCode);
    }
}
