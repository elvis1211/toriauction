import { request } from "./httpClient";
import type { ApiResponse } from "./auctionApi";

export type ApprovedFeePolicy = {
  policyCode: string;
  serviceType: "FIXED_PRICE" | "ONLINE_CONSIGNMENT" | "PREMIUM_CONSIGNMENT";
  commissionRate: number;
  fixedFee: number;
};

export type OrderType = "FIXED_PRICE" | "ONLINE_AUCTION" | "PREMIUM_AUCTION";
export type OrderStatus =
  | "PAYMENT_PENDING"
  | "AWAITING_SELLER"
  | "CONFIRMED"
  | "SHIPPING"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentMethod = "VNPAY" | "COD" | "WALLET";
export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type ReservationStatus = "NONE" | "ACTIVE" | "COMMITTED" | "RELEASED" | "EXPIRED" | "VERIFYING";
export type ShippingStatus =
  | "NONE"
  | "SHIPMENT_REQUESTED"
  | "LABEL_CREATED"
  | "PICKUP_PENDING"
  | "HANDED_OVER"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "DELIVERY_FAILED"
  | "RETURNING"
  | "RETURNED";

export type ReturnReason = "DEFECTIVE" | "MISDESCRIPTION" | "TRANSIT_DAMAGE" | "MISSING_ACCESSORIES";
export type ReturnStatus = "REQUESTED" | "APPROVED" | "REJECTED" | "RECEIVED" | "REFUNDED";
export type PayoutStatus =
  | "HOLDING_7_DAYS"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "DISPUTE_LOCKED"
  | "PAID"
  | "CANCELLED"
  | "PENDING_FEE_POLICY"
  | "BLOCKED_BY_POLICY"
  | "READY_FOR_RECONCILIATION"
  | "SETTLEMENT_APPROVED";

export interface OrderItemDTO {
  id: string;
  orderId?: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  imageUrl?: string;
}

export interface VnpayAttempt {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
  reviewRequired: boolean;
}

export interface OrderResponseDTO {
  id: string;
  orderCode: string;
  buyerId: string;
  sellerId: string;
  orderType: OrderType;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  reservationStatus: ReservationStatus;
  shippingStatus: ShippingStatus;
  totalAmount: number;
  subtotal: number;
  shippingFee: number;
  amountDue?: number;
  depositCredit?: number;
  toDistrictId?: number;
  toWardCode?: string;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  auctionId?: string;
  trackingNumber?: string;
  carrierCode?: string;
  carrierDeliveryConfirmed: boolean;
  cancellationStatus?: string;
  cancelReason?: string;
  returnsStatus?: string;
  reservationExpiresAt?: string;
  sellerConfirmedAt?: string;
  handedOverAt?: string;
  deliveredAt?: string;
  payoutLocked: boolean;
  slaDeadline?: string;
  isSlaBreached: boolean;
  createdAt: string;
  items: OrderItemDTO[];
}

export interface CheckoutRequest {
  fromCart?: boolean;
  items?: { productId: string; quantity: number }[];
  productId?: string;
  quantity?: number;
  recipientName: string;
  recipientPhone: string;
  recipientAddress?: string;
  shippingAddress?: string;
  method?: PaymentMethod;
  paymentMethod?: PaymentMethod;
  idempotencyKey?: string;
  buyerAddressId?: string;
  expectedShippingFee?: number;
}

export interface VNPayInitResponseDTO {
  orderId: string;
  amount: number;
  paymentUrl: string;
  expiresAt: string;
  transactionRef: string;
}

export interface ShipmentResponseDTO {
  id: string;
  orderId: string;
  trackingNumber: string;
  carrierCode: string;
  status: ShippingStatus;
  labelUrl: string;
  labelCreatedAt: string;
  handedOverAt?: string;
  deliveredAt?: string;
  handoverDeadline: string;
  slaBreached: boolean;
}

export interface ReturnCreateRequest {
  reason: ReturnReason;
  description?: string;
  detail?: string;
  evidenceUrls?: string[] | string;
}

