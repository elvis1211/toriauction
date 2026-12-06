export type Role = "BUYER" | "SELLER" | "STAFF" | "ADMIN";
export type StaffGroup =
  | "REVIEW"
  | "SUPPORT"
  | "AUCTION"
  | "OPERATIONS"
  | "FINANCE";

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: Role;
  roles?: Role[];
  groups?: StaffGroup[];
  verified: boolean;
  identity: "NONE" | "PENDING" | "VERIFIED" | "REJECTED";
  identityStatus?: "NONE" | "PENDING" | "VERIFIED" | "REJECTED" | string;
  identityProfile?: {
    fullName: string;
    address: string;
    document: string;
    evidence: string;
    submitted: number;
    reason?: string;
  };
  active: boolean;
  buyerScore: number;
  sellerScore: number;
  shopName?: string;
  otp?: string;
  otpExpires?: number;
}
export interface Product {
  id: string;
  seller: string;
  sellerName?: string;
  sellerShopName?: string;
  sellerScore?: number;
  name: string;
  category: string;
  description: string;
  condition: string;
  brand?: string;
  serial?: string;
  requestedCustody?: "SELLER" | "NEXUS";
  custody?: "SELLER" | "NEXUS";
  custodyStatus?: "NONE" | "REQUESTED" | "VERIFIED" | "REJECTED";
  custodyVerification?: {
    verifiedBy: string;
    verifiedAt: number;
    evidence: string;
    note: string;
  };
  image: string;
  images?: string[];
  price: number;
  stock: number;
  reserved: number;
  allocated: number;
  sold: number;
  kind: "FIXED" | "CONSIGNMENT";
  moderation: "PENDING" | "APPROVED" | "REJECTED";
  rejectionNote?: string;
  paused: boolean;
  note?: string;
  taskId?: number;
  consignmentProposal?: {
    marketValuation: number;
    serviceFee: number;
    status: "SUBMITTED" | "ACCEPTED";
  };
  consignmentFeePaid?: boolean;
}
export type OrderStatus =
  | "PAYMENT_PENDING"
  | "AWAITING_SELLER"
  | "CONFIRMED"
  | "SHIPPING"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PENDING" | "FAILED" | "PAID";
export type DeliveryIssueReason =
  | "BUYER_REFUSED"
  | "RETURNED_TO_SENDER"
  | "LOST_IN_TRANSIT"
  | "CARRIER_FAILED";
