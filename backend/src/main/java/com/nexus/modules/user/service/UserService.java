package com.nexus.modules.user.service;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.user.dto.*;

import java.util.List;

public interface UserService {

    ApiResponse<UserProfileDTO> getCurrentUser(String userId);

    ApiResponse<UserCapabilitiesDTO> getUserCapabilities(String userId);

    ApiResponse<UserProfileDTO> updateCurrentUserProfile(String userId, UpdateProfileRequest request, String ipAddress, String userAgent);

    ApiResponse<UserProfileDTO> updateNotificationPreferences(String userId, UpdatePreferencesRequest request);

    ApiResponse<String> changePassword(String userId, ChangePasswordRequest request, String ipAddress, String userAgent);

    ApiResponse<ProfileSummaryDTO> getProfileSummary(String userId);

    ApiResponse<List<BuyerAddressDTO>> getMyAddresses(String userId);

    ApiResponse<BuyerAddressDTO> createAddress(String userId, UpsertBuyerAddressRequest request);

    ApiResponse<BuyerAddressDTO> updateAddress(String userId, String addressId, UpsertBuyerAddressRequest request);

    ApiResponse<String> deleteAddress(String userId, String addressId);

    ApiResponse<BuyerAddressDTO> setDefaultAddress(String userId, String addressId);

    ApiResponse<List<UserSessionDTO>> getMySessions(String userId);

    ApiResponse<String> revokeMySession(String userId, String sessionId, String ipAddress, String userAgent);

    ApiResponse<List<SecurityEventDTO>> getMySecurityEvents(String userId);

    ApiResponse<List<UserProfileDTO>> getAllUsersForAdmin();

    ApiResponse<List<AdminAuditLogDTO>> getAuditLogsForAdmin();

    ApiResponse<String> setUserActive(String adminId, String targetUserId, boolean active);

    ApiResponse<UserCapabilitiesDTO> getStaffAccessForAdmin(String targetUserId);

    ApiResponse<UserCapabilitiesDTO> updateStaffGroupsForAdmin(String adminId, String targetUserId, List<String> groups);

    ApiResponse<UserCapabilitiesDTO> updateStaffPermissionForAdmin(String adminId, String targetUserId, String permissionCode, boolean granted);
}