export interface ReturnResponseDTO {
  id: string;
  orderId: string;
  buyerId: string;
  reason: ReturnReason;
  description: string;
  evidenceUrls?: string;
  status: ReturnStatus;
  recipientType: "SELLER" | "OPERATIONS";
  reviewedBy?: string;
  reviewedAt?: string;
  staffNotes?: string;
  receivedAt?: string;
  createdAt: string;
}

export interface PayoutResponseDTO {
  id: string;
  orderId: string;
  sellerId: string;
  grossAmount: number;
  platformFeeAmount: number;
  fixedFeeAmount?: number;
  netPayoutAmount: number;
  status: PayoutStatus;
  holdUntil: string;
  disputeReason?: string;
  paidAt?: string;
  feePolicyStatus?: string;
  settlementBlocked?: boolean;
  createdAt: string;
}

export interface RefundRecordDTO {
  id: string;
  orderId: string;
  amount: number;
  reason: string;
  status: string;
  processedBy?: string;
  idempotencyKey: string;
  paymentAttemptId?: string;
  returnRequestId?: string;
  failureReason?: string;
  createdAt: string;
  completedAt?: string;
}

export type PaymentLifecycleState =
  | "PAYMENT_CREATED"
  | "PAYMENT_PENDING"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED"
  | "PAYMENT_UNKNOWN"
  | "RECONCILIATION_REQUIRED";

export interface VNPayReturnVerifyDTO {
  orderId: string;
  orderCode: string;
  attemptId: string;
  signatureValid: boolean;
  gatewayResponseCode: string;
  gatewayTransactionStatus: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  reservationStatus: ReservationStatus;
  reviewRequired: boolean;
  message: string;
  lifecycleState?: PaymentLifecycleState;
}

export interface ShippingFeeQuoteRequestDTO {
  buyerAddressId?: string;
  items?: { productId: string; quantity: number }[];
  productId?: string;
  auctionId?: string;
  orderId?: string;
  toDistrictId?: number;
  toWardCode?: string;
  weight?: number;
  insuranceValue?: number;
  serviceTypeId?: number;
}

export interface ShippingFeeQuoteResponseDTO {
  configured: boolean;
  carrier: string;
  env: string;
  pickupSource?: string;
  totalFee?: number;
  serviceFee?: number;
  insuranceFee?: number;
  message: string;
}

export interface ProviderStatusDTO {
  profile?: string;
  vnpay: {
    configured: boolean;
    tmnCodeConfigured?: boolean;
    hashSecretConfigured?: boolean;
    paymentUrl?: string;
    apiUrl?: string;
    returnUrlConfigured?: boolean;
    returnUrlIsHttps?: boolean;
    ipnUrlConfigured?: boolean;
    blockedReason?: string | null;
  };
  ghn: {
    configured: boolean;
    enabled?: boolean;
    env: string;
    baseUrl?: string;
    tokenConfigured?: boolean;
    shopIdConfigured?: boolean;
    allowProductionCreate?: boolean;
    productionCreateBlocked?: boolean;
    blockedReason?: string | null;
    shopVerification?: {
      verified: boolean;
      shopName?: string | null;
      message: string;
    };
  };
}

type RawItem = Partial<OrderItemDTO> & { price?: number };
type RawOrder = Omit<OrderResponseDTO, "items" | "orderType"> & {
  items: RawItem[];
  orderType: OrderType | "FIXED";
  total?: number;
  method?: PaymentMethod;
  recipientAddress?: string;
  trackingCode?: string;
  carrier?: string;
  slaBreached?: boolean;
};
type RawShipment = ShipmentResponseDTO & { trackingCode?: string; carrier?: string; isSlaBreached?: boolean };

function normalizeOrderItem(raw: RawItem, orderId?: string): OrderItemDTO {
  const unitPrice = Number(raw.unitPrice ?? raw.price ?? 0);
  const qty = Number(raw.quantity ?? 1);
  return {
    id: raw.id || "",
    orderId: raw.orderId || orderId || "",
    productId: raw.productId || "",
    productName: raw.productName || "",
    unitPrice,
    quantity: qty,
    totalPrice: Number(raw.totalPrice ?? unitPrice * qty),
    imageUrl: raw.imageUrl,
  };
}

