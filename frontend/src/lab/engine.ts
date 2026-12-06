import {
  available,
  balance,
  minimumBid,
  bidUnit,
  isVerifiedNexusCustody,
  MINUTE,
  DAY,
} from "./domain";
import type { State, Command, User, Role, Order, Auction } from "./domain";

const id = () => crypto.randomUUID().slice(0, 8);
function ensure(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
const actor = (s: State, roles?: Role[]) => {
  const u = s.users.find((u) => u.id === s.session);
  ensure(
    u?.active && u.verified,
    "Vui lòng đăng nhập bằng tài khoản đã xác minh.",
  );
  ensure(
    !roles || roles.includes(u.role),
    "Bạn không có quyền thực hiện thao tác này.",
  );
  return u;
};
const log = (
  s: State,
  now: number,
  action: string,
  reference: string,
  detail = "",
  actorId = s.session ?? "SYSTEM",
) => {
  const order = s.orders.find((o) => o.id === reference);
  const auction = s.auctions.find((a) => a.id === reference);
  const product = s.products.find(
    (p) => p.id === (auction?.product ?? reference),
  );
  const recipients = new Set(
    [
      order?.buyer,
      order?.seller,
      product?.seller,
      ...s.deposits
        .filter((d) => d.auction === auction?.id)
        .map((d) => d.buyer),
      s.users.find((u) => u.id === reference)?.id,
    ].filter((v): v is string => !!v),
  );
  const staffEvents = [
    "IDENTITY_SUBMITTED",
    "PRODUCT_SUBMITTED",
    "SELLER_CANCEL_REQUEST",
    "RETURN_REQUEST",
    "RETURN_SENT",
    "WINNER_PAYMENT",
    "SLA_BREACH_72H",
    "DELIVERY_FAILED",
  ];
  if (staffEvents.includes(action))
    for (const user of s.users.filter((u) => u.role === "STAFF"))
      recipients.add(user.id);
  if (action === "REPUTATION_PROPOSED")
    for (const user of s.users.filter((u) => u.role === "ADMIN"))
      recipients.add(user.id);
  const labels: Record<string, string> = {
    IDENTITY_SUBMITTED: "Hồ sơ Seller mới",
    IDENTITY_REVIEW: "Kết quả xác minh Seller",
    PRODUCT_SUBMITTED: "Hồ sơ sản phẩm mới",
    MODERATION: "Kết quả kiểm duyệt",
    CUSTODY_VERIFIED: "Xác nhận nhận hàng ký gửi tại kho Nexus",
    CUSTODY_REJECTED: "Từ chối nhận hàng ký gửi tại kho Nexus",
    AUCTION_PUBLISHED: "Phiên đấu giá đã công bố",
    MANUAL_BID: "Có lượt giá mới",
    AUCTION_CLOSE: "Phiên đấu giá kết thúc",
    AUCTION_CANCELLED: "Phiên đấu giá đã hủy",
    PAYMENT_PAID: "Thanh toán thành công",
    SELLER_CONFIRMED: "Seller đã xác nhận đơn",
    AUTO_CONFIRM: "Hệ thống đã xác nhận đơn",
    CANCEL_REQUEST: "Buyer yêu cầu hủy",
    CANCEL_REVIEW: "Kết quả yêu cầu hủy",
    SELLER_CANCEL_REQUEST: "Seller đề nghị hủy",
    SELLER_CANCEL_REVIEW: "Kết quả đề nghị hủy của Seller",
    RETURN_REQUEST: "Yêu cầu trả hàng",
    RETURN_REVIEW: "Kết quả duyệt trả hàng",
    RETURN_SENT: "Buyer đã gửi trả hàng",
    RETURN_RECEIVED: "Đã nhận hàng trả",
    REFUND_SIMULATED: "Kết quả hoàn tiền mô phỏng",
    WINNER_PAYMENT: "Kết quả thanh toán Winner",
    WINNER_PAID_MOCK: "Winner đã thanh toán",
    REPUTATION_PROPOSED: "Hồ sơ xử lý uy tín",
    REPUTATION_REVIEW: "Kết quả xử lý uy tín",
    GHN_MOCK: "Cập nhật vận chuyển",
    DELIVERY_FAILED: "Sự cố giao hàng",
    SETTLED: "Đơn hoàn tất và giải ngân",
    DEPOSIT_LOCK: "Đã giữ tiền cọc",
    RESERVATION_EXPIRED: "Đã hết thời hạn giữ hàng",
    SELLER_REJECTED: "Seller từ chối đơn",
    WINNER_DEFAULT: "Xử lý Winner quá hạn",
    SLA_WARNING_48H: "Cảnh báo SLA 48 giờ bàn giao GHN",
    SLA_BREACH_72H: "Vi phạm SLA 72 giờ bàn giao GHN",
    SLA_SELLER_CANCELLED: "Đơn hủy do quá hạn bàn giao",
    SLA_PROVIDER_REVIEW: "Đang xử lý lỗi nhà cung cấp",
  };
  const oneTimeEvents = new Set([
    "AUTO_CONFIRM",
    "RESERVATION_EXPIRED",
    "SETTLED",
    "AUCTION_CLOSE",
    "AUCTION_OPEN",
    "AUCTION_CANCELLED",
    "SLA_WARNING_48H",
    "SLA_BREACH_72H",
  ]);
  const title = `${labels[action] ?? action}${detail ? " · " + detail : ""}`;
  if (!["LOGIN", "LAB_CLOCK"].includes(action))
    for (const user of recipients) {
      if (
        oneTimeEvents.has(action) &&
        (s.notifications ?? []).some(
          (n) =>
            n.user === user && n.reference === reference && n.title === title,
        )
      )
        continue;
      (s.notifications ??= []).unshift({
        id: id(),
        user,
        title,
        reference,
        at: now,
        read: false,
      });
    }
  s.audit.unshift({
    id: id(),
    actor: actorId,
    action,
    reference,
    at: now,
    detail,
  });
};
const ledger = (
  s: State,
  user: string,
  amount: number,
  kind: State["ledger"][number]["kind"],
  reference: string,
  now: number,
) => s.ledger.unshift({ id: id(), user, amount, kind, reference, at: now });
function order(
  s: State,
  key: string,
  u: User,
  access: "buyer" | "seller" | "staff",
) {
  const o = s.orders.find((o) => o.id === key);
  ensure(o, "Không tìm thấy đơn hàng.");
  ensure(
    access === "buyer"
      ? o.buyer === u.id
      : access === "seller"
        ? o.seller === u.id
        : u.role === "STAFF",
    "Không có quyền với đơn hàng này.",
  );
  return o;
}
function releaseAuctionStock(s: State, a: Auction) {
  if (a.reservation === "RELEASED" || a.reservation === "COMMITTED") return;
  const p = s.products.find((p) => p.id === a.product);
  if (p && p.reserved > 0) p.reserved -= 1;
  a.reservation = "RELEASED";
}
function commitAuctionStock(s: State, a: Auction) {
  if (a.reservation === "COMMITTED") return;
  ensure(
    a.reservation !== "RELEASED",
    "Tồn kho phiên đấu giá đã được giải phóng.",
  );
  const p = s.products.find((p) => p.id === a.product)!;
  if (a.reservation === "ACTIVE" && p.reserved > 0) {
    p.reserved -= 1;
  } else {
    ensure(available(p) >= 1, "Sản phẩm ký gửi không còn tồn kho khả dụng.");
  }
  p.allocated += 1;
  a.reservation = "COMMITTED";
}
function release(s: State, o: Order) {
  if (o.reservation === "RELEASED" || o.reservation === "EXPIRED") return;
  ensure(
    o.shipping !== "DELIVERED" &&
      o.status !== "DELIVERED" &&
      o.status !== "COMPLETED",
    "Không thể giải phóng tồn kho của giao dịch đã hoàn tất.",
  );
  for (const item of o.items) {
    const p = s.products.find((p) => p.id === item.product)!;
    if (o.reservation === "ACTIVE" || o.reservation === "VERIFYING")
      p.reserved = Math.max(0, p.reserved - item.quantity);
    else if (o.reservation === "COMMITTED")
      p.allocated = Math.max(0, p.allocated - item.quantity);
  }
  if (o.auction) {
    const a = s.auctions.find((x) => x.id === o.auction);
    if (a) a.reservation = "RELEASED";
  }
  o.reservation = "RELEASED";
}
function commit(s: State, o: Order) {
  if (o.reservation === "COMMITTED") return;
  ensure(
    o.reservation === "ACTIVE" || o.reservation === "VERIFYING",
    "Reservation không còn hợp lệ.",
  );
  for (const item of o.items) {
    const p = s.products.find((p) => p.id === item.product)!;
    p.reserved -= item.quantity;
    p.allocated += item.quantity;
  }
  o.reservation = "COMMITTED";
}
function paid(s: State, o: Order, now: number) {
  if (o.payment === "PAID") return;
  ensure(
    o.status !== "CANCELLED" && o.reservation !== "EXPIRED",
    "Thanh toán đến trễ cần đối soát, không tự lấy lại tồn kho.",
  );
  commit(s, o);
  o.payment = "PAID";
  o.status = "AWAITING_SELLER";
  o.awaitingAt = now;
  log(s, now, "PAYMENT_PAID", o.id);
}
function returnDeposit(
  s: State,
  auction: string,
  winner: string | undefined,
  now: number,
) {
  for (const d of s.deposits.filter(
    (d) => d.auction === auction && d.buyer !== winner && d.status === "LOCKED",
  )) {
    d.status = "RETURNED";
    ledger(s, d.buyer, d.amount, "DEPOSIT_RETURN", auction, now);
  }
}
function close(
  s: State,
  a: Auction,
  now: number,
  buyer?: string,
  price?: number,
  closingActor = s.session ?? "SYSTEM",
) {
  const last = a.bids.at(-1);
  const winner =
    buyer ?? (last && last.amount >= a.reserve ? last.buyer : undefined);
  a.status = winner ? "SOLD" : "UNSOLD";
  a.winner = winner;
  a.finalPrice = price ?? last?.amount;
  a.payBy = winner ? now + DAY : undefined;
  if (!winner) releaseAuctionStock(s, a);
  returnDeposit(s, a.id, winner, now);
  log(s, now, "AUCTION_CLOSE", a.id, a.status, closingActor);
}
function refund(s: State, o: Order, now: number, fail = false) {
  ensure(o.payment === "PAID", "Đơn chưa thu tiền, không phát sinh hoàn tiền.");
  ensure(
    o.status === "CANCELLED" || o.returns === "RECEIVED",
    "Chưa đủ điều kiện hoàn tiền.",
  );
  ensure(
    o.settlement !== "SETTLED",
    "Khoản tiền đã giải ngân cần xử lý tranh chấp riêng.",
  );
  let r = s.refunds.find((r) => r.order === o.id);
  if (r?.status === "REFUNDED_SIMULATED") return;
  if (!r) {
    r = {
      id: id(),
      order: o.id,
      payment: o.attempts.find((a) => a.status === "PAID")?.id ?? `COD-${o.id}`,
      amount: o.total,
      reason: o.cancelReason ?? o.returnReason ?? "Hủy hợp lệ",
      status: "REFUND_PENDING",
      created: now,
      processedBy: s.session ?? "SYSTEM",
      idempotencyKey: `refund-${o.id}`,
    };
    s.refunds.unshift(r);
  }
  r.status = fail ? "REFUND_FAILED" : "REFUNDED_SIMULATED";
  r.completed = fail ? undefined : now;
  o.settlement = "VOID";
  log(s, now, "REFUND_SIMULATED", o.id, r.status);
}
export function tick(s: State, now: number) {
  for (const o of s.orders) {
    if (
      o.expires &&
      now >= o.expires &&
      (o.reservation === "ACTIVE" || o.reservation === "VERIFYING") &&
      o.payment !== "PAID"
    ) {
      if (o.attempts.some((a) => a.status === "PENDING")) {
        o.reservation = "VERIFYING";
        continue;
      }
      release(s, o);
      o.reservation = "EXPIRED";
      o.status = "CANCELLED";
      o.settlement = "VOID";
      log(s, now, "RESERVATION_EXPIRED", o.id, "", "SYSTEM");
    }
    if (
      o.status === "AWAITING_SELLER" &&
      o.awaitingAt !== undefined &&
      now >= o.awaitingAt + 30 * MINUTE &&
      o.cancellation !== "PENDING" &&
      o.sellerCancel?.status !== "PENDING"
    ) {
      o.status = "CONFIRMED";
      o.confirmedAt = o.awaitingAt + 30 * MINUTE;
      o.confirmedBy = "SYSTEM";
      log(s, now, "AUTO_CONFIRM", o.id, "", "SYSTEM");
    }
    if (
      o.status === "CONFIRMED" &&
      o.confirmedAt !== undefined &&
      !["HANDED_OVER", "DELIVERED", "DELIVERY_FAILED"].includes(o.shipping)
    ) {
      const nexusCustody =
        !!o.auction &&
        isVerifiedNexusCustody(
          s.products.find((p) => p.id === o.items[0].product),
        );
      if (!o.slaWarnedAt && now >= o.confirmedAt + 2 * DAY) {
        o.slaWarnedAt = o.confirmedAt + 2 * DAY;
        log(
          s,
          o.slaWarnedAt,
          "SLA_WARNING_48H",
          o.id,
          nexusCustody
            ? "Đơn kho Nexus quá 48h chưa bàn giao GHN"
            : "Đơn Seller quá 48h chưa bàn giao GHN",
          "SYSTEM",
        );
      }
      if (!o.slaBreachedAt && now >= o.confirmedAt + 3 * DAY) {
        o.slaBreachedAt = o.confirmedAt + 3 * DAY;
        log(
          s,
          o.slaBreachedAt,
          "SLA_BREACH_72H",
          o.id,
          nexusCustody
            ? "Đơn kho Nexus quá hạn 72h bàn giao GHN"
            : "Đơn Seller quá hạn 72h bàn giao GHN",
          "SYSTEM",
        );
      }
    }
    if (
      o.shipping === "DELIVERED" &&
      o.deliveredAt !== undefined &&
      now >= o.deliveredAt + 7 * DAY &&
      o.returns !== "PENDING" &&
      o.returns !== "APPROVED" &&
      o.returns !== "RECEIVED" &&
      o.settlement === "HELD" &&
      o.payment === "PAID"
    ) {
      o.settlement = "SETTLED";
      o.status = "COMPLETED";
      ledger(s, o.seller, o.total, "SETTLEMENT", o.id, now);
      const b = s.users.find((u) => u.id === o.buyer),
        seller = s.users.find((u) => u.id === o.seller);
      if (b) b.buyerScore += 2;
      if (seller) seller.sellerScore += 2;
      log(s, now, "SETTLED", o.id, "", "SYSTEM");
    }
  }
  for (const a of s.auctions) {
    if (a.status === "SCHEDULED" && now >= a.opens) {
      a.status = "LIVE";
      log(s, now, "AUCTION_OPEN", a.id, "Phiên bắt đầu", "SYSTEM");
    }
    if (a.status === "LIVE" && now >= a.ends)
      close(s, a, a.ends, undefined, undefined, "SYSTEM");
  }
}

/** Pure transactional mock reducer: failed commands never mutate the persisted state. */
export function execute(
  previous: State,
  c: Command,
  wallNow = Date.now(),
): { state: State; result?: string } {
  const s = structuredClone(previous);
  let now = wallNow + s.offset;
  tick(s, now);
  let result: string | undefined;
  if (c.type === "tick") return { state: s };
  if (c.type === "login") {
    const u = s.users.find(
      (u) =>
        u.email.toLowerCase() === c.email.trim().toLowerCase() &&
        u.password === c.password,
    );
    ensure(
      u?.active,
      "Email hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.",
    );
    ensure(u.verified, "Vui lòng xác minh OTP trước khi đăng nhập.");
    const roles = u.roles?.length ? u.roles : [u.role];
    if (c.portal === "INTERNAL") {
      ensure(roles.includes("STAFF") || roles.includes("ADMIN"), "Tài khoản không thuộc Cổng Nội bộ.");
    } else if (c.portal === "SELLER") {
      ensure(roles.includes("SELLER"), "Tài khoản không thuộc Cổng Người bán.");
    } else if (c.portal === "BUYER") {
      ensure(!roles.includes("SELLER") || roles.includes("BUYER"), "Tài khoản không thuộc Cổng Người mua.");
    }
    s.session = u.id;
    log(s, now, "LOGIN", u.id);
    return { state: s };
  }
  if (c.type === "logout") {
    s.session = null;
    return { state: s };
  }
  if (c.type === "register") {
    const cleanEmail = c.email.trim().toLowerCase();
    ensure(
      c.name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail),
      "Nhập tên và email hợp lệ.",
    );
    ensure(c.password.length >= 8, "Mật khẩu demo cần ít nhất 8 ký tự.");
    ensure(
      !s.users.some((u) => u.email.toLowerCase() === cleanEmail),
      "Email đã được đăng ký.",
    );
    s.users.push({
      id: id(),
      name: c.name.trim(),
      email: cleanEmail,
      password: c.password,
      role: "BUYER",
      verified: false,
      identity: "NONE",
      active: true,
      buyerScore: 100,
      sellerScore: 100,
      otp: c.otp ?? "123456",
      otpExpires: now + 5 * MINUTE,
    });
    return { state: s };
  }
  if (c.type === "verify" || c.type === "resend") {
    const cleanEmail = c.email.trim().toLowerCase();
    const u = s.users.find((u) => u.email.toLowerCase() === cleanEmail);
    ensure(u && !u.verified, "Không tìm thấy hồ sơ chờ xác minh.");
    if (c.type === "resend") {
      u.otp = c.otp ?? (u.otp === "123456" ? "654321" : "123456");
      u.otpExpires = now + 5 * MINUTE;
    } else {
      ensure(
        u.otp === c.otp.trim() && now < (u.otpExpires ?? 0),
        "OTP sai hoặc đã hết hạn.",
      );
      u.verified = true;
      delete u.otp;
      delete u.otpExpires;
    }
    return { state: s };
  }
  const u = actor(s);
  switch (c.type) {
    case "identity":
      ensure(
        u.role === "BUYER" && u.identity === "NONE",
        "Hồ sơ xác minh đã gửi hoặc tài khoản không hợp lệ.",
      );
      ensure(
        c.fullName?.trim() &&
          c.address?.trim() &&
          c.document?.trim() &&
          c.evidence?.startsWith("data:image/"),
        "Cần họ tên, địa chỉ, mã giấy tờ demo và ảnh chứng cứ demo.",
      );
      u.identityProfile = {
        fullName: c.fullName.trim(),
        address: c.address.trim(),
        document: c.document.trim(),
        evidence: c.evidence,
        submitted: now,
      };
      u.identity = "PENDING";
      log(s, now, "IDENTITY_SUBMITTED", u.id);
      break;
    case "identityReview": {
      actor(s, ["STAFF"]);
      const subject = s.users.find((u) => u.id === c.user);
      ensure(subject?.identity === "PENDING", "Hồ sơ không chờ duyệt.");
      ensure(c.reason?.trim(), "Cần lý do quyết định xác minh.");
      ensure(
        !c.approve || subject.identityProfile?.evidence,
        "Thiếu hồ sơ chứng cứ, hãy trả hồ sơ để bổ sung.",
      );
      if (subject.identityProfile) subject.identityProfile.reason = c.reason;
      subject.identity = c.approve ? "VERIFIED" : "NONE";
      if (c.approve) subject.role = "SELLER";
      log(s, now, "IDENTITY_REVIEW", subject.id, c.reason);
      break;
    }
    case "notificationRead": {
      const n = s.notifications?.find((n) => n.id === c.id && n.user === u.id);
      ensure(n, "Không có quyền với thông báo.");
      n.read = true;
      break;
    }
    case "sellerCancel": {
      actor(s, ["SELLER"]);
      const o = order(s, c.order, u, "seller");
      ensure(
        ["AWAITING_SELLER", "CONFIRMED"].includes(o.status) &&
          !["HANDED_OVER", "DELIVERED", "DELIVERY_FAILED"].includes(
            o.shipping,
          ) &&
          o.cancellation !== "PENDING" &&
          o.sellerCancel?.status !== "PENDING" &&
          c.reason.trim(),
        "Đơn không còn đủ điều kiện hoặc thiếu lý do.",
      );
      o.sellerCancel = { status: "PENDING", reason: c.reason };
      log(s, now, "SELLER_CANCEL_REQUEST", o.id, c.reason);
      break;
    }
    case "sellerCancelReview": {
      actor(s, ["STAFF"]);
      const o = order(s, c.order, u, "staff");
      ensure(
        o.sellerCancel?.status === "PENDING" &&
          c.reason.trim() &&
          ["AWAITING_SELLER", "CONFIRMED"].includes(o.status) &&
          !["HANDED_OVER", "DELIVERED", "DELIVERY_FAILED"].includes(
            o.shipping,
          ),
        "Yêu cầu không hợp lệ.",
      );
      ensure(
        !o.attempts.some((a) => a.status === "PENDING"),
        "Cần đối soát trước.",
      );
      o.sellerCancel.status = c.approve ? "APPROVED" : "REJECTED";
      o.sellerCancel.decision = c.reason;
      if (c.approve) {
        o.status = "CANCELLED";
        o.cancelReason = o.sellerCancel.reason;
        release(s, o);
        o.settlement = "VOID";
        if (o.payment === "PAID") refund(s, o, now);
      }
      log(s, now, "SELLER_CANCEL_REVIEW", o.id, c.reason);
      break;
    }
    case "returnSend": {
      actor(s, ["BUYER", "SELLER"]);
      const o = order(s, c.order, u, "buyer");
      ensure(
        o.returns === "APPROVED" &&
          !o.returnShipment &&
          c.carrier.trim() &&
          c.tracking.trim() &&
          c.evidence.startsWith("data:image/"),
        "Cần hồ sơ đã duyệt, đơn vị vận chuyển, mã vận đơn và ảnh gửi trả.",
      );
      o.returnShipment = {
        carrier: c.carrier,
        tracking: c.tracking,
        evidence: c.evidence,
        sentAt: now,
      };
      log(s, now, "RETURN_SENT", o.id, c.tracking);
      break;
    }
    case "reputationCase": {
      actor(s, ["STAFF"]);
      ensure(
        s.users.some((x) => x.id === c.user) &&
          c.reason.trim() &&
          c.evidence.trim(),
        "Cần tài khoản, lý do và chứng cứ.",
      );
      const related = s.orders.find(
        (o) =>
          o.id === c.reference &&
          (c.role === "BUYER" ? o.buyer : o.seller) === c.user,
      );
      ensure(related, "Cần tham chiếu đơn hàng của đúng bên chịu trách nhiệm.");
      ensure(
        c.severity !== "CANCELLATION" ||
          (related.status === "CANCELLED" &&
            related.cancellation !== "APPROVED"),
        "Chỉ xét hủy không chính đáng trên đơn đã hủy; không phạt yêu cầu Buyer đã được chấp thuận hợp lệ.",
      );
      ensure(
        !s.reputationCases?.some(
          (x) =>
            x.user === c.user &&
            x.reference === c.reference &&
            x.status !== "REJECTED",
        ),
        "Đã có hồ sơ xử lý cho giao dịch này.",
      );
      ensure(
        !s.audit.some(
          (x) =>
            ["SLA_SELLER_CANCELLED", "WINNER_DEFAULT"].includes(x.action) &&
            (x.reference === c.reference || x.reference === related.auction),
        ),
        "Giao dịch đã có xử lý phạt; không phạt trùng.",
      );
      (s.reputationCases ??= []).unshift({
        ...c,
        id: id(),
        status: "PENDING",
        createdBy: u.id,
      });
      log(s, now, "REPUTATION_PROPOSED", c.user, c.reason);
      break;
    }
    case "reputationReview": {
      actor(s, ["ADMIN"]);
      const r = s.reputationCases?.find((x) => x.id === c.id);
      ensure(
        r?.status === "PENDING" && c.reason.trim(),
        "Cần hồ sơ chờ duyệt và lý do.",
      );
      r.status = c.approve ? "APPROVED" : "REJECTED";
      r.decision = c.reason;
      if (c.approve) {
        const subject = s.users.find((x) => x.id === r.user)!;
        subject[r.role === "BUYER" ? "buyerScore" : "sellerScore"] -=
          r.severity === "SERIOUS" ? 30 : 10;
      }
      log(s, now, "REPUTATION_REVIEW", r.user, c.reason);
      break;
    }
    case "cart": {
      actor(s, ["BUYER", "SELLER"]);
      const p = s.products.find((p) => p.id === c.product);
      if (c.quantity === 0) {
        delete (s.carts[u.id] ?? {})[c.product];
        break;
      }
      ensure(
        p && p.kind === "FIXED" && p.moderation === "APPROVED" && !p.paused,
        "Sản phẩm chưa sẵn sàng bán.",
      );
      ensure(p.seller !== u.id, "Không được mua sản phẩm của chính mình.");
      ensure(
        Number.isInteger(c.quantity) &&
          c.quantity >= 0 &&
          c.quantity <= available(p),
        "Số lượng vượt tồn kho khả dụng.",
      );
      s.carts[u.id] ??= {};
      if (c.quantity === 0) delete s.carts[u.id][p.id];
      else s.carts[u.id][p.id] = c.quantity;
      break;
    }
    case "checkout": {
      actor(s, ["BUYER", "SELLER"]);
      const key = `checkout-${u.id}-${c.key}`;
      if (s.keys[key]) {
        result = s.keys[key];
        break;
      }
      ensure(
        c.recipient.trim() && c.address.trim() && /^0\d{9}$/.test(c.phone),
        "Nhập người nhận, địa chỉ và số điện thoại Việt Nam 10 số.",
      );
      const entries: [string, number][] = c.directItem
        ? [[c.directItem.product, c.directItem.quantity]]
        : Object.entries(s.carts[u.id] ?? {});
      ensure(entries.length, "Giỏ hàng trống.");
      const items = entries.map(([key, q]) => {
        const p = s.products.find((p) => p.id === key);
        ensure(
          p &&
            p.kind === "FIXED" &&
            !p.paused &&
            p.moderation === "APPROVED" &&
            Number.isSafeInteger(q) &&
            q > 0 &&
            q <= available(p),
          "Có sản phẩm không đủ tồn kho hoặc đã tạm dừng.",
        );
        ensure(p.seller !== u.id, "Không được mua sản phẩm của chính mình.");
        return {
          product: p.id,
          name: p.name,
          quantity: q,
          price: p.price,
          image: p.image,
        };
      });
      const sellers = new Set(
        items.map((i) => s.products.find((p) => p.id === i.product)!.seller),
      );
      ensure(
        sellers.size === 1,
        "Checkout nhiều Seller chưa chốt chính sách. Vui lòng tạo đơn riêng từng Seller.",
      );
      const o: Order = {
        id: `NX-${id()}`,
        buyer: u.id,
        seller: [...sellers][0],
        items,
        total: items.reduce((n, i) => n + i.price * i.quantity, 0),
        recipient: c.recipient,
        address: c.address,
        phone: c.phone,
        method: c.method,
        status: c.method === "COD" ? "AWAITING_SELLER" : "PAYMENT_PENDING",
        payment: "UNPAID",
        reservation: c.method === "COD" ? "COMMITTED" : "ACTIVE",
        created: now,
        awaitingAt: c.method === "COD" ? now : undefined,
        expires: c.method === "VNPAY" ? now + 15 * MINUTE : undefined,
        shipping: "NONE",
        cancellation: "NONE",
        returns: "NONE",
        settlement: "HELD",
        attempts: [],
      };
      for (const i of items) {
        const p = s.products.find((p) => p.id === i.product)!;
        if (c.method === "VNPAY") p.reserved += i.quantity;
        else p.allocated += i.quantity;
      }
      s.orders.unshift(o);
      if (!c.directItem) s.carts[u.id] = {};
      s.keys[key] = o.id;
      result = o.id;
      log(s, now, "ORDER_CREATED", o.id);
      break;
    }
    case "payment": {
      actor(s, ["BUYER", "SELLER"]);
      const o = order(s, c.order, u, "buyer");
      ensure(o.method === "VNPAY", "Đơn này thanh toán COD.");
      if (o.payment === "PAID") {
        result = o.id;
        break;
      }
      ensure(
        o.cancellation !== "PENDING",
        "Đơn đang có yêu cầu hủy chờ xử lý.",
      );
      ensure(
        o.reservation === "ACTIVE" && now < (o.expires ?? 0),
        "Reservation đã hết hạn hoặc đang đối soát.",
      );
      const key = `payment-${o.id}-${c.key}`;
      if (s.keys[key]) break;
      ensure(
        !o.attempts.some((a) => a.status === "PENDING"),
        "Có attempt chưa rõ kết quả, cần đối soát trước khi retry.",
      );
      o.attempts.push({ id: id(), at: now, status: c.result });
      o.payment = c.result;
      if (c.result === "PAID") {
        o.payment = "UNPAID";
        paid(s, o, now);
      }
      s.keys[key] = o.id;
      log(s, now, "PAYMENT_ATTEMPT", o.id, c.result);
      break;
    }
    case "reconcile": {
      actor(s, ["STAFF"]);
      const o = order(s, c.order, u, "staff");
      ensure(
        o.attempts.some((a) => a.status === "PENDING"),
        "Không có attempt cần đối soát.",
      );
      for (const a of o.attempts)
        if (a.status === "PENDING") a.status = c.result;
      o.payment = c.result === "PAID" ? "UNPAID" : "FAILED";
      if (c.result === "PAID") paid(s, o, now);
      tick(s, now);
      log(s, now, "RECONCILE", o.id, c.result);
      break;
    }
    case "confirm": {
      actor(s, ["SELLER"]);
      const o = order(s, c.order, u, "seller");
      ensure(
        o.status === "AWAITING_SELLER" &&
          o.cancellation !== "PENDING" &&
          o.sellerCancel?.status !== "PENDING",
        "Đơn không chờ xác nhận hoặc đang yêu cầu hủy.",
      );
      o.status = "CONFIRMED";
      o.confirmedAt = now;
      o.confirmedBy = "SELLER";
      log(s, now, "SELLER_CONFIRMED", o.id);
      break;
    }
    case "rejectOrder": {
      actor(s, ["SELLER"]);
      const o = order(s, c.order, u, "seller");
      ensure(
        o.status === "AWAITING_SELLER" &&
          o.cancellation !== "PENDING" &&
          o.sellerCancel?.status !== "PENDING" &&
          c.reason.trim(),
        "Chỉ từ chối đơn đang chờ xác nhận, cần lý do.",
      );
      o.status = "CANCELLED";
      o.cancelReason = c.reason;
      release(s, o);
      o.settlement = "VOID";
      if (o.payment === "PAID") refund(s, o, now);
      log(s, now, "SELLER_REJECTED", o.id, c.reason);
      break;
    }
    case "slaReview": {
      actor(s, ["STAFF"]);
      const o = order(s, c.order, u, "staff");
      ensure(
        o.status === "CONFIRMED" &&
          o.confirmedAt !== undefined &&
          now >= o.confirmedAt + 3 * DAY &&
          !["HANDED_OVER", "DELIVERED", "DELIVERY_FAILED"].includes(
            o.shipping,
          ) &&
          c.reason.trim(),
        "Chưa đủ điều kiện SLA 72 giờ hoặc thiếu lý do.",
      );
      if (c.cause === "PROVIDER") {
        log(s, now, "SLA_PROVIDER_REVIEW", o.id, c.reason);
        break;
      }
      const nexus =
        !!o.auction &&
        isVerifiedNexusCustody(
          s.products.find((p) => p.id === o.items[0].product),
        );
      ensure(
        c.cause === (nexus ? "NEXUS" : "SELLER"),
        "Phải xác định đúng bên giữ hàng; không phạt Seller khi Nexus giữ hàng.",
      );
      o.status = "CANCELLED";
      o.cancelReason = c.reason;
      release(s, o);
      o.settlement = "VOID";
      if (!nexus) s.users.find((u) => u.id === o.seller)!.sellerScore -= 20;
      if (o.payment === "PAID") refund(s, o, now);
      log(s, now, "SLA_SELLER_CANCELLED", o.id, c.reason);
      break;
    }
    case "cancelRequest": {
      actor(s, ["BUYER", "SELLER"]);
      const o = order(s, c.order, u, "buyer");
      ensure(
        ["AWAITING_SELLER", "CONFIRMED", "PAYMENT_PENDING"].includes(
          o.status,
        ) &&
          !["HANDED_OVER", "DELIVERED", "DELIVERY_FAILED"].includes(
            o.shipping,
          ) &&
          o.cancellation !== "PENDING" &&
          o.sellerCancel?.status !== "PENDING",
        "Không thể yêu cầu hủy sau bàn giao hoặc đơn đã đóng.",
      );
      ensure(c.reason.trim(), "Cần lý do hủy.");
      o.cancellation = "PENDING";
      o.cancelReason = c.reason;
      log(s, now, "CANCEL_REQUEST", o.id, c.reason);
      break;
    }
    case "cancelReview": {
      actor(s, ["SELLER"]);
      const o = order(s, c.order, u, "seller");
      ensure(
        o.cancellation === "PENDING" &&
          !["HANDED_OVER", "DELIVERED", "DELIVERY_FAILED"].includes(
            o.shipping,
          ),
        "Yêu cầu không còn hợp lệ.",
      );
      ensure(c.reason.trim(), "Cần ghi lý do quyết định.");
      ensure(
        !o.attempts.some((a) => a.status === "PENDING"),
        "Cần Staff đối soát attempt chưa rõ trước khi hủy.",
      );
      o.cancellation = c.approve ? "APPROVED" : "REJECTED";
      if (c.approve) {
        o.status = "CANCELLED";
        release(s, o);
        o.settlement = "VOID";
        if (o.payment === "PAID") refund(s, o, now);
      }
      log(s, now, "CANCEL_REVIEW", o.id, c.reason);
      break;
    }
    case "shipping": {
      actor(s, ["SELLER", "STAFF"]);
      const o = s.orders.find((o) => o.id === c.order);
      ensure(o, "Không tìm thấy đơn hàng.");
      const p = o.auction
        ? s.products.find((p) => p.id === o.items[0].product)
        : undefined;
      ensure(
        !p || p.custodyStatus !== "REQUESTED",
        "Cần Staff xác minh đã nhận hàng ký gửi tại kho Nexus trước khi vận chuyển.",
      );
      const nexusCustody = !!o.auction && isVerifiedNexusCustody(p);
      ensure(
        nexusCustody
          ? u.role === "STAFF"
          : u.role === "SELLER" && o.seller === u.id,
        "Bàn giao phải do bên đang giữ hàng thực hiện.",
      );
      ensure(
        o.cancellation !== "PENDING" && o.sellerCancel?.status !== "PENDING",
        "Cần xử lý yêu cầu hủy trước.",
      );
      if (c.step === "LABEL_CREATED") {
        ensure(
          o.status === "CONFIRMED" && o.shipping === "NONE",
          "Đơn cần xác nhận trước khi tạo vận đơn.",
        );
        o.tracking = `GHN-MOCK-${id()}`;
        o.labelCreatedAt = now;
      } else if (c.step === "HANDED_OVER") {
        ensure(
          o.shipping === "LABEL_CREATED" && o.status === "CONFIRMED",
          "Chưa có vận đơn.",
        );
        o.status = "SHIPPING";
        o.handedOverAt = now;
      } else {
        ensure(o.shipping === "HANDED_OVER", "GHN chưa nhận hàng.");
        o.status = "DELIVERED";
        o.deliveredAt = now;
        for (const item of o.items) {
          const product = s.products.find((p) => p.id === item.product)!;
          product.allocated = Math.max(0, product.allocated - item.quantity);
          product.sold += item.quantity;
        }
        if (o.method === "COD") o.payment = "PAID";
      }
      o.shipping = c.step;
      log(s, now, "GHN_MOCK", o.id, c.step);
      break;
    }
    case "deliveryIssue": {
      actor(s, ["SELLER", "STAFF"]);
      const o = s.orders.find((o) => o.id === c.order);
      ensure(o, "Không tìm thấy đơn hàng.");
      const p = o.auction
        ? s.products.find((p) => p.id === o.items[0].product)
        : undefined;
      const nexusCustody = !!o.auction && isVerifiedNexusCustody(p);
      ensure(
        u.role === "STAFF" ||
          (!nexusCustody && u.role === "SELLER" && o.seller === u.id),
        "Chỉ Staff hoặc bên phụ trách vận chuyển mới được ghi nhận sự cố giao hàng.",
      );
      ensure(
        o.shipping === "HANDED_OVER" &&
          o.status === "SHIPPING" &&
          c.note.trim(),
        "Chỉ ghi nhận giao hàng thất bại cho đơn đã bàn giao GHN chưa hoàn tất và cần ghi chú.",
      );
      o.shipping = "DELIVERY_FAILED";
      o.deliveryIssue = {
        reason: c.reason,
        note: c.note.trim(),
        at: now,
      };
      o.settlement = "BLOCKED";
      if (o.method === "COD") o.payment = "UNPAID";
      log(
        s,
        now,
        "DELIVERY_FAILED",
        o.id,
        `${c.reason}: ${c.note.trim()}`,
      );
      break;
    }
    case "returnRequest": {
      actor(s, ["BUYER", "SELLER"]);
      const o = order(s, c.order, u, "buyer");
      ensure(
        o.shipping === "DELIVERED" &&
          o.deliveredAt !== undefined &&
          now <= o.deliveredAt + 7 * DAY &&
          o.returns === "NONE" &&
          o.settlement !== "SETTLED",
        "Yêu cầu ngoài hạn 7 ngày hoặc đã có hồ sơ.",
      );
      ensure(
        [
          "Sai hàng",
          "Sai mô tả hoặc tình trạng",
          "Hư hỏng",
          "Thiếu hàng hoặc phụ kiện",
        ].includes(c.reason) &&
          c.description.trim() &&
          c.evidence.startsWith("data:image/"),
        "Chọn lý do hợp lệ, mô tả sự cố và tải ảnh chứng cứ.",
      );
      o.returns = "PENDING";
      o.returnReason = c.reason;
      o.returnDescription = c.description;
      o.evidence = c.evidence;
      o.settlement = "BLOCKED";
      log(s, now, "RETURN_REQUEST", o.id, c.reason);
      break;
    }
    case "returnReview": {
      actor(s, ["STAFF"]);
      const o = order(s, c.order, u, "staff");
      ensure(
        o.returns === "PENDING" && c.reason.trim(),
        "Cần hồ sơ chờ duyệt và lý do quyết định.",
      );
      o.returns = c.approve ? "APPROVED" : "REJECTED";
      o.returnDecision = c.reason.trim();
      o.settlement = c.approve ? "BLOCKED" : "HELD";
      if (!c.approve) tick(s, now);
      log(s, now, "RETURN_REVIEW", o.id, c.reason);
      break;
    }
    case "returnReceived": {
      actor(s, ["STAFF", "SELLER"]);
      const o = s.orders.find((x) => x.id === c.order);
      ensure(o, "Không tìm thấy đơn hàng.");
      const isWarehouseCustody = o.items.some((it) => {
        const prod = s.products.find((p) => p.id === it.product);
        return prod?.custody === "NEXUS" || prod?.requestedCustody === "NEXUS";
      });
      if (isWarehouseCustody) {
        ensure(u.role === "STAFF", "Hàng ký gửi tại kho do nhân viên vận hành xác nhận nhận hàng hoàn.");
      } else {
        ensure(
          u.role === "STAFF" || o.seller === u.id,
          "Không có quyền xác nhận nhận hàng hoàn cho đơn này.",
        );
      }
      ensure(
        o.returns === "APPROVED" && !!o.returnShipment,
        "Chỉ xác nhận nhận hàng trả đã được duyệt.",
      );
      o.returns = "RECEIVED";
      refund(s, o, now);
      log(s, now, "RETURN_RECEIVED", o.id);
      break;
    }
    case "refund": {
      actor(s, ["STAFF"]);
      refund(s, order(s, c.order, u, "staff"), now, c.fail);
      break;
    }
    case "topup":
      actor(s, ["BUYER", "SELLER"]);
      ensure(
        Number.isSafeInteger(c.amount) && c.amount > 0 && c.amount <= 100000000,
        "Số tiền demo phải từ 1 đến 100.000.000đ.",
      );
      ledger(s, u.id, c.amount, "TOPUP", "Nạp mô phỏng", now);
      log(s, now, "TOPUP_MOCK", u.id);
      break;
    case "deposit": {
      actor(s, ["BUYER", "SELLER"]);
      const a = s.auctions.find((a) => a.id === c.auction);
      ensure(a && a.status === "LIVE", "Phiên chưa mở hoặc đã đóng.");
      ensure(
        s.products.find((p) => p.id === a.product)?.seller !== u.id,
        "Không được đấu giá hàng của mình.",
      );
      if (
        s.deposits.some(
          (d) =>
            d.auction === a.id && d.buyer === u.id && d.status === "LOCKED",
        )
      )
        break;
      const amount = a.start * 0.1;
      ensure(
        balance(s, u.id) >= amount,
        "Ví không đủ Available Balance để đặt cọc.",
      );
      s.deposits.push({
        id: id(),
        auction: a.id,
        buyer: u.id,
        amount,
        status: "LOCKED",
      });
      ledger(s, u.id, -amount, "DEPOSIT_LOCK", a.id, now);
      log(s, now, "DEPOSIT_LOCK", a.id);
      break;
    }
    case "bid": {
      actor(s, ["BUYER", "SELLER"]);
      const key = `bid-${u.id}-${c.key}`;
      if (s.keys[key]) break;
      const a = s.auctions.find((a) => a.id === c.auction);
      ensure(
        a && a.status === "LIVE" && now < a.ends && now >= a.opens,
        "Phiên không mở.",
      );
      ensure(
        s.products.find((p) => p.id === a.product)?.seller !== u.id,
        "Không được đấu giá hàng của mình.",
      );
      ensure(
        s.deposits.some(
          (d) =>
            d.auction === a.id && d.buyer === u.id && d.status === "LOCKED",
        ),
        "Cần đặt cọc trước khi Bid.",
      );
      ensure(
        Number.isSafeInteger(c.amount) && c.amount > 0,
        "Giá Bid phải là số tiền hợp lệ.",
      );
      const normalized = Math.floor(c.amount / bidUnit(a)) * bidUnit(a);
      ensure(
        normalized >= minimumBid(a),
        "Giá Bid sau làm tròn xuống thấp hơn tối thiểu.",
      );
      ensure(
        !a.buyNow || c.amount < a.buyNow,
        "Giá đạt Buy Now; vui lòng dùng xác nhận Mua ngay riêng.",
      );
      ensure(a.bids.at(-1)?.buyer !== u.id, "Bạn đang dẫn đầu.");
      a.bids.push({ id: id(), buyer: u.id, amount: normalized, at: now });
      if (a.ends - now <= 10 * MINUTE) a.ends += 3 * MINUTE;
      s.keys[key] = a.id;
      log(s, now, "MANUAL_BID", a.id, String(normalized));
      break;
    }
    case "buyNow": {
      actor(s, ["BUYER", "SELLER"]);
      const a = s.auctions.find((a) => a.id === c.auction);
      ensure(
        a &&
          a.status === "LIVE" &&
          now >= a.opens &&
          now < a.ends &&
          a.buyNow &&
          c.confirmed,
        "Buy Now cần giá mua ngay và xác nhận riêng.",
      );
      ensure(
        s.products.find((p) => p.id === a.product)?.seller !== u.id,
        "Không được mua hàng đấu giá của mình.",
      );
      ensure(
        s.deposits.some(
          (d) =>
            d.auction === a.id && d.buyer === u.id && d.status === "LOCKED",
        ),
        "Cần đặt cọc trước khi Buy Now.",
      );
      close(s, a, now, u.id, a.buyNow);
      break;
    }
    case "winnerReconcile":
    case "winnerPay": {
      const reconciliation = c.type === "winnerReconcile";
      actor(s, reconciliation ? ["STAFF"] : ["BUYER", "SELLER"]);
      const a = s.auctions.find((a) => a.id === c.auction);
      ensure(
        a?.status === "SOLD" &&
          (reconciliation || a.winner === u.id) &&
          !a.paid &&
          (reconciliation || now <= (a.payBy ?? 0)),
        "Không phải Winner, đã thanh toán hoặc quá hạn 24 giờ.",
      );
      const pending = a.paymentAttempts?.find((x) => x.status === "PENDING");
      ensure(
        reconciliation ? !!pending : !pending,
        "Attempt chưa rõ cần Staff đối soát trước khi retry.",
      );
      const address = reconciliation ? a.paymentAddress! : c;
      ensure(
        address?.address.trim() &&
          address.recipient.trim() &&
          /^0\d{9}$/.test(address.phone),
        "Cần địa chỉ, người nhận và số điện thoại hợp lệ.",
      );
      if (!reconciliation)
        a.paymentAddress = {
          address: address.address,
          recipient: address.recipient,
          phone: address.phone,
        };
      const outcome = c.result ?? "PAID";
      if (reconciliation) pending!.status = outcome;
      else
        (a.paymentAttempts ??= []).push({ id: id(), at: now, status: outcome });
      log(s, now, "WINNER_PAYMENT", a.id, outcome);
      if (outcome !== "PAID") break;
      const d = s.deposits.find(
        (d) =>
          d.auction === a.id && d.buyer === a.winner && d.status === "LOCKED",
      );
      ensure(d, "Không có cọc hợp lệ.");
      d.status = "APPLIED";
      ledger(s, a.winner!, 0, "DEPOSIT_APPLIED", a.id, now);
      a.paid = true;
      commitAuctionStock(s, a);
      const p = s.products.find((p) => p.id === a.product)!;
      const o: Order = {
        id: `NX-${id()}`,
        buyer: a.winner!,
        seller: p.seller,
        items: [
          {
            product: p.id,
            name: p.name,
            price: a.finalPrice!,
            quantity: 1,
            image: p.image,
          },
        ],
        total: a.finalPrice!,
        depositCredit: d.amount,
        address: address.address,
        recipient: address.recipient,
        phone: address.phone,
        method: "VNPAY",
        status: "CONFIRMED",
        payment: "PAID",
        reservation: "COMMITTED",
        created: now,
        confirmedAt: now,
        confirmedBy: "SYSTEM",
        shipping: "NONE",
        cancellation: "NONE",
        returns: "NONE",
        settlement: "HELD",
        attempts: structuredClone(a.paymentAttempts ?? []),
        auction: a.id,
      };
      s.orders.unshift(o);
      a.order = o.id;
      result = o.id;
      log(s, now, "WINNER_PAID_MOCK", a.id, String(a.finalPrice! - d.amount));
      break;
    }
    case "defaultReview": {
      actor(s, ["STAFF"]);
      const a = s.auctions.find((a) => a.id === c.auction);
      ensure(
        a?.status === "SOLD" && !a.paid && now > (a.payBy ?? Infinity),
        "Chưa đủ điều kiện xác định quá hạn.",
      );
      ensure(
        !a.paymentAttempts?.some((x) => x.status === "PENDING"),
        "Cần đối soát thanh toán chưa rõ trước khi xác định default.",
      );
      a.defaultCause = c.cause;
      if (c.note?.trim()) a.defaultNote = c.note.trim();
      if (c.cause === "PROVIDER") {
        log(
          s,
          now,
          "DEFAULT_PROVIDER_REVIEW",
          a.id,
          c.note?.trim() || "Không phạt Buyer; cần quyết định xử lý tiếp theo.",
        );
        break;
      }
      if (c.cause === "SYSTEM") {
        log(
          s,
          now,
          "DEFAULT_SYSTEM_REVIEW",
          a.id,
          c.note?.trim() || "Lỗi hệ thống Nexus; không phạt Buyer.",
        );
        break;
      }
      if (c.cause === "UNRESOLVED") {
        log(
          s,
          now,
          "DEFAULT_UNRESOLVED_REVIEW",
          a.id,
          c.note?.trim() || "Chưa đủ căn cứ kết luận lỗi Buyer.",
        );
        break;
      }
      a.status = "DEFAULTED";
      const d = s.deposits.find(
        (d) =>
          d.auction === a.id && d.buyer === a.winner && d.status === "LOCKED",
      );
      ensure(d, "Không tìm thấy cọc.");
      d.status = "FORFEITED";
      releaseAuctionStock(s, a);
      const winner = s.users.find((u) => u.id === a.winner)!;
      winner.buyerScore -= 20;
      ledger(
        s,
        s.products.find((p) => p.id === a.product)!.seller,
        d.amount * 0.7,
        "DEFAULT_COMPENSATION",
        a.id,
        now,
      );
      ledger(s, "NEXUS", d.amount * 0.3, "DEFAULT_COMPENSATION", a.id, now);
      log(s, now, "WINNER_DEFAULT", a.id, "BUYER");
      break;
    }
    case "custodyVerify": {
      actor(s, ["STAFF"]);
      const p = s.products.find((p) => p.id === c.product);
      ensure(
        p?.kind === "CONSIGNMENT" &&
          p.requestedCustody === "NEXUS" &&
          p.custodyStatus === "REQUESTED",
        "Hồ sơ không ở trạng thái chờ xác nhận nhận hàng tại kho Nexus.",
      );
      ensure(
        c.note.trim() && (!c.approve || c.evidence.trim()),
        "Cần ghi chú biên bản và bằng chứng bàn giao kho khi xác nhận.",
      );
      ensure(
        !p.consignmentProposal || p.consignmentFeePaid === true,
        "Seller phải thanh toán toàn bộ phí dịch vụ ký gửi trước khi kho tiếp nhận hàng vật lý (BR-FEE-02).",
      );
      p.custodyStatus = c.approve ? "VERIFIED" : "REJECTED";
      p.custody = c.approve ? "NEXUS" : "SELLER";
      p.custodyVerification = {
        verifiedBy: u.id,
        verifiedAt: now,
        evidence: c.evidence.trim(),
        note: c.note.trim(),
      };
      log(
        s,
        now,
        c.approve ? "CUSTODY_VERIFIED" : "CUSTODY_REJECTED",
        p.id,
        c.note.trim(),
      );
      break;
    }
    case "cancelAuction": {
      actor(s, ["STAFF"]);
      const a = s.auctions.find((a) => a.id === c.auction);
      ensure(a && c.reason.trim(), "Cần phiên đấu giá và lý do hủy.");
      if (a.status === "CANCELLED") break;
      ensure(
        ["SCHEDULED", "LIVE"].includes(a.status),
        "Chỉ hủy phiên đấu giá chưa kết thúc (SCHEDULED hoặc LIVE).",
      );
      a.status = "CANCELLED";
      a.cancelReason = c.reason.trim();
      a.cancelledBy = u.id;
      a.cancelledAt = now;
      releaseAuctionStock(s, a);
      returnDeposit(s, a.id, undefined, now);
      log(s, now, "AUCTION_CANCELLED", a.id, c.reason.trim());
      break;
    }
    case "product": {
      actor(s, ["SELLER"]);
      ensure(u.identity === "VERIFIED", "Seller cần xác minh danh tính.");
      const d = c.data;
      ensure(
        d.name.trim() &&
          d.description.trim() &&
          d.image &&
          s.categories.includes(d.category) &&
          Number.isSafeInteger(d.stock) &&
          d.stock > 0,
        "Thiếu tên, ảnh, mô tả, danh mục hoặc số lượng hợp lệ.",
      );
      ensure(
        d.kind !== "CONSIGNMENT" || d.condition.trim(),
        "Hàng ký gửi bắt buộc tình trạng.",
      );
      ensure(
        d.kind !== "FIXED" || (Number.isSafeInteger(d.price) && d.price > 0),
        "Giá bán phải lớn hơn 0.",
      );
      const serial = d.serial?.trim() ? d.serial.trim() : undefined;
      ensure(
        !serial || d.stock === 1,
        "Sản phẩm có số Serial định danh riêng bắt buộc số lượng tồn kho bằng 1.",
      );
      ensure(
        !serial ||
          !s.products.some(
            (x) =>
              x.id !== c.id &&
              x.serial?.toLowerCase() === serial.toLowerCase(),
          ),
        "Số Serial đã tồn tại trên hệ thống.",
      );
      const wantsNexusCustody =
        d.kind === "CONSIGNMENT" && d.custody === "NEXUS";
      if (c.id) {
        const p = s.products.find((p) => p.id === c.id);
        ensure(
          p && p.seller === u.id && p.moderation === "REJECTED",
          "Chỉ sửa hồ sơ bị trả về; chính sách sửa hàng đang bán chưa chốt.",
        );
        Object.assign(p, d, {
          serial,
          requestedCustody: d.kind === "CONSIGNMENT" ? d.custody : "SELLER",
          custody: "SELLER",
          custodyStatus: wantsNexusCustody ? "REQUESTED" : "NONE",
          custodyVerification: undefined,
          moderation: "PENDING",
          note: undefined,
        });
      } else {
        s.products.unshift({
          ...d,
          serial,
          requestedCustody: d.kind === "CONSIGNMENT" ? d.custody : "SELLER",
          custody: "SELLER",
          custodyStatus: wantsNexusCustody ? "REQUESTED" : "NONE",
          id: id(),
          seller: u.id,
          reserved: 0,
          allocated: 0,
          sold: 0,
          moderation: "PENDING",
          paused: false,
        });
      }
      log(s, now, "PRODUCT_SUBMITTED", c.id ?? s.products[0].id);
      break;
    }
    case "pause": {
      actor(s, ["SELLER"]);
      const p = s.products.find((p) => p.id === c.product);
      ensure(
        p &&
          p.seller === u.id &&
          p.kind === "FIXED" &&
          p.moderation === "APPROVED",
        "Chỉ tạm dừng sản phẩm bán trực tiếp đã duyệt của bạn.",
      );
      p.paused = !p.paused;
      log(s, now, "PRODUCT_PAUSE", p.id, String(p.paused));
      break;
    }
    case "moderate": {
      actor(s, ["STAFF"]);
      const p = s.products.find((p) => p.id === c.product);
      ensure(
        p?.moderation === "PENDING" && c.reason.trim(),
        "Cần sản phẩm chờ duyệt và nhận xét.",
      );
      p.moderation = c.approve ? "APPROVED" : "REJECTED";
      p.note = c.reason;
      log(s, now, "MODERATION", p.id, c.reason);
      break;
    }
    case "publishAuction": {
      actor(s, ["STAFF"]);
      const p = s.products.find((p) => p.id === c.product);
      ensure(
        p?.kind === "CONSIGNMENT" && p.moderation === "APPROVED",
        "Cần hàng ký gửi được duyệt.",
      );
      ensure(
        !p.consignmentProposal || p.consignmentFeePaid === true,
        "Seller phải xác nhận đề xuất và thanh toán toàn bộ phí dịch vụ ký gửi trước khi lên lịch (BR-FEE-01/02).",
      );
      ensure(
        p.custodyStatus !== "REQUESTED",
        "Cần Staff xác nhận đã nhận hàng ký gửi tại kho Nexus trước khi tạo Lot.",
      );
      ensure(
        !s.auctions.some(
          (a) =>
            a.product === p.id &&
            (["SCHEDULED", "LIVE"].includes(a.status) ||
              (a.status === "SOLD" && !a.paid)),
        ),
        "Sản phẩm đang có phiên đấu giá hoạt động hoặc chờ Winner thanh toán.",
      );
      ensure(
        available(p) >= 1,
        "Tồn kho khả dụng của sản phẩm ký gửi không đủ để mở phiên đấu giá.",
      );
      ensure(
        c.start > 0 &&
          Number.isSafeInteger(c.start) &&
          c.reserve >= c.start &&
          Number.isSafeInteger(c.reserve) &&
          (!c.buyNow || c.buyNow >= c.reserve) &&
          c.opens >= now &&
          c.ends > c.opens,
        "Kiểm tra giá khởi điểm, Reserve, Buy Now và lịch.",
      );
      p.reserved += 1;
      s.auctions.push({
        id: id(),
        product: p.id,
        start: c.start,
        reserve: c.reserve,
        buyNow: c.buyNow,
        opens: c.opens,
        ends: c.ends,
        status: c.opens > now ? "SCHEDULED" : "LIVE",
        reservation: "ACTIVE",
        bids: [],
        paid: false,
      });
      log(s, now, "AUCTION_PUBLISHED", p.id);
      break;
    }
    case "userActive": {
      actor(s, ["ADMIN"]);
      ensure(c.user !== u.id, "Không khóa chính mình.");
      const subject = s.users.find((u) => u.id === c.user);
      ensure(subject, "Không tìm thấy tài khoản.");
      subject.active = c.active;
      if (!c.active && s.session === subject.id) s.session = null;
      log(s, now, "USER_ACTIVE", c.user, String(c.active));
      break;
    }
    case "userRole": {
      actor(s, ["ADMIN"]);
      const subject = s.users.find((u) => u.id === c.user);
      ensure(
        subject && subject.id !== u.id,
        "Không thay đổi vai trò của chính mình.",
      );
      ensure(
        c.role !== "SELLER" || subject.identity === "VERIFIED",
        "Cần xác minh danh tính trước khi cấp Seller.",
      );
      subject.role = c.role;
      if (c.roles) {
        subject.roles = c.roles;
      } else {
        if (!subject.roles) subject.roles = [c.role];
        else if (!subject.roles.includes(c.role)) subject.roles.push(c.role);
      }
      if (c.groups) {
        subject.groups = c.groups;
      }
      log(s, now, "ROLE_CHANGED", c.user, c.role);
      break;
    }
    case "category":
      actor(s, ["ADMIN"]);
      ensure(
        c.name.trim() && !s.categories.includes(c.name.trim()),
        "Tên danh mục trống hoặc đã tồn tại.",
      );
      s.categories.push(c.name.trim());
      log(s, now, "CATEGORY_CREATED", c.name);
      break;
    case "consignmentProposal": {
      actor(s, ["STAFF"]);
      const p = s.products.find((x) => x.id === c.product);
      ensure(
        p?.kind === "CONSIGNMENT" && p.moderation === "APPROVED",
        "Chỉ lập đề xuất thẩm định cho sản phẩm ký gửi đã duyệt.",
      );
      ensure(
        Number.isSafeInteger(c.marketValuation) &&
          c.marketValuation > 0 &&
          Number.isSafeInteger(c.serviceFee) &&
          c.serviceFee > 0,
        "Giá định giá và phí dịch vụ phải là số nguyên dương VND.",
      );
      p.consignmentProposal = {
        marketValuation: c.marketValuation,
        serviceFee: c.serviceFee,
        status: "SUBMITTED",
      };
      p.consignmentFeePaid = false;
      log(
        s,
        now,
        "CONSIGNMENT_PROPOSAL_SUBMITTED",
        p.id,
        `${c.marketValuation}:${c.serviceFee}`,
      );
      break;
    }
    case "payConsignmentFee": {
      actor(s, ["SELLER"]);
      const p = s.products.find((x) => x.id === c.product && x.seller === u.id);
      ensure(
        p && p.consignmentProposal,
        "Không tìm thấy đề xuất ký gửi thuộc Seller.",
      );
      ensure(!p.consignmentFeePaid, "Phí dịch vụ ký gửi đã được thanh toán.");
      p.consignmentProposal = {
        ...p.consignmentProposal,
        status: "ACCEPTED",
      };
      p.consignmentFeePaid = true;
      log(
        s,
        now,
        "CONSIGNMENT_FEE_PAID",
        p.id,
        String(p.consignmentProposal.serviceFee),
      );
      break;
    }
    case "advance":
      ensure(
        Number.isFinite(c.minutes) && c.minutes > 0 && c.minutes <= 43200,
        "Khoảng thời gian Lab không hợp lệ.",
      );
      s.offset += c.minutes * MINUTE;
      now = wallNow + s.offset;
      tick(s, now);
      log(s, now, "LAB_CLOCK", u.id, String(c.minutes));
      break;
    default:
      // Never report success for a command the engine does not implement.
      throw new Error("Lệnh không được hỗ trợ.");
  }
  return { state: s, result };
}
