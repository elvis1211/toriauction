import { request } from "./httpClient";
import type { ApiResponse } from "./auctionApi";

export interface FullUserProfileDTO {
  id: string;
  name: string;
  fullName?: string;
  email: string;
  phone?: string;
  phoneVerified: boolean;
  avatarUrl?: string;
  bio?: string;
  contactAddress?: string;
  role: "BUYER" | "SELLER" | "STAFF" | "ADMIN" | string;
  roles: string[];
  active: boolean;
  verified: boolean;
  identityStatus: string;
  buyerScore: number;
  sellerScore: number;
  shopName?: string;
  shopDescription?: string;
  returnPolicySummary?: string;
  bankName?: string;
  maskedBankAccountNumber?: string;
  bankAccountHolder?: string;
  notifOrderUpdates: boolean;
  notifAuctionBids: boolean;
  notifSecurityAlerts: boolean;
  notifPromotions: boolean;
  createdAt?: string;
  updatedAt?: string;
  passwordChangedAt?: string;
  staffGroups?: string[];
  provisionalOd01Notice?: boolean;
}

export interface UpdateProfilePayload {
  name?: string;
  fullName?: string;
  phone?: string;
  contactAddress?: string;
  bio?: string;
  avatarUrl?: string;
  shopName?: string;
  shopDescription?: string;
  returnPolicySummary?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
}

