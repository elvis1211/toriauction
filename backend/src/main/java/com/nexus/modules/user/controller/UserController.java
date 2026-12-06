package com.nexus.modules.user.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.user.dto.*;
import com.nexus.modules.user.service.UserService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "User Management", description = "Quản lý thông tin tài khoản người dùng, hồ sơ cá nhân, bảo mật và quản trị")
@SecurityRequirement(name = "BearerAuth")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    private String resolveIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private String resolveUserAgent(HttpServletRequest request) {
        String ua = request.getHeader("User-Agent");
        if (ua == null) return "Unknown";
        return ua.length() > 250 ? ua.substring(0, 250) : ua;
    }

    @GetMapping("/me")
    @Operation(summary = "Lấy thông tin tài khoản hiện tại")
    public ResponseEntity<ApiResponse<UserProfileDTO>> getCurrentUser(@AuthenticationPrincipal SecurityUserPrincipal principal) {
        return ResponseEntity.ok(userService.getCurrentUser(principal.getId()));
    }

    @GetMapping("/me/capabilities")
    @Operation(summary = "Lấy quyền hạn & năng lực người dùng")
    public ResponseEntity<ApiResponse<UserCapabilitiesDTO>> getUserCapabilities(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(userService.getUserCapabilities(principal.getId()));
    }

    @PutMapping("/me/profile")
    @Operation(summary = "Cập nhật thông tin hồ sơ cá nhân")
    public ResponseEntity<ApiResponse<UserProfileDTO>> updateMyProfile(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(userService.updateCurrentUserProfile(
                principal.getId(), request, resolveIp(httpRequest), resolveUserAgent(httpRequest)
        ));
    }

    @PutMapping("/me/preferences")
    @Operation(summary = "Cập nhật tùy chọn thông báo")
    public ResponseEntity<ApiResponse<UserProfileDTO>> updatePreferences(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @RequestBody UpdatePreferencesRequest request
    ) {
        return ResponseEntity.ok(userService.updateNotificationPreferences(principal.getId(), request));
    }

    @PostMapping("/me/password")
    @Operation(summary = "Đổi mật khẩu tài khoản")
    public ResponseEntity<ApiResponse<String>> changePassword(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(userService.changePassword(
                principal.getId(), request, resolveIp(httpRequest), resolveUserAgent(httpRequest)
        ));
    }

    @GetMapping("/me/summary")
    @Operation(summary = "Lấy tổng quan dữ liệu hoạt động thực tế theo vai trò")
    public ResponseEntity<ApiResponse<ProfileSummaryDTO>> getProfileSummary(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(userService.getProfileSummary(principal.getId()));
    }

    @GetMapping("/me/addresses")
    @PreAuthorize("hasRole('BUYER')")
    @Operation(summary = "Danh sách địa chỉ nhận hàng của Người mua")
    public ResponseEntity<ApiResponse<List<BuyerAddressDTO>>> getMyAddresses(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(userService.getMyAddresses(principal.getId()));
    }

    @PostMapping("/me/addresses")
    @PreAuthorize("hasRole('BUYER')")
    @Operation(summary = "Thêm địa chỉ nhận hàng mới")
    public ResponseEntity<ApiResponse<BuyerAddressDTO>> createAddress(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @Valid @RequestBody UpsertBuyerAddressRequest request
    ) {
        return ResponseEntity.ok(userService.createAddress(principal.getId(), request));
    }

    @PutMapping("/me/addresses/{id}")
    @PreAuthorize("hasRole('BUYER')")
    @Operation(summary = "Cập nhật địa chỉ nhận hàng")
    public ResponseEntity<ApiResponse<BuyerAddressDTO>> updateAddress(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable("id") String addressId,
            @Valid @RequestBody UpsertBuyerAddressRequest request
    ) {
        return ResponseEntity.ok(userService.updateAddress(principal.getId(), addressId, request));
    }

    @DeleteMapping("/me/addresses/{id}")
    @PreAuthorize("hasRole('BUYER')")
    @Operation(summary = "Xóa địa chỉ nhận hàng")
    public ResponseEntity<ApiResponse<String>> deleteAddress(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable("id") String addressId
    ) {
        return ResponseEntity.ok(userService.deleteAddress(principal.getId(), addressId));
    }

    @PatchMapping("/me/addresses/{id}/default")
    @PreAuthorize("hasRole('BUYER')")
    @Operation(summary = "Đặt địa chỉ nhận hàng mặc định")
    public ResponseEntity<ApiResponse<BuyerAddressDTO>> setDefaultAddress(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable("id") String addressId
    ) {
        return ResponseEntity.ok(userService.setDefaultAddress(principal.getId(), addressId));
    }

    @GetMapping("/me/sessions")
    @Operation(summary = "Danh sách phiên đăng nhập đang hoạt động")
    public ResponseEntity<ApiResponse<List<UserSessionDTO>>> getMySessions(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(userService.getMySessions(principal.getId()));
    }

    @DeleteMapping("/me/sessions/{id}")
    @Operation(summary = "Thu hồi phiên đăng nhập")
    public ResponseEntity<ApiResponse<String>> revokeMySession(
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            @PathVariable("id") String sessionId,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(userService.revokeMySession(
                principal.getId(), sessionId, resolveIp(httpRequest), resolveUserAgent(httpRequest)
        ));
    }

    @GetMapping("/me/security-events")
    @Operation(summary = "Nhật ký bảo mật gần đây")
    public ResponseEntity<ApiResponse<List<SecurityEventDTO>>> getMySecurityEvents(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(userService.getMySecurityEvents(principal.getId()));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Danh sách tất cả tài khoản hệ thống (Admin Only)")
    public ResponseEntity<ApiResponse<List<UserProfileDTO>>> getAllUsersForAdmin() {
        return ResponseEntity.ok(userService.getAllUsersForAdmin());
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Nhật ký kiểm toán toàn hệ thống (Admin Only)")
    public ResponseEntity<ApiResponse<List<AdminAuditLogDTO>>> getAuditLogsForAdmin() {
        return ResponseEntity.ok(userService.getAuditLogsForAdmin());
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Khóa hoặc mở khóa tài khoản (Admin Only)")
    public ResponseEntity<ApiResponse<String>> setUserActive(
            @PathVariable("id") String targetUserId,
            @RequestBody Map<String, Boolean> body,
            @AuthenticationPrincipal SecurityUserPrincipal adminPrincipal
    ) {
        boolean active = body.getOrDefault("active", true);
        return ResponseEntity.ok(userService.setUserActive(adminPrincipal.getId(), targetUserId, active));
    }

    @GetMapping("/{id}/staff-access")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Xem nhóm chuyên môn và quyền thao tác của nhân viên (Admin Only)")
    public ResponseEntity<ApiResponse<UserCapabilitiesDTO>> getStaffAccess(
            @PathVariable("id") String targetUserId
    ) {
        return ResponseEntity.ok(userService.getStaffAccessForAdmin(targetUserId));
    }

    @PutMapping("/{id}/staff-groups")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cập nhật danh sách nhóm chuyên môn của nhân viên (Admin Only)")
    public ResponseEntity<ApiResponse<UserCapabilitiesDTO>> updateStaffGroups(
            @PathVariable("id") String targetUserId,
            @RequestBody Map<String, List<String>> body,
            @AuthenticationPrincipal SecurityUserPrincipal adminPrincipal
    ) {
        List<String> groups = body != null ? body.get("groups") : List.of();
        return ResponseEntity.ok(userService.updateStaffGroupsForAdmin(adminPrincipal.getId(), targetUserId, groups));
    }

    @PostMapping("/{id}/permissions")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cấp hoặc thu hồi quyền thao tác cụ thể của nhân viên (Admin Only)")
    public ResponseEntity<ApiResponse<UserCapabilitiesDTO>> updateStaffPermission(
            @PathVariable("id") String targetUserId,
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal SecurityUserPrincipal adminPrincipal
    ) {
        String permissionCode = body != null && body.get("permissionCode") != null ? body.get("permissionCode").toString() : "";
        boolean granted = body != null && Boolean.TRUE.equals(body.get("granted"));
        return ResponseEntity.ok(userService.updateStaffPermissionForAdmin(adminPrincipal.getId(), targetUserId, permissionCode, granted));
    }
}