export function resolveOrderCode(raw: RawOrder | string): string {
  if (typeof raw !== "string" && raw.orderCode && raw.orderCode.trim()) return raw.orderCode.trim();
  const id = (typeof raw === "string" ? raw : raw.id || "").trim();
  if (!id) return "ORD-UNKNOWN";
  const demoMatch = /^demo-order-(\d+)$/i.exec(id);
  if (demoMatch) {
    return `ORD-DEMO-${demoMatch[1].padStart(3, "0")}`;
  }
  return `ORD-${id.replace(/-/g, "").slice(-8).toUpperCase()}`;
}

export function normalizeOrder(raw: RawOrder): OrderResponseDTO {
  if (!raw) return raw;
  const total = Number(raw.totalAmount ?? raw.total ?? 0);
  const items = Array.isArray(raw.items) ? raw.items.map((it) => normalizeOrderItem(it, raw.id)) : [];
  return {
    ...raw,
    id: raw.id || "",
    orderCode: resolveOrderCode(raw),
    buyerId: raw.buyerId || "",
    sellerId: raw.sellerId || "",
    orderType: raw.orderType === "FIXED" ? "FIXED_PRICE" : raw.orderType || "FIXED_PRICE",
    status: raw.status || "PAYMENT_PENDING",
    paymentMethod: raw.paymentMethod || raw.method || "COD",
    paymentStatus: raw.paymentStatus || "UNPAID",
    reservationStatus: raw.reservationStatus || "NONE",
    shippingStatus: raw.shippingStatus || "NONE",
    totalAmount: total,
    subtotal: Number(raw.subtotal ?? raw.total ?? total),
    shippingFee: Number(raw.shippingFee ?? 0),
    recipientName: raw.recipientName || "",
    recipientPhone: raw.recipientPhone || "",
    shippingAddress: raw.shippingAddress || raw.recipientAddress || "",
    trackingNumber: raw.trackingNumber || raw.trackingCode || undefined,
    carrierCode: raw.carrierCode || raw.carrier || undefined,
    carrierDeliveryConfirmed: raw.carrierDeliveryConfirmed === true,
    isSlaBreached: Boolean(raw.isSlaBreached ?? raw.slaBreached),
    payoutLocked: Boolean(raw.payoutLocked),
    createdAt: raw.createdAt || new Date().toISOString(),
    items,
  };
}

export function normalizeShipment(raw: RawShipment): ShipmentResponseDTO {
  if (!raw) return raw;
  return {
    ...raw,
    trackingNumber: raw.trackingNumber || raw.trackingCode || "",
    carrierCode: raw.carrierCode || raw.carrier || "",
    slaBreached: Boolean(raw.slaBreached ?? raw.isSlaBreached),
  };
}

function wrapOrderRes(res: ApiResponse<RawOrder>): ApiResponse<OrderResponseDTO> {
  if (res && res.data) {
    return { ...res, data: normalizeOrder(res.data) };
  }
  return res as ApiResponse<OrderResponseDTO>;
}

function wrapOrdersRes(res: ApiResponse<RawOrder[]>): ApiResponse<OrderResponseDTO[]> {
  if (res && Array.isArray(res.data)) {
    return { ...res, data: res.data.map(normalizeOrder) };
  }
  return res as ApiResponse<OrderResponseDTO[]>;
}

function wrapShipmentRes(res: ApiResponse<RawShipment>): ApiResponse<ShipmentResponseDTO> {
  if (res && res.data) {
    return { ...res, data: normalizeShipment(res.data) };
  }
  return res as ApiResponse<ShipmentResponseDTO>;
}