export interface UpdatePreferencesPayload {
  notifOrderUpdates?: boolean;
  notifAuctionBids?: boolean;
  notifSecurityAlerts?: boolean;
  notifPromotions?: boolean;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface BuyerAddressDTO {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  ghnProvinceId?: number;
  ghnDistrictId?: number;
  ghnWardCode?: string;
  streetAddress: string;
  addressType: "HOME" | "OFFICE" | "OTHER" | string;
  isDefault?: boolean;
  default?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function isDefaultAddress(addr: BuyerAddressDTO): boolean {
  return Boolean(addr.isDefault ?? addr.default);
}

export interface UpsertBuyerAddressPayload {
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  ghnProvinceId?: number;
  ghnDistrictId?: number;
  ghnWardCode?: string;
  streetAddress: string;
  addressType: "HOME" | "OFFICE" | "OTHER" | string;
  isDefault: boolean;
}

export interface UserSessionDTO {
  id: string;
  deviceInfo: string;
  ipAddress: string;
  createdAt: string;
  expiresAt: string;
  revoked: boolean;
}

export interface SecurityEventDTO {
  id: string;
  eventType: string;
  email: string;
  ipAddress: string;
  userAgent: string;
  details: string;
  createdAt: string;
}

export interface AdminAuditLogDTO {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface ReputationHistoryItem {
  id: string;
  delta: number;
  resultingScore: number;
  reason: string;
  referenceId?: string;
  createdAt: string;
}

export interface StaffTaskHistoryItem {
  id: string;
  taskType: string;
  permissionGroup: string;
  resourceId: string;
  status: string;
  resolutionAction?: string;
  resolutionNote?: string;
  claimedAt?: string;
  updatedAt?: string;
}

export interface ProfileSummaryDTO {
  role: string;
  kycStatus: string;
  kycRejectionReason?: string;
  kycSubmittedAt?: string;
  kycReviewedAt?: string;
  reputationScore: number;
  acceptedPoliciesCount: number;
  activeSessionsCount: number;
  reputationHistory: ReputationHistoryItem[];
  // Buyer stats
  totalOrders: number;
  pendingPaymentOrders: number;
  shippingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  auctionsParticipated: number;
  auctionsWon: number;
  activeDepositsCount: number;
  lockedDepositAmount: number;
  returnedDepositsCount: number;
  returnRequestsCount: number;
  availableWalletBalance: number;
  savedAddressesCount: number;
  // Seller stats
  activeProductsCount: number;
  pendingModerationCount: number;
  rejectedProductsCount: number;
  ordersAwaitingActionCount: number;
  totalSellerOrdersCount: number;
  consignmentRequestsCount: number;
  relatedAuctionsCount: number;
  holdingPayoutAmount: number;
  disputeLockedPayoutAmount: number;
  settledPayoutAmount: number;
  // Staff stats
  staffGroups: string[];
  effectivePermissions: string[];
  inProgressTasksCount: number;
  completedTasksCount: number;
  recentTaskHistory: StaffTaskHistoryItem[];
  // Admin stats
  totalUsersCount: number;
  totalCategoriesCount: number;
  totalPoliciesCount: number;
  totalAuditLogsCount: number;
  myRecentAuditLogs: AdminAuditLogDTO[];
}

export const profileApi = {
  getMe: async (): Promise<FullUserProfileDTO> => {
    const res = await request<ApiResponse<FullUserProfileDTO>>("GET", "/users/me");
    return res.data;
  },

  updateProfile: async (payload: UpdateProfilePayload): Promise<FullUserProfileDTO> => {
    const res = await request<ApiResponse<FullUserProfileDTO>>("PUT", "/users/me/profile", payload);
    return res.data;
  },

  updatePreferences: async (payload: UpdatePreferencesPayload): Promise<FullUserProfileDTO> => {
    const res = await request<ApiResponse<FullUserProfileDTO>>("PUT", "/users/me/preferences", payload);
    return res.data;
  },

  changePassword: async (payload: ChangePasswordPayload): Promise<string> => {
    const res = await request<ApiResponse<string>>("POST", "/users/me/password", payload);
    return res.message || res.data || "Đổi mật khẩu thành công.";
  },

  getSummary: async (): Promise<ProfileSummaryDTO> => {
    const res = await request<ApiResponse<ProfileSummaryDTO>>("GET", "/users/me/summary");
    return res.data;
  },

  getAddresses: async (): Promise<BuyerAddressDTO[]> => {
    const res = await request<ApiResponse<BuyerAddressDTO[]>>("GET", "/users/me/addresses");
    return Array.isArray(res.data) ? res.data : [];
  },

  getGhnAddressOptions: async (level: "province" | "district" | "ward", parentId?: number) => {
    const path = `/buyer/orders/shipping-addresses/${level}` + (parentId ? `?parentId=${parentId}` : "");
    const res = await request<ApiResponse<{ code: string; name: string }[]>>("GET", path);
    return res.data;
  },

  createAddress: async (payload: UpsertBuyerAddressPayload): Promise<BuyerAddressDTO> => {
    const res = await request<ApiResponse<BuyerAddressDTO>>("POST", "/users/me/addresses", payload);
    return res.data;
  },

  updateAddress: async (id: string, payload: UpsertBuyerAddressPayload): Promise<BuyerAddressDTO> => {
    const res = await request<ApiResponse<BuyerAddressDTO>>("PUT", `/users/me/addresses/${id}`, payload);
    return res.data;
  },

  deleteAddress: async (id: string): Promise<string> => {
    const res = await request<ApiResponse<string>>("DELETE", `/users/me/addresses/${id}`);
    return res.message || res.data || "Đã xóa địa chỉ.";
  },

  setDefaultAddress: async (id: string): Promise<BuyerAddressDTO> => {
    const res = await request<ApiResponse<BuyerAddressDTO>>("PATCH", `/users/me/addresses/${id}/default`);
    return res.data;
  },

  getSessions: async (): Promise<UserSessionDTO[]> => {
    const res = await request<ApiResponse<UserSessionDTO[]>>("GET", "/users/me/sessions");
    return Array.isArray(res.data) ? res.data : [];
  },

  revokeSession: async (id: string): Promise<string> => {
    const res = await request<ApiResponse<string>>("DELETE", `/users/me/sessions/${id}`);
    return res.message || res.data || "Đã thu hồi phiên đăng nhập.";
  },

  getSecurityEvents: async (): Promise<SecurityEventDTO[]> => {
    const res = await request<ApiResponse<SecurityEventDTO[]>>("GET", "/users/me/security-events");
    return Array.isArray(res.data) ? res.data : [];
  },

  adminGetAllUsers: async (): Promise<FullUserProfileDTO[]> => {
    const res = await request<ApiResponse<FullUserProfileDTO[]>>("GET", "/users");
    return Array.isArray(res.data) ? res.data : [];
  },

  adminGetAuditLogs: async (): Promise<AdminAuditLogDTO[]> => {
    const res = await request<ApiResponse<AdminAuditLogDTO[]>>("GET", "/users/audit-logs");
    return Array.isArray(res.data) ? res.data : [];
  },

  adminSetUserActive: async (id: string, active: boolean): Promise<string> => {
    const res = await request<ApiResponse<string>>("PATCH", `/users/${id}/active`, { active });
    return res.message || res.data || "Đã cập nhật trạng thái tài khoản.";
  },

  adminGetStaffAccess: async (id: string): Promise<{ staffGroups: string[]; permissions: string[] }> => {
    const res = await request<ApiResponse<{ staffGroups: string[]; permissions: string[] }>>("GET", `/users/${id}/staff-access`);
    return res.data;
  },

  adminUpdateStaffGroups: async (id: string, groups: string[]): Promise<{ staffGroups: string[]; permissions: string[] }> => {
    const res = await request<ApiResponse<{ staffGroups: string[]; permissions: string[] }>>("PUT", `/users/${id}/staff-groups`, { groups });
    return res.data;
  },

  adminUpdateStaffPermission: async (
    id: string,
    permissionCode: string,
    granted: boolean,
  ): Promise<{ staffGroups: string[]; permissions: string[] }> => {
    const res = await request<ApiResponse<{ staffGroups: string[]; permissions: string[] }>>("POST", `/users/${id}/permissions`, {
      permissionCode,
      granted,
    });
    return res.data;
  },
};