export interface Attempt {
  id: string;
  at: number;
  status: "PENDING" | "FAILED" | "PAID";
}
export interface Order {
  id: string;
  buyer: string;
  seller: string;
  items: {
    product: string;
    name: string;
    quantity: number;
    price: number;
    image: string;
  }[];
  total: number;
  address: string;
  phone: string;
  recipient: string;
  method: "COD" | "VNPAY";
  status: OrderStatus;
  payment: PaymentStatus;
  reservation:
    "NONE" | "ACTIVE" | "COMMITTED" | "EXPIRED" | "VERIFYING" | "RELEASED";
  expires?: number;
  created: number;
  awaitingAt?: number;
  confirmedAt?: number;
  confirmedBy?: "SELLER" | "SYSTEM";
  shipping:
    | "NONE"
    | "LABEL_CREATED"
    | "HANDED_OVER"
    | "DELIVERED"
    | "DELIVERY_FAILED";
  tracking?: string;
  labelCreatedAt?: number;
  handedOverAt?: number;
  deliveredAt?: number;
  slaWarnedAt?: number;
  slaBreachedAt?: number;
  deliveryIssue?: {
    reason:
      | "BUYER_REFUSED"
      | "RETURNED_TO_SENDER"
      | "LOST_IN_TRANSIT"
      | "CARRIER_FAILED";
    note: string;
    at: number;
  };
  cancellation: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  cancelReason?: string;
  sellerCancel?: {
    status: "PENDING" | "APPROVED" | "REJECTED";
    reason: string;
    decision?: string;
  };
  returnShipment?: {
    carrier: string;
    tracking: string;
    evidence: string;
    sentAt: number;
  };
  returns: "NONE" | "PENDING" | "APPROVED" | "REJECTED" | "RECEIVED";
  returnReason?: string;
  returnDescription?: string;
  returnDecision?: string;
  evidence?: string;
  settlement: "HELD" | "BLOCKED" | "SETTLED" | "VOID";
  attempts: Attempt[];
  auction?: string;
  depositCredit?: number;
}
export interface Refund {
  id: string;
  order: string;
  payment: string;
  amount: number;
  reason: string;
  status: "REFUND_PENDING" | "REFUNDED_SIMULATED" | "REFUND_FAILED";
  created: number;
  completed?: number;
  processedBy: string;
  idempotencyKey: string;
}
export interface Bid {
  id: string;
  buyer: string;
  amount: number;
  at: number;
}
export interface Auction {
  id: string;
  product: string;
  start: number;
  reserve: number;
  buyNow?: number;
  opens: number;
  ends: number;
  status:
    | "SCHEDULED"
    | "LIVE"
    | "SOLD"
    | "UNSOLD"
    | "DEFAULTED"
    | "CANCELLED";
  reservation?: "ACTIVE" | "COMMITTED" | "RELEASED";
  cancelReason?: string;
  cancelledAt?: number;
  cancelledBy?: string;
  bids: Bid[];
  winner?: string;
  finalPrice?: number;
  currentPrice?: number;
  totalBids?: number;
  payBy?: number;
  paid: boolean;
  order?: string;
  paymentAttempts?: Attempt[];
  paymentAddress?: { address: string; recipient: string; phone: string };
  defaultCause?: "BUYER" | "PROVIDER" | "SYSTEM" | "UNRESOLVED";
  defaultNote?: string;
}
export interface Deposit {
  id: string;
  auction: string;
  buyer: string;
  amount: number;
  status: "LOCKED" | "RETURNED" | "APPLIED" | "FORFEITED";
}
export interface Ledger {
  id: string;
  user: string;
  amount: number;
  kind:
    | "TOPUP"
    | "DEPOSIT_LOCK"
    | "DEPOSIT_RETURN"
    | "DEPOSIT_APPLIED"
    | "SETTLEMENT"
    | "DEFAULT_COMPENSATION";
  at: number;
  reference: string;
}
export interface Audit {
  id: string;
  actor: string;
  action: string;
  reference: string;
  at: number;
  detail: string;
}
export interface State {
  notifications?: {
    id: string;
    user: string;
    title: string;
    reference: string;
    at: number;
    read: boolean;
  }[];
  reputationCases?: {
    id: string;
    user: string;
    role: "BUYER" | "SELLER";
    reference: string;
    reason: string;
    evidence: string;
    severity: "CANCELLATION" | "SERIOUS";
    status: "PENDING" | "APPROVED" | "REJECTED";
    decision?: string;
    createdBy: string;
  }[];
  version: 1;
  offset: number;
  session: string | null;
  users: User[];
  products: Product[];
  auctions: Auction[];
  deposits: Deposit[];
  orders: Order[];
  refunds: Refund[];
  ledger: Ledger[];
  carts: Record<string, Record<string, number>>;
  audit: Audit[];
  categories: string[];
  keys: Record<string, string>;
}
export interface ProductInput {
  name: string;
  category: string;
  description: string;
  condition: string;
  brand?: string;
  serial?: string;
  requestedCustody?: "SELLER" | "NEXUS";
  custody?: "SELLER" | "NEXUS";
  custodyStatus?: "NONE" | "REQUESTED" | "VERIFIED" | "REJECTED";
  custodyVerification?: {
    verifiedBy: string;
    verifiedAt: number;
    evidence: string;
    note: string;
  };
  image: string;
  images?: string[];
  price: number;
  stock: number;
  kind: Product["kind"];
}
export type LoginPortal = "BUYER" | "SELLER" | "INTERNAL";
export type Command =
  | { type: "login"; email: string; password: string; portal?: LoginPortal }
  | { type: "logout" }
  | { type: "register"; name: string; email: string; password: string; otp?: string }
  | { type: "verify"; email: string; otp: string }
  | { type: "resend"; email: string; otp?: string }
  | {
      type: "identity";
      fullName: string;
      address: string;
      document: string;
      evidence: string;
    }
  | { type: "identityReview"; user: string; approve: boolean; reason: string }
  | { type: "cart"; product: string; quantity: number }
  | {
      type: "checkout";
      method: Order["method"];
      recipient: string;
      address: string;
      phone: string;
      key: string;
      directItem?: { product: string; quantity: number };
    }
  | {
      type: "payment";
      order: string;
      result: "PAID" | "FAILED" | "PENDING";
      key: string;
    }
  | { type: "reconcile"; order: string; result: "PAID" | "FAILED" }
  | { type: "confirm"; order: string }
  | { type: "rejectOrder"; order: string; reason: string }
  | {
      type: "slaReview";
      order: string;
      cause: "SELLER" | "PROVIDER" | "NEXUS";
      reason: string;
    }
  | { type: "cancelRequest"; order: string; reason: string }
  | { type: "cancelReview"; order: string; approve: boolean; reason: string }
  | {
      type: "shipping";
      order: string;
      step: "LABEL_CREATED" | "HANDED_OVER" | "DELIVERED";
    }
  | {
      type: "returnRequest";
      order: string;
      reason: string;
      description: string;
      evidence: string;
    }
  | { type: "returnReview"; order: string; approve: boolean; reason: string }
  | { type: "notificationRead"; id: string }
  | { type: "sellerCancel"; order: string; reason: string }
  | {
      type: "sellerCancelReview";
      order: string;
      approve: boolean;
      reason: string;
    }
  | {
      type: "returnSend";
      order: string;
      carrier: string;
      tracking: string;
      evidence: string;
    }
  | {
      type: "reputationCase";
      user: string;
      role: "BUYER" | "SELLER";
      reference: string;
      reason: string;
      evidence: string;
      severity: "CANCELLATION" | "SERIOUS";
    }
  | { type: "reputationReview"; id: string; approve: boolean; reason: string }
  | { type: "winnerReconcile"; auction: string; result: "PAID" | "FAILED" }
  | { type: "returnReceived"; order: string }
  | { type: "refund"; order: string; fail?: boolean }
  | { type: "topup"; amount: number }
  | { type: "deposit"; auction: string }
  | { type: "bid"; auction: string; amount: number; key: string }
  | { type: "buyNow"; auction: string; confirmed: boolean }
  | {
      type: "winnerPay";
      result?: "PAID" | "FAILED" | "PENDING";
      auction: string;
      address: string;
      phone: string;
      recipient: string;
    }
  | {
      type: "defaultReview";
      auction: string;
      cause: "BUYER" | "PROVIDER" | "SYSTEM" | "UNRESOLVED";
      note?: string;
    }
  | {
      type: "custodyVerify";
      product: string;
      approve: boolean;
      evidence: string;
      note: string;
    }
  | { type: "cancelAuction"; auction: string; reason: string }
  | {
      type: "deliveryIssue";
      order: string;
      reason:
        | "BUYER_REFUSED"
        | "RETURNED_TO_SENDER"
        | "LOST_IN_TRANSIT"
        | "CARRIER_FAILED";
      note: string;
    }
  | { type: "product"; data: ProductInput; id?: string }
  | { type: "pause"; product: string }
  | { type: "moderate"; product: string; approve: boolean; reason: string }
  | {
      type: "publishAuction";
      product: string;
      start: number;
      reserve: number;
      buyNow?: number;
      opens: number;
      ends: number;
    }
  | { type: "userActive"; user: string; active: boolean }
  | {
      type: "userRole";
      user: string;
      role: Role;
      roles?: Role[];
      groups?: StaffGroup[];
    }
  | { type: "category"; name: string }
  | {
      type: "consignmentProposal";
      product: string;
      marketValuation: number;
      serviceFee: number;
    }
  | { type: "payConsignmentFee"; product: string }
  | { type: "advance"; minutes: number }
  | { type: "tick" };

