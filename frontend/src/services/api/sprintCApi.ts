import { request } from "./httpClient";
import { ApiError } from "../apiError";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ConsignmentRequestPayload {
  serviceType: "ONLINE" | "PREMIUM";
  expectedPrice?: number;
  note?: string;
}

export interface ProposalCreatePayload {
  marketValuation: number;
  startingPrice: number;
  reservePrice: number;
  buyNowPrice?: number;
  appraiserNotes?: string;
}

export interface WarehouseReceiptPayload {
  conditionGrade: string;
  conditionNotes?: string;
  accessoriesNotes?: string;
  photoEvidenceUrls?: string;
  quantity?: number;
  serialNumber?: string;
  hasDiscrepancy?: boolean;
  discrepancyNotes?: string;
}

export interface ProposalResponseDTO {
  id: string;
  consignmentRequestId: string;
  versionNumber: number;
  status: "DRAFT" | "SUBMITTED" | "ACCEPTED" | "SUPERSEDED" | "REJECTED";
  marketValuation: number;
  startingPrice: number;
  reservePrice: number;
  buyNowPrice?: number;
  serviceFee: number;
  requiredDeposit: number; // 10% Starting Price [CHỐT]
  appraiserId: string;
  appraiserNotes?: string;
  sellerFeedback?: string;
  createdAt: string;
  respondedAt?: string;
}

export interface ConsignmentResponseDTO {
  id: string;
  productId: string;
  sellerId: string;
  serviceType: "ONLINE" | "PREMIUM";
  status: string;
  targetPrice?: number;
  inspectionFee?: number;
  notes?: string;
  inboundTrackingNumber?: string;
  inboundCarrier?: string;
  physicalCustody: boolean;
  warehouseReceiptStatus?: WarehouseReceiptResponseDTO['receiptStatus'] | null;
  premiumTitle?: string;
  premiumDescription?: string;
  schedulingEligible: boolean;
  feePolicyStatus: string;
  latestProposal?: ProposalResponseDTO;
  createdAt: string;
  updatedAt: string;
}

export interface WarehouseReceiptResponseDTO {
  id: string;
  consignmentRequestId: string;
  productId: string;
  receivedBy: string;
  conditionGrade: string;
  conditionNotes?: string;
  accessoriesNotes?: string;
  photoEvidenceUrls?: string;
  quantity: number;
  serialNumber?: string;
  discrepancyNotes?: string;
  receiptStatus: "COMPLETED" | "ON_HOLD" | "REJECTED";
  receivedAt: string;
}

export interface SchedulingEligibilityDTO {
  consignmentRequestId: string;
  serviceType: "ONLINE" | "PREMIUM";
  status: string;
  eligible: boolean;
  physicalCustody: boolean;
  feePolicyStatus: string;
  blockers: string[];
}

