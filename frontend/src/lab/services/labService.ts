import { cartApi } from "../../services/api/cartApi";
import type { Command, State, Product, User, Role, StaffGroup, Order } from "../domain";
import { seed } from "../seed";
import { execute } from "../engine";
import { authApi } from "../../services/api/authApi";
import { getAccessToken, restoreSession } from "../../services/api/httpClient";
import { sprintBApi } from "../../services/api/sprintBApi";
import { auctionApi } from "../../services/api/auctionApi";
import { orderApi } from "../../services/api/orderApi";
import { profileApi } from "../../services/api/profileApi";
import { ApiError } from "../../services/apiError";

export interface UserProfileDTO {
  id: string;
  name: string;
  email: string;
  role: string;
  roles?: string[];
  verified?: boolean;
  identityStatus?: string;
  buyerScore?: number;
  sellerScore?: number;
}

export const STORAGE_KEY = "torii.v1";

export interface LabApi {
  snapshot(): Promise<State>;
  command(command: Command): Promise<{ state: State; result?: string }>;
  reset(): Promise<State>;
}

function read(): State {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return seed();
  try {
    const s = JSON.parse(raw) as State;
    if (s.version !== 1) throw Error();
    for (const p of s.products) p.allocated ??= 0;
    return s;
  } catch {
    throw new Error(
      "Dữ liệu Lab không đọc được. Mở công cụ Lab để đặt lại dữ liệu.",
    );
  }
}

const save = (s: State) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    throw new Error(
      "Không lưu được dữ liệu. Bộ nhớ trình duyệt có thể đã đầy; hãy xuất hoặc đặt lại Lab.",
    );
  }
};

let queue: Promise<unknown> = Promise.resolve();
function transaction<T>(work: () => T): Promise<T> {
  const task = queue.then(() =>
    navigator.locks
      ? navigator.locks.request(`${STORAGE_KEY}.transaction`, work)
      : work(),
  );
  queue = task.catch(() => undefined);
  return task;
}

const mock: LabApi = {
  snapshot: () =>
    transaction(() => {
      const { state } = execute(read(), { type: "tick" });
      save(state);
      return state;
    }),
  command: (command) =>
    transaction(() => {
      const output = execute(read(), command);
      save(output.state);
      return output;
    }),
  reset: () =>
    transaction(() => {
      const s = seed();
      save(s);
      return s;
    }),
};

/**
 * Validates State structure to guarantee safe rendering without crashing.
 */
export function assertState(value: unknown): State {
  const s = value as Partial<State> | null;
  const arrays = [
    "users",
    "products",
    "auctions",
    "deposits",
    "orders",
    "refunds",
    "ledger",
    "audit",
    "categories",
  ] as const;
  const ok =
    !!s &&
    typeof s === "object" &&
    arrays.every((k) => Array.isArray(s[k])) &&
    typeof s.carts === "object" &&
    s.carts !== null &&
    typeof s.offset === "number" &&
    (s.session === null || typeof s.session === "string");
  if (!ok)
    throw new Error("Backend trả dữ liệu không hợp lệ hoặc thiếu trường.");
  return s as State;
}

/**
 * Real API Adapter:
 * Integrates with Spring Boot REST endpoints for Auth, Catalog, Products, Auctions, and Orders.
 * Dispatches real HTTP requests to PostgreSQL backend.
 */
