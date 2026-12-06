import { request, setAccessToken } from "./httpClient";
import type { ApiResponse } from "./auctionApi";
import type { LoginPortal } from "../../lab/domain";

export interface UserProfileDTO {
  id: string;
  name: string;
  email: string;
  role: string;
  roles: string[];
  verified: boolean;
  identityStatus: string;
  buyerScore: number;
  sellerScore: number;
}

export interface UserCapabilitiesDTO {
  id: string;
  email: string;
  name: string;
  active: boolean;
  verified: boolean;
  identityStatus: string;
  roles: string[];
  staffGroups: string[];
  permissions: string[];
  accessibleWorkspaces: string[];
  buyerScore: number;
  sellerScore: number;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserProfileDTO;
}

export interface LoginRequest {
  email: string;
  password: string;
  portal?: LoginPortal;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  accountType?: "BUYER" | "SELLER";
  acceptedTerms?: boolean;
  policyVersions?: Record<string, string>;
}

export interface VerifyOtpRequest {
  email: string;
  otp?: string;
  otpCode?: string;
}

export interface ResendOtpRequest {
  email: string;
}

export const authApi = {
  login: async (req: LoginRequest): Promise<ApiResponse<AuthResponse>> => {
    const res = await request<ApiResponse<AuthResponse>>("POST", "/auth/login", req);
    if (res && res.data && res.data.accessToken) {
      setAccessToken(res.data.accessToken);
    }
    return res;
  },

  loginBuyer: async (req: Omit<LoginRequest, "portal">): Promise<ApiResponse<AuthResponse>> => {
    const res = await request<ApiResponse<AuthResponse>>("POST", "/auth/login/buyer", req);
    if (res && res.data && res.data.accessToken) {
      setAccessToken(res.data.accessToken);
    }
    return res;
  },

  loginSeller: async (req: Omit<LoginRequest, "portal">): Promise<ApiResponse<AuthResponse>> => {
    const res = await request<ApiResponse<AuthResponse>>("POST", "/auth/login/seller", req);
    if (res && res.data && res.data.accessToken) {
      setAccessToken(res.data.accessToken);
    }
    return res;
  },

  loginInternal: async (req: Omit<LoginRequest, "portal">): Promise<ApiResponse<AuthResponse>> => {
    const res = await request<ApiResponse<AuthResponse>>("POST", "/auth/login/internal", req);
    if (res && res.data && res.data.accessToken) {
      setAccessToken(res.data.accessToken);
    }
    return res;
  },

  register: async (req: RegisterRequest): Promise<ApiResponse<string>> => {
    return request<ApiResponse<string>>("POST", "/auth/register", req);
  },

  registerBuyer: async (req: Omit<RegisterRequest, "accountType">): Promise<ApiResponse<string>> => {
    return request<ApiResponse<string>>("POST", "/auth/register/buyer", { ...req, accountType: "BUYER" });
  },

  registerSeller: async (req: Omit<RegisterRequest, "accountType">): Promise<ApiResponse<string>> => {
    return request<ApiResponse<string>>("POST", "/auth/register/seller", { ...req, accountType: "SELLER" });
  },

  verifyOtp: async (req: VerifyOtpRequest): Promise<ApiResponse<string>> => {
    const payload = {
      email: req.email.trim().toLowerCase(),
      otp: (req.otp || req.otpCode || "").trim(),
    };
    return request<ApiResponse<string>>("POST", "/auth/verify-otp", payload);
  },

  resendOtp: async (req: ResendOtpRequest): Promise<ApiResponse<string>> => {
    return request<ApiResponse<string>>("POST", "/auth/resend-otp", req);
  },

  refresh: async (): Promise<ApiResponse<AuthResponse>> => {
    const res = await request<ApiResponse<AuthResponse>>("POST", "/auth/refresh");
    if (res && res.data && res.data.accessToken) {
      setAccessToken(res.data.accessToken);
    }
    return res;
  },

  logout: async (): Promise<ApiResponse<string>> => {
    try {
      return await request<ApiResponse<string>>("POST", "/auth/logout");
    } finally {
      setAccessToken(null);
    }
  },

  getMe: async (): Promise<ApiResponse<UserProfileDTO>> => {
    return request<ApiResponse<UserProfileDTO>>("GET", "/users/me");
  },

  getCapabilities: async (): Promise<ApiResponse<UserCapabilitiesDTO>> => {
    return request<ApiResponse<UserCapabilitiesDTO>>("GET", "/users/me/capabilities");
  },
};
