import { request } from "./httpClient";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export type AuctionStatus = "SCHEDULED" | "LIVE" | "SOLD" | "UNSOLD" | "DEFAULTED" | "CANCELLED";
export type DepositStatus = "LOCKED" | "RETURNED" | "APPLIED" | "FORFEITED";
export type ObligationStatus = "PENDING" | "PAID" | "DEFAULTED";

export interface AuctionDTO {
  id: string;
  productId: string;
  productName: string;
  consignmentRequestId?: string;
  startPrice: number;
  currentHighestBid: number;
  minIncrement: number;
  nextMinBid: number;
  buyNowPrice?: number;
  requiredDeposit: number;
  reservePrice?: number;
  serverTime?: string;
  opensAt: string;
  endsAt: string;
  originalEndsAt?: string;
  extensionCount: number;
  status: AuctionStatus;
  winnerId?: string;
  finalPrice?: number;
  payBy?: string;
  paid: boolean;
  totalBids: number;
  hasUserDeposited: boolean;
  isUserWinner: boolean;
}

export interface BidDTO {
  id: string;
  auctionId: string;
  maskedBidderName: string;
  amount: number;
  bidAt: string;
  isOwnBid: boolean;
}

export interface DepositDTO {
  id: string;
  auctionId: string;
  buyerId: string;
  amount: number;
  status: DepositStatus;
  releaseVerified?: boolean | null;
  createdAt: string;
}

export interface WinnerPaymentObligationDTO {
  id: string;
  auctionId: string;
  winnerId: string;
  winningPrice: number;
  depositCredited: number;
  remainingAmount: number;
  paymentDeadline: string;
  status: ObligationStatus;
  paidAt?: string;
  forfeitedAt?: string;
  sellerCompensationAmount?: number;
  platformFeeAmount?: number;
}

export interface WalletDTO {
  id: string | null;
  userId: string;
  availableBalance: number;
  lockedBalance: number;
  totalBalance: number;
}

export interface WalletTransactionDTO {
  id: string;
  amount: number;
  availableDelta: number;
  lockedDelta: number;
  type: string;
  currency: "VND";
  createdAt: string;
}

export interface HistoryPage<T> {
  content: T[];
  page: number;
  totalPages: number;
  totalElements: number;
}

export interface AuctionSchedulePayload {
  consignmentRequestId: string;
  opensAt: string;
  endsAt: string;
}

export interface BidCreatePayload {
  amount: number;
  idempotencyKey?: string;
}

export interface AuctionCancelPayload {
  reason: string;
  evidenceUrl?: string;
}

export const auctionApi = {
  // Public Endpoints
  getAuctions: async (status?: AuctionStatus): Promise<AuctionDTO[]> => {
    const query = status ? `?status=${status}` : "";
    const res = await request<ApiResponse<AuctionDTO[]>>("GET", `/auctions${query}`);
    return res.data;
  },

  getAuctionDetail: async (id: string): Promise<AuctionDTO> => {
    const res = await request<ApiResponse<AuctionDTO>>("GET", `/auctions/${id}`);
    return res.data;
  },

  getAuctionBids: async (id: string): Promise<BidDTO[]> => {
    const res = await request<ApiResponse<BidDTO[]>>("GET", `/auctions/${id}/bids`);
    return res.data;
  },

  // Buyer Endpoints
  buyerLockDeposit: async (auctionId: string): Promise<DepositDTO> => {
    const res = await request<ApiResponse<DepositDTO>>("POST", `/buyer/auctions/${auctionId}/deposit`);
    return res.data;
  },

  buyerPlaceBid: async (auctionId: string, payload: BidCreatePayload): Promise<BidDTO> => {
    const res = await request<ApiResponse<BidDTO>>("POST", `/buyer/auctions/${auctionId}/bids`, payload);
    return res.data;
  },

  buyerBuyNow: async (auctionId: string, confirm = true): Promise<AuctionDTO> => {
    const res = await request<ApiResponse<AuctionDTO>>("POST", `/buyer/auctions/${auctionId}/buy-now`, { confirm });
    return res.data;
  },

  buyerGetWallet: async (): Promise<WalletDTO> => {
    const res = await request<ApiResponse<WalletDTO>>("GET", "/buyer/wallet");
    return res.data;
  },

  buyerGetWalletTransactions: async (page = 0): Promise<HistoryPage<WalletTransactionDTO>> => {
    const res = await request<ApiResponse<HistoryPage<WalletTransactionDTO>>>("GET", "/buyer/wallet/transactions?page=" + page);
    return res.data;
  },

  buyerGetDeposits: async (page = 0): Promise<HistoryPage<DepositDTO>> => {
    const res = await request<ApiResponse<HistoryPage<DepositDTO>>>("GET", "/buyer/deposits?page=" + page);
    return res.data;
  },

  buyerTopupWallet: async (amount: number, referenceId?: string): Promise<WalletDTO> => {
    const query = referenceId ? `?amount=${amount}&referenceId=${encodeURIComponent(referenceId)}` : `?amount=${amount}`;
    const res = await request<ApiResponse<WalletDTO>>("POST", `/buyer/wallet/topup${query}`);
    return res.data;
  },

  // Staff Auction Administration
  staffScheduleAuction: async (payload: AuctionSchedulePayload): Promise<AuctionDTO> => {
    const res = await request<ApiResponse<AuctionDTO>>("POST", "/staff/auction/events/schedule", payload);
    return res.data;
  },

  staffActivateAuction: async (id: string): Promise<AuctionDTO> => {
    const res = await request<ApiResponse<AuctionDTO>>("POST", `/staff/auction/${id}/activate`);
    return res.data;
  },

  staffCloseAuction: async (id: string): Promise<AuctionDTO> => {
    const res = await request<ApiResponse<AuctionDTO>>("POST", `/staff/auction/${id}/close`);
    return res.data;
  },

  staffCancelAuction: async (id: string, payload: AuctionCancelPayload): Promise<AuctionDTO> => {
    const res = await request<ApiResponse<AuctionDTO>>("POST", `/staff/auction/${id}/cancel`, payload);
    return res.data;
  },

  // Staff Finance Settlement
  staffGetWinnerObligations: async (): Promise<WinnerPaymentObligationDTO[]> => {
    const res = await request<ApiResponse<WinnerPaymentObligationDTO[]>>("GET", "/staff/finance/auctions/obligations");
    return Array.isArray(res.data) ? res.data : [];
  },

  financeConfirmWinnerPayment: async (id: string, amount: number, note?: string): Promise<WinnerPaymentObligationDTO> => {
    const query = note ? `?amount=${amount}&note=${encodeURIComponent(note)}` : `?amount=${amount}`;
    const res = await request<ApiResponse<WinnerPaymentObligationDTO>>("POST", `/staff/finance/auctions/${id}/winner-payment${query}`);
    return res.data;
  },

  financeProcessWinnerDefault: async (id: string, note?: string): Promise<WinnerPaymentObligationDTO> => {
    const query = note ? `?note=${encodeURIComponent(note)}` : "";
    const res = await request<ApiResponse<WinnerPaymentObligationDTO>>("POST", `/staff/finance/auctions/${id}/forfeit-default${query}`);
    return res.data;
  },
};
