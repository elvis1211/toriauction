import { request } from "./httpClient";
import type { ApiResponse } from "./auctionApi";

export interface IdentityProfileDTO {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  userPhone?: string;
  fullName: string;
  address: string;
  documentType: string;
  documentNumber: string;
  evidenceUrl: string;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  rejectionReason?: string | null;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  submittedAt: string;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
}

export interface IdentitySubmitRequestDTO {
  fullName: string;
  address: string;
  documentType: string;
  documentNumber: string;
  evidenceUrl: string;
}

export interface IdentityReviewRequestDTO {
  userId: string;
  approve: boolean;
  reason?: string;
}

export const kycApi = {
  getMyIdentity: () => request<ApiResponse<IdentityProfileDTO | null>>("GET", "/kyc/me"),
  submitIdentity: (data: IdentitySubmitRequestDTO) => request<ApiResponse<IdentityProfileDTO>>("POST", "/kyc/identity", data),
  getStaffKycProfiles: (status?: string) =>
    request<ApiResponse<IdentityProfileDTO[]>>(
      "GET",
      `/staff/kyc/profiles${status ? `?status=${encodeURIComponent(status)}` : ""}`,
    ),
  reviewIdentity: (data: IdentityReviewRequestDTO) =>
    request<ApiResponse<string>>("POST", "/staff/kyc/review", {
      userId: data.userId,
      approve: data.approve,
      reason: data.reason,
    }),
};