const real: LabApi = {
  snapshot: async (): Promise<State> => {
    const base: State = {
      version: 1,
      offset: 0,
      session: null,
      users: [],
      products: [],
      auctions: [],
      deposits: [],
      orders: [],
      refunds: [],
      ledger: [],
      audit: [],
      categories: [],
      carts: {},
      keys: {},
      notifications: [],
      reputationCases: [],
    };

    // 1. Fetch live system categories from Real Backend
    const categories = await sprintBApi.getCategories();
    if (categories && categories.length > 0) {
      base.categories = categories.map((c) => c.name);
    }


    // 2. Fetch live approved products from Real Backend
    const realProducts = await sprintBApi.getPublicProducts(undefined, 0, 100).catch(() => null);
    if (Array.isArray(realProducts)) {
      base.products = realProducts.map((p, idx) => ({
        id: String(p.id ?? `rp-${idx}`),
        seller: String(p.sellerId ?? "seller"),
        sellerName: p.sellerName,
        sellerShopName: p.sellerShopName,
        sellerScore: p.sellerScore,
        name: String(p.name ?? "Sản phẩm"),
        category: String(p.categoryName ?? base.categories[0] ?? "Khác"),
        description: String(p.description ?? ""),
        condition: String(p.condition ?? "NEW"),
        brand: typeof p.brand === "string" ? p.brand : undefined,
        serial: typeof p.serial === "string" ? p.serial : undefined,
        price: Number(p.price ?? 0),
        stock: Number(p.stock ?? 1),
        reserved: Number(p.reserved ?? 0),
        allocated: Number(p.allocated ?? 0),
        sold: Number(p.sold ?? 0),
        kind: (p.kind as Product["kind"]) || "FIXED",
        moderation: (p.moderation as Product["moderation"]) || "APPROVED",
        paused: Boolean(p.paused),
        custody: p.custody as Product["custody"],
        custodyStatus: p.custodyStatus as Product["custodyStatus"],
        image:
          Array.isArray(p.images) && p.images[0]
            ? String(p.images[0])
            : p.imageUrl || "",
        images: Array.isArray(p.images)
          ? p.images
          : p.imageUrl
            ? [p.imageUrl]
            : [],
      }));
    }


    // 3. Fetch live auctions from Real Backend
    const realAuctions = await auctionApi.getAuctions().catch(() => null);
    if (Array.isArray(realAuctions)) {
      base.auctions = realAuctions.map((a) => ({
        id: String(a.id),
        product: String(a.productId),
        start: Number(a.startPrice ?? 0),
        reserve: Number(a.reservePrice ?? 0),
        currentPrice: a.currentHighestBid == null ? undefined : Number(a.currentHighestBid),
        totalBids: a.totalBids,
        buyNow: a.buyNowPrice ? Number(a.buyNowPrice) : undefined,
        opens: new Date(a.opensAt).getTime(),
        ends: new Date(a.endsAt).getTime(),
        status: a.status,
        bids: [],
        paid: Boolean(a.paid),
        winner: a.winnerId,
        finalPrice: a.finalPrice ? Number(a.finalPrice) : undefined,
        payBy: a.payBy ? new Date(a.payBy).getTime() : undefined,
      }));
    }


    // 4. Fetch current user & capabilities from Real Backend
    if (!getAccessToken() && !(await restoreSession())) return assertState(base);
    try {
      const meRes = await authApi.getMe();
      const me = meRes && meRes.data ? meRes.data : null;

      if (me && me.id) {
        const capsRes = await authApi.getCapabilities().catch(() => null);
        const staffGroups = (capsRes?.data?.staffGroups || []) as StaffGroup[];
        base.session = String(me.id);
        if (me.roles?.includes("BUYER")) {
          const cart = await cartApi.getCart().catch(() => null);
          if (Array.isArray(cart?.data?.items)) {
            base.carts[base.session] = Object.fromEntries(cart.data.items.map(item => [item.productId, item.quantity]));
          }
        }
        const userObj: User = {
          id: String(me.id),
          name: String(me.name || me.email || "Người dùng"),
          email: String(me.email || ""),
          role: (me.role as User["role"]) || "BUYER",
          roles: Array.isArray(me.roles)
            ? (me.roles as Role[])
            : [me.role as Role],
          groups: staffGroups,
          verified: Boolean(me.verified ?? true),
          identity: (me.identityStatus as User["identity"]) || "NONE",
          active: true,
          buyerScore: Number(me.buyerScore ?? 100),
          sellerScore: Number(me.sellerScore ?? 100),
        };
        base.users = [userObj];

        // 5. Fetch buyer wallet balance
        if (userObj.role === "BUYER") {
          try {
            const wallet = await auctionApi.buyerGetWallet();
            if (wallet) {
              base.ledger.push({
                id: "real-wallet-available",
                user: userObj.id,
                amount: Number(wallet.availableBalance ?? 0),
                kind: "TOPUP",
                at: Date.now(),
                reference: "Số dư khả dụng",
              });
            }
          } catch {
            // Wallet endpoint unavailable
          }
        }

        // 6. Fetch Admin directory & audit logs
        if (userObj.role === "ADMIN") {
          try {
            const [allUsers, auditLogs] = await Promise.all([
              profileApi.adminGetAllUsers().catch(() => []),
              profileApi.adminGetAuditLogs().catch(() => []),
            ]);
            if (allUsers.length > 0) {
              base.users = allUsers.map((u) => ({
                id: String(u.id),
                name: String(u.fullName || u.name || u.email),
                email: String(u.email),
                role: (u.role as User["role"]) || "BUYER",
                roles: Array.isArray(u.roles) ? (u.roles as Role[]) : [u.role as Role],
                groups: (u.staffGroups || []) as StaffGroup[],
                verified: Boolean(u.verified),
                identity: (u.identityStatus as User["identity"]) || "NONE",
                active: Boolean(u.active),
                buyerScore: Number(u.buyerScore ?? 100),
                sellerScore: Number(u.sellerScore ?? 100),
              }));
            }
            if (auditLogs.length > 0) {
              base.audit = auditLogs.map((log) => ({
                id: String(log.id),
                actor: String(log.actorId || log.actorRole || "ADMIN"),
                action: String(log.action || ""),
                reference: `${log.targetType || ""} ${log.targetId || ""}`.trim(),
                at: log.createdAt ? new Date(log.createdAt).getTime() : Date.now(),
                detail: String(log.details || ""),
              }));
            }
          } catch {
            // Admin data unavailable
          }
        }

        // 7. Fetch buyer or seller orders if authenticated
        if (userObj.role === "BUYER" || userObj.role === "SELLER") {
          try {
            const isSeller = userObj.roles?.includes("SELLER") || userObj.role === "SELLER";
            const ordersRes = isSeller
              ? await orderApi.getSellerOrders()
              : await orderApi.getBuyerOrders();
            if (ordersRes && Array.isArray(ordersRes.data)) {
              base.orders = ordersRes.data.map((o) => ({
                id: String(o.id),
                buyer: String(o.buyerId),
                seller: String(o.sellerId),
                items: (o.items || []).map((it) => ({
                  product: it.productId,
                  name: it.productName,
                  quantity: it.quantity,
                  price: it.unitPrice,
                  image: "",
                })),
                address: o.shippingAddress || "",
                phone: o.recipientPhone || "",
                recipient: o.recipientName || "",
                total: o.totalAmount,
                status: o.status === "DELIVERED" ? "DELIVERED" : (o.status as Order["status"]),
                method: o.paymentMethod === "COD" ? "COD" : "VNPAY",
                payment: o.paymentStatus as Order["payment"],
                reservation: o.reservationStatus as Order["reservation"],
                created: new Date(o.createdAt).getTime(),
                shipping: o.shippingStatus === "DELIVERED" ? "DELIVERED" : "NONE",
                tracking: o.trackingNumber,
                cancellation: o.status === "CANCELLED" ? "APPROVED" : "NONE",
                returns: "NONE",
                settlement: o.payoutLocked ? "HELD" : "SETTLED",
                attempts: [],
                auction: o.auctionId,
              }));
            }
          } catch {
            // Orders fetch failed
          }
        }
      }
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
    }

    return assertState(base);
  },

  command: async (c: Command) => {
    // 1. Authentication Commands
    if (c.type === "login") {
      const credentials = { email: c.email, password: c.password };
      const login = c.portal === "BUYER" ? authApi.loginBuyer
        : c.portal === "SELLER" ? authApi.loginSeller
        : c.portal === "INTERNAL" ? authApi.loginInternal
        : authApi.login;
      const res = await login(credentials);
      if (!res.success || !res.data) throw new ApiError(401, res.message || "Đăng nhập không thành công.");
      const s = await real.snapshot();
      return { state: s, result: "Đăng nhập Backend thành công!" };
    }

    if (c.type === "logout") {
      try {
        await authApi.logout();
      } catch {
        // Continue
      }
      const s = await real.snapshot();
      s.session = null;
      return { state: s, result: "Đã đăng xuất." };
    }

    if (c.type === "register") {
      const res = await authApi.register({ name: c.name, email: c.email, password: c.password });
      const s = await real.snapshot();
      return { state: s, result: res.message || "Đăng ký thành công! Vui lòng nhập mã OTP để kích hoạt tài khoản." };
    }

    if (c.type === "verify") {
      const res = await authApi.verifyOtp({ email: c.email, otpCode: c.otp });
      const s = await real.snapshot();
      return { state: s, result: res.message || "Xác thực OTP thành công! Bạn có thể đăng nhập ngay." };
    }

    if (c.type === "resend") {
      const res = await authApi.resendOtp({ email: c.email });
      const s = await real.snapshot();
      return { state: s, result: res.message || "Đã gửi lại mã xác thực OTP." };
    }

    // 2. Product Management Commands
    if (c.type === "product") {
      const cats = await sprintBApi.getCategories();
      const matchedCat = cats.find(
        (cat) => cat.name.toLowerCase() === c.data.category.toLowerCase()
      ) || cats[0];
      const prod = await sprintBApi.createProduct({
        name: c.data.name,
        categoryId: matchedCat ? matchedCat.id : "cat-01",
        description: c.data.description,
        price: c.data.price,
        stock: c.data.stock,
        kind: c.data.kind || "FIXED",
        condition: c.data.condition || "NEW",
        brand: c.data.brand,
        serial: c.data.serial,
        images: c.data.images && c.data.images.length > 0 ? c.data.images : [c.data.image],
      });
      const s = await real.snapshot();
      return { state: s, result: `Đăng sản phẩm "${prod.name}" thành công! Hàng đợi kiểm duyệt đã ghi nhận.` };
    }

    if (c.type === "moderate") {
      await sprintBApi.reviewProduct(c.product, c.approve ? "APPROVE" : "REJECT", c.reason);
      const s = await real.snapshot();
      return { state: s, result: `Đã ${c.approve ? "duyệt" : "từ chối"} sản phẩm thành công.` };
    }

    // 3. Order & Commerce Commands
    if (c.type === "checkout") {
      throw new ApiError(400, "Mở trang thanh toán để kiểm tra giỏ hàng và chọn người bán.");
    }

    if (c.type === "confirm") {
      await orderApi.confirmSellerOrder(c.order);
      const s = await real.snapshot();
      return { state: s, result: "Người bán đã xác nhận đơn hàng thành công." };
    }

    if (c.type === "rejectOrder") {
      await orderApi.rejectSellerOrder(c.order, c.reason);
      const s = await real.snapshot();
      return { state: s, result: "Người bán đã từ chối đơn hàng." };
    }

    if (c.type === "cancelRequest") {
      await orderApi.cancelBuyerOrder(c.order, c.reason);
      const s = await real.snapshot();
      return { state: s, result: "Đã gửi yêu cầu hủy đơn hàng tới người bán." };
    }

    if (c.type === "cancelReview") {
      await orderApi.processSellerCancellation(c.order, c.approve, c.reason);
      const s = await real.snapshot();
      return { state: s, result: `Người bán đã ${c.approve ? "chấp thuận" : "từ chối"} yêu cầu hủy đơn.` };
    }

    if (c.type === "shipping") {
      await orderApi.createSellerShipmentLabel(c.order);
      const s = await real.snapshot();
      return { state: s, result: "Đã tạo vận đơn giao hàng GHN thành công." };
    }

    if (c.type === "returnRequest") {
      await orderApi.createReturnRequest(c.order, {
        reason: "DEFECTIVE",
        detail: `${c.reason}: ${c.description}`,
        evidenceUrls: c.evidence ? [c.evidence] : [],
      });
      const s = await real.snapshot();
      return { state: s, result: "Đã gửi yêu cầu khiếu nại đổi trả hàng." };
    }

    if (c.type === "returnReview" || c.type === "reconcile") {
      throw new ApiError(400, "Hãy xử lý hồ sơ tại khu vực Support hoặc Finance tương ứng.");
    }

    // 4. Auction & Bidding Commands
    if (c.type === "deposit") {
      await auctionApi.buyerLockDeposit(c.auction);
      const s = await real.snapshot();
      return { state: s, result: "Đã khóa tiền ký quỹ tham gia đấu giá thành công!" };
    }

    if (c.type === "bid") {
      await auctionApi.buyerPlaceBid(c.auction, { amount: c.amount, idempotencyKey: c.key });
      const s = await real.snapshot();
      return { state: s, result: "Đã gửi bước giá thầu thành công!" };
    }

    if (c.type === "buyNow") {
      await auctionApi.buyerBuyNow(c.auction, c.confirmed);
      const s = await real.snapshot();
      return { state: s, result: "Đã hoàn tất mua ngay phiên đấu giá!" };
    }

    if (c.type === "cancelAuction") {
      await auctionApi.staffCancelAuction(c.auction, { reason: c.reason });
      const s = await real.snapshot();
      return { state: s, result: "Đã hủy phiên đấu giá thành công." };
    }

    if (c.type === "topup") {
      await auctionApi.buyerTopupWallet(c.amount);
      const s = await real.snapshot();
      return { state: s, result: "Nạp tiền ví thành công!" };
    }

    if (c.type === "userActive") {
      const msg = await profileApi.adminSetUserActive(c.user, c.active);
      const s = await real.snapshot();
      return { state: s, result: msg };
    }

    if (c.type === "cart") {
      const current = await real.snapshot();
      const previous = current.carts[current.session ?? ""]?.[c.product];
      if (c.quantity === 0) await cartApi.removeFromCart(c.product);
      else if (previous !== undefined) await cartApi.updateQuantity(c.product, c.quantity);
      else await cartApi.addToCart(c.product, c.quantity);
      return { state: await real.snapshot() };
    }

    if (c.type === "tick") {
      return { state: await real.snapshot() };
    }

    if (c.type === "advance") {
      throw new ApiError(
        400,
        "Lệnh mô phỏng thời gian không hỗ trợ trên môi trường Backend thực tế. Hệ thống tuân theo đồng hồ thời gian thực của máy chủ.",
      );
    }

    // Strict Enforcement: Reject any unmapped mutation in Real Mode
    throw new ApiError(
      400,
      `Lệnh "${c.type}" chưa được ánh xạ tới Real API Backend. Hệ thống từ chối ghi đè giả lập vào cơ sở dữ liệu.`,
    );
  },

  reset: () =>
    Promise.reject(
      new Error(
        "Không thể đặt lại cơ sở dữ liệu Backend thật từ trình duyệt. Sử dụng Flyway để quản lý migrations.",
      ),
    ),
};

export const MOCK_MODE = import.meta.env.VITE_USE_MOCK_API === "true";
export const labService: LabApi = MOCK_MODE ? mock : real;