export const sprintCApi = {
  /**
   * Seller: Register consignment request in real database.
   * Endpoint: POST /api/v1/seller/products/{id}/consignment-request
   */
  async createConsignmentRequest(
    productId: string,
    payload: ConsignmentRequestPayload
  ): Promise<ConsignmentResponseDTO> {
    try {
      const res = await request<ApiResponse<ConsignmentResponseDTO> | ConsignmentResponseDTO>(
        "POST",
        `/seller/products/${productId}/consignment-request`,
        payload
      );
      if (res && typeof res === "object" && "data" in res) {
        return (res as ApiResponse<ConsignmentResponseDTO>).data;
      }
      return res as ConsignmentResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể đăng ký hồ sơ ký gửi đấu giá.");
    }
  },

  /**
   * Seller: Get my consignment requests.
   * Endpoint: GET /api/v1/seller/consignment-requests
   */
  async getMyConsignmentRequests(): Promise<ConsignmentResponseDTO[]> {
    try {
      const res = await request<ApiResponse<ConsignmentResponseDTO[]> | ConsignmentResponseDTO[]>(
        "GET",
        "/seller/consignment-requests"
      );
      if (res && typeof res === "object" && "data" in res && Array.isArray((res as ApiResponse<ConsignmentResponseDTO[]>).data)) {
        return (res as ApiResponse<ConsignmentResponseDTO[]>).data;
      }
      return Array.isArray(res) ? res : [];
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể tải danh sách hồ sơ ký gửi.");
    }
  },

  /**
   * Seller: Accept appraisal proposal.
   * Endpoint: POST /api/v1/seller/consignment-requests/{id}/proposals/{proposalId}/accept
   */
  async acceptProposal(requestId: string, proposalId: string): Promise<ConsignmentResponseDTO> {
    try {
      const res = await request<ApiResponse<ConsignmentResponseDTO> | ConsignmentResponseDTO>(
        "POST",
        `/seller/consignment-requests/${requestId}/proposals/${proposalId}/accept`
      );
      if (res && typeof res === "object" && "data" in res) {
        return (res as ApiResponse<ConsignmentResponseDTO>).data;
      }
      return res as ConsignmentResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể chấp thuận đề xuất định giá.");
    }
  },

  /**
   * Seller: Request proposal revision with feedback (>= 10 chars).
   * Endpoint: POST /api/v1/seller/consignment-requests/{id}/proposals/{proposalId}/reject
   */
  async rejectProposal(requestId: string, proposalId: string, feedback: string): Promise<ConsignmentResponseDTO> {
    try {
      const res = await request<ApiResponse<ConsignmentResponseDTO> | ConsignmentResponseDTO>(
        "POST",
        `/seller/consignment-requests/${requestId}/proposals/${proposalId}/reject`,
        { feedback }
      );
      if (res && typeof res === "object" && "data" in res) {
        return (res as ApiResponse<ConsignmentResponseDTO>).data;
      }
      return res as ConsignmentResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể gửi yêu cầu điều chỉnh đề xuất.");
    }
  },

  /**
   * Seller: Register Premium inbound shipment.
   * Endpoint: POST /api/v1/seller/consignment-requests/{id}/inbound-shipment
   */
  async submitInboundShipment(requestId: string, trackingNumber: string, carrier: string, notes?: string): Promise<ConsignmentResponseDTO> {
    try {
      const res = await request<ApiResponse<ConsignmentResponseDTO> | ConsignmentResponseDTO>(
        "POST",
        `/seller/consignment-requests/${requestId}/inbound-shipment`,
        { trackingNumber, carrier, notes }
      );
      if (res && typeof res === "object" && "data" in res) {
        return (res as ApiResponse<ConsignmentResponseDTO>).data;
      }
      return res as ConsignmentResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể lưu thông tin vận đơn gửi hàng.");
    }
  },

  /**
   * Staff: Get all consignment requests in auction pipeline.
   * Endpoint: GET /api/v1/staff/auction/consignment-requests
   */
  async staffGetConsignmentRequests(): Promise<ConsignmentResponseDTO[]> {
    try {
      const res = await request<ApiResponse<ConsignmentResponseDTO[]> | ConsignmentResponseDTO[]>(
        "GET",
        "/staff/auction/consignment-requests"
      );
      if (res && typeof res === "object" && "data" in res && Array.isArray((res as ApiResponse<ConsignmentResponseDTO[]>).data)) {
        return (res as ApiResponse<ConsignmentResponseDTO[]>).data;
      }
      return Array.isArray(res) ? res : [];
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể tải danh sách hồ sơ thẩm định.");
    }
  },

  /**
   * Staff AUCTION: Submit appraisal proposal version.
   * Endpoint: POST /api/v1/staff/auction/consignment-requests/{id}/proposals
   */
  async staffCreateProposal(requestId: string, payload: ProposalCreatePayload): Promise<ProposalResponseDTO> {
    try {
      const res = await request<ApiResponse<ProposalResponseDTO> | ProposalResponseDTO>(
        "POST",
        `/staff/auction/consignment-requests/${requestId}/proposals`,
        payload
      );
      if (res && typeof res === "object" && "data" in res) {
        return (res as ApiResponse<ProposalResponseDTO>).data;
      }
      return res as ProposalResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể tạo đề xuất thẩm định giá.");
    }
  },

  /**
   * Staff OPERATIONS: Submit physical warehouse receipt.
   * Endpoint: POST /api/v1/staff/operations/warehouse-receipts/{requestId}
   */
  async staffCreateWarehouseReceipt(requestId: string, payload: WarehouseReceiptPayload): Promise<WarehouseReceiptResponseDTO> {
    try {
      const res = await request<ApiResponse<WarehouseReceiptResponseDTO> | WarehouseReceiptResponseDTO>(
        "POST",
        `/staff/operations/warehouse-receipts/${requestId}`,
        payload
      );
      if (res && typeof res === "object" && "data" in res) {
        return (res as ApiResponse<WarehouseReceiptResponseDTO>).data;
      }
      return res as WarehouseReceiptResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể lập biên bản nhập kho.");
    }
  },

  /**
   * Staff AUCTION: Update Premium editorial content for consigned item in custody.
   * Endpoint: POST /api/v1/staff/auction/consignment-requests/{id}/premium-content
   */
  async staffUpdatePremiumContent(
    requestId: string,
    payload: { premiumTitle: string; premiumDescription?: string }
  ): Promise<ConsignmentResponseDTO> {
    try {
      const res = await request<ApiResponse<ConsignmentResponseDTO> | ConsignmentResponseDTO>(
        "POST",
        `/staff/auction/consignment-requests/${requestId}/premium-content`,
        payload
      );
      if (res && typeof res === "object" && "data" in res) {
        return (res as ApiResponse<ConsignmentResponseDTO>).data;
      }
      return res as ConsignmentResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể cập nhật nội dung biên tập Premium.");
    }
  },

  /**
   * Staff FINANCE: Confirm service fee payment on consignment request.
   * Endpoint: POST /api/v1/staff/finance/consignment-requests/{id}/fee-payment
   */
  async staffConfirmServiceFee(
    requestId: string,
    amount = 0,
    note?: string
  ): Promise<ConsignmentResponseDTO> {
    try {
      const params = new URLSearchParams();
      params.set("amount", String(amount));
      if (note && note.trim()) params.set("note", note.trim());
      const res = await request<ApiResponse<ConsignmentResponseDTO> | ConsignmentResponseDTO>(
        "POST",
        `/staff/finance/consignment-requests/${requestId}/fee-payment?${params.toString()}`
      );
      if (res && typeof res === "object" && "data" in res) {
        return (res as ApiResponse<ConsignmentResponseDTO>).data;
      }
      return res as ConsignmentResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể xác nhận thu phí dịch vụ ký gửi.");
    }
  },

  /**
   * Staff AUCTION: Check scheduling eligibility.
   * Endpoint: GET /api/v1/staff/auction/consignment-requests/{id}/scheduling-eligibility
   */
  async staffCheckSchedulingEligibility(requestId: string): Promise<SchedulingEligibilityDTO> {
    try {
      const res = await request<ApiResponse<SchedulingEligibilityDTO> | SchedulingEligibilityDTO>(
        "GET",
        `/staff/auction/consignment-requests/${requestId}/scheduling-eligibility`
      );
      if (res && typeof res === "object" && "data" in res) {
        return (res as ApiResponse<SchedulingEligibilityDTO>).data;
      }
      return res as SchedulingEligibilityDTO;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể kiểm tra điều kiện lập lịch.");
    }
  },
};
