package com.nexus.modules.user.service;

import com.nexus.common.api.ApiResponse;
import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.domain.StaffGroupMembership;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import com.nexus.modules.user.domain.*;
import com.nexus.modules.user.dto.*;
import com.nexus.modules.user.repository.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class UserServiceImpl implements UserService {

    private static final int MAX_AVATAR_BYTES = 2 * 1024 * 1024;
    private static final Pattern DATA_URL_IMAGE_PATTERN = Pattern.compile("^data:image/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\\r\\n]+)$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^(0|\\+84)[0-9]{8,11}$");

    private final UserRepository userRepository;
    private final RefreshTokenSessionRepository sessionRepository;
    private final StaffGroupMembershipRepository membershipRepository;
    private final UserActionPermissionRepository actionPermissionRepository;
    private final BuyerAddressRepository buyerAddressRepository;
    private final AuthAuditEventRepository authAuditEventRepository;
    private final IdentityProfileRepository identityProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    public UserServiceImpl(
            UserRepository userRepository,
            RefreshTokenSessionRepository sessionRepository,
            StaffGroupMembershipRepository membershipRepository,
            UserActionPermissionRepository actionPermissionRepository,
            BuyerAddressRepository buyerAddressRepository,
            AuthAuditEventRepository authAuditEventRepository,
            IdentityProfileRepository identityProfileRepository,
            PasswordEncoder passwordEncoder,
            JdbcTemplate jdbcTemplate
    ) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.membershipRepository = membershipRepository;
        this.actionPermissionRepository = actionPermissionRepository;
        this.buyerAddressRepository = buyerAddressRepository;
        this.authAuditEventRepository = authAuditEventRepository;
        this.identityProfileRepository = identityProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbcTemplate = jdbcTemplate;
    }

    private User requireActiveUser(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy thông tin tài khoản."));
        if (!user.isActive()) {
            throw new BusinessException(ErrorCode.ACCOUNT_INACTIVE);
        }
        return user;
    }

    private List<String> getStaffGroupNames(String userId) {
        return membershipRepository.findByUserId(userId).stream()
                .map(m -> m.getGroupCode().name())
                .collect(Collectors.toList());
    }

    private UserProfileDTO toProfileDTO(User user) {
        List<String> groups = user.getRoles().contains(Role.STAFF) ? getStaffGroupNames(user.getId()) : Collections.emptyList();
        return new UserProfileDTO(user, groups);
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<UserProfileDTO> getCurrentUser(String userId) {
        User user = requireActiveUser(userId);
        return ApiResponse.ok("Lấy thông tin người dùng thành công", toProfileDTO(user));
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<UserCapabilitiesDTO> getUserCapabilities(String userId) {
        User user = requireActiveUser(userId);
        return ApiResponse.ok("Lấy quyền hạn và năng lực tài khoản thành công", buildCapabilities(user));
    }

    private UserCapabilitiesDTO buildCapabilities(User user) {
        String userId = user.getId();
        Set<String> roleNames = user.getRoles().stream()
                .map(Enum::name)
                .collect(Collectors.toSet());

        List<StaffGroupMembership> memberships = membershipRepository.findByUserId(userId);
        List<String> staffGroups = memberships.stream()
                .map(m -> m.getGroupCode().name())
                .collect(Collectors.toList());

        Set<String> effectivePermissions = new HashSet<>();
        if (!staffGroups.isEmpty()) {
            String inSql = String.join(",", Collections.nCopies(staffGroups.size(), "?"));
            List<String> groupPerms = jdbcTemplate.query(
                    "SELECT permission_code FROM permissions WHERE group_code IN (" + inSql + ")",
                    (rs, rowNum) -> rs.getString("permission_code"),
                    staffGroups.toArray()
            );
            effectivePermissions.addAll(groupPerms);
        }

        List<UserActionPermission> customPerms = actionPermissionRepository.findByUserId(userId);
        for (UserActionPermission p : customPerms) {
            if (p.isRevoked()) {
                effectivePermissions.remove(p.getPermissionCode());
            } else {
                effectivePermissions.add(p.getPermissionCode());
            }
        }

        List<String> workspaces = new ArrayList<>();
        if (roleNames.contains("BUYER") && !roleNames.contains("SELLER")) {
            workspaces.add("/buyer");
        }
        if (roleNames.contains("SELLER")) {
            workspaces.add("/seller");
        }
        if (roleNames.contains("ADMIN")) {
            workspaces.add("/admin");
            workspaces.add("/staff/review");
            workspaces.add("/staff/auction");
            workspaces.add("/staff/operations");
            workspaces.add("/staff/support");
            workspaces.add("/staff/finance");
        } else {
            if (staffGroups.contains("REVIEW")) workspaces.add("/staff/review");
            if (staffGroups.contains("AUCTION")) workspaces.add("/staff/auction");
            if (staffGroups.contains("OPERATIONS")) workspaces.add("/staff/operations");
            if (staffGroups.contains("SUPPORT")) workspaces.add("/staff/support");
            if (staffGroups.contains("FINANCE")) workspaces.add("/staff/finance");
        }

        return new UserCapabilitiesDTO(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.isActive(),
                user.isVerified(),
                user.getIdentityStatus(),
                roleNames,
                staffGroups,
                new ArrayList<>(effectivePermissions),
                workspaces,
                user.getBuyerScore(),
                user.getSellerScore()
        );
    }

    @Override
    @Transactional
    public ApiResponse<UserProfileDTO> updateCurrentUserProfile(String userId, UpdateProfileRequest request, String ipAddress, String userAgent) {
        User user = requireActiveUser(userId);

        if (request.getName() != null) {
            String trimmedName = request.getName().trim();
            if (trimmedName.length() < 2) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Tên hiển thị phải có ít nhất 2 ký tự.");
            }
            user.setName(trimmedName);
        }

        if (request.getFullName() != null) {
            String trimmedFull = request.getFullName().trim();
            user.setFullName(trimmedFull.isEmpty() ? null : trimmedFull);
        }

        if (request.getPhone() != null) {
            String trimmedPhone = request.getPhone().trim();
            if (trimmedPhone.isEmpty()) {
                user.setPhone(null);
                user.setPhoneVerified(false);
            } else {
                if (!PHONE_PATTERN.matcher(trimmedPhone).matches()) {
                    throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Số điện thoại không đúng định dạng Việt Nam (VD: 0901234567 hoặc +84901234567).");
                }
                if (!trimmedPhone.equals(user.getPhone())) {
                    user.setPhone(trimmedPhone);
                    user.setPhoneVerified(false);
                }
            }
        }

        if (request.getContactAddress() != null) {
            String trimmedAddr = request.getContactAddress().trim();
            user.setContactAddress(trimmedAddr.isEmpty() ? null : trimmedAddr);
        }

        if (request.getBio() != null) {
            String trimmedBio = request.getBio().trim();
            user.setBio(trimmedBio.isEmpty() ? null : trimmedBio);
        }

        if (request.getAvatarUrl() != null) {
            String rawAvatar = request.getAvatarUrl().trim();
            if (rawAvatar.isEmpty()) {
                user.setAvatarUrl(null);
            } else {
                validateAvatarUrl(rawAvatar);
                user.setAvatarUrl(rawAvatar);
            }
        }

        boolean bankUpdated = false;
        if (user.getRoles().contains(Role.SELLER)) {
            if (request.getShopName() != null) {
                String v = request.getShopName().trim();
                user.setShopName(v.isEmpty() ? null : v);
            }
            if (request.getShopDescription() != null) {
                String v = request.getShopDescription().trim();
                user.setShopDescription(v.isEmpty() ? null : v);
            }
            if (request.getReturnPolicySummary() != null) {
                String v = request.getReturnPolicySummary().trim();
                user.setReturnPolicySummary(v.isEmpty() ? null : v);
            }
            if (request.getBankName() != null) {
                String v = request.getBankName().trim();
                if (!Objects.equals(v.isEmpty() ? null : v, user.getBankName())) {
                    user.setBankName(v.isEmpty() ? null : v);
                    bankUpdated = true;
                }
            }
            if (request.getBankAccountHolder() != null) {
                String v = request.getBankAccountHolder().trim();
                if (!Objects.equals(v.isEmpty() ? null : v, user.getBankAccountHolder())) {
                    user.setBankAccountHolder(v.isEmpty() ? null : v);
                    bankUpdated = true;
                }
            }
            if (request.getBankAccountNumber() != null) {
                String v = request.getBankAccountNumber().trim();
                if (!v.isEmpty() && !v.startsWith("****")) {
                    if (!v.matches("^[0-9]{6,30}$")) {
                        throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Số tài khoản ngân hàng chỉ bao gồm chữ số (6 đến 30 ký tự).");
                    }
                    user.setBankAccountNumber(v);
                    bankUpdated = true;
                } else if (v.isEmpty()) {
                    user.setBankAccountNumber(null);
                    bankUpdated = true;
                }
            }
        }

        userRepository.save(user);

        authAuditEventRepository.save(new AuthAuditEvent(
                user.getId(),
                user.getEmail(),
                "PROFILE_UPDATED",
                ipAddress,
                userAgent,
                "Người dùng cập nhật thông tin hồ sơ cá nhân."
        ));

        if (bankUpdated) {
            authAuditEventRepository.save(new AuthAuditEvent(
                    user.getId(),
                    user.getEmail(),
                    "BANK_INFO_UPDATED",
                    ipAddress,
                    userAgent,
                    "Người bán cập nhật thông tin tài khoản ngân hàng nhận giải ngân."
            ));
            insertAuditLog(user.getId(), "SELLER", "UPDATE_SELLER_BANK_INFO", "USER", user.getId(),
                    "Cập nhật thông tin ngân hàng giải ngân: " + Optional.ofNullable(user.getBankName()).orElse("N/A"), ipAddress);
        }

        return ApiResponse.ok("Cập nhật hồ sơ thành công.", toProfileDTO(user));
    }

    private void validateAvatarUrl(String rawAvatar) {
        if (rawAvatar.startsWith("/images/") || rawAvatar.startsWith("https://")) {
            if (rawAvatar.length() > 500) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Đường dẫn ảnh đại diện quá dài.");
            }
            return;
        }
        Matcher matcher = DATA_URL_IMAGE_PATTERN.matcher(rawAvatar);
        if (!matcher.matches()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Định dạng ảnh không hợp lệ. Chỉ chấp nhận JPG, PNG hoặc WEBP.");
        }
        String base64Body = matcher.group(2).replaceAll("\\s+", "");
        byte[] decoded;
        try {
            decoded = Base64.getDecoder().decode(base64Body);
        } catch (IllegalArgumentException ex) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Dữ liệu ảnh tải lên không hợp lệ.");
        }
        if (decoded.length == 0 || decoded.length > MAX_AVATAR_BYTES) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Kích thước ảnh đại diện tối đa 2MB.");
        }
        if (!hasValidImageMagicBytes(decoded)) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Tệp tải lên không phải ảnh JPG, PNG hoặc WEBP hợp lệ.");
        }
    }

    private boolean hasValidImageMagicBytes(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return true; // JPEG
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47) {
            return true; // PNG
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return true; // WEBP
        }
        return false;
    }

    @Override
    @Transactional
    public ApiResponse<UserProfileDTO> updateNotificationPreferences(String userId, UpdatePreferencesRequest request) {
        User user = requireActiveUser(userId);
        if (request.getNotifOrderUpdates() != null) user.setNotifOrderUpdates(request.getNotifOrderUpdates());
        if (request.getNotifAuctionBids() != null) user.setNotifAuctionBids(request.getNotifAuctionBids());
        // Cảnh báo bảo mật tài khoản là thiết lập bắt buộc, không cho phép tắt
        user.setNotifSecurityAlerts(true);
        if (user.getRoles().contains(Role.BUYER) && request.getNotifPromotions() != null) {
            user.setNotifPromotions(request.getNotifPromotions());
        }
        userRepository.save(user);
        return ApiResponse.ok("Đã lưu tùy chọn thông báo.", toProfileDTO(user));
    }

    @Override
    @Transactional
    public ApiResponse<String> changePassword(String userId, ChangePasswordRequest request, String ipAddress, String userAgent) {
        User user = requireActiveUser(userId);
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new BusinessException(ErrorCode.INVALID_CREDENTIALS, "Mật khẩu hiện tại không chính xác.");
        }
        if (request.getCurrentPassword().equals(request.getNewPassword())) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Mật khẩu mới phải khác mật khẩu hiện tại.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setPasswordChangedAt(Instant.now());
        userRepository.save(user);

        authAuditEventRepository.save(new AuthAuditEvent(
                user.getId(),
                user.getEmail(),
                "PASSWORD_CHANGED",
                ipAddress,
                userAgent,
                "Người dùng đã thay đổi mật khẩu đăng nhập."
        ));

        String primaryRole = resolvePrimaryRole(user).name();
        insertAuditLog(user.getId(), primaryRole, "CHANGE_PASSWORD", "USER", user.getId(),
                "Đổi mật khẩu tài khoản thành công.", ipAddress);

        return ApiResponse.ok("Đổi mật khẩu thành công.");
    }

    private Role resolvePrimaryRole(User user) {
        Set<Role> roles = user.getRoles();
        if (roles.contains(Role.ADMIN)) return Role.ADMIN;
        if (roles.contains(Role.STAFF)) return Role.STAFF;
        if (roles.contains(Role.SELLER)) return Role.SELLER;
        return Role.BUYER;
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<ProfileSummaryDTO> getProfileSummary(String userId) {
        User user = requireActiveUser(userId);
        Role primaryRole = resolvePrimaryRole(user);
        ProfileSummaryDTO summary = new ProfileSummaryDTO();
        summary.setRole(primaryRole.name());

        identityProfileRepository.findByUserId(userId).ifPresentOrElse(kyc -> {
            summary.setKycStatus(kyc.getStatus());
            summary.setKycRejectionReason(kyc.getRejectionReason());
            summary.setKycSubmittedAt(kyc.getSubmittedAt());
            summary.setKycReviewedAt(kyc.getReviewedAt());
        }, () -> summary.setKycStatus(user.getIdentityStatus() != null ? user.getIdentityStatus() : "NONE"));

        summary.setAcceptedPoliciesCount(queryCount("SELECT COUNT(*) FROM user_policy_acceptances WHERE user_id = ?", userId));
        summary.setActiveSessionsCount(queryCount("SELECT COUNT(*) FROM refresh_token_sessions WHERE user_id = ? AND revoked = FALSE AND expires_at > CURRENT_TIMESTAMP", userId));

        if (primaryRole == Role.BUYER) {
            summary.setReputationScore(user.getBuyerScore());
            summary.setReputationHistory(loadReputationHistory(userId));
            summary.setTotalOrders(queryCount("SELECT COUNT(*) FROM orders WHERE buyer_id = ?", userId));
            summary.setPendingPaymentOrders(queryCount("SELECT COUNT(*) FROM orders WHERE buyer_id = ? AND status = 'PAYMENT_PENDING'", userId));
            summary.setShippingOrders(queryCount("SELECT COUNT(*) FROM orders WHERE buyer_id = ? AND status = 'SHIPPING'", userId));
            summary.setCompletedOrders(queryCount("SELECT COUNT(*) FROM orders WHERE buyer_id = ? AND status = 'COMPLETED'", userId));
            summary.setCancelledOrders(queryCount("SELECT COUNT(*) FROM orders WHERE buyer_id = ? AND status = 'CANCELLED'", userId));
            summary.setAuctionsParticipated(queryCount("SELECT COUNT(DISTINCT auction_id) FROM (SELECT auction_id FROM bids WHERE buyer_id = ? UNION SELECT auction_id FROM deposits WHERE buyer_id = ?) AS t", userId, userId));
            summary.setAuctionsWon(queryCount("SELECT COUNT(*) FROM auctions WHERE winner_id = ?", userId));
            summary.setActiveDepositsCount(queryCount("SELECT COUNT(*) FROM deposits WHERE buyer_id = ? AND status = 'LOCKED'", userId));
            summary.setLockedDepositAmount(queryDecimal("SELECT COALESCE(SUM(amount), 0) FROM deposits WHERE buyer_id = ? AND status = 'LOCKED'", userId));
            summary.setReturnedDepositsCount(queryCount("SELECT COUNT(*) FROM deposits WHERE buyer_id = ? AND status = 'RETURNED'", userId));
            summary.setReturnRequestsCount(queryCount("SELECT COUNT(*) FROM return_requests WHERE buyer_id = ?", userId));
            summary.setAvailableWalletBalance(queryDecimal("SELECT COALESCE(available_balance, 0) FROM wallets WHERE user_id = ?", userId));
            summary.setSavedAddressesCount(buyerAddressRepository.countByUserId(userId));
        } else if (primaryRole == Role.SELLER) {
            summary.setReputationScore(user.getSellerScore());
            summary.setReputationHistory(loadReputationHistory(userId));
            summary.setActiveProductsCount(queryCount("SELECT COUNT(*) FROM products WHERE seller_id = ? AND moderation = 'APPROVED' AND paused = FALSE", userId));
            summary.setPendingModerationCount(queryCount("SELECT COUNT(*) FROM products WHERE seller_id = ? AND moderation = 'PENDING'", userId));
            summary.setRejectedProductsCount(queryCount("SELECT COUNT(*) FROM products WHERE seller_id = ? AND moderation = 'REJECTED'", userId));
            summary.setOrdersAwaitingActionCount(queryCount("SELECT COUNT(*) FROM orders WHERE seller_id = ? AND status IN ('AWAITING_SELLER', 'CONFIRMED')", userId));
            summary.setTotalSellerOrdersCount(queryCount("SELECT COUNT(*) FROM orders WHERE seller_id = ?", userId));
            summary.setConsignmentRequestsCount(queryCount("SELECT COUNT(*) FROM consignment_requests WHERE seller_id = ?", userId));
            summary.setRelatedAuctionsCount(queryCount("SELECT COUNT(*) FROM auctions a JOIN products p ON a.product_id = p.id WHERE p.seller_id = ?", userId));
            summary.setHoldingPayoutAmount(queryDecimal("SELECT COALESCE(SUM(net_payout_amount), 0) FROM payout_records WHERE seller_id = ? AND status IN ('HOLDING_7_DAYS', 'PENDING_APPROVAL', 'APPROVED')", userId));
            summary.setDisputeLockedPayoutAmount(queryDecimal("SELECT COALESCE(SUM(net_payout_amount), 0) FROM payout_records WHERE seller_id = ? AND status = 'DISPUTE_LOCKED'", userId));
            summary.setSettledPayoutAmount(queryDecimal("SELECT COALESCE(SUM(net_payout_amount), 0) FROM payout_records WHERE seller_id = ? AND status = 'PAID'", userId));
        } else if (primaryRole == Role.STAFF) {
            UserCapabilitiesDTO caps = buildCapabilities(user);
            summary.setStaffGroups(caps.getStaffGroups());
            summary.setEffectivePermissions(caps.getPermissions());
            summary.setInProgressTasksCount(queryCount("SELECT COUNT(*) FROM staff_tasks WHERE assigned_to = ? AND status = 'IN_PROGRESS'", userId));
            summary.setCompletedTasksCount(queryCount("SELECT COUNT(*) FROM staff_tasks WHERE assigned_to = ? AND status = 'COMPLETED'", userId));
            summary.setRecentTaskHistory(loadRecentTasks(userId));
        } else if (primaryRole == Role.ADMIN) {
            UserCapabilitiesDTO caps = buildCapabilities(user);
            summary.setEffectivePermissions(caps.getPermissions());
            summary.setTotalUsersCount(queryCount("SELECT COUNT(*) FROM users"));
            summary.setTotalCategoriesCount(queryCount("SELECT COUNT(*) FROM categories"));
            summary.setTotalPoliciesCount(queryCount("SELECT COUNT(*) FROM policy_documents"));
            summary.setTotalAuditLogsCount(queryCount("SELECT COUNT(*) FROM audit_logs"));
            summary.setMyRecentAuditLogs(loadAuditLogs("SELECT id, actor_id, actor_role, action, target_type, target_id, details, ip_address, created_at FROM audit_logs WHERE actor_id = ? ORDER BY created_at DESC LIMIT 20", userId));
        }

        return ApiResponse.ok("Lấy tổng quan hồ sơ thành công", summary);
    }

    private long queryCount(String sql, Object... args) {
        Long count = jdbcTemplate.queryForObject(sql, Long.class, args);
        return count != null ? count : 0L;
    }

    private BigDecimal queryDecimal(String sql, Object... args) {
        List<BigDecimal> vals = jdbcTemplate.query(sql, (rs, rowNum) -> rs.getBigDecimal(1), args);
        if (vals.isEmpty() || vals.get(0) == null) {
            return BigDecimal.ZERO;
        }
        return vals.get(0);
    }

    private List<ProfileSummaryDTO.ReputationHistoryItem> loadReputationHistory(String userId) {
        return jdbcTemplate.query(
                "SELECT id, score_change, reason, reference_id, created_at FROM reputation_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 15",
                (rs, rowNum) -> {
                    Timestamp ts = rs.getTimestamp("created_at");
                    return new ProfileSummaryDTO.ReputationHistoryItem(
                            rs.getString("id"),
                            rs.getInt("score_change"),
                            0,
                            rs.getString("reason"),
                            rs.getString("reference_id"),
                            ts != null ? ts.toInstant() : Instant.now()
                    );
                },
                userId
        );
    }

    private List<ProfileSummaryDTO.StaffTaskHistoryItem> loadRecentTasks(String userId) {
        return jdbcTemplate.query(
                "SELECT id, task_type, permission_group, resource_id, status, resolution_action, resolution_note, claimed_at, updated_at FROM staff_tasks WHERE assigned_to = ? ORDER BY updated_at DESC LIMIT 20",
                (rs, rowNum) -> {
                    Timestamp claimedTs = rs.getTimestamp("claimed_at");
                    Timestamp updatedTs = rs.getTimestamp("updated_at");
                    return new ProfileSummaryDTO.StaffTaskHistoryItem(
                            rs.getString("id"),
                            rs.getString("task_type"),
                            rs.getString("permission_group"),
                            rs.getString("resource_id"),
                            rs.getString("status"),
                            rs.getString("resolution_action"),
                            rs.getString("resolution_note"),
                            claimedTs != null ? claimedTs.toInstant() : null,
                            updatedTs != null ? updatedTs.toInstant() : null
                    );
                },
                userId
        );
    }

    private List<AdminAuditLogDTO> loadAuditLogs(String sql, Object... args) {
        return jdbcTemplate.query(sql, (rs, rowNum) -> {
            Timestamp ts = rs.getTimestamp("created_at");
            return new AdminAuditLogDTO(
                    rs.getString("id"),
                    rs.getString("actor_id"),
                    rs.getString("actor_role"),
                    rs.getString("action"),
                    rs.getString("target_type"),
                    rs.getString("target_id"),
                    rs.getString("details"),
                    rs.getString("ip_address"),
                    ts != null ? ts.toInstant() : Instant.now()
            );
        }, args);
    }

    private void insertAuditLog(String actorId, String actorRole, String action, String targetType, String targetId, String details, String ipAddress) {
        jdbcTemplate.update(
                "INSERT INTO audit_logs (id, actor_id, actor_role, action, target_type, target_id, details, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)",
                UUID.randomUUID().toString(), actorId, actorRole, action, targetType, targetId, details, ipAddress
        );
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<BuyerAddressDTO>> getMyAddresses(String userId) {
        User user = requireActiveUser(userId);
        if (!user.getRoles().contains(Role.BUYER)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ tài khoản Người mua mới quản lý sổ địa chỉ nhận hàng.");
        }
        List<BuyerAddressDTO> list = buyerAddressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId)
                .stream().map(BuyerAddressDTO::new).collect(Collectors.toList());
        return ApiResponse.ok("Lấy danh sách địa chỉ thành công", list);
    }

    @Override
    @Transactional
    public ApiResponse<BuyerAddressDTO> createAddress(String userId, UpsertBuyerAddressRequest request) {
        User user = requireActiveUser(userId);
        if (!user.getRoles().contains(Role.BUYER)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ tài khoản Người mua mới quản lý sổ địa chỉ nhận hàng.");
        }
        long existingCount = buyerAddressRepository.countByUserId(userId);
        if (existingCount >= 10) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Bạn chỉ có thể lưu tối đa 10 địa chỉ nhận hàng.");
        }
        boolean makeDefault = existingCount == 0 || Boolean.TRUE.equals(request.getIsDefault());
        if (makeDefault) {
            clearDefaultAddressFlag(userId);
        }
        String addressType = normalizeAddressType(request.getAddressType());
        BuyerAddress entity = new BuyerAddress(
                userId,
                request.getRecipientName().trim(),
                request.getPhone().trim(),
                request.getProvince().trim(),
                request.getDistrict().trim(),
                request.getWard().trim(),
                request.getStreetAddress().trim(),
                addressType,
                makeDefault
        );
        saveGhnAddressCodes(entity, request);
        buyerAddressRepository.save(entity);
        return ApiResponse.ok("Đã thêm địa chỉ nhận hàng mới.", new BuyerAddressDTO(entity));
    }

    @Override
    @Transactional
    public ApiResponse<BuyerAddressDTO> updateAddress(String userId, String addressId, UpsertBuyerAddressRequest request) {
        User user = requireActiveUser(userId);
        if (!user.getRoles().contains(Role.BUYER)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ tài khoản Người mua mới quản lý sổ địa chỉ nhận hàng.");
        }
        BuyerAddress entity = buyerAddressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy địa chỉ nhận hàng."));

        boolean makeDefault = Boolean.TRUE.equals(request.getIsDefault());
        if (makeDefault) {
            clearDefaultAddressFlag(userId);
            entity.setDefault(true);
        }
        entity.setRecipientName(request.getRecipientName().trim());
        entity.setPhone(request.getPhone().trim());
        entity.setProvince(request.getProvince().trim());
        entity.setDistrict(request.getDistrict().trim());
        entity.setWard(request.getWard().trim());
        entity.setStreetAddress(request.getStreetAddress().trim());
        entity.setAddressType(normalizeAddressType(request.getAddressType()));
        saveGhnAddressCodes(entity, request);
        buyerAddressRepository.save(entity);
        return ApiResponse.ok("Cập nhật địa chỉ nhận hàng thành công.", new BuyerAddressDTO(entity));
    }

    private void saveGhnAddressCodes(BuyerAddress address, UpsertBuyerAddressRequest request) {
        var province = request.getGhnProvinceId();
        var district = request.getGhnDistrictId();
        var ward = request.getGhnWardCode();
        boolean anyCode = province != null || district != null || ward != null;
        if (anyCode && (province == null || district == null || ward == null)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "Hãy chọn đầy đủ tỉnh, quận và phường từ GHN.");
        }
        address.setGhnAddress(province, district, ward);
    }

    @Override
    @Transactional
    public ApiResponse<String> deleteAddress(String userId, String addressId) {
        User user = requireActiveUser(userId);
        if (!user.getRoles().contains(Role.BUYER)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ tài khoản Người mua mới quản lý sổ địa chỉ nhận hàng.");
        }
        BuyerAddress entity = buyerAddressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy địa chỉ nhận hàng."));
        boolean wasDefault = entity.isDefault();
        buyerAddressRepository.delete(entity);

        if (wasDefault) {
            List<BuyerAddress> remaining = buyerAddressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId);
            if (!remaining.isEmpty()) {
                BuyerAddress first = remaining.get(0);
                first.setDefault(true);
                buyerAddressRepository.save(first);
            }
        }
        return ApiResponse.ok("Đã xóa địa chỉ nhận hàng.");
    }

    @Override
    @Transactional
    public ApiResponse<BuyerAddressDTO> setDefaultAddress(String userId, String addressId) {
        User user = requireActiveUser(userId);
        if (!user.getRoles().contains(Role.BUYER)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ tài khoản Người mua mới quản lý sổ địa chỉ nhận hàng.");
        }
        BuyerAddress entity = buyerAddressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy địa chỉ nhận hàng."));
        clearDefaultAddressFlag(userId);
        entity.setDefault(true);
        buyerAddressRepository.save(entity);
        return ApiResponse.ok("Đã đặt làm địa chỉ mặc định.", new BuyerAddressDTO(entity));
    }

    private void clearDefaultAddressFlag(String userId) {
        List<BuyerAddress> all = buyerAddressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId);
        for (BuyerAddress a : all) {
            if (a.isDefault()) {
                a.setDefault(false);
                buyerAddressRepository.save(a);
            }
        }
    }

    private String normalizeAddressType(String raw) {
        if (raw == null) return "HOME";
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        if ("OFFICE".equals(upper) || "OTHER".equals(upper)) {
            return upper;
        }
        return "HOME";
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<UserSessionDTO>> getMySessions(String userId) {
        requireActiveUser(userId);
        Instant now = Instant.now();
        List<UserSessionDTO> sessions = sessionRepository.findByUserIdAndRevokedFalseOrderByCreatedAtDesc(userId).stream()
                .filter(s -> s.getExpiresAt().isAfter(now))
                .map(UserSessionDTO::new)
                .collect(Collectors.toList());
        return ApiResponse.ok("Lấy danh sách phiên đăng nhập thành công", sessions);
    }

    @Override
    @Transactional
    public ApiResponse<String> revokeMySession(String userId, String sessionId, String ipAddress, String userAgent) {
        User user = requireActiveUser(userId);
        RefreshTokenSession session = sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy phiên đăng nhập."));
        session.setRevoked(true);
        session.setRevokedAt(Instant.now());
        sessionRepository.save(session);

        authAuditEventRepository.save(new AuthAuditEvent(
                user.getId(),
                user.getEmail(),
                "SESSION_REVOKED",
                ipAddress,
                userAgent,
                "Người dùng đã thu hồi phiên đăng nhập (" + Optional.ofNullable(session.getDeviceInfo()).orElse("Thiết bị không xác định") + ")."
        ));
        return ApiResponse.ok("Đã thu hồi phiên đăng nhập thành công.");
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<SecurityEventDTO>> getMySecurityEvents(String userId) {
        User user = requireActiveUser(userId);
        List<SecurityEventDTO> events = authAuditEventRepository
                .findTop20ByUserIdOrEmailOrderByCreatedAtDesc(userId, user.getEmail())
                .stream()
                .map(SecurityEventDTO::new)
                .collect(Collectors.toList());
        return ApiResponse.ok("Lấy nhật ký bảo mật thành công", events);
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<UserProfileDTO>> getAllUsersForAdmin() {
        List<User> users = userRepository.findAll();
        List<UserProfileDTO> list = users.stream()
                .sorted(Comparator.comparing(User::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::toProfileDTO)
                .collect(Collectors.toList());
        return ApiResponse.ok("Lấy danh sách tài khoản hệ thống thành công", list);
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<List<AdminAuditLogDTO>> getAuditLogsForAdmin() {
        List<AdminAuditLogDTO> logs = loadAuditLogs(
                "SELECT id, actor_id, actor_role, action, target_type, target_id, details, ip_address, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 100"
        );
        return ApiResponse.ok("Lấy nhật ký kiểm toán hệ thống thành công", logs);
    }

    @Override
    @Transactional
    public ApiResponse<String> setUserActive(String adminId, String targetUserId, boolean active) {
        if (adminId.equals(targetUserId)) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Quản trị viên không thể tự khóa tài khoản của chính mình.");
        }

        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));

        user.setActive(active);
        if (!active) {
            Instant now = Instant.now();
            user.setSessionsInvalidatedAt(now);
            sessionRepository.revokeAllByUserId(targetUserId, now);
        }
        userRepository.save(user);

        insertAuditLog(adminId, "ADMIN", active ? "ACTIVATE_USER" : "SUSPEND_USER", "USER", targetUserId,
                active ? "Kích hoạt lại tài khoản người dùng." : "Tạm khóa tài khoản và thu hồi toàn bộ phiên.", null);

        String msg = active ? "Kích hoạt tài khoản thành công." : "Đã tạm khóa tài khoản và thu hồi toàn bộ phiên đăng nhập.";
        return ApiResponse.ok(msg);
    }

    @Override
    @Transactional(readOnly = true)
    public ApiResponse<UserCapabilitiesDTO> getStaffAccessForAdmin(String targetUserId) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));
        return ApiResponse.ok("Thông tin nhóm và quyền hạn nhân sự", buildCapabilities(user));
    }

    @Override
    @Transactional
    public ApiResponse<UserCapabilitiesDTO> updateStaffGroupsForAdmin(String adminId, String targetUserId, List<String> groups) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));
        if (!user.getRoles().contains(Role.STAFF)) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Chỉ có thể gán nhóm chuyên môn cho tài khoản STAFF.");
        }

        List<StaffGroup> desired = (groups == null ? List.<String>of() : groups).stream()
                .filter(g -> g != null && !g.isBlank())
                .map(g -> {
                    try {
                        return StaffGroup.valueOf(g.trim().toUpperCase());
                    } catch (IllegalArgumentException e) {
                        throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Nhóm chuyên môn không hợp lệ: " + g);
                    }
                })
                .distinct()
                .collect(Collectors.toList());

        List<StaffGroupMembership> existing = membershipRepository.findByUserId(targetUserId);
        membershipRepository.deleteAll(existing);
        membershipRepository.flush();

        for (StaffGroup sg : desired) {
            membershipRepository.save(new StaffGroupMembership(targetUserId, sg, adminId));
        }

        insertAuditLog(adminId, "ADMIN", "UPDATE_STAFF_GROUPS", "USER", targetUserId,
                "Cập nhật nhóm công tác Staff thành: " + desired.stream().map(Enum::name).collect(Collectors.joining(", ")), null);

        return ApiResponse.ok("Cập nhật nhóm chuyên môn thành công.", buildCapabilities(user));
    }

    @Override
    @Transactional
    public ApiResponse<UserCapabilitiesDTO> updateStaffPermissionForAdmin(String adminId, String targetUserId, String permissionCode, boolean granted) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng."));
        if (permissionCode == null || permissionCode.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Mã quyền không được để trống.");
        }
        String normalized = permissionCode.trim().toUpperCase();
        UserActionPermission perm = actionPermissionRepository.findByUserIdAndPermissionCode(targetUserId, normalized)
                .orElseGet(() -> new UserActionPermission(UUID.randomUUID().toString(), targetUserId, normalized, !granted, adminId));
        perm.setRevoked(!granted);
        perm.setGrantedBy(adminId);
        actionPermissionRepository.save(perm);

        insertAuditLog(adminId, "ADMIN", granted ? "GRANT_PERMISSION" : "REVOKE_PERMISSION", "USER", targetUserId,
                (granted ? "Cấp quyền " : "Thu hồi quyền ") + normalized, null);

        return ApiResponse.ok((granted ? "Đã cấp quyền " : "Đã thu hồi quyền ") + normalized, buildCapabilities(user));
    }
}
