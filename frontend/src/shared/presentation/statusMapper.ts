/**
 * Presentation Mapping Layer (Torii v0.7)
 * Chuyển đổi mã trạng thái/nghiệp vụ kỹ thuật sang ngôn ngữ Tiếng Việt thân thiện theo đúng ngữ cảnh.
 * Tuyệt đối không hiển thị mã BR-*, ACTOR-EXCL-* hoặc raw enum cho người dùng cuối.
 */

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

export interface StatusVisual {
  label: string;
  description?: string;
  tone: StatusTone;
}

const TECHNICAL_CODE_PATTERNS: RegExp[] = [
  /\(\s*(?:BR|ACTOR-EXCL|KYC-REQ|V04|OD)-[A-Z0-9-.,\s]+\)/gi,
  /\b(?:BR|ACTOR-EXCL|KYC-REQ)-[A-Z]+-\d+(?:\.\.\d+)?\b/gi,
  /\btheo chuẩn\s+(?:BR|ACTOR-EXCL)[A-Z0-9-.\s]*\b/gi,
  /\bSprint\s+[A-Z0-9]+\b/gi,
];

/**
 * Loại bỏ các mã kỹ thuật nội bộ khỏi thông báo động từ máy chủ hoặc dữ liệu cũ.
 */
export function stripTechnicalCodes(text?: string | null): string {
  if (!text) return "";
  let cleaned = text;
  for (const pattern of TECHNICAL_CODE_PATTERNS) {
    cleaned = cleaned.replace(pattern, "");
  }
  return cleaned
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

export function mapKycStatus(status?: string | null): StatusVisual {
  const s = (status || "NONE").toUpperCase();
  switch (s) {
    case "VERIFIED":
    case "APPROVED":
      return {
        label: "Đã xác minh danh tính",
        description: "Hồ sơ định danh đã được thẩm định và phê duyệt.",
        tone: "success",
      };
    case "PENDING":
      return {
        label: "Đang chờ thẩm định hồ sơ",
        description: "Bộ phận thẩm định đang xem xét giấy tờ của bạn.",
        tone: "warning",
      };
    case "REJECTED":
      return {
        label: "Hồ sơ cần bổ sung",
        description: "Hồ sơ chưa đạt yêu cầu, vui lòng cập nhật lại thông tin.",
        tone: "danger",
      };
    case "NONE":
    case "UNVERIFIED":
    default:
      return {
        label: "Chưa gửi hồ sơ xác minh",
        description: "Hoàn tất xác minh danh tính để mở đầy đủ quyền đăng bán.",
        tone: "neutral",
      };
  }
}

export function mapOrderStatus(status?: string | null): StatusVisual {
  const s = (status || "").toUpperCase();
  switch (s) {
    case "PAYMENT_PENDING":
    case "PENDING_PAYMENT":
    case "AWAITING_PAYMENT":
      return {
        label: "Đang chờ thanh toán",
        description: "Vui lòng hoàn tất thanh toán để giữ hàng và xác nhận đơn.",
        tone: "warning",
      };
    case "AWAITING_SELLER":
    case "PAID":
    case "ESCROW_FUNDED":
      return {
        label: "Chờ người bán xác nhận",
        description: "Thanh toán đã được ghi nhận và bảo vệ bởi hệ thống trung gian.",
        tone: "info",
      };
    case "CONFIRMED":
    case "PROCESSING":
      return {
        label: "Đang chuẩn bị hàng",
        description: "Người bán đã xác nhận và đang đóng gói kiện hàng.",
        tone: "info",
      };
    case "SHIPPING":
    case "IN_TRANSIT":
      return {
        label: "Đang vận chuyển",
        description: "Đơn hàng đã bàn giao cho đơn vị giao vận.",
        tone: "info",
      };
    case "DELIVERED":
      return {
        label: "Đã giao hàng",
        description: "Bạn có thể kiểm tra sản phẩm và xác nhận hoàn tất.",
        tone: "success",
      };
    case "COMPLETED":
    case "SETTLED":
      return {
        label: "Đã hoàn tất",
        description: "Giao dịch đã hoàn thành tốt đẹp.",
        tone: "success",
      };
    case "CANCELLED":
      return {
        label: "Đã hủy đơn hàng",
        tone: "danger",
      };
    case "REFUNDED":
    case "RETURNED":
      return {
        label: "Đã hoàn tiền / Hoàn hàng",
        tone: "neutral",
      };
    case "RETURN_REQUESTED":
    case "DISPUTED":
      return {
        label: "Đang xử lý trả hàng / khiếu nại",
        tone: "warning",
      };
    default:
      return { label: "Đang xử lý", tone: "neutral" };
  }
}

export function mapShippingStatus(status?: string | null): StatusVisual {
  const s = (status || "NONE").toUpperCase();
  switch (s) {
    case "SHIPMENT_REQUESTED":
      return { label: "Đã yêu cầu tạo vận đơn", tone: "warning" };
    case "LABEL_CREATED":
    case "READY_TO_PICK":
    case "PENDING":
      return { label: "Đã tạo vận đơn · Chờ lấy hàng", tone: "warning" };
    case "PICKUP_PENDING":
      return { label: "Chờ bưu tá GHN lấy hàng", tone: "warning" };
    case "HANDED_OVER":
    case "PICKED_UP":
    case "SHIPPING":
    case "IN_TRANSIT":
      return { label: "Đang giao hàng", tone: "info" };
    case "DELIVERED":
      return { label: "Giao hàng thành công", tone: "success" };
    case "RETURNING":
      return { label: "Đang hoàn hàng về kho", tone: "warning" };
    case "DELIVERY_FAILED":
      return { label: "Giao hàng chưa thành công", tone: "danger" };
    case "RETURNED":
      return { label: "Đã hoàn hàng về người gửi", tone: "danger" };
    case "NONE":
    default:
      return { label: "Chưa tạo vận đơn", tone: "neutral" };
  }
}

export function mapPaymentStatus(status?: string | null): StatusVisual {
  const s = (status || "UNPAID").toUpperCase();
  switch (s) {
    case "PAID":
      return { label: "Đã thanh toán", tone: "success" };
    case "PENDING":
      return { label: "Đang chờ xác nhận cổng thanh toán", tone: "warning" };
    case "FAILED":
      return { label: "Thanh toán không thành công", tone: "danger" };
    case "REFUNDED":
      return { label: "Đã hoàn tiền", tone: "info" };
    case "UNPAID":
    default:
      return { label: "Chưa thanh toán", tone: "warning" };
  }
}

export function mapPaymentLifecycleState(
  lifecycleState?: string | null,
  fallback?: { paymentStatus?: string; status?: string; reservationStatus?: string; paymentMethod?: string }
): StatusVisual {
  const s = (lifecycleState || "").toUpperCase();
  switch (s) {
    case "PAYMENT_CREATED":
      return { label: "Đã tạo phiên thanh toán", description: "Chờ hoàn tất thanh toán trên VNPAY.", tone: "info" };
    case "PAYMENT_PENDING":
      return { label: "Đang chờ VNPAY xác nhận", description: "Hệ thống đang chờ tín hiệu xác nhận hợp lệ từ VNPAY.", tone: "warning" };
    case "PAYMENT_SUCCESS":
      return { label: "Thanh toán thành công", description: "VNPAY đã xác nhận giao dịch hợp lệ.", tone: "success" };
    case "PAYMENT_FAILED":
      return { label: "Thanh toán thất bại", description: "Giao dịch không thành công hoặc đã bị hủy trên cổng VNPAY.", tone: "danger" };
    case "PAYMENT_UNKNOWN":
      return { label: "Chưa xác định kết quả", description: "Không đủ thông tin hợp lệ từ cổng thanh toán, vui lòng kiểm tra lại.", tone: "warning" };
    case "RECONCILIATION_REQUIRED":
      return { label: "Cần Tài chính đối soát", description: "Giao dịch cần bộ phận Tài chính đối soát trước khi xác nhận đơn.", tone: "danger" };
    default:
      break;
  }
  if (fallback?.reservationStatus === "EXPIRED" && fallback.paymentStatus === "PENDING") {
    return { label: "Cần đối soát giữ hàng", description: "Hết thời gian giữ hàng trong khi giao dịch đang xử lý.", tone: "danger" };
  }
  if (fallback?.paymentStatus === "PAID") {
    return { label: "Thanh toán thành công", tone: "success" };
  }
  if (fallback?.paymentStatus === "FAILED") {
    return { label: "Thanh toán thất bại", tone: "danger" };
  }
  if (fallback?.paymentStatus === "PENDING") {
    return { label: "Đang chờ VNPAY xác nhận", tone: "warning" };
  }
  if (
    (fallback?.paymentMethod || "").toUpperCase() === "COD" &&
    (fallback?.paymentStatus || "UNPAID").toUpperCase() === "UNPAID"
  ) {
    if ((fallback?.status || "").toUpperCase() === "DELIVERED") {
      return {
        label: "COD · Chờ đối soát thu hộ",
        description: "Đơn COD đã giao, đang chờ đối soát thu hộ từ đơn vị vận chuyển.",
        tone: "info",
      };
    }
    return {
      label: "Thanh toán khi nhận hàng (COD)",
      description: "Thanh toán trực tiếp khi nhận kiện hàng.",
      tone: "neutral",
    };
  }
  return mapPaymentStatus(fallback?.paymentStatus);
}

export function mapAuctionStatus(status?: string | null): StatusVisual {
  const s = (status || "").toUpperCase();
  switch (s) {
    case "SCHEDULED":
    case "DRAFT":
    case "PENDING":
      return { label: "Sắp diễn ra", tone: "info" };
    case "LIVE":
    case "ACTIVE":
    case "OPEN":
      return { label: "Đang diễn ra", tone: "success" };
    case "EXTENDED":
      return { label: "Đang gia hạn phút cuối", tone: "warning" };
    case "AWAITING_WINNER_PAYMENT":
    case "ENDED":
      return { label: "Chờ người thắng thanh toán", tone: "warning" };
    case "SOLD":
    case "PAID":
    case "SETTLED":
      return { label: "Đấu giá thành công", tone: "success" };
    case "UNSOLD":
      return {
        label: "Đấu giá không thành công",
        description: "Phiên kết thúc khi chưa đạt giá bảo lưu hoặc chưa có lượt trả giá.",
        tone: "neutral",
      };
    case "DEFAULTED":
      return {
        label: "Quá hạn thanh toán",
        description: "Người thắng không hoàn tất thanh toán trong thời hạn 24 giờ.",
        tone: "danger",
      };
    case "CANCELLED":
      return { label: "Phiên đã hủy", tone: "danger" };
    default:
      return { label: "Đang cập nhật", tone: "neutral" };
  }
}

export function mapDepositStatus(status?: string | null): StatusVisual {
  const s = (status || "").toUpperCase();
  switch (s) {
    case "LOCKED":
    case "DEPOSIT_LOCKED":
    case "ACTIVE":
    case "HELD":
      return {
        label: "Tiền cọc đang được tạm giữ",
        description: "Khoản cọc sẽ được hoàn lại nếu bạn không thắng phiên đấu giá.",
        tone: "warning",
      };
    case "RETURNED":
    case "REFUNDED":
    case "RELEASED":
      return {
        label: "Đã hoàn trả tiền cọc",
        description: "Tiền cọc đã được hoàn về số dư khả dụng trong ví.",
        tone: "success",
      };
    case "APPLIED":
    case "CONVERTED":
      return {
        label: "Đã khấu trừ vào đơn thanh toán",
        description: "Khoản cọc đã được trừ trực tiếp vào hóa đơn trúng đấu giá.",
        tone: "info",
      };
    case "FORFEITED":
    case "SLASHED":
      return {
        label: "Đã thu hồi cọc",
        description: "Khoản cọc bị thu hồi do không hoàn tất thanh toán đúng hạn.",
        tone: "danger",
      };
    default:
      return { label: "Đang xử lý", tone: "neutral" };
  }
}

export function mapModerationStatus(status?: string | null): StatusVisual {
  const s = (status || "").toUpperCase();
  switch (s) {
    case "APPROVED":
      return { label: "Đang hiển thị trên sàn", tone: "success" };
    case "PENDING":
      return { label: "Đang chờ kiểm duyệt", tone: "warning" };
    case "REJECTED":
      return { label: "Cần chỉnh sửa theo góp ý", tone: "danger" };
    default:
      return { label: "Đang kiểm tra", tone: "neutral" };
  }
}

export function mapConsignmentStatus(status?: string | null): StatusVisual {
  const s = (status || "").toUpperCase();
  switch (s) {
    case "SUBMITTED":
    case "PENDING":
      return { label: "Đã gửi yêu cầu ký gửi", tone: "info" };
    case "PROPOSAL_PENDING":
    case "UNDER_REVIEW":
      return { label: "Chờ duyệt phương án thẩm định", tone: "warning" };
    case "PROPOSAL_ACCEPTED":
    case "FEE_PAID":
      return { label: "Đã xác nhận phương án ký gửi", tone: "info" };
    case "SCHEDULED":
    case "ACTIVE":
    case "APPROVED":
      return { label: "Đã lên lịch đấu giá", tone: "success" };
    case "SETTLED":
      return { label: "Đã quyết toán ký gửi", tone: "success" };
    case "UNSOLD":
      return { label: "Chưa bán thành công", tone: "neutral" };
    case "REJECTED":
    case "CANCELLED":
    case "WITHDRAWN":
      return { label: "Đã đóng / Từ chối ký gửi", tone: "danger" };
    default:
      return { label: "Đang xử lý", tone: "neutral" };
  }
}

export function mapPayoutStatus(status?: string | null): StatusVisual {
  const s = (status || "").toUpperCase();
  switch (s) {
    case "HOLDING_7_DAYS":
    case "HOLDING":
    case "HELD":
      return {
        label: "Đang tạm giữ đối soát (7 ngày)",
        description: "Tiền bán hàng được bảo lưu tối thiểu 7 ngày sau khi giao để bảo vệ hai bên.",
        tone: "warning",
      };
    case "PENDING_APPROVAL":
    case "APPROVED":
    case "READY":
      return { label: "Chờ giải ngân", tone: "info" };
    case "DISPUTE_LOCKED":
    case "LOCKED":
    case "BLOCKED":
      return {
        label: "Tạm khóa do có khiếu nại",
        description: "Khoản tiền đang tạm giữ để hoàn tất xử lý yêu cầu trả hàng/khiếu nại.",
        tone: "danger",
      };
    case "PAID":
    case "SETTLED":
    case "RELEASED":
    case "COMPLETED":
      return { label: "Đã giải ngân", tone: "success" };
    case "CANCELLED":
    case "VOID":
      return { label: "Đã hủy giải ngân", tone: "neutral" };
    default:
      return { label: "Đang đối soát", tone: "neutral" };
  }
}

export function mapWalletTxType(kind?: string | null): StatusVisual {
  const s = (kind || "").toUpperCase();
  switch (s) {
    case "TOPUP":
    case "DEPOSIT":
      return { label: "Nạp tiền vào ví", tone: "success" };
    case "WITHDRAW":
      return { label: "Rút tiền về ngân hàng", tone: "info" };
    case "DEPOSIT_LOCK":
    case "AUCTION_DEPOSIT_LOCK":
    case "LOCK":
      return { label: "Tạm khóa tiền cọc đấu giá", tone: "warning" };
    case "DEPOSIT_RELEASE":
    case "AUCTION_DEPOSIT_REFUND":
    case "UNLOCK":
    case "REFUND":
      return { label: "Hoàn trả tiền cọc về ví", tone: "success" };
    case "DEPOSIT_APPLY":
    case "DEPOSIT_APPLIED":
      return { label: "Khấu trừ cọc vào thanh toán", tone: "info" };
    case "DEPOSIT_FORFEIT":
    case "DEPOSIT_FORFEIT_SELLER":
    case "DEPOSIT_FORFEIT_PLATFORM":
    case "AUCTION_DEPOSIT_FORFEIT":
    case "FORFEIT":
      return { label: "Thu hồi cọc do quá hạn thanh toán", tone: "danger" };
    case "SETTLEMENT_PAYOUT":
    case "SELLER_PAYOUT":
    case "PAYOUT":
      return { label: "Nhận tiền giải ngân bán hàng", tone: "success" };
    case "ORDER_PAYMENT":
    case "PAYMENT":
      return { label: "Thanh toán đơn hàng", tone: "info" };
    default:
      return { label: "Biến động số dư", tone: "neutral" };
  }
}

export function mapRoleLabel(role?: string | null): string {
  switch ((role || "").toUpperCase()) {
    case "BUYER":
      return "Người mua";
    case "SELLER":
      return "Người bán";
    case "STAFF":
      return "Chuyên viên vận hành";
    case "ADMIN":
      return "Quản trị viên";
    default:
      return "Thành viên";
  }
}

export function mapStaffGroupLabel(group?: string | null): { title: string; description: string } {
  switch ((group || "").toUpperCase()) {
    case "REVIEW":
    case "REVIEW_STAFF":
      return {
        title: "Nhóm Kiểm duyệt & Định danh",
        description: "Thẩm định hồ sơ người bán, duyệt sản phẩm mới và kiểm soát nội dung niêm yết.",
      };
    case "AUCTION":
    case "AUCTION_STAFF":
      return {
        title: "Nhóm Điều hành Đấu giá",
        description: "Thiết lập lịch đấu giá, theo dõi phiên trả giá và xử lý trường hợp quá hạn thanh toán.",
      };
    case "OPERATIONS":
    case "OPERATIONS_STAFF":
      return {
        title: "Nhóm Vận hành Đơn hàng & Kho",
        description: "Điều phối giao nhận, xác nhận kiểm kê nhập kho ký gửi và xử lý sự cố vận chuyển.",
      };
    case "SUPPORT":
    case "SUPPORT_STAFF":
      return {
        title: "Nhóm Hỗ trợ & Giải quyết Khiếu nại",
        description: "Tiếp nhận yêu cầu trả hàng, đối soát bằng chứng và hỗ trợ tranh chấp giữa hai bên.",
      };
    case "FINANCE":
    case "FINANCE_STAFF":
      return {
        title: "Nhóm Tài chính & Đối soát Giải ngân",
        description: "Kiểm tra đối soát giao dịch thanh toán, duyệt giải ngân người bán và hoàn tiền.",
      };
    default:
      return {
        title: "Nhóm Chuyên môn Vận hành",
        description: "Thực hiện các tác vụ được phân công theo quyền hạn hệ thống.",
      };
  }
}

export function mapSecurityEventType(eventType?: string | null): StatusVisual {
  const s = (eventType || "").toUpperCase();
  switch (s) {
    case "LOGIN_SUCCESS":
      return { label: "Đăng nhập thành công", tone: "success" };
    case "LOGIN_FAILED":
      return { label: "Đăng nhập thất bại", tone: "danger" };
    case "LOGOUT":
      return { label: "Đăng xuất", tone: "neutral" };
    case "REGISTER_SUCCESS":
      return { label: "Đăng ký tài khoản thành công", tone: "success" };
    case "OTP_VERIFIED":
      return { label: "Xác thực OTP thành công", tone: "success" };
    case "OTP_FAILED":
    case "OTP_EXPIRED":
      return { label: "Mã OTP không hợp lệ / hết hạn", tone: "warning" };
    case "PASSWORD_CHANGED":
      return { label: "Đổi mật khẩu tài khoản", tone: "info" };
    case "PROFILE_UPDATED":
      return { label: "Cập nhật thông tin hồ sơ", tone: "info" };
    case "BANK_INFO_UPDATED":
      return { label: "Cập nhật tài khoản ngân hàng", tone: "warning" };
    case "SESSION_REVOKED":
      return { label: "Thu hồi phiên đăng nhập", tone: "warning" };
    case "TOKEN_REUSE_DETECTED":
    case "ACCOUNT_LOCKED":
      return { label: "Cảnh báo bảo mật / Khóa phiên", tone: "danger" };
    case "PORTAL_ACCESS_DENIED":
    case "INTERNAL_PORTAL_DENIED":
      return { label: "Truy cập sai phân khu vai trò", tone: "danger" };
    default:
      return { label: "Hoạt động tài khoản", tone: "neutral" };
  }
}

export function mapTaskStatus(status?: string | null): StatusVisual {
  const s = (status || "").toUpperCase();
  switch (s) {
    case "PENDING":
      return { label: "Chờ tiếp nhận", tone: "warning" };
    case "IN_PROGRESS":
      return { label: "Đang xử lý", tone: "info" };
    case "COMPLETED":
      return { label: "Đã hoàn thành", tone: "success" };
    case "RELEASED":
    case "REASSIGNED":
      return { label: "Đã chuyển giao", tone: "neutral" };
    case "EXPIRED":
      return { label: "Hết thời hạn giữ việc", tone: "danger" };
    default:
      return { label: "Đang xử lý", tone: "neutral" };
  }
}

export function mapConditionLabel(condition?: string | null): string {
  const c = (condition || "").trim().toUpperCase();
  switch (c) {
    case "NEW":
      return "Mới nguyên seal (100%)";
    case "LIKE_NEW":
      return "Như mới (98–99%)";
    case "VERY_GOOD":
      return "Rất tốt (95%)";
    case "GOOD":
      return "Tốt (85–90%)";
    case "ACCEPTABLE":
      return "Khá (Đã qua sử dụng)";
    default:
      return condition || "Tiêu chuẩn kiểm định";
  }
}

export function mapTaskTypeLabel(taskType?: string | null): string {
  const t = (taskType || "").trim().toUpperCase();
  switch (t) {
    case "KYC_REVIEW":
    case "SELLER_KYC_REVIEW":
    case "SELLER_IDENTITY_REVIEW":
      return "Thẩm định danh tính (KYC)";
    case "PRODUCT_REVIEW":
      return "Kiểm duyệt sản phẩm đăng bán";
    case "PRODUCT_REVISION_REVIEW":
      return "Kiểm duyệt chỉnh sửa sản phẩm";
    case "CONSIGNMENT_REVIEW":
      return "Thẩm định hồ sơ ký gửi";
    case "AUCTION_APPROVAL":
      return "Phê duyệt mở phiên đấu giá";
    case "AUCTION_SUPERVISION":
      return "Giám sát phiên đấu giá";
    case "SHIPMENT_HANDOVER":
      return "Xuất kho & bàn giao vận đơn";
    case "WAREHOUSE_RECEIVING":
      return "Tiếp nhận & kiểm định nhập kho";
    case "WAREHOUSE_RETURN_INSPECTION":
      return "Kiểm định hàng hoàn về kho";
    case "RETURN_REVIEW":
      return "Xem xét khiếu nại đổi trả";
    case "PAYMENT_RECONCILIATION":
      return "Đối soát thanh toán / COD";
    case "PAYOUT_APPROVAL":
      return "Phê duyệt giải ngân người bán";
    default:
      return "Tác vụ vận hành nội bộ";
  }
}

export function shippingCarrierLabel(carrier?: string, fallback = "Chưa xác nhận đơn vị vận chuyển") {
  if (carrier === "MOCK_GHN" || carrier === "DEMO_HISTORICAL") {
    return "Vận chuyển mô phỏng trong môi trường kiểm thử";
  }
  return carrier === "GHN" ? "Giao Hàng Nhanh" : fallback;
}

export function mapOrderShipping(order: {
  shippingStatus: string;
  carrierCode?: string;
  carrierDeliveryConfirmed: boolean;
}): StatusVisual {
  if (order.shippingStatus === "DELIVERED" && !order.carrierDeliveryConfirmed) {
    const simulated = order.carrierCode === "MOCK_GHN" || order.carrierCode === "DEMO_HISTORICAL";
    return { label: simulated ? shippingCarrierLabel(order.carrierCode) : "Chưa có xác nhận giao hàng", tone: "warning" };
  }
  return mapShippingStatus(order.shippingStatus);
}

export function formatReturnRecipient(recipientType?: string | null): string {
  return (recipientType || "").toUpperCase() === "OPERATIONS"
    ? "Kho vận hành sàn Torii"
    : "Người bán trực tiếp";
}

/**
 * Context-aware Return Request status mapper separating CSKH review stage
 * from physical return-receipt destination (SELLER vs OPERATIONS warehouse).
 * Does NOT override unrelated Product.custodyStatus = "REQUESTED" labels.
 */
export function mapReturnLifecycleStatus(
  status?: string | null,
  recipientType?: string | null,
): StatusVisual {
  const s = (status || "").toUpperCase();
  const isWarehouse = (recipientType || "").toUpperCase() === "OPERATIONS";
  const destLabel = isWarehouse ? "kho Torii" : "Người bán";

  switch (s) {
    case "REQUESTED":
    case "PENDING":
      return {
        label: "Chờ CSKH xét duyệt",
        description: `Yêu cầu đổi trả đang chờ bộ phận CSKH thẩm định (đơn vị nhận hoàn dự kiến: ${destLabel}).`,
        tone: "warning",
      };
    case "APPROVED":
      return {
        label: isWarehouse ? "Đã duyệt · Chờ kho Torii nhận hàng" : "Đã duyệt · Chờ Người bán nhận hàng",
        description: `CSKH đã chấp thuận đổi trả; chờ ${destLabel} xác nhận đã nhận lại hiện vật.`,
        tone: "info",
      };
    case "IN_TRANSIT":
      return {
        label: isWarehouse ? "Đang hoàn về kho Torii" : "Đang hoàn về Người bán",
        description: `Kiện hàng đổi trả đang trên đường vận chuyển về ${destLabel}.`,
        tone: "info",
      };
    case "RECEIVED":
      return {
        label: isWarehouse ? "Kho Torii đã nhận hàng hoàn" : "Người bán đã nhận hàng hoàn",
        description: `${isWarehouse ? "Kho vận hành Torii" : "Người bán"} đã xác nhận nhận lại hiện vật hoàn trả.`,
        tone: "success",
      };
    case "REFUNDED":
      return {
        label: "Đã ghi nhận hoàn tiền",
        description: "Khoản hoàn tiền cho yêu cầu đổi trả đã được ghi nhận xử lý.",
        tone: "success",
      };
    case "REJECTED":
      return {
        label: "Đã từ chối đổi trả",
        description: "Bộ phận CSKH đã từ chối yêu cầu đổi trả dựa trên bằng chứng đối soát.",
        tone: "danger",
      };
    case "NONE":
    case "":
      return { label: "Không có yêu cầu đổi trả", tone: "neutral" };
    default:
      return { label: "Đang xử lý đổi trả", tone: "neutral" };
  }
}