export const MINUTE = 60_000;
export const HOUR = 3_600_000;
export const DAY = 86_400_000;
export const available = (p: Product) =>
  p.stock - p.reserved - p.allocated - p.sold;
export const balance = (s: State, user: string) =>
  s.ledger.filter((l) => l.user === user).reduce((v, l) => v + l.amount, 0);
export const bidUnit = (a: Auction) =>
  a.start * 0.05 < 10_000 ? 1000 : 10_000;
export const bidStep = (a: Auction) =>
  Math.ceil((a.start * 0.05) / bidUnit(a)) * bidUnit(a);
export const minimumBid = (a: Auction) =>
  Math.ceil(
    (a.bids.length ? a.bids[a.bids.length - 1].amount + bidStep(a) : a.start) /
      bidUnit(a),
  ) * bidUnit(a);
export const auctionPrice = (a: Auction) =>
  a.finalPrice ?? a.currentPrice ?? a.bids.at(-1)?.amount ?? a.start;
export const isVerifiedNexusCustody = (p?: Product) =>
  p?.custody === "NEXUS" &&
  p.custodyStatus !== "REQUESTED" &&
  p.custodyStatus !== "REJECTED";
export const sellerRevenueMetrics = (s: State, sellerId: string) => {
  const sellerOrders = s.orders.filter((o) => o.seller === sellerId);
  const orderRevenue = sellerOrders
    .filter((o) => o.status !== "CANCELLED" && o.settlement !== "VOID")
    .reduce((n, o) => n + o.total, 0);
  const settledRevenue = s.ledger
    .filter((l) => l.user === sellerId && l.kind === "SETTLEMENT")
    .reduce((n, l) => n + l.amount, 0);
  const pendingSettlement = sellerOrders
    .filter(
      (o) =>
        o.status !== "CANCELLED" &&
        (o.settlement === "HELD" || o.settlement === "BLOCKED"),
    )
    .reduce((n, o) => n + o.total, 0);
  const depositCompensation = s.ledger
    .filter((l) => l.user === sellerId && l.kind === "DEFAULT_COMPENSATION")
    .reduce((n, l) => n + l.amount, 0);
  const walletBalance = balance(s, sellerId);
  return {
    orderRevenue,
    settledRevenue,
    pendingSettlement,
    depositCompensation,
    walletBalance,
  };
};