export const orderApi = {
  // Buyer APIs
  buyerCheckout: async (req: CheckoutRequest): Promise<ApiResponse<OrderResponseDTO>> => {
    const res = await request<ApiResponse<OrderResponseDTO>>("POST", "/buyer/orders/checkout", req);
    return wrapOrderRes(res);
  },

  findCheckout: async (key: string) =>
    wrapOrderRes(await request<ApiResponse<OrderResponseDTO>>("GET", "/buyer/orders/checkout/" + encodeURIComponent(key))),

  buyerAuctionCheckout: async (auctionId: string, req?: Partial<CheckoutRequest>): Promise<ApiResponse<OrderResponseDTO>> => {
    const res = await request<ApiResponse<OrderResponseDTO>>("POST", `/buyer/orders/auction/${auctionId}/checkout`, req || {});
    return wrapOrderRes(res);
  },

  getBuyerOrders: async (): Promise<ApiResponse<OrderResponseDTO[]>> => {
    const res = await request<ApiResponse<OrderResponseDTO[]>>("GET", "/buyer/orders");
    return wrapOrdersRes(res);
  },

  getBuyerOrderById: async (id: string): Promise<ApiResponse<OrderResponseDTO>> => {
    const res = await request<ApiResponse<OrderResponseDTO>>("GET", `/buyer/orders/${encodeURIComponent(id)}`);
    return wrapOrderRes(res);
  },

  cancelBuyerOrder: async (id: string, reason: string): Promise<ApiResponse<OrderResponseDTO>> => {
    const res = await request<ApiResponse<OrderResponseDTO>>("POST", `/buyer/orders/${encodeURIComponent(id)}/cancel`, { reason });
    return wrapOrderRes(res);
  },

  initVNPayPayment: async (id: string): Promise<ApiResponse<VNPayInitResponseDTO>> => {
    return request<ApiResponse<VNPayInitResponseDTO>>("POST", `/buyer/orders/${encodeURIComponent(id)}/vnpay-init`);
  },

  createReturnRequest: async (orderId: string, req: ReturnCreateRequest): Promise<ApiResponse<ReturnResponseDTO>> => {
    const desc = (req.description || req.detail || "").trim();
    const paddedDesc = desc.length >= 10 ? desc : `${desc} - Yêu cầu kiểm tra đổi trả theo chính sách`;
    const ev = Array.isArray(req.evidenceUrls) ? req.evidenceUrls.join(";") : (req.evidenceUrls || "");
    return request<ApiResponse<ReturnResponseDTO>>("POST", `/buyer/orders/${encodeURIComponent(orderId)}/returns`, {
      reason: req.reason,
      description: paddedDesc,
      evidenceUrls: ev,
    });
  },

  getBuyerReturns: async (orderId?: string): Promise<ApiResponse<ReturnResponseDTO[]>> => {
    const res = await request<ApiResponse<ReturnResponseDTO[]>>("GET", "/buyer/orders/returns");
    if (orderId && Array.isArray(res.data)) {
      return { ...res, data: res.data.filter((r) => r.orderId === orderId) };
    }
    return res;
  },

  // Seller APIs
  getSellerOrderById: async (id: string): Promise<ApiResponse<OrderResponseDTO>> =>
    wrapOrderRes(await request<ApiResponse<OrderResponseDTO>>("GET", "/seller/orders/" + encodeURIComponent(id))),

  getSellerOrders: async (): Promise<ApiResponse<OrderResponseDTO[]>> => {
    const res = await request<ApiResponse<OrderResponseDTO[]>>("GET", "/seller/orders");
    return wrapOrdersRes(res);
  },

  confirmSellerOrder: async (id: string, reason?: string): Promise<ApiResponse<OrderResponseDTO>> => {
    const res = await request<ApiResponse<OrderResponseDTO>>("POST", `/seller/orders/${id}/confirm`, {
      action: "CONFIRM",
      reason: reason || "Người bán xác nhận chuẩn bị hàng",
    });
    return wrapOrderRes(res);
  },

  rejectSellerOrder: async (id: string, reason: string): Promise<ApiResponse<OrderResponseDTO>> => {
    const res = await request<ApiResponse<OrderResponseDTO>>("POST", `/seller/orders/${id}/confirm`, {
      action: "REJECT",
      reason,
    });
    return wrapOrderRes(res);
  },

  createSellerShipmentLabel: async (id: string): Promise<ApiResponse<ShipmentResponseDTO>> => {
    const res = await request<ApiResponse<ShipmentResponseDTO>>("POST", `/seller/orders/${id}/shipment`);
    return wrapShipmentRes(res);
  },

  getSellerReturns: () => request<ApiResponse<ReturnResponseDTO[]>>("GET", "/seller/orders/returns"),

  confirmSellerReturnReceipt: async (returnId: string): Promise<ApiResponse<ReturnResponseDTO>> => {
    return request<ApiResponse<ReturnResponseDTO>>("POST", `/seller/orders/returns/${returnId}/confirm-receipt`);
  },

  processSellerCancellation: async (id: string, approve: boolean, reason?: string): Promise<ApiResponse<OrderResponseDTO>> => {
    const res = await request<ApiResponse<OrderResponseDTO>>("POST", `/seller/orders/${id}/cancellation`, { approve, reason });
    return wrapOrderRes(res);
  },

  getSellerPayouts: async (): Promise<ApiResponse<PayoutResponseDTO[]>> => {
    return request<ApiResponse<PayoutResponseDTO[]>>("GET", "/seller/orders/payouts");
  },

  // GHN Mock Webhook Trigger (clearly labeled for test/simulation environment)
  simulateGhnWebhook: async (trackingCode: string, status: ShippingStatus): Promise<ApiResponse<ShipmentResponseDTO>> => {
    const res = await request<ApiResponse<ShipmentResponseDTO>>("POST", "/webhooks/ghn/events", {
      trackingCode,
      status,
      timestamp: new Date().toISOString(),
    });
    return wrapShipmentRes(res);
  },

  // Operations Staff APIs
  createOperationsShipmentLabel: async (id: string): Promise<ApiResponse<ShipmentResponseDTO>> => {
    const res = await request<ApiResponse<ShipmentResponseDTO>>("POST", `/staff/operations/orders/${id}/shipment`);
    return wrapShipmentRes(res);
  },

  confirmOperationsReturnReceipt: async (returnId: string): Promise<ApiResponse<ReturnResponseDTO>> => {
    return request<ApiResponse<ReturnResponseDTO>>("POST", `/staff/operations/returns/${returnId}/confirm-receipt`);
  },

  // Support Staff APIs
  staffGetSupportReturns: async (): Promise<ApiResponse<ReturnResponseDTO[]>> => {
    return request<ApiResponse<ReturnResponseDTO[]>>("GET", "/staff/support/returns");
  },

  staffReviewSupportReturn: async (returnId: string, approve: boolean, note: string): Promise<ApiResponse<ReturnResponseDTO>> => {
    return request<ApiResponse<ReturnResponseDTO>>("POST", `/staff/support/returns/${returnId}/review`, { approve, note });
  },

  staffGetSupportOrders: async (): Promise<ApiResponse<OrderResponseDTO[]>> => {
    const res = await request<ApiResponse<OrderResponseDTO[]>>("GET", "/staff/support/orders");
    return wrapOrdersRes(res);
  },

  // Finance Staff APIs
  staffGetFinanceOrders: async (): Promise<ApiResponse<OrderResponseDTO[]>> => {
    const res = await request<ApiResponse<OrderResponseDTO[]>>("GET", "/staff/finance/orders");
    return wrapOrdersRes(res);
  },

  listVnpayAttempts: (orderId: string) =>
    request<ApiResponse<VnpayAttempt[]>>("GET", `/staff/finance/orders/${orderId}/vnpay-attempts`),
  queryVnpayAttempt: (orderId: string, attemptId: string) =>
    request<ApiResponse<OrderResponseDTO>>("POST", `/staff/finance/orders/${orderId}/vnpay-attempts/${attemptId}/query`),

  reconcileCodPayment: async (id: string, amount: number, note: string): Promise<ApiResponse<OrderResponseDTO>> => {
    const res = await request<ApiResponse<OrderResponseDTO>>("POST", `/staff/finance/orders/${id}/cod-reconcile`, {
      amount,
      note: note || "Đối soát tiền thu hộ COD từ bưu cục",
    });
    return wrapOrderRes(res);
  },

  executeOrderRefund: async (orderId: string, amount?: number, reason?: string): Promise<ApiResponse<ReturnResponseDTO>> => {
    return request<ApiResponse<ReturnResponseDTO>>("POST", `/staff/finance/orders/${orderId}/refund`, {
      amount,
      reason: reason || "Hoàn tiền theo phê duyệt đổi trả",
      idempotencyKey: `REF-${orderId}-${Date.now()}`,
    });
  },

  getFinanceAllPayouts: async (): Promise<ApiResponse<PayoutResponseDTO[]>> => {
    return request<ApiResponse<PayoutResponseDTO[]>>("GET", "/staff/finance/payouts");
  },

  getApprovedFeePolicies: async (): Promise<ApiResponse<ApprovedFeePolicy[]>> => {
    return request<ApiResponse<ApprovedFeePolicy[]>>("GET", "/staff/finance/fee-policies");
  },
  getFinancePendingPayouts: async (): Promise<ApiResponse<PayoutResponseDTO[]>> => {
    return request<ApiResponse<PayoutResponseDTO[]>>("GET", "/staff/finance/payouts/pending");
  },

  applyFinanceFeePolicy: async (
    payoutId: string,
    commissionRate: number,
    fixedFee: number,
    policyRef: string,
  ): Promise<ApiResponse<PayoutResponseDTO>> => {
    return request<ApiResponse<PayoutResponseDTO>>("POST", `/staff/finance/payouts/${payoutId}/fee-policy`, {
      commissionRate,
      fixedFee,
      policyRef,
    });
  },

  releasePayout: async (payoutId: string): Promise<ApiResponse<PayoutResponseDTO>> => {
    return request<ApiResponse<PayoutResponseDTO>>("POST", `/staff/finance/payouts/${payoutId}/release`);
  },

  staffGetRefunds: async (): Promise<ApiResponse<RefundRecordDTO[]>> => {
    return request<ApiResponse<RefundRecordDTO[]>>("GET", "/staff/finance/refunds");
  },

  getProviderStatus: async (verifyRemote = false): Promise<ApiResponse<ProviderStatusDTO>> => {
    return request<ApiResponse<ProviderStatusDTO>>("GET", `/system/providers?verifyRemote=${verifyRemote}`);
  },

  verifyVNPayReturn: async (params: Record<string, string>): Promise<ApiResponse<VNPayReturnVerifyDTO>> => {
    const res = await request<ApiResponse<VNPayReturnVerifyDTO>>("POST", "/buyer/orders/vnpay-return/verify", params);
    const data = res.data;
    if (!data?.orderId) return res;
    const suppliedCode = data.orderCode?.trim();
    const orderCode = !suppliedCode || suppliedCode === data.orderId ? resolveOrderCode(data.orderId) : suppliedCode;
    return { ...res, data: { ...data, orderCode } };
  },

  estimateShippingFee: async (payload: ShippingFeeQuoteRequestDTO): Promise<ApiResponse<ShippingFeeQuoteResponseDTO>> => {
    return request<ApiResponse<ShippingFeeQuoteResponseDTO>>("POST", "/buyer/orders/shipping-fee", payload);
  },

  syncSellerShipment: async (orderId: string): Promise<ApiResponse<ShipmentResponseDTO>> => {
    const res = await request<ApiResponse<ShipmentResponseDTO>>("POST", `/seller/orders/${encodeURIComponent(orderId)}/shipment/sync`);
    return wrapShipmentRes(res);
  },

  syncOperationsShipment: async (orderId: string): Promise<ApiResponse<ShipmentResponseDTO>> => {
    const res = await request<ApiResponse<ShipmentResponseDTO>>("POST", `/staff/operations/orders/${encodeURIComponent(orderId)}/shipment/sync`);
    return wrapShipmentRes(res);
  },

  syncFinanceGatewayRefund: async (refundId: string): Promise<ApiResponse<RefundRecordDTO>> => {
    return request<ApiResponse<RefundRecordDTO>>("POST", `/staff/finance/refunds/${encodeURIComponent(refundId)}/gateway-sync`);
  },
};
