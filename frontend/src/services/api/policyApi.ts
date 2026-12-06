import { request } from "./httpClient";
import type { ApiResponse } from "./auctionApi";

export interface PolicyDocumentDTO {
  id: string;
  policyCode: string;
  title: string;
  category: string;
  description: string;
  latestVersionTag?: string;
  latestContentMd?: string;
}

export interface PolicyVersionDTO {
  id: string;
  policyId: string;
  versionTag: string;
  status: string;
  contentMd: string;
  approvedBy?: string;
  approvalNotes?: string;
  effectiveFrom?: string;
}

export interface UserPolicyAcceptanceDTO {
  id: string;
  userId: string;
  policyCode: string;
  versionTag: string;
  applicableRole: string;
  acceptedAt: string;
  acceptanceContext?: string;
}

export interface PolicyAcceptRequest {
  policyCode: string;
  versionTag: string;
  applicableRole?: string;
  acceptanceContext?: string;
}

export const policyApi = {
  getRegistrationPolicies: (role: 'BUYER' | 'SELLER') =>
    request<ApiResponse<PolicyDocumentDTO[]>>("GET", '/policies/registration?role=' + role),

  getAllPolicies: async (): Promise<ApiResponse<PolicyDocumentDTO[]>> => {
    return request<ApiResponse<PolicyDocumentDTO[]>>("GET", "/policies");
  },

  getPolicyByCode: async (code: string): Promise<ApiResponse<PolicyDocumentDTO>> => {
    return request<ApiResponse<PolicyDocumentDTO>>("GET", `/policies/${code}`);
  },

  acceptPolicy: async (req: PolicyAcceptRequest): Promise<ApiResponse<UserPolicyAcceptanceDTO>> => {
    return request<ApiResponse<UserPolicyAcceptanceDTO>>("POST", "/policies/accept", req);
  },

  getMyAcceptances: async (): Promise<ApiResponse<UserPolicyAcceptanceDTO[]>> => {
    return request<ApiResponse<UserPolicyAcceptanceDTO[]>>("GET", "/policies/me/acceptances");
  },
};
